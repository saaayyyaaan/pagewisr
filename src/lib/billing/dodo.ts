import "server-only";
import type { PlanKey, SubscriptionStatus } from "@/lib/billing/plans";

/**
 * The Dodo Payments REST API, spoken directly.
 *
 * No SDK: every call this app makes is four endpoints wide, and `fetch` with
 * a bearer token is the whole of it. The docs describe the same two hosts for
 * every route — https://test.dodopayments.com and https://live.dodopayments.com
 * — and `Authorization: Bearer <API key>` for all of them.
 *
 * Nothing in this file may be imported from a client component. The key it
 * reads grants full control of the account.
 */

const API_KEY = process.env.DODO_PAYMENTS_API_KEY;

/** Anything other than an explicit `live_mode` stays on the test host. */
const LIVE = process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode";

const BASE = LIVE
  ? "https://live.dodopayments.com"
  : "https://test.dodopayments.com";

/** The two subscription products, created once in the Dodo dashboard. */
export const PRODUCTS: Record<PlanKey, string | undefined> = {
  monthly: process.env.DODO_PRODUCT_ID_MONTHLY,
  yearly: process.env.DODO_PRODUCT_ID_YEARLY,
};

/**
 * Whether checkout can work at all.
 *
 * Checked before every call rather than thrown at import time: a missing key
 * must degrade to "upgrading is unavailable", not take the whole app down —
 * the free plan does not need Dodo to function.
 */
export const dodoConfigured = Boolean(
  API_KEY && PRODUCTS.monthly && PRODUCTS.yearly,
);

export const productIdFor = (plan: PlanKey) => PRODUCTS[plan];

/** Which plan a product id belongs to, or null if it is not ours. */
export function planForProduct(productId: string | null | undefined) {
  if (!productId) return null;
  if (productId === PRODUCTS.monthly) return "monthly" as const;
  if (productId === PRODUCTS.yearly) return "yearly" as const;
  return null;
}

export class DodoError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
    message?: string,
  ) {
    super(message ?? `Dodo Payments responded ${status}: ${body.slice(0, 400)}`);
    this.name = "DodoError";
  }
}

async function call<T>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  if (!API_KEY) {
    throw new DodoError(0, "", "DODO_PAYMENTS_API_KEY is not set.");
  }

  const res = await fetch(`${BASE}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      authorization: `Bearer ${API_KEY}`,
      "content-type": "application/json",
    },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    /* Money endpoints are never cached, and Next caches fetch by default in
       some rendering contexts. */
    cache: "no-store",
  });

  const text = await res.text();
  if (!res.ok) throw new DodoError(res.status, text);

  /* Some endpoints (a successful change-plan, for one) answer 200 with an
     empty body, which JSON.parse would choke on. */
  return (text ? JSON.parse(text) : {}) as T;
}

/* ---------------------------------------------------------------------- */
/* Types — only the fields this app actually reads                         */
/* ---------------------------------------------------------------------- */

export type DodoCustomer = {
  customer_id: string;
  email: string;
  name: string;
};

export type DodoSubscription = {
  subscription_id: string;
  status: SubscriptionStatus;
  product_id: string;
  quantity: number;
  recurring_pre_tax_amount: number;
  currency: string;
  created_at: string;
  next_billing_date: string | null;
  previous_billing_date: string | null;
  cancel_at_next_billing_date: boolean | null;
  cancelled_at: string | null;
  customer: { customer_id: string; email: string; name: string };
  metadata: Record<string, string | number | boolean> | null;
};

export type CheckoutSession = {
  session_id: string;
  checkout_url: string | null;
};

/* ---------------------------------------------------------------------- */
/* Calls                                                                   */
/* ---------------------------------------------------------------------- */

/** POST /customers — one Dodo customer per PageWisr account, made once. */
export const createCustomer = (input: {
  email: string;
  name: string;
  metadata?: Record<string, string>;
}) => call<DodoCustomer>("/customers", { method: "POST", body: input });

/**
 * POST /checkouts — the hosted page the visitor pays on.
 *
 * The customer is attached by id rather than by email so the subscription
 * that comes back can be matched to an account without trusting anything the
 * browser sent. `metadata.userId` is a second, independent way to do the same
 * match, in case a webhook arrives before the customer id is stored.
 */
export const createCheckoutSession = (input: {
  productId: string;
  customerId: string;
  userId: string;
  plan: PlanKey;
  returnUrl: string;
}) =>
  call<CheckoutSession>("/checkouts", {
    method: "POST",
    body: {
      product_cart: [{ product_id: input.productId, quantity: 1 }],
      customer: { customer_id: input.customerId },
      return_url: input.returnUrl,
      metadata: { userId: input.userId, plan: input.plan },
    },
  });

/** GET /subscriptions/{id} — the authoritative state, never the webhook body. */
export const getSubscription = (subscriptionId: string) =>
  call<DodoSubscription>(`/subscriptions/${encodeURIComponent(subscriptionId)}`);

/**
 * GET /subscriptions?customer_id=… — everything this customer has ever bought.
 *
 * The recovery path. A webhook is a message that can be lost: the endpoint can
 * be misconfigured, the signing secret can be the test one while the payment
 * was live, the database can be unreachable for the thirty seconds the retries
 * span. When that happens somebody has paid real money and this app has no
 * record of it, and until there was a way to ask, the only way out was to edit
 * the database by hand.
 *
 * The list endpoints are paginated and the field the array arrives in is not
 * worth betting a paying customer on, so read it loosely: `items`, `data`, or
 * a bare array all mean the same thing here.
 */
export async function listSubscriptionsFor(
  customerId: string,
): Promise<DodoSubscription[]> {
  const body = await call<unknown>(
    `/subscriptions?customer_id=${encodeURIComponent(customerId)}&page_size=20`,
  );

  const rows = Array.isArray(body)
    ? body
    : ((body as { items?: unknown[]; data?: unknown[] })?.items ??
      (body as { data?: unknown[] })?.data ??
      []);

  return (rows as DodoSubscription[]).filter(
    (row) => row && typeof row.subscription_id === "string",
  );
}

/**
 * POST /subscriptions/{id}/change-plan — monthly ⇄ yearly.
 *
 * An upgrade takes effect immediately and bills the difference; a downgrade
 * waits for the next billing date, so nobody pays twice for a period they
 * have already paid for and nobody loses time they have bought.
 */
export const changeSubscriptionPlan = (
  subscriptionId: string,
  input: {
    productId: string;
    prorationBillingMode:
      | "prorated_immediately"
      | "full_immediately"
      | "difference_immediately"
      | "do_not_bill";
    effectiveAt: "immediately" | "next_billing_date";
  },
) =>
  call<unknown>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}/change-plan`,
    {
      method: "POST",
      body: {
        product_id: input.productId,
        quantity: 1,
        proration_billing_mode: input.prorationBillingMode,
        effective_at: input.effectiveAt,
      },
    },
  );

/** PATCH /subscriptions/{id} — cancellation, and undoing one. */
export const patchSubscription = (
  subscriptionId: string,
  body: Record<string, unknown>,
) =>
  call<DodoSubscription>(`/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: "PATCH",
    body,
  });

/**
 * POST /customers/{id}/customer-portal/session — Dodo's own billing portal.
 *
 * Cancelling and switching plans are handled in our dashboard, so this is
 * for the things we deliberately do not rebuild: invoices, receipts and the
 * card on file.
 */
export const createPortalSession = (customerId: string, returnUrl: string) =>
  call<{ link: string }>(
    `/customers/${encodeURIComponent(customerId)}/customer-portal/session` +
      `?send_email=false&return_url=${encodeURIComponent(returnUrl)}`,
    { method: "POST" },
  );
