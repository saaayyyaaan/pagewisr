import { auth } from "@/auth";
import { Nav } from "@/components/layout/nav";
import { Account } from "@/components/layout/account";
import { waitlistActive } from "@/lib/waitlist/gate";

/**
 * The nav, with the session already resolved.
 *
 * The bar itself is a client component — it lifts on scroll and owns the
 * mobile menu — so it cannot read a session. This is the server half: one
 * `auth()` per page, and the two things that depend on it (which links to
 * show, and whether the pill ends in an avatar or a Sign in button) are
 * decided here rather than in seventeen page files.
 *
 * Behind the waitlist there is no account control at all. Not a disabled one
 * and not a "coming soon" — signing in is meaningless when there is nothing on
 * the other side of it, and the pill's one slot is better spent on the ask.
 */
export async function SiteNav() {
  const [session, waitlist] = await Promise.all([
    auth().catch(() => null),
    waitlistActive(),
  ]);

  return (
    <Nav
      account={waitlist ? undefined : <Account />}
      signedIn={Boolean(session?.user)}
      waitlist={waitlist}
    />
  );
}
