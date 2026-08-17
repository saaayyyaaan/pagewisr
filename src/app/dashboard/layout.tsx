import { redirect } from "next/navigation";
import { waitlistActive } from "@/lib/waitlist/gate";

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
