import "server-only";
import { MongoClient, type Db } from "mongodb";

/**
 * One MongoClient for the whole process.
 *
 * Next reloads modules constantly in development, and a new pool on every
 * reload exhausts the Atlas connection limit within minutes, so the client is
 * parked on globalThis there. In production the module is evaluated once and
 * the global is not used.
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

const connect = () =>
  new MongoClient(uri, {
    /* A scan document carries a full evaluation, so give writes room. */
    maxPoolSize: 10,
    retryWrites: true,
  }).connect();

export const clientPromise: Promise<MongoClient> =
  process.env.NODE_ENV === "development"
    ? (globalThis._pagewisrMongo ??= connect())
    : connect();

export async function db(): Promise<Db> {
  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB || "pagewisr");
}
