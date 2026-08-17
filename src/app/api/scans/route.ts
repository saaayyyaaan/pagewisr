import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { listScans, listSites } from "@/lib/db/scans";
import { waitlistRefusal } from "@/lib/waitlist/gate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Every scan for the signed-in user, plus one entry per site.
 *
 * `no-store` is written out rather than left to Next. Reading the session
 * already makes this dynamic, so the header would normally be added for us —
 * but this is one account's private history, and "normally" is not a good
 * enough reason to let a CDN in front of it decide. The community endpoint
 * next door is cacheable precisely because it has no session in it; this one
 * says so out loud so the two are never confused.
 */
export async function GET() {
  /* Closed while the waitlist is up. The page that calls this is already
     unreachable by then; this is the copy of that rule which a request sent
     by hand actually hits. */
  const refused = await waitlistRefusal();
  if (refused) return refused;

  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const [scans, sites] = await Promise.all([
      listScans(userId),
      listSites(userId),
    ]);
    return NextResponse.json(
      { scans, sites },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    console.error("[scans] list failed", error);
    return NextResponse.json(
      { error: "Could not read your scans." },
      { status: 500 },
    );
  }
}
