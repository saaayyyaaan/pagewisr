import { NextResponse } from "next/server";
import { joinWaitlist, normalizeEmail } from "@/lib/db/waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Joining the waitlist.
 *
 * Open on purpose — this is the one thing a held-back visitor is allowed to do,
 * so gating it on the waitlist being up would be circular. It stays live when
 * the waitlist is down too: the form is gone from the page by then, and a route
 * that quietly starts refusing is worse than one that keeps working.
 *
 * It answers the same way whether the address was new or already on the list.
 * The alternative leaks membership — anyone could type an address and learn
 * from the response whether that person had signed up.
 */

/**
 * A small brake, per address block, in memory.
 *
 * Not a security control and not pretending to be one: it survives neither a
 * restart nor a second instance. It exists so one person with a loop cannot
 * put ten thousand rows in the collection before anybody notices, which is the
 * realistic failure here.
 */
const RATE = new Map<string, { n: number; until: number }>();
const WINDOW = 60_000;
const LIMIT = 5;

function throttled(key: string): boolean {
  const now = Date.now();
  const hit = RATE.get(key);

  if (!hit || now > hit.until) {
    RATE.set(key, { n: 1, until: now + WINDOW });
    /* The map is the only thing that grows here, so it is swept whenever it
       gets large rather than left to leak for the life of the process. */
    if (RATE.size > 5000) {
      for (const [k, v] of RATE) if (now > v.until) RATE.delete(k);
    }
    return false;
  }

  hit.n += 1;
  return hit.n > LIMIT;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (throttled(ip)) {
    return NextResponse.json(
      { error: "That is a lot of addresses. Try again in a minute." },
      { status: 429 },
    );
  }

  let body: { email?: unknown; source?: unknown; path?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return NextResponse.json(
      { error: "That does not look like an email address." },
      { status: 400 },
    );
  }

  const source =
    typeof body.source === "string" && body.source ? body.source : "unknown";
  const path = typeof body.path === "string" ? body.path : null;

  try {
    const { already } = await joinWaitlist(email, source, path);
    return NextResponse.json({ ok: true, already });
  } catch (error) {
    console.error("[waitlist] could not save a signup", error);
    return NextResponse.json(
      { error: "We could not save that just now. Try again in a moment." },
      { status: 503 },
    );
  }
}
