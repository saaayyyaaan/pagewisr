import "server-only";
import { db } from "@/lib/db/mongo";

/**
 * The waitlist: who asked to be told, and whether the door is shut.
 *
 * Two things live here because they are the same feature. The signup list is
 * the point of closing the door, and the switch is what closes it, so keeping
 * them apart would only mean two files that must be read together.
 *
 * The email *is* the `_id`, lowercased and trimmed. That is the whole
 * deduplication strategy: a second signup from the same address is a duplicate
 * key error rather than a second row, which is a property of the collection
 * instead of a check somebody has to remember to write. It also means the
 * database physically cannot hold the same person twice.
 */

export type WaitlistDoc = {
  /** The email, normalized. Also the identity of a signup. */
  _id: string;
  /** As typed, for when it comes time to actually write to these people. */
  email: string;
  /** Which button they pressed — hero, closing CTA, nav, a dialog. */
  source: string;
  /** The page they were on, so the copy that converts can be told apart. */
  path: string | null;
  at: Date;
};

export type WaitlistEntry = {
  email: string;
  source: string;
  path: string | null;
  at: string;
};

const collection = async () =>
  (await db()).collection<WaitlistDoc>("waitlist");

let indexed = false;
async function ensureIndexes() {
  if (indexed) return;
  const c = await collection();
  /* Newest first is the only order this list is ever read in. */
  await c.createIndex({ at: -1 });
  indexed = true;
}

/**
 * The one accepted shape of an email address here.
 *
 * Deliberately loose. This is a waitlist, not an auth system — the address is
 * never trusted with anything, and the cost of turning away a real person with
 * an unusual address is much higher than the cost of storing one that bounces.
 * It rejects the obviously-not-an-email and nothing else.
 */
const SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  if (email.length < 6 || email.length > 254) return null;
  return SHAPE.test(email) ? email : null;
}

/**
 * Adds somebody, or recognises that they are already on it.
 *
 * `already` is not an error. Someone who signs up twice has done nothing
 * wrong, and telling them "that address is taken" on a waitlist is a strange
 * thing to say — the caller uses it to say "you are already on the list"
 * instead of pretending the second press did something.
 */
export async function joinWaitlist(
  email: string,
  source: string,
  path: string | null,
): Promise<{ already: boolean }> {
  await ensureIndexes();
  const c = await collection();

  const result = await c.updateOne(
    { _id: email },
    {
      $setOnInsert: {
        email,
        source: source.slice(0, 40),
        path: path ? path.slice(0, 200) : null,
        at: new Date(),
      },
    },
    { upsert: true },
  );

  /* Nothing was inserted, so the row was already there. The original source
     and date are left alone: where somebody first heard of this is the
     interesting fact, not where they last clicked. */
  return { already: result.upsertedCount === 0 };
}

export async function listSignups(limit = 1000): Promise<WaitlistEntry[]> {
  await ensureIndexes();
  const c = await collection();
  const docs = await c
    .find({}, { sort: { at: -1 }, limit: Math.min(limit, 5000) })
    .toArray();

  return docs.map((d) => ({
    email: d.email,
    source: d.source,
    path: d.path,
    at: d.at.toISOString(),
  }));
}

export async function countSignups(): Promise<number> {
  return (await collection()).countDocuments();
}

/* ------------------------------------------------------------------ */
/* The switch                                                          */
/* ------------------------------------------------------------------ */

type SettingDoc = { _id: string; enabled: boolean; updatedAt: Date };

const settings = async () =>
  (await db()).collection<SettingDoc>("settings");

/**
 * Whether the waitlist is up, read from the database rather than the
 * environment.
 *
 * An environment variable would mean a redeploy to open or close the door,
 * which is not "whenever I want" — it is "whenever the build finishes". A row
 * flips the moment the switch is pressed. `WAITLIST_DEFAULT` still decides
 * what an untouched database means, so a fresh deployment is not accidentally
 * wide open before anyone has visited the admin page.
 */
export async function readWaitlistEnabled(): Promise<boolean> {
  const doc = await (await settings()).findOne({ _id: "waitlist" });
  if (doc) return doc.enabled;
  return process.env.WAITLIST_DEFAULT !== "off";
}

export async function writeWaitlistEnabled(enabled: boolean): Promise<void> {
  await (
    await settings()
  ).updateOne(
    { _id: "waitlist" },
    { $set: { enabled, updatedAt: new Date() } },
    { upsert: true },
  );
}
