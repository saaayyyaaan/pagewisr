import "server-only";
import {
  changeSubscriptionPlan,
  createCheckoutSession,
  createCustomer,
  createPortalSession,
  dodoConfigured,
  getSubscription,
  listSubscriptionsFor,
  patchSubscription,
  planForProduct,
  productIdFor,
  type DodoSubscription,
} from "@/lib/billing/dodo";
import {
  isPro,
  type PlanKey,
  type SubscriptionStatus,
  type SubscriptionView,
  FREE_SCAN_LIMIT,
} from "@/lib/billing/plans";
import {
  applySubscription,
  findUserIdByCustomer,
  findUserIdBySubscription,
  getBilling,
  rememberPaidPeriod,
  setCustomerId,
  type SubscriptionSnapshot,
} from "@/lib/db/subscriptions";
import { getUsage } from "@/lib/db/usage";

/**
 * Everything the app does with a subscription, in one place.
 *
 * The rule the rest of the code depends on: entitlement is read from our own
 * database, and our database is only ever written from a Dodo response — a
 * signature-verified webhook, or a `GET /subscriptions/{id}` this server made
 * itself. There is no path from a browser request to "this user has Pro".
 */

const date = (value: string | null | undefined) =>
  value ? new Date(value) : null;

export function snapshotOf(sub: DodoSubscription): SubscriptionSnapshot {
  return {
    customerId: sub.customer.customer_id,
    subscriptionId: sub.subscription_id,
    status: sub.status,
    /* Null when it is a product we do not sell, which must not grant Pro. */
    plan: planForProduct(sub.product_id),
    productId: sub.product_id,
    currentPeriodEnd: date(sub.next_billing_date),
    cancelAtPeriodEnd: Boolean(sub.cancel_at_next_billing_date),
    startedAt: date(sub.created_at),
  };
}

/**
 * Which account a subscription belongs to.
 *
 * Three ways, in order of how much they can be trusted: a row we already
 * wrote for this subscription, the customer we created for the account, and
 * finally the metadata we attached at checkout. The last one covers the
 * first webhook of a brand new subscription arriving before anything else
 * has been stored.
 */
export async function userIdFor(sub: DodoSubscription): Promise<string | null> {
  const bySubscription = await findUserIdBySubscription(sub.subscription_id);
  if (bySubscription) return bySubscription;

  const byCustomer = await findUserIdByCustomer(sub.customer.customer_id);
  if (byCustomer) return byCustomer;

  const fromMetadata = sub.metadata?.userId;
  return typeof fromMetadata === "string" && fromMetadata ? fromMetadata : null;
}

/**
 * Re-reads a subscription from Dodo and stores it.
 *
 * Webhooks say *that* something changed; this asks the API *what* it is now.
 * That makes out-of-order deliveries harmless — whichever event arrives last,
 * the state written is the state Dodo currently reports.
 */
export async function syncSubscription(
  subscriptionId: string,
  event?: { id: string; type: string },
): Promise<{ userId: string; snapshot: SubscriptionSnapshot } | null> {
  const sub = await getSubscription(subscriptionId);
  const userId = await userIdFor(sub);
  if (!userId) return null;

  const snapshot = snapshotOf(sub);
  await applySubscription(userId, snapshot, event);
  return { userId, snapshot };
}

/* ---------------------------------------------------------------------- */
/* Recovery                                                                */
/* ---------------------------------------------------------------------- */

/**
 * A payment that this database never heard about.
 *
 * The webhook is the normal path and it is the right one — signed, replayed on
 * failure, authoritative. But it is still a message, and messages get lost. The
 * endpoint can be pointing at the wrong URL, the signing secret can be the test
 * one while the payment was live, our own database can be unreachable for the
 * few minutes the retries span. Every one of those ends the same way: somebody
 * paid, and the app shows them the free plan.
 *
 * So the customer's own subscriptions are read back from Dodo and applied. This
 * grants nothing a webhook would not have granted — the state still comes from
 * a `GET` this server made with its own API key, and the browser cannot do
 * anything here but ask us to look again. It just means a lost message costs a
 * few seconds instead of a support email and a hand-edited row.
 */
async function reconcile(
  userId: string,
  customerId: string,
): Promise<SubscriptionSnapshot | null> {
  const subs = await listSubscriptionsFor(customerId);
  if (!subs.length) return null;

  /* The one worth having: ours, and live. Failing that, whatever is newest, so
     a cancelled or failed subscription is still recorded accurately rather
     than leaving the account looking as though it never bought anything. */
  const ours = subs.filter((s) => planForProduct(s.product_id) !== null);
  const best =
    ours.find((s) => isPro(s.status)) ??
    [...ours, ...subs].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )[0];

  if (!best) return null;

  const snapshot = snapshotOf(best);
  await applySubscription(userId, snapshot);

  console.warn(
    `[billing] recovered subscription ${best.subscription_id} (${best.status}) ` +
      `for ${userId} — its webhook never landed`,
  );
  return snapshot;
}

/**
 * How often an account is allowed to ask Dodo a question.
 *
 * The dashboard polls every couple of seconds while it waits for a payment to
 * appear, and an abandoned checkout leaves a customer id behind forever — so
 * without a limit, one open tab is a permanent stream of API calls. Per
 * instance rather than shared, which is imprecise and entirely good enough:
 * the job is to stop a polling loop, not to count.
 */
const lastAsked = new Map<string, number>();

function throttle(key: string, everyMs: number): boolean {
  const now = Date.now();
  if (now - (lastAsked.get(key) ?? 0) < everyMs) return false;
  /* A cache, not a record. Dropping the lot costs one extra API call each. */
  if (lastAsked.size > 2000) lastAsked.clear();
  lastAsked.set(key, now);
  return true;
}

/** Looking for a payment we have no record of. */
const RECONCILE_EVERY = 20_000;

/**
 * How long a stored "active" is taken on trust before Dodo is asked again.
 *
 * This is the floor under everything else in this file, and it is here because
 * every other mechanism that keeps the row honest is a message that can go
 * missing. One question per account per hour is nothing; a year of Pro nobody
 * paid for is not.
 */
const REVERIFY_EVERY = 60 * 60 * 1000;

/** How long to wait before asking again after Dodo failed to answer. */
const RETRY_FLOOR = 5 * 60 * 1000;

/* ---------------------------------------------------------------------- */
/* Entitlement                                                             */
/* ---------------------------------------------------------------------- */

/** A subscription that says "active" but whose paid period ended days ago. */
const STALE_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Time this account has paid for and not yet used.
 *
 * The one thing that survives a subscription going wrong. Somebody on monthly
 * asks to move to yearly; Dodo switches the product and the card is declined;
 * the subscription is now broken. But the month they were already billed for
 * has not run out, and taking it away because a *different* payment failed
 * would be keeping money for a service we stopped providing.
 *
 * So the receipt is honoured to the day it covers, on the plan it was bought
 * on, and then it lapses. It cannot be stretched: `paidThrough` was written
 * before the change, from a date Dodo gave us, and it only ever moves forward
 * when a real payment moves it.
 *
 * This costs nothing in the ordinary case. A renewal that fails does so at the
 * end of the period it is renewing, so there is no unused time left to honour
 * and this returns false — which is exactly right.
 */
function withinPaidPeriod(doc: {
  paidPlan?: PlanKey | null;
  paidThrough?: Date | null;
}): boolean {
  return Boolean(
    doc.paidPlan && doc.paidThrough && doc.paidThrough.getTime() > Date.now(),
  );
}

/**
 * Whether this account has Pro right now.
 *
 * Normally one indexed read. Twice it becomes more than that, and both are
 * about the same thing — the database has believed something for too long
 * without checking:
 *
 *   - A customer id with no live subscription behind it. Somebody may have paid
 *     and had the webhook go missing, so Dodo is asked outright. See `reconcile`.
 *   - An "active" older than an hour, or one whose paid period ended days ago.
 *     Re-read from Dodo before the answer is given.
 *
 * A Dodo outage falls back to the stored answer rather than cutting off a
 * paying customer, and retries on a floor rather than on every request.
 */
export async function hasPro(userId: string): Promise<boolean> {
  let doc = await getBilling(userId);
  if (!doc) return false;

  /* A customer id with nothing live attached to it means one of two things: an
     abandoned checkout, or a payment whose webhook never arrived. They are
     indistinguishable from here and only one of them is an emergency, so ask
     Dodo which it was. Costs nothing for anyone who has never opened checkout,
     because they have no customer id to ask about. */
  if (
    doc.customerId &&
    !isPro(doc.status) &&
    throttle(`reconcile:${userId}`, RECONCILE_EVERY)
  ) {
    try {
      const recovered = await reconcile(userId, doc.customerId);
      if (recovered) doc = { ...doc, ...recovered };
    } catch (error) {
      /* Never let this be the thing that breaks the page. The stored answer is
         still the stored answer. */
      console.error("[billing] could not reconcile with Dodo", error);
    }
  }

  /* A stored "active" is a claim about the present, written in the past, and it
     can stop being true without anything on this side changing.

     Two ways, and neither leaves a row that looks wrong from here. A renewal is
     declined. Or — the one that actually happened — somebody on monthly asks to
     move to yearly, Dodo switches the product straight away and charges the
     difference afterwards, and the card fails. The subscription is now yearly,
     the row reads `active`, and the next billing date is twelve months out.

     Which is exactly why the old rule could not catch it: it only re-checked
     once the paid period was three days gone, and an upgrade pushes that date
     into next year. A failed upgrade bought a year of Pro. Dodo does send a
     webhook for it, but webhooks are the part of this system that has already
     failed in production, so they cannot be the only thing standing here. */
  const now = Date.now();

  const unverified =
    isPro(doc.status) &&
    doc.subscriptionId !== null &&
    (now - (doc.updatedAt?.getTime() ?? 0) > REVERIFY_EVERY ||
      (doc.currentPeriodEnd !== null &&
        now - doc.currentPeriodEnd.getTime() > STALE_MS));

  if (unverified && throttle(`verify:${userId}`, RETRY_FLOOR)) {
    try {
      const fresh = await syncSubscription(doc.subscriptionId!);
      /* Merged rather than returned, because a subscription that has stopped
         being live is not the end of the question — see below. */
      if (fresh) doc = { ...doc, ...fresh.snapshot };
    } catch (error) {
      /* Dodo being unreachable is not a reason to cut off someone who pays, so
         the stored answer stands — but only until the floor above lets us ask
         again, rather than for the rest of the period. */
      console.error("[billing] could not re-verify a subscription", error);
    }
  }

  /* A live subscription to something that is not one of our two products is
     not Pro, whatever it says. */
  if (isPro(doc.status) && doc.plan !== null) return true;

  /* No live subscription — but possibly time already paid for. */
  return withinPaidPeriod(doc);
}

/** The billing state as the dashboard renders it. Never used for gating. */
export async function subscriptionView(
  userId: string,
): Promise<SubscriptionView> {
  /* `hasPro` first and on its own, because it is the call that may recover a
     subscription this database had never heard of — and it writes the row. Read
     in parallel with it and the card would come back saying Pro with no plan,
     no price and no renewal date, which is a worse thing to show somebody who
     has just paid than the thing it replaced. */
  const pro = await hasPro(userId);

  const [doc, usage] = await Promise.all([
    getBilling(userId),
    getUsage(userId),
  ]);

  /* Pro, but not because of a live subscription — the receipt is carrying
     them. The card must say what they actually have, which is the plan they
     last paid for, running out on the date that money covered. Showing the
     yearly they tried to move to would be a lie, and showing "Free" while the
     product still works would be a different one. */
  const carried = pro && doc !== null && !isPro(doc.status) && withinPaidPeriod(doc);

  return {
    pro,
    plan: carried ? doc.paidPlan : (doc?.plan ?? null),
    status: doc?.status ?? null,
    /* True either way here: a carried period ends on its date and does not
       renew, which is what this flag means to everything that reads it. */
    cancelAtPeriodEnd: carried ? true : (doc?.cancelAtPeriodEnd ?? false),
    currentPeriodEnd: carried
      ? (doc.paidThrough?.toISOString() ?? null)
      : (doc?.currentPeriodEnd?.toISOString() ?? null),
    paymentIssue: carried,
    startedAt: doc?.startedAt?.toISOString() ?? null,
    freeScansUsed: usage.scansUsed,
    freeScansLimit: FREE_SCAN_LIMIT,
    freeSite: usage.host,
    billingReady: dodoConfigured,
  };
}

/* ---------------------------------------------------------------------- */
/* Actions                                                                 */
/* ---------------------------------------------------------------------- */

export class BillingError extends Error {
  constructor(
    readonly code:
      | "unconfigured"
      | "no_subscription"
      | "already_on_plan"
      | "not_active",
    message: string,
  ) {
    super(message);
    this.name = "BillingError";
  }
}

const assertConfigured = () => {
  if (!dodoConfigured) {
    throw new BillingError(
      "unconfigured",
      "Payments are not configured on this deployment.",
    );
  }
};

/** One Dodo customer per account, created the first time it is needed. */
async function ensureCustomer(
  userId: string,
  user: { email: string; name: string | null },
): Promise<string> {
  const existing = await getBilling(userId);
  if (existing?.customerId) return existing.customerId;

  const customer = await createCustomer({
    email: user.email,
    name: user.name?.trim() || user.email,
    metadata: { userId },
  });

  await setCustomerId(userId, customer.customer_id);
  return customer.customer_id;
}

/** The hosted checkout URL for a plan, or an error worth showing. */
export async function startCheckout(input: {
  userId: string;
  email: string;
  name: string | null;
  plan: PlanKey;
  returnUrl: string;
}): Promise<string> {
  assertConfigured();

  /* Someone who already pays must go through change-plan, otherwise they end
     up with two subscriptions and two charges. */
  const doc = await getBilling(input.userId);
  if (doc?.subscriptionId && isPro(doc.status)) {
    throw new BillingError(
      "already_on_plan",
      "This account already has an active subscription.",
    );
  }

  const customerId = await ensureCustomer(input.userId, input);
  const productId = productIdFor(input.plan)!;

  const session = await createCheckoutSession({
    productId,
    customerId,
    userId: input.userId,
    plan: input.plan,
    returnUrl: input.returnUrl,
  });

  if (!session.checkout_url) {
    throw new BillingError(
      "unconfigured",
      "Dodo Payments did not return a checkout URL.",
    );
  }
  return session.checkout_url;
}

/**
 * Notes down what this account has already paid for, before changing it.
 *
 * Only ever called with a row that is live and has time left on it, so what
 * gets stored is a period somebody was genuinely billed for — never a guess,
 * and never something a failed payment could have invented.
 */
async function keepReceipt(
  userId: string,
  doc: { plan: PlanKey | null; status: SubscriptionStatus | null; currentPeriodEnd: Date | null },
) {
  if (!doc.plan || !doc.currentPeriodEnd) return;
  if (!isPro(doc.status)) return;
  if (doc.currentPeriodEnd.getTime() <= Date.now()) return;

  await rememberPaidPeriod(userId, doc.plan, doc.currentPeriodEnd);
}

/** The subscription this account owns, or an error. Never taken from input. */
async function ownedSubscription(userId: string) {
  assertConfigured();
  const doc = await getBilling(userId);
  if (!doc?.subscriptionId) {
    throw new BillingError(
      "no_subscription",
      "There is no subscription on this account.",
    );
  }
  return doc;
}

/**
 * Monthly ⇄ yearly.
 *
 * Up to yearly happens immediately, with the unused part of the month
 * credited. Down to monthly happens at the next billing date, because the
 * year has already been paid for and there is no reason to end it early.
 */
export async function switchPlan(userId: string, plan: PlanKey) {
  const doc = await ownedSubscription(userId);

  if (!isPro(doc.status)) {
    throw new BillingError(
      "not_active",
      "Only an active subscription can change plan.",
    );
  }
  if (doc.plan === plan) {
    throw new BillingError("already_on_plan", `Already on the ${plan} plan.`);
  }

  const upgrade = plan === "yearly";

  /* Written before Dodo is touched, because afterwards it cannot be recovered:
     the subscription will describe the new plan and the new billing date, and
     the period this account actually paid for will exist nowhere. If the switch
     fails, this is what keeps them on what they bought. */
  await keepReceipt(userId, doc);

  await changeSubscriptionPlan(doc.subscriptionId!, {
    productId: productIdFor(plan)!,
    prorationBillingMode: upgrade ? "prorated_immediately" : "do_not_bill",
    effectiveAt: upgrade ? "immediately" : "next_billing_date",
  });

  /* Read the result back rather than assuming it: a downgrade scheduled for
     the next billing date leaves the current plan in place, and the UI has to
     say so accurately.

     What this read cannot tell us is whether the upgrade was paid for. Dodo
     moves the subscription onto the new product first and settles the
     difference after, so for a little while a declined card and a good one look
     identical from here — `active`, on yearly, billing again next year. That is
     not something this function can close; it is closed by `hasPro` asking
     again an hour later, and by the payment-failure webhook if it lands. */
  const synced = await syncSubscription(doc.subscriptionId!);
  return { scheduled: !upgrade, view: synced?.snapshot ?? null };
}

/**
 * Cancels at the end of the paid period, which is the only honest default —
 * the month is already paid for, so it stays usable until it runs out.
 */
export async function cancelSubscription(userId: string) {
  const doc = await ownedSubscription(userId);

  /* Dodo keeps a cancelled subscription `active` until its last day, so this is
     belt and braces — but it is the same promise, and it should not depend on
     one provider's choice of status. */
  await keepReceipt(userId, doc);

  await patchSubscription(doc.subscriptionId!, {
    cancel_at_next_billing_date: true,
    cancel_reason: "cancelled_by_customer",
  });

  /* Read the subscription back rather than trusting the PATCH response, which
     is allowed to be empty — and it is the same rule the rest of this file
     follows: state comes from a GET, never from a body we did not ask for. */
  return (await syncSubscription(doc.subscriptionId!))?.snapshot ?? null;
}

/** Undoes a scheduled cancellation while the subscription is still running. */
export async function resumeSubscription(userId: string) {
  const doc = await ownedSubscription(userId);

  await patchSubscription(doc.subscriptionId!, {
    cancel_at_next_billing_date: false,
  });

  return (await syncSubscription(doc.subscriptionId!))?.snapshot ?? null;
}

/** Dodo's own portal, for invoices and the card on file. */
export async function portalLink(userId: string, returnUrl: string) {
  assertConfigured();
  const doc = await getBilling(userId);
  if (!doc?.customerId) {
    throw new BillingError(
      "no_subscription",
      "There is nothing to manage on this account yet.",
    );
  }
  const { link } = await createPortalSession(doc.customerId, returnUrl);
  return link;
}
