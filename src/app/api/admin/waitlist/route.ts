import { NextResponse } from "next/server";
import { writeWaitlistEnabled } from "@/lib/db/waitlist";
import { forgetWaitlistCache, isOwner } from "@/lib/waitlist/gate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The switch itself.
 *
 * Owner only, checked here on the server rather than by the admin page that
 * calls it — a page deciding who may press a button protects the button, not
 * the thing behind it, and this route is reachable without ever loading that
 * page.
 */
export async function POST(request: Request) {
  if (!(await isOwner())) {
    /* 404 rather than 403: there is no reason to confirm to a stranger that
       this endpoint is here at all. */
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  let body: { enabled?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.enabled !== "boolean") {
    return NextResponse.json(
      { error: "`enabled` must be true or false." },
      { status: 400 },
    );
  }

  try {
    await writeWaitlistEnabled(body.enabled);
    /* The read side caches for ten seconds. Dropping it here is what makes the
       switch feel instant to the person who just pressed it. */
    forgetWaitlistCache();
    return NextResponse.json({ ok: true, enabled: body.enabled });
  } catch (error) {
    console.error("[waitlist] could not flip the switch", error);
    return NextResponse.json(
      { error: "Could not save that. Try again." },
      { status: 503 },
    );
  }
}
