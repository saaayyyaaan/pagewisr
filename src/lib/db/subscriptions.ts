import "server-only";
import { db } from "@/lib/db/mongo";
import type { PlanKey, SubscriptionStatus } from "@/lib/billing/plans";

/**
 * The billing state of one account, as this app knows it.
 *
 * This collection is the only thing that decides whether someone has Pro.
 * It is written from exactly two places — a signature-verified webhook and a
 * server action that has just re-read the subscription from Dodo — and read
 * everywhere else. Nothing the browser sends ever lands in it.
 *
 * `_id` is the user id, so an account cannot end up with two billing rows
 * however many times a webhook is retried or a checkout is refreshed.
 */
export type SubscriptionDoc = {
  _id: string;
  customerId: string | null;
  subscriptionId: string | null;
  status: SubscriptionStatus | null;
  plan: PlanKey | null;
  productId: string | null;
  /** Dodo's `next_billing_date`: the end of the period already paid for. */
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  startedAt: Date | null;
  updatedAt: Date;
  /** The webhook that last wrote this row, for tracing a disputed state. */
  lastEventId: string | null;
  lastEventType: string | null;
  lastEventAt: Date | null;
};

const collection = async () =>
  (await db()).collection<SubscriptionDoc>("subscriptions");

let indexed = false;
async function ensureIndexes() {
  if (indexed) return;
  const c = await collection();
  await Promise.all([
    c.createIndex({ customerId: 1 }),
    c.createIndex({ subscriptionId: 1 }),
  ]);
  indexed = true;
}

export async function getBilling(userId: string) {
  await ensureIndexes();
  return (await collection()).findOne({ _id: userId });
}

/** The Dodo customer id for an account, created once and then reused. */
export async function setCustomerId(userId: string, customerId: string) {
  await ensureIndexes();
  const c = await collection();
  await c.updateOne(
    { _id: userId },
    {
      $set: { customerId, updatedAt: new Date() },
      $setOnInsert: {
        subscriptionId: null,
        status: null,
        plan: null,
        productId: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        startedAt: null,
        lastEventId: null,
        lastEventType: null,
        lastEventAt: null,
      },
    },
    { upsert: true },
  );
}

/** The state of a subscription, as read back from Dodo. */
export type SubscriptionSnapshot = {
  customerId: string;
  subscriptionId: string;
  status: SubscriptionStatus;
  plan: PlanKey | null;
  productId: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  startedAt: Date | null;
};

export async function applySubscription(
  userId: string,
  snapshot: SubscriptionSnapshot,
  event?: { id: string; type: string },
) {
  await ensureIndexes();
  const c = await collection();
  await c.updateOne(
    { _id: userId },
    {
      $set: {
        ...snapshot,
        updatedAt: new Date(),
        lastEventId: event?.id ?? null,
        lastEventType: event?.type ?? null,
        lastEventAt: event ? new Date() : null,
      },
    },
    { upsert: true },
  );
}

export async function findUserIdBySubscription(subscriptionId: string) {
  await ensureIndexes();
  const doc = await (await collection()).findOne(
    { subscriptionId },
    { projection: { _id: 1 } },
  );
  return doc?._id ?? null;
}

export async function findUserIdByCustomer(customerId: string) {
  await ensureIndexes();
  const doc = await (await collection()).findOne(
    { customerId },
    { projection: { _id: 1 } },
  );
  return doc?._id ?? null;
}

/* ---------------------------------------------------------------------- */
/* Webhook idempotency                                                     */
/* ---------------------------------------------------------------------- */

type EventDoc = { _id: string; type: string; at: Date };

/**
 * Records a webhook id and says whether it is new.
 *
 * Dodo retries anything that is not answered with a 2xx, up to eight times,
 * so the same event will arrive more than once. The unique `_id` makes the
 * second insert fail, which is the answer: already handled.
 */
export async function claimEvent(id: string, type: string): Promise<boolean> {
  const c = (await db()).collection<EventDoc>("billing_events");
  try {
    await c.insertOne({ _id: id, type, at: new Date() });
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false;
    throw error;
  }
}
