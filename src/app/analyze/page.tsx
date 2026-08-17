import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { AnalyzeClient } from "@/components/analyze/analyze-client";
import { waitlistActive } from "@/lib/waitlist/gate";

export const metadata: Metadata = {
  /* Kept out of the index. Crawlable on purpose — a page blocked in
     robots.txt can still be listed from links alone, because the crawler
     never gets in far enough to read this. */
  robots: { index: false, follow: false },
  title: "Analyze",
  description:
    "Submit a website and get an honest, evidence-based PageWisr evaluation across design, UX, copy, SEO, positioning, trust and conversion.",
};

export default async function AnalyzePage(props: PageProps<"/analyze">) {
  /* Checked before anything else on the page: this is the product, and while
     the waitlist is up the product is not open. The refusal that matters is
     the one in /api/analyze — this only spares the visitor a form that would
     turn them away. */
  if (await waitlistActive()) redirect("/");

  const params = await props.searchParams;
  const raw = params.url;
  const initialUrl = Array.isArray(raw) ? raw[0] : (raw ?? "");

  /* Carried across a sign-in, so the listing answer given before someone was
     asked to sign in is still the answer afterwards. */
  const rawPublish = params.publish;
  const publish = Array.isArray(rawPublish) ? rawPublish[0] : rawPublish;

  /* Read here, not in the browser: the form can then say that a scan needs an
     account before it spends a minute finding out. The refusal itself is the
     server's — see the gate in /api/analyze. */
  const signedIn = Boolean((await auth().catch(() => null))?.user);

  /* Dodo sends the customer back here after a successful checkout — see the
     return URL in /api/billing/checkout. */
  const checkout = params.checkout;
  const justPaid =
    (Array.isArray(checkout) ? checkout[0] : checkout) === "done";

  return (
    <>
      <SiteNav />

      {/* The tool owns its own layout: a centred form when idle, a full-width
          workspace once a report exists. No shell here — the dark panel is
          full-bleed like the footer, and the client shells its own content. */}
      <main className="min-h-screen bg-offwhite pb-24">
        <AnalyzeClient
          initialUrl={initialUrl}
          initialPublish={publish !== "0"}
          signedIn={signedIn}
          justPaid={justPaid}
        />
      </main>

      <Footer />
    </>
  );
}
