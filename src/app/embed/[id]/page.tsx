import type { Metadata } from "next";
import { getSharedScan } from "@/lib/db/scans";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "PageWisr badge",
  robots: { index: false, follow: false },
};

/**
 * The badge a site owner pastes into their own page.
 *
 * It lives in an iframe on somebody else's domain, so it carries no
 * navigation, no client JavaScript and no fonts of its own beyond the ones
 * already loaded — just the score, the site it belongs to, and a link back to
 * the full report. Only a shared report has one: the lookup is the check.
 */
export default async function EmbedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scan = await getSharedScan(id).catch(() => null);

  const tone = (score: number) =>
    score >= 75 ? "text-white" : score >= 55 ? "text-[#8fb6ff]" : "text-orange";

  return (
    /* Cancels the page gutter: an iframe is sized to the pixel by whoever
       embedded it, and 22px of margin inside it is 22px of their layout. */
    <div className="dark-zone -mx-[var(--edge)] -mb-[var(--edge)] min-h-screen bg-void text-white">
      {!scan ? (
        <div className="flex h-full min-h-screen items-center justify-center p-5">
          <p className="text-[12.5px] text-white/45">
            This report is no longer public.
          </p>
        </div>
      ) : (
        <a
          href={`/r/${id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex min-h-screen flex-col justify-between p-5 no-underline"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-2.5">
              {scan.favicon && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={scan.favicon}
                  alt=""
                  aria-hidden
                  width={20}
                  height={20}
                  decoding="async"
                  className="size-5 shrink-0 rounded-[5px] object-contain"
                />
              )}
              <span className="truncate text-[13.5px] font-medium tracking-[-0.01em] text-white">
                {scan.host}
              </span>
            </div>

            <span className="flex shrink-0 items-baseline gap-1.5">
              <span
                className={`display text-[38px] leading-none ${tone(scan.overallScore)}`}
              >
                {scan.overallScore}
              </span>
              <span className="t-label text-white/35">/ 100</span>
            </span>
          </div>

          {/* The one sentence worth having on somebody else's page. */}
          <p className="mt-3 line-clamp-2 text-[11.5px] leading-[1.45] text-white/50">
            {scan.biggestProblem || scan.summary}
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="t-label flex items-center gap-2 text-white/40">
              <span className="inline-block size-[7px] rounded-[2px] bg-orange" />
              Reviewed by PageWisr
            </span>
            <span className="t-meta text-white/35 transition-colors group-hover:text-white/70">
              See the full report →
            </span>
          </div>
        </a>
      )}
    </div>
  );
}
