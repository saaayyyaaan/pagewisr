/**
 * What a plan is, in facts rather than marketing copy.
 *
 * Safe to import from the browser: there is nothing here a visitor could not
 * read off the pricing section anyway. The product ids, the API key and the
 * entitlement itself live on the server — see `src/lib/billing/dodo.ts` and
 * `src/lib/billing/service.ts`. The sales copy lives in `src/lib/data.ts`.
 */

/** The two paid billing periods. There is no third tier and no seats. */
export type PlanKey = "monthly" | "yearly";

export const isPlanKey = (v: unknown): v is PlanKey =>
  v === "monthly" || v === "yearly";

export const PLANS = {
  monthly: {
    label: "Pro monthly",
    price: "$9.99",
    period: "/month",
    /** Minor units, as every payment API counts money. */
    amount: 999,
    note: "Billed monthly. Cancel anytime.",
  },
  yearly: {
    label: "Pro yearly",
    price: "$99.99",
    period: "/year",
    amount: 9999,
    note: "$8.33 a month, billed once a year.",
  },
} as const satisfies Record<PlanKey, unknown>;

/** Dodo's subscription lifecycle, mirrored so our types are not `string`. */
export type SubscriptionStatus =
  | "pending"
  | "active"
  | "on_hold"
  | "paused"
  | "cancelled"
  | "failed"
  | "expired";

/**
 * The only status that unlocks Pro.
 *
 * Deliberately narrow. `pending` is a checkout that has not been paid for,
 * `on_hold` is a renewal that failed, and `paused` is a subscription that is
 * not being billed — none of them is a paying customer right now. A
 * subscription cancelled for the end of the period stays `active` until that
 * date, so cancelling does not take the product away early.
 */
export const PRO_STATUSES: readonly SubscriptionStatus[] = ["active"];

export const isPro = (status: SubscriptionStatus | null | undefined) =>
  Boolean(status && PRO_STATUSES.includes(status));

/* ---------------------------------------------------------------------- */
/* The free plan                                                           */
/* ---------------------------------------------------------------------- */

/** One website, one scan. Both are enforced in Mongo, not in the browser. */
export const FREE_SCAN_LIMIT = 1;
export const FREE_SITE_LIMIT = 1;

/* ---------------------------------------------------------------------- */
/* What the browser is allowed to know                                     */
/* ---------------------------------------------------------------------- */

/**
 * The shape `GET /api/billing/subscription` returns.
 *
 * `pro` is computed on the server from the stored status. The client never
 * decides entitlement — it only decides what to render.
 */
export type SubscriptionView = {
  pro: boolean;
  plan: PlanKey | null;
  status: SubscriptionStatus | null;
  /** True when it is scheduled to stop at `currentPeriodEnd`. */
  cancelAtPeriodEnd: boolean;
  /** ISO strings: this crosses JSON. */
  currentPeriodEnd: string | null;
  /**
   * Pro is running on time already paid for rather than a live subscription —
   * a plan change whose payment was declined, most often. `plan` and
   * `currentPeriodEnd` describe that paid period, not the broken subscription,
   * and `status` still shows what Dodo says so the reason is visible.
   */
  paymentIssue: boolean;
  startedAt: string | null;
  /** The free allowance, so the dashboard can show what is left of it. */
  freeScansUsed: number;
  freeScansLimit: number;
  freeSite: string | null;
  /** False when the Dodo keys are not configured — dev, mostly. */
  billingReady: boolean;
};

export const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  pending: "Awaiting payment",
  active: "Active",
  on_hold: "On hold — payment failed",
  paused: "Paused",
  cancelled: "Cancelled",
  failed: "Failed",
  expired: "Expired",
};
