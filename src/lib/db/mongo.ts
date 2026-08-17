import "server-only";
import { MongoClient, type Db } from "mongodb";

/**
 * One MongoClient for the whole process — and a way back if it ever fails.
 *
 * Next reloads modules constantly in development, and a new pool on every
 * reload exhausts the Atlas connection limit within minutes, so the handle is
 * parked on globalThis there. In production the module is evaluated once and
 * the global is not used.
 *
 * The important part is what happens when the first dial fails. A promise
 * settles once and keeps its answer, so a handle created at module scope and
 * stored forever hands the *same rejection* to every request that follows it.
 * One bad moment at startup — Atlas asleep, no network, a password with an
 * unescaped character in the connection string — and the process is broken
 * until it is restarted, even after the cause is fixed, because nothing ever
 * dials again. In development that also survives Fast Refresh: the module
 * reloads, reads the poisoned handle back off globalThis, and carries on
 * failing.
 *
 * So a failed attempt is thrown away as soon as it rejects, and the next
 * caller starts a fresh one. A successful attempt is still shared by
 * everybody, which is the whole point of caching it.
 */

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error(
    "MONGODB_URI is missing. Add it to .env.local — see .env.example.",
  );
}

declare global {
  var _pagewisrMongo: Promise<MongoClient> | undefined;
}

/** The handle in production, where globalThis is not used. */
let live: Promise<MongoClient> | undefined;

const forget = (attempt: Promise<MongoClient>) => {
  if (globalThis._pagewisrMongo === attempt) globalThis._pagewisrMongo = undefined;
  if (live === attempt) live = undefined;
};

/* Sweep up after a previous version of this module.

   A handle left on globalThis by an earlier reload can already be a rejection
   — that is exactly the state this file is written to get out of — and the
   code that put it there had no way to clean up after itself. Watching it
   here means the poisoned handle clears on the next tick and the dev server
   recovers on its own, instead of needing to be killed and restarted. */
const stale = globalThis._pagewisrMongo;
if (stale) stale.catch(() => forget(stale));

function connect(): Promise<MongoClient> {
  const attempt = new MongoClient(uri!, {
    /* A scan document carries a full evaluation, so give writes room. */
    maxPoolSize: 10,
    retryWrites: true,
    /* Fail in ten seconds rather than the default thirty. Every caller is
       inside a request, and a route that hangs for half a minute before
       returning a 500 is worse than one that returns it quickly. */
    serverSelectionTimeoutMS: 10_000,
  }).connect();

  attempt.catch((error) => {
    /* Logged here and nowhere else: the routes only ever see "could not read
       your scans", and the reason a connection failed belongs in the server
       output where it can be acted on. */
    console.error("[mongo] connection failed — will retry on the next call", error);
    forget(attempt);
  });

  return attempt;
}

/**
 * The live handle, dialling if there is not one.
 *
 * A function rather than a value so callers pick up a reconnection. Anything
 * that holds the promise itself holds it forever, which is the bug above.
 */
export function mongo(): Promise<MongoClient> {
  return process.env.NODE_ENV === "development"
    ? (globalThis._pagewisrMongo ??= connect())
    : (live ??= connect());
}

export async function db(): Promise<Db> {
  const client = await mongo();
  return client.db(process.env.MONGODB_DB || "pagewisr");
}
