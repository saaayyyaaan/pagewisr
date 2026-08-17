import "server-only";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db/mongo";
import type {
  CategoryScores,
  Evaluation,
  HealthScores,
  PageEvidence,
} from "@/lib/engine/types";

/**
 * One stored analysis.
 *
 * The evaluation and the evidence are kept whole so a report can be rebuilt
 * exactly as it was. The screenshots are the exception: they are lifted out
 * into R2 and replaced by keys, because a full-page capture is several
 * megabytes and Mongo documents cap at 16MB.
 */
export type ScanDoc = {
  _id?: ObjectId;
  userId: string;
  host: string;
  url: string;
  at: Date;

  /* Denormalised for lists and charts, so a dashboard never loads a payload. */
  overallScore: number;
  scores: CategoryScores;
  health: HealthScores | null;
  name: string;
  category: string;
  biggestProblem: string;
  summary: string;
  findings: number;
  fixes: number;

  /* R2 object keys, null when that render did not happen. */
  screenshotKey: string | null;
  mobileScreenshotKey: string | null;

  /** Absolute URL of the site's icon, resolved before the analysis ran. */
  favicon?: string | null;

  /**
   * Sharing, which the visitor chooses rather than inherits.
   *
   * `shared` opens the report at /r/<id> to anyone with the link. `listed`
   * additionally puts the site in the public community ranking. They are
   * separate on purpose: a link you hand to a colleague is not the same as a
   * leaderboard entry.
   */
  shared?: boolean;
  listed?: boolean;
  sharedAt?: Date | null;

  evaluation: Evaluation;
  evidence: PageEvidence;
};

/** What a list endpoint returns: everything except the heavy payload. */
export type ScanSummary = Omit<ScanDoc, "_id" | "evaluation" | "evidence"> & {
  id: string;
};

const collection = async () => (await db()).collection<ScanDoc>("scans");

let indexed = false;
async function ensureIndexes() {
  if (indexed) return;
  const c = await collection();
  await Promise.all([
    c.createIndex({ userId: 1, at: -1 }),
    c.createIndex({ userId: 1, host: 1, at: -1 }),
    /* Public reads: one lookup by id, and the screenshot proxy's check that a
       key belongs to a report someone chose to share. */
    c.createIndex({ shared: 1 }),
    c.createIndex({ screenshotKey: 1 }),
    c.createIndex({ mobileScreenshotKey: 1 }),
  ]);
  indexed = true;
}

export const hostOf = (url: string) => {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname
      .replace(/^www\./, "")
      .toLowerCase();
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase();
  }
};

const summarise = (d: ScanDoc): ScanSummary => {
  const { _id, evaluation, evidence, ...rest } = d;
  void evaluation;
  void evidence;
  return { ...rest, id: String(_id) };
};

export async function insertScan(doc: Omit<ScanDoc, "_id">): Promise<string> {
  await ensureIndexes();
  const c = await collection();

  /**
   * One analysis, one scan. A retried request or a double-submitted result
   * would otherwise show as two runs and invent an improvement of zero
   * between them.
   */
  const recent = await c.findOne({
    userId: doc.userId,
    host: doc.host,
    overallScore: doc.overallScore,
    at: { $gt: new Date(Date.now() - 60_000) },
  });

  if (recent?._id) {
    await c.replaceOne({ _id: recent._id }, doc);
    return String(recent._id);
  }

  const res = await c.insertOne(doc as ScanDoc);
  return String(res.insertedId);
}

export async function listScans(userId: string, limit = 100) {
  await ensureIndexes();
  const c = await collection();
  const docs = await c
    .find({ userId }, { projection: { evaluation: 0, evidence: 0 } })
    .sort({ at: -1 })
    .limit(limit)
    .toArray();
  return docs.map(summarise);
}

export async function listScansForHost(userId: string, host: string) {
  await ensureIndexes();
  const c = await collection();
  const docs = await c
    .find({ userId, host }, { projection: { evaluation: 0, evidence: 0 } })
    .sort({ at: 1 })
    .toArray();
  return docs.map(summarise);
}

/** The full document, including the payload needed to render the report. */
export async function getScan(userId: string, id: string) {
  if (!ObjectId.isValid(id)) return null;
  const c = await collection();
  const doc = await c.findOne({ _id: new ObjectId(id), userId });
  if (!doc) return null;
  return { ...doc, id: String(doc._id), _id: undefined };
}

/* ---------------------------------------------------------------------- */
/* Sharing                                                                 */
/* ---------------------------------------------------------------------- */

/**
 * A shared report, read without a session.
 *
 * The id is the only credential, and it is only a credential because the
 * owner turned sharing on — an id alone opens nothing until then.
 */
export async function getSharedScan(id: string) {
  if (!ObjectId.isValid(id)) return null;
  const c = await collection();
  const doc = await c.findOne({ _id: new ObjectId(id), shared: true });
  if (!doc) return null;
  return { ...doc, id: String(doc._id), _id: undefined };
}

/** Turns the link on or off, and says what the report now is. */
export async function setScanShared(
  userId: string,
  id: string,
  shared: boolean,
) {
  if (!ObjectId.isValid(id)) return null;
  const c = await collection();

  const res = await c.findOneAndUpdate(
    { _id: new ObjectId(id), userId },
    {
      $set: {
        shared,
        sharedAt: shared ? new Date() : null,
        /* A report that is not shared cannot be listed either: the community
           entry links straight to it. */
        ...(shared ? {} : { listed: false }),
      },
    },
    { returnDocument: "after", projection: { evaluation: 0, evidence: 0 } },
  );
  return res ? summarise(res as ScanDoc) : null;
}

/** Marks the run that a community entry points at. */
export async function setScanListed(
  userId: string,
  id: string,
  listed: boolean,
) {
  if (!ObjectId.isValid(id)) return null;
  const c = await collection();

  const res = await c.findOneAndUpdate(
    { _id: new ObjectId(id), userId },
    /* Listing implies a public report — the ranking links to it. */
    { $set: listed ? { listed: true, shared: true, sharedAt: new Date() } : { listed: false } },
    { returnDocument: "after", projection: { evaluation: 0, evidence: 0 } },
  );
  return res ? summarise(res as ScanDoc) : null;
}

/** Whether a screenshot key belongs to a report that is public. */
export async function isPublicShotKey(key: string) {
  const c = await collection();
  const doc = await c.findOne(
    {
      shared: true,
      $or: [{ screenshotKey: key }, { mobileScreenshotKey: key }],
    },
    { projection: { _id: 1 } },
  );
  return Boolean(doc);
}

export async function deleteScan(userId: string, id: string) {
  if (!ObjectId.isValid(id)) return false;
  const c = await collection();
  const res = await c.deleteOne({ _id: new ObjectId(id), userId });
  return res.deletedCount === 1;
}

/** One entry per site, with its first and latest run, for the dashboard. */
export type SiteGroup = {
  host: string;
  latest: ScanSummary;
  first: ScanSummary;
  count: number;
  delta: number;
};

export async function listSites(userId: string): Promise<SiteGroup[]> {
  const scans = await listScans(userId, 500);
  const byHost = new Map<string, ScanSummary[]>();
  for (const s of scans) {
    byHost.set(s.host, [...(byHost.get(s.host) ?? []), s]);
  }

  return [...byHost.entries()]
    .map(([host, list]) => {
      const ordered = list.sort((a, b) => +new Date(a.at) - +new Date(b.at));
      const first = ordered[0];
      const latest = ordered[ordered.length - 1];
      return {
        host,
        first,
        latest,
        count: ordered.length,
        delta: latest.overallScore - first.overallScore,
      };
    })
    .sort((a, b) => +new Date(b.latest.at) - +new Date(a.latest.at));
}
