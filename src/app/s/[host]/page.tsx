import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { Scorecard } from "@/components/community/scorecard";
import { getEntry } from "@/lib/db/community";
import { shotUrl } from "@/lib/r2";

/* Reads a document per request, so it is never prerendered. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/* A listing is keyed by host, and a host is already lower case with the www
   stripped. Anything else is simply not a listing. */
const normalise = (raw: string) =>
  decodeURIComponent(raw).replace(/^www\./, "").toLowerCase();

export async function generateMetadata({
  params,
}: {
  params: Promise<{ host: string }>;
}): Promise<Metadata> {
  const { host } = await params;
  const entry = await getEntry(normalise(host)).catch(() => null);

  if (!entry) {
    return { title: "Site not listed", robots: { index: false } };
  }

  const title = `${entry.host} scores ${entry.overallScore}/100 — PageWisr`;
  const description = `${entry.host} scored ${entry.overallScore} out of 100 on PageWisr, across design, UX, copy, branding, clarity, positioning, trust and conversion.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `/s/${entry.host}`,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * A listed site's public scorecard.
 *
 * The community ranking points here rather than at a report, because being
 * listed publishes a score and not a review. Everything on this page is read
 * from the community collection, which structurally cannot hold the written
 * report — so there is no filter here to forget to apply.
 *
 * Unlisting removes the document, which closes this page with it.
 */
export default async function ScorecardPage({
  params,
}: {
  params: Promise<{ host: string }>;
}) {
  const { host } = await params;
  const entry = await getEntry(normalise(host));
  if (!entry) notFound();

  return (
    <>
      <SiteNav />

      <main className="min-h-screen bg-offwhite">
        <Scorecard entry={entry} shot={shotUrl(entry.shotKey)} />
      </main>

      <Footer />
    </>
  );
}
