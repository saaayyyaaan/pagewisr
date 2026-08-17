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
  type SubscriptionView,
  FREE_SCAN_LIMIT,
} from "@/lib/billing/plans";
import {
  applySubscription,
  findUserIdByCustomer,
  findUserIdBySubscription,
  getBilling,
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
 * How often an account is allowed to ask Dodo that question.
 *
 * The dashboard polls every couple of seconds while it waits for a payment to
 * appear, and an abandoned checkout leaves a customer id behind forever — so
 * without a limit, one open tab is a permanent stream of API calls. Per
 * instance rather than shared, which is imprecise and entirely good enough:
 * the job is to stop a polling loop, not to count.
 */
const RECONCILE_EVERY = 20_000;
const lastLookedFor = new Map<string, number>();

function mayReconcile(userId: string): boolean {
  const now = Date.now();
  if (now - (lastLookedFor.get(userId) ?? 0) < RECONCILE_EVERY) return false;
  /* A cache, not a record. Dropping the lot costs one extra API call each. */
  if (lastLookedFor.size > 1000) lastLookedFor.clear();
  lastLookedFor.set(userId, now);
  return true;
}

/* ---------------------------------------------------------------------- */
/* Entitlement                                                             */
/* ---------------------------------------------------------------------- */

/** A subscription that says "active" but whose paid period ended days ago. */
const STALE_MS = 3 * 24 * 60 * 60 * 1000;

/**
 * Whether this account has Pro right now.
 *
 * Normally one indexed read. If the stored row claims to be active well past
 * the end of the period it paid for — a webhook we never received, most
 * likely — it is re-verified against Dodo before the answer is given, so a
 * missed delivery cannot leave someone on Pro indefinitely. A Dodo outage
 * falls back to the stored answer rather than cutting off a paying customer.
 */
export async function hasPro(userId: string): Promise<boolean> {
  let doc = await getBilling(userId);
  if (!doc) return false;

  /* A customer id with nothing live attached to it means one of two things: an
     abandoned checkout, or a payment whose webhook never arrived. They are
     indistinguishable from here and only one of them is an emergency, so ask
     Dodo which it was. Costs nothing for anyone who has never opened checkout,
     because they have no customer id to ask about. */
  if (doc.customerId && !isPro(doc.status) && mayReconcile(userId)) {
    try {
      const recovered = await reconcile(userId, doc.customerId);
      if (recovered) doc = { ...doc, ...recovered };
    } catch (error) {
      /* Never let this be the thing that breaks the page. The stored answer is
         still the stored answer. */
      console.error("[billing] could not reconcile with Dodo", error);
    }
  }

  const stale =
    isPro(doc.status) &&
    doc.currentPeriodEnd !== null &&
    Date.now() - doc.currentPeriodEnd.getTime() > STALE_MS;

  if (stale && doc.subscriptionId) {
    try {
      const fresh = await syncSubscription(doc.subscriptionId);
      if (fresh) return isPro(fresh.snapshot.status) && fresh.snapshot.plan !== null;
    } catch (error) {
      console.error("[billing] could not re-verify a stale subscription", error);
    }
  }

  /* A live subscription to something that is not one of our two products is
     not Pro, whatever it says. */
  return isPro(doc.status) && doc.plan !== null;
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

  return {
    pro,
    plan: doc?.plan ?? null,
    status: doc?.status ?? null,
    cancelAtPeriodEnd: doc?.cancelAtPeriodEnd ?? false,
    currentPeriodEnd: doc?.currentPeriodEnd?.toISOString() ?? null,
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

  await changeSubscriptionPlan(doc.subscriptionId!, {
    productId: productIdFor(plan)!,
    prorationBillingMode: upgrade ? "prorated_immediately" : "do_not_bill",
    effectiveAt: upgrade ? "immediately" : "next_billing_date",
  });

  /* Read the result back rather than assuming it: a downgrade scheduled for
     the next billing date leaves the current plan in place, and the UI has to
     say so accurately. */
  const synced = await syncSubscription(doc.subscriptionId!);
  return { scheduled: !upgrade, view: synced?.snapshot ?? null };
}

/**
 * Cancels at the end of the paid period, which is the only honest default —
 * the month is already paid for, so it stays usable until it runs out.
 */
export async function cancelSubscription(userId: string) {
  const doc = await ownedSubscription(userId);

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
