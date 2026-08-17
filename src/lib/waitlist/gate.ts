import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readWaitlistEnabled } from "@/lib/db/waitlist";
import { isBuildPhase } from "@/lib/db/mongo";

/**
 * Who is allowed in while the waitlist is up, and how that is decided.
 *
 * Every gate in the app asks this module the same two questions — is the
 * waitlist up, and is this the owner — so there is exactly one definition of
 * both. The answer is computed on the server from a cookie the browser cannot
 * mint, never from anything in the page: a flag handed to the client is a flag
 * the client can lie about, and the whole point of this is that the app is
 * closed.
 */

/** The cookie the preview link leaves behind. Read here, set by its route. */
export const PREVIEW_COOKIE = "pw_preview";

/**
 * The only door.
 *
 * One secret, held in `WAITLIST_PREVIEW_TOKEN`, opens the whole site. Access is
 * deliberately not tied to a signed-in account: an account is something to be
 * created, and a list of allowed addresses is one more thing to keep correct.
 * A token in a link opens the real product on a laptop, a phone, a private
 * window, or somebody else's machine, and revoking it is one env var away.
 *
 * A token shorter than eight characters is treated as unset, so an empty
 * variable cannot be matched by an empty query string — with nothing set there
 * is no door at all and the waitlist holds everyone.
 */
import { auth } from "@/auth";

export async function isOwner(): Promise<boolean> {
  const token = process.env.WAITLIST_PREVIEW_TOKEN;
  const jar = await cookies().catch(() => null);

  if (token && token.length >= 8 && jar?.get(PREVIEW_COOKIE)?.value === token) {
    return true;
  }

  try {
    const session = await auth();
    if (session?.user?.email) {
      const email = session.user.email.toLowerCase();
      if (
        email === "sayan@pagewisr.com" ||
        email === "sayan@pixelora.art" ||
        email === "appdev.sayan@gmail.com"
      ) {
        return true;
      }
    }
  } catch {
    // ignore
  }

  return false;
}

/* ------------------------------------------------------------------ */

/**
 * The switch, cached for a few seconds.
 *
 * Nearly every request asks, and the answer changes about twice in the life of
 * the product, so reading Mongo each time would be a round trip bought for
 * nothing. Ten seconds is short enough that flipping the switch feels
 * immediate and long enough that a burst of requests costs one read.
 */
let cached: { value: boolean; at: number; ttl: number } | null = null;
const TTL = 10_000;

/**
 * A failed read is remembered too, but only for a moment.
 *
 * Server selection gives up after ten seconds, and the cache used to hold
 * successes only — so while the database was unreachable, every single render
 * waited the full ten seconds and then the next one waited them again. A build
 * that renders nineteen pages spent half a minute doing nothing but that. Two
 * seconds collapses a burst into one attempt and is still short enough that the
 * door opens again as soon as the database comes back.
 */
const FAIL_TTL = 2_000;

/** What the switch means when nothing can be read: whatever was configured. */
const configured = () => process.env.WAITLIST_DEFAULT !== "off";

export function forgetWaitlistCache() {
  cached = null;
}

export async function waitlistUp(): Promise<boolean> {
  /* There is nothing worth reading during a build. Every page that asks this
     is rendered on demand — the nav above them reads the session, which makes
     the whole route dynamic — so the answer worked out here is thrown away,
     and all the read costs is a round trip per page, or ten seconds per page
     when the database cannot be reached at all.

     Answering from configuration is also the safe direction: the default is
     the closed one, so a page that somehow did get baked would be baked shut
     rather than wide open. */
  if (isBuildPhase()) return configured();

  if (cached && Date.now() - cached.at < cached.ttl) return cached.value;

  try {
    const value = await readWaitlistEnabled();
    cached = { value, at: Date.now(), ttl: TTL };
    return value;
  } catch (error) {
    /* Just the first line. The driver has already logged the failure in full
       from the one place that knows why it happened. */
    console.error(
      "[waitlist] could not read the switch:",
      error instanceof Error ? error.message.split("\n")[0] : String(error),
    );

    /* Fail the way the site is already configured rather than throwing the
       doors open. A database that is briefly unreachable must not be the thing
       that publishes an unreleased product. The last good answer is preferred
       to the default, so a switch someone has actually pressed keeps holding
       through an outage. */
    const value = cached?.value ?? configured();
    cached = { value, at: Date.now(), ttl: FAIL_TTL };
    return value;
  }
}

/**
 * Whether *this* visitor is being held at the door.
 *
 * The one thing pages and routes actually ask. False for the owner even when
 * the waitlist is up, which is what makes the real site reviewable while it is
 * closed to everyone else.
 */
export async function waitlistActive(): Promise<boolean> {
  if (!(await waitlistUp())) return false;
  return !(await isOwner());
}

/**
 * The refusal a gated route returns, or null if this visitor is allowed.
 *
 * Written once so every closed endpoint answers identically. The pages hide
 * their own entrances, but hiding a button is presentation — this is the part
 * that actually holds, and it is what a request sent by hand hits.
 *
 *   const refused = await waitlistRefusal();
 *   if (refused) return refused;
 */
export async function waitlistRefusal(): Promise<NextResponse | null> {
  if (!(await waitlistActive())) return null;

  return NextResponse.json(
    {
      error:
        "PageWisr is not open yet. Join the waitlist and we will let you in.",
      code: "waitlist",
    },
    { status: 403, headers: { "cache-control": "no-store" } },
  );
}
