import "server-only";
import crypto from "node:crypto";

/**
 * Standard Webhooks verification, which is the scheme Dodo Payments uses.
 *
 * Implemented here rather than pulled in as a dependency: the whole algorithm
 * is an HMAC over three strings joined by dots, and a payment webhook is
 * exactly the place where you want to be able to read every line of the check
 * that decides whether a request is genuine.
 *
 *   signed content = `${webhook-id}.${webhook-timestamp}.${raw body}`
 *   signature      = base64( HMAC-SHA256( signed content, secret ) )
 *
 * The `webhook-signature` header holds a space-separated list of versioned
 * signatures (`v1,<base64>`), because a secret being rotated means two are
 * valid at once.
 */

/** Five minutes either way, the Standard Webhooks default. */
const TOLERANCE_SECONDS = 5 * 60;

export type WebhookHeaders = {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
};

export const readWebhookHeaders = (h: Headers): WebhookHeaders => ({
  id: h.get("webhook-id"),
  timestamp: h.get("webhook-timestamp"),
  signature: h.get("webhook-signature"),
});

/**
 * The dashboard hands out the secret as `whsec_<base64>`; the bytes that sign
 * the payload are the decoded base64, not the printed string.
 */
function secretBytes(secret: string): Buffer {
  const raw = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const decoded = Buffer.from(raw, "base64");
  /* A secret that is not valid base64 decodes to something short and wrong,
     so fall back to the literal bytes rather than silently failing every
     signature check. */
  return decoded.length ? decoded : Buffer.from(raw, "utf8");
}

const equal = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  /* timingSafeEqual throws on a length mismatch, which is itself a leak-free
     answer: different lengths cannot be equal. */
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "unconfigured" | "headers" | "timestamp" | "signature" };

export function verifyWebhook(
  body: string,
  headers: WebhookHeaders,
  secret = process.env.DODO_PAYMENTS_WEBHOOK_KEY,
): VerifyResult {
  /* No secret means no way to tell a real event from a forged one, so every
     request is rejected. Never "allow when unconfigured". */
  if (!secret) return { ok: false, reason: "unconfigured" };

  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return { ok: false, reason: "headers" };

  const sent = Number(timestamp);
  if (!Number.isFinite(sent)) return { ok: false, reason: "timestamp" };
  const drift = Math.abs(Date.now() / 1000 - sent);
  /* Stops a captured request being replayed days later. */
  if (drift > TOLERANCE_SECONDS) return { ok: false, reason: "timestamp" };

  const expected = crypto
    .createHmac("sha256", secretBytes(secret))
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");

  /* "v1,<sig> v1,<sig>" — any one of them matching is enough. */
  const passes = signature
    .split(" ")
    .map((part) => part.split(",", 2))
    .filter(([version]) => version === "v1")
    .some(([, sig]) => sig && equal(sig, expected));

  return passes ? { ok: true } : { ok: false, reason: "signature" };
}

/* ---------------------------------------------------------------------- */
/* The envelope                                                            */
/* ---------------------------------------------------------------------- */

export type DodoEvent = {
  business_id: string;
  type: string;
  timestamp: string;
  data: {
    payload_type?: string;
    subscription_id?: string;
    /* Payment events carry the subscription they belong to. */
    subscription?: { subscription_id?: string } | null;
    customer?: { customer_id?: string } | null;
    metadata?: Record<string, string | number | boolean> | null;
    [key: string]: unknown;
  };
};

export function parseEvent(body: string): DodoEvent | null {
  try {
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.type !== "string" || typeof parsed.data !== "object") {
      return null;
    }
    return parsed as DodoEvent;
  } catch {
    return null;
  }
}

/** The subscription an event is about, wherever it happens to be carried. */
export function subscriptionIdOf(event: DodoEvent): string | null {
  const { data } = event;
  if (typeof data.subscription_id === "string") return data.subscription_id;
  if (typeof data.subscription?.subscription_id === "string") {
    return data.subscription.subscription_id;
  }
  return null;
}
