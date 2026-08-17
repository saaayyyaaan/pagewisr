import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { waitlistActive } from "@/lib/waitlist/gate";

/**
 * Nothing under /dashboard belongs in a search index — it is one person's
 * data behind a session. Declared on the layout so it covers the routes that
 * have no metadata of their own, including a site's own history page, which
 * has a hostname in its URL and would otherwise be exactly the kind of page a
 * crawler tries to keep.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * The door on every dashboard route.
 *
 * A layout rather than a check repeated in four page files — and in the fifth
 * one somebody adds next month. The overview, the subscription panel, a site's
 * history and a single stored report all sit under this, so there is one place
 * to be right.
 *
 * It sends people home rather than showing them a "not available" screen: the
 * landing page is where the waitlist form is, and a dead end with an
 * explanation on it is still a dead end.
 */
export default async function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  if (await waitlistActive()) redirect("/");
  return <>{children}</>;
}
