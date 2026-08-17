import "server-only";
import { db } from "@/lib/db/mongo";
import { FREE_SCAN_LIMIT } from "@/lib/billing/plans";

/**
 * The free allowance: one website, one scan, counted in the database.
 *
 * Counting stored scans instead would be wrong twice over — two requests
 * arriving together would both see zero, and a scan that failed halfway
 * would still burn the allowance. So a scan is *reserved* before the browser
 * is started and released again if it never produced a report.
 */
export type UsageDoc = {
  _id: string;
  scansUsed: number;
  /** The one host a free account is allowed to scan. */
  host: string | null;
  createdAt: Date;
  updatedAt: Date;
};

const collection = async () => (await db()).collection<UsageDoc>("usage");

export type Reservation =
  | { ok: true }
  | {
      ok: false;
      /** `quota`: the free scan is spent. `site`: a different website. */
      reason: "quota" | "site";
      host: string | null;
      scansUsed: number;
    };

/**
 * Claims one free scan, atomically.
 *
 * The filter is the whole safety property: it matches only a row that still
 * has an unspent scan and is either unclaimed or already pointed at this
 * host. If it does not match, the upsert tries to insert a second row with
 * the same `_id`, Mongo answers with a duplicate key error, and that error is
 * the refusal. Two simultaneous requests cannot both win.
 */
export async function reserveFreeScan(
  userId: string,
  host: string,
): Promise<Reservation> {
  const c = await collection();
  const now = new Date();

  try {
    await c.findOneAndUpdate(
      {
        _id: userId,
        scansUsed: { $lt: FREE_SCAN_LIMIT },
        $or: [{ host: null }, { host }],
      },
      {
        $inc: { scansUsed: 1 },
        $set: { updatedAt: now },
        $setOnInsert: { host, createdAt: now },
      },
      { upsert: true, returnDocument: "after" },
    );
    return { ok: true };
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;

    /* Refused. Read the row back to say which of the two limits was hit. */
    const doc = await c.findOne({ _id: userId });
    const scansUsed = doc?.scansUsed ?? FREE_SCAN_LIMIT;
    const claimed = doc?.host ?? null;
    return {
      ok: false,
      reason: claimed && claimed !== host ? "site" : "quota",
      host: claimed,
      scansUsed,
    };
  }
}

/**
 * Hands the reservation back when the scan produced nothing.
 *
 * Guarded on `scansUsed > 0` so a double release cannot mint an extra scan,
 * and the host is left in place: the free plan is still one website.
 */
export async function releaseFreeScan(userId: string) {
  const c = await collection();
  await c.updateOne(
    { _id: userId, scansUsed: { $gt: 0 } },
    { $inc: { scansUsed: -1 }, $set: { updatedAt: new Date() } },
  );
}

export async function getUsage(userId: string) {
  const doc = await (await collection()).findOne({ _id: userId });
  return { scansUsed: doc?.scansUsed ?? 0, host: doc?.host ?? null };
}
