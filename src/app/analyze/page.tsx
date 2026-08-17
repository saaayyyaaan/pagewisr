import type { Metadata } from "next";
import { Nav } from "@/components/layout/nav";
import { Account } from "@/components/layout/account";
import { Footer } from "@/components/layout/footer";
import { AnalyzeClient } from "@/components/analyze/analyze-client";

export const metadata: Metadata = {
  title: "Analyze",
  description:
    "Submit a website and get an honest, evidence-based PageWisr evaluation across design, UX, copy, SEO, positioning, trust and conversion.",
};

export default async function AnalyzePage(props: PageProps<"/analyze">) {
  const params = await props.searchParams;
  const raw = params.url;
  const initialUrl = Array.isArray(raw) ? raw[0] : (raw ?? "");

  return (
    <>
      <Nav account={<Account />} />

      {/* The tool owns its own layout: a centred form when idle, a full-width
          workspace once a report exists. No shell here — the dark panel is
          full-bleed like the footer, and the client shells its own content. */}
      <main className="min-h-screen bg-offwhite pb-24">
        <AnalyzeClient initialUrl={initialUrl} />
      </main>

      <Footer />
    </>
  );
}
