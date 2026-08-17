import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { currentUserId } from "@/auth";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { Report } from "@/components/analyze/report";
import { ShareBar } from "@/components/share/share-bar";
import { Reveal } from "@/components/ui/reveal";
import { getSharedScan } from "@/lib/db/scans";
import { shotUrl } from "@/lib/r2";
import type { PageEvidence } from "@/lib/engine/types";
import { WaitlistLink } from "@/components/waitlist/waitlist";

/* Reads a document and a session, so it is never prerendered. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const scan = await getSharedScan(id).catch(() => null);

  if (!scan) {
    return { title: "Report not found", robots: { index: false } };
  }

  const title = `${scan.host} scores ${scan.overallScore}/100 — PageWisr`;
  const description =
    scan.summary?.slice(0, 200) ||
    `A full PageWisr review of ${scan.host}: design, UX, copy, SEO, trust and conversion.`;

  return {
    title,
    description,
    /**
     * Shared, but not indexed — and the two are unrelated. Unfurling a link
     * on X or Slack reads this page directly; it never consults Google. So
     * the card below still works in full while the page stays out of search.
     *
     * Out because the id is opaque and the page is not stable: one site can
     * have a dozen shared reports, all about the same domain, and any of them
     * can be revoked. Indexing them would compete with `/s/<host>` — the
     * stable, one-per-site page that is in the sitemap — for the same query,
     * and leave Google holding URLs their owner has since closed.
     *
     * `follow` stays on so the links out of here still pass value.
     */
    robots: { index: false, follow: true },
    /* The card is drawn by opengraph-image.tsx in this same folder; Next
       wires it up, so only the text belongs here. */
    openGraph: { title, description, type: "article", url: `/r/${id}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

/**
 * A report, opened by anyone holding the link.
 *
 * The lookup itself is the permission check: `getSharedScan` matches on
 * `shared: true`, so revoking the share closes this page immediately, and an
 * id on its own opens nothing.
 */
export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scan = await getSharedScan(id);
  if (!scan) notFound();

  const viewer = await currentUserId().catch(() => null);
  const owner = viewer === scan.userId;

  /* The captures live in R2 as keys; the report only ever uses them as an
     <img src>, so a proxy URL does the job. */
  const evidence = {
    ...scan.evidence,
    screenshot: shotUrl(scan.screenshotKey),
    mobile: scan.evidence?.mobile
      ? { ...scan.evidence.mobile, screenshot: shotUrl(scan.mobileScreenshotKey) }
      : null,
  } as unknown as PageEvidence;

  return (
    <>
      <SiteNav />

      <main className="min-h-screen bg-offwhite">
        <div className="shell-wide pt-[104px] pb-24 md:pt-[124px]">
          {/* Whose page this is, and where to go and see it for yourself. */}
          <Reveal
            y={12}
            duration={0.6}
            className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3"
          >
            <span className="hair inline-flex items-center gap-2.5 rounded-[9px] bg-white px-3 py-2">
              {scan.favicon && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={scan.favicon}
                  alt=""
                  aria-hidden
                  width={18}
                  height={18}
                  decoding="async"
                  className="size-[18px] shrink-0 rounded-[4px] object-contain"
                />
              )}
              <span className="text-[13px] font-medium tracking-[-0.01em] text-ink">
                {scan.host}
              </span>
            </span>

            <a
              href={scan.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="group inline-flex items-center gap-1.5 text-[12.5px] text-graphite transition-colors hover:text-ink"
            >
              Visit the site
              <ArrowUpRight
                className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                strokeWidth={1.8}
              />
            </a>

            <p className="t-meta text-ash">
              Scanned{" "}
              {scan.at.toLocaleDateString(undefined, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>

            <WaitlistLink
              href={`/analyze?url=${encodeURIComponent(scan.url)}`}
              source="report"
              waitlistLabel="Join the waitlist"
              className="ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-[7px] bg-orange px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-warm"
            >
              Scan your own site
              <ArrowRight className="size-3.5" strokeWidth={2} />
            </WaitlistLink>
          </Reveal>

          <ShareBar
            id={id}
            host={scan.host}
            score={scan.overallScore}
            shared={scan.shared}
            listed={scan.listed}
            owner={owner}
            className="mb-4"
          />

          <Report
            evaluation={scan.evaluation}
            evidence={evidence}
            archived
          />

          {/* The one thing a stranger who just read someone else's report
              might want next. */}
          <Reveal className="dark-zone grain panel relative mt-6 overflow-hidden rounded-[14px] bg-void p-8 text-white md:p-12">
            <p className="display text-[clamp(1.4rem,2.6vw,2.1rem)]">
              This is what PageWisr says about {scan.host}.
              <br />
              <span className="text-white/40 italic">
                Find out what it says about yours.
              </span>
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <WaitlistLink
                href="/analyze"
                source="report-footer"
                waitlistLabel="Join the waitlist"
                className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-orange px-5 text-[12.5px] font-medium text-white transition-colors hover:bg-warm"
              >
                Analyze your site free
                <ArrowRight className="size-3.5" strokeWidth={2} />
              </WaitlistLink>
              <Link
                href="/community"
                className="inline-flex h-10 items-center rounded-[8px] border border-white/20 px-5 text-[12.5px] font-medium text-white transition-colors hover:border-white/45 hover:bg-white/[0.06]"
              >
                Browse the community
              </Link>
            </div>
          </Reveal>
        </div>
      </main>

      <Footer />
    </>
  );
}
