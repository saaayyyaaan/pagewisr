import "server-only";
import { db } from "@/lib/db/mongo";
import type { CategoryScores } from "@/lib/engine/types";

/**
 * The public ranking.
 *
 * One document per site rather than per scan: a leaderboard with the same
 * host at four different scores is noise, so a site holds one row and each
 * new public scan updates it. The row keeps where it started, which is what
 * makes "most improved" a fact rather than a claim.
 *
 * Nothing lands here without the owner asking for it — see the consent
 * checkbox on the analyze form and `listed` on the scan.
 *
 * WHAT THIS COLLECTION IS ALLOWED TO HOLD: the numbers, and enough to say
 * whose numbers they are. No verdict, no summary, no findings, no
 * recommendations. Being listed publishes a score, not a review — the review
 * is a separate decision the owner makes separately, and it lives on the scan
 * behind `shared`. The rule is enforced by the shape of this document rather
 * than by a filter somewhere downstream, because a filter is a thing someone
 * can forget to apply and a missing field is not.
 */

export type CommunityDoc = {
  /** The host, which is also the identity of a listing. */
  _id: string;
  url: string;
  name: string;
  category: string;
  favicon: string | null;
  /** The account that listed it. Only they can change or remove the entry. */
  userId: string;

  overallScore: number;
  scores: CategoryScores;

  /**
   * The scan these numbers came from, and its capture.
   *
   * The id is here so the scorecard can offer the full report when — and only
   * when — the owner has separately made that report public. `reportShared`
   * is that answer, mirrored here so the ranking never has to open a scan to
   * know whether it may link to one.
   */
  scanId: string;
  shotKey: string | null;
  reportShared: boolean;

  at: Date;
  firstAt: Date;
  firstScore: number;
  runs: number;
};

/** What the browser gets. Dates cross JSON as strings. */
export type CommunityEntry = Omit<
  CommunityDoc,
  "_id" | "at" | "firstAt" | "userId"
> & {
  host: string;
  at: string;
  firstAt: string;
  /** Points since the first public run, which is the whole point of a rescan. */
  delta: number;
};

export type CommunitySort = "top" | "new" | "improved" | "recent";

const collection = async () => (await db()).collection<CommunityDoc>("community");

let indexed = false;
async function ensureIndexes() {
  if (indexed) return;
  const c = await collection();
  await Promise.all([
    c.createIndex({ overallScore: -1 }),
    c.createIndex({ firstAt: -1 }),
    c.createIndex({ at: -1 }),
    c.createIndex({ userId: 1 }),
    /* The screenshot proxy asks whether a key belongs to a listed site. */
    c.createIndex({ shotKey: 1 }),
  ]);
  indexed = true;
}

/* The account id never leaves the server: it identifies a person, and the
   ranking is about websites.

   `summary` and `biggestProblem` are named here only because rows written
   before listing and sharing were separated still carry them. They are not on
   the type and they are not published; naming them is what keeps a spread
   from carrying them out. `publishEntry` removes them for good on the next
   scan of that site. */
const view = (d: CommunityDoc): CommunityEntry => {
  const { _id, at, firstAt, userId, summary, biggestProblem, ...rest } =
    d as CommunityDoc & { summary?: string; biggestProblem?: string };
  void userId;
  void summary;
  void biggestProblem;
  return {
    ...rest,
    host: _id,
    reportShared: d.reportShared ?? false,
    at: at.toISOString(),
    firstAt: firstAt.toISOString(),
    delta: d.overallScore - d.firstScore,
  };
};

/**
 * Lists a site, or updates the listing it already has.
 *
 * The first account to list a host owns the row. A later scan of the same
 * host by somebody else does not overwrite it — otherwise any visitor could
 * rewrite anyone's score by scanning their site, and "most improved" would be
 * whatever the last stranger measured.
 */
export async function publishEntry(input: {
  host: string;
  url: string;
  name: string;
  category: string;
  favicon: string | null;
  userId: string;
  overallScore: number;
  scores: CategoryScores;
  scanId: string;
  shotKey: string | null;
  /** Whether the owner also made the full report public. Usually false. */
  reportShared: boolean;
  at: Date;
}): Promise<"listed" | "updated" | "owned-by-someone-else"> {
  await ensureIndexes();
  const c = await collection();

  const existing = await c.findOne({ _id: input.host });
  if (existing && existing.userId !== input.userId) {
    return "owned-by-someone-else";
  }

  const { host, at, ...rest } = input;

  await c.updateOne(
    { _id: host },
    {
      $set: { ...rest, at },
      $setOnInsert: { firstAt: at, firstScore: input.overallScore },
      $inc: { runs: 1 },
      /* Rows written before listing and sharing were separated carried a line
         of the report with them. They are no longer written and no longer
         read; this clears them off whatever is left. */
      $unset: { summary: "", biggestProblem: "" },
    },
    { upsert: true },
  );

  return existing ? "updated" : "listed";
}

/** Removes a listing. Only its owner can, and the report stays untouched. */
export async function unpublishEntry(host: string, userId: string) {
  const c = await collection();
  const res = await c.deleteOne({ _id: host, userId });
  return res.deletedCount === 1;
}

/**
 * Mirrors the report's own public/private switch onto the listing.
 *
 * A listing shows scores whatever happens. This is only about whether the
 * scorecard is allowed to offer a way through to the written report, so
 * turning the report private takes the link away without touching the entry.
 */
export async function setEntryReportShared(
  host: string,
  userId: string,
  scanId: string,
  reportShared: boolean,
) {
  const c = await collection();
  await c.updateOne(
    /* Only for the run the listing actually points at: turning an older,
       unlisted report public says nothing about this row. */
    { _id: host, userId, scanId },
    { $set: { reportShared } },
  );
}

/** Whether a capture belongs to a site somebody chose to list. */
export async function isListedShotKey(key: string) {
  const c = await collection();
  const doc = await c.findOne({ shotKey: key }, { projection: { _id: 1 } });
  return Boolean(doc);
}

export async function getEntry(host: string) {
  const c = await collection();
  const doc = await c.findOne({ _id: host });
  return doc ? view(doc) : null;
}

/** Which of this account's sites are listed, so the UI can say so. */
export async function listedHosts(userId: string) {
  const c = await collection();
  const docs = await c.find({ userId }, { projection: { _id: 1 } }).toArray();
  return docs.map((d) => d._id);
}

const SORTS: Record<CommunitySort, Record<string, 1 | -1>> = {
  top: { overallScore: -1, at: -1 },
  new: { firstAt: -1 },
  improved: { at: -1 },
  recent: { at: -1 },
};

/**
 * The ranking.
 *
 * "Most improved" is sorted in memory because the gain is the difference
 * between two stored fields; at community scale that is a few hundred rows,
 * and a `$expr` sort would cost an index Mongo cannot use anyway.
 */
export async function listEntries({
  sort = "top",
  q = "",
  limit = 200,
}: {
  sort?: CommunitySort;
  q?: string;
  limit?: number;
} = {}): Promise<CommunityEntry[]> {
  await ensureIndexes();
  const c = await collection();

  const term = q.trim();
  const filter = term
    ? {
        $or: [
          { _id: { $regex: escapeRegex(term), $options: "i" } },
          { name: { $regex: escapeRegex(term), $options: "i" } },
          { category: { $regex: escapeRegex(term), $options: "i" } },
        ],
      }
    : {};

  const docs = await c
    .find(filter)
    .sort(SORTS[sort])
    .limit(Math.min(limit, 500))
    .toArray();

  const entries = docs.map(view);
  if (sort === "improved") entries.sort((a, b) => b.delta - a.delta);
  return entries;
}

export async function communityCount() {
  const c = await collection();
  return c.countDocuments();
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
