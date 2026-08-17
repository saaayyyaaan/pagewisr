import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Nav } from "@/components/layout/nav";
import { Account } from "@/components/layout/account";
import { Footer } from "@/components/layout/footer";
import { DashboardOverview } from "@/components/dashboard/overview";

export const metadata: Metadata = {
  title: "Dashboard — PageWisr",
  description:
    "Every page you have analyzed, what each one scored, and how much it has improved.",
};

/* Depends on the session, so it is never prerendered. */
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  /* The dashboard is entirely about your own scans, so there is nothing to
     show a signed-out visitor. */
  if (!(await auth())?.user) redirect("/signin?next=/dashboard");

  return (
    <>
      <Nav account={<Account />} />
      <main className="min-h-screen bg-offwhite">
        <DashboardOverview />
      </main>
      <Footer />
    </>
  );
}
