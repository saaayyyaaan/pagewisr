import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { SubscriptionManager } from "@/components/dashboard/subscription";

export const metadata: Metadata = {
  title: "Subscription — PageWisr",
  description: "Your plan, your next payment, and everything you can change about both.",
};

/* Depends on the session, so it is never prerendered. */
export const dynamic = "force-dynamic";

export default async function SubscriptionPage() {
  if (!(await auth())?.user) redirect("/signin?next=/dashboard/subscription");

  return (
    <>
      <SiteNav />
      <main className="min-h-screen bg-offwhite">
        <SubscriptionManager />
      </main>
      <Footer />
    </>
  );
}
