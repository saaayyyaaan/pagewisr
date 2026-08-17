import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { SubscriptionManager } from "@/components/dashboard/subscription";

export const metadata: Metadata = {
  /* Kept out of the index. Crawlable on purpose — a page blocked in
     robots.txt can still be listed from links alone, because the crawler
     never gets in far enough to read this. */
  robots: { index: false, follow: false },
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
