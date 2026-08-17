"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { EASE } from "@/components/ui/reveal";
import { CATEGORY_LABELS, type CommunityEntry } from "@/lib/community-client";
import { cn } from "@/lib/utils";
import { WaitlistLink } from "@/components/waitlist/waitlist";

/**
 * A listed site's public scorecard.
 *
 * This is everything being listed publishes, and the page exists so that the
 * boundary is somewhere you can see rather than a claim in a settings panel:
 * the number, the nine categories behind it, and enough to say which site the
 * number belongs to. No verdict, no findings, no rewrites — the written report
 * is a separate decision, and the only trace of it here is a link that appears
 * when the owner has taken it.
 *
 * Mount animations rather than scroll-triggered ones: this is a report-shaped
 * page somebody arrived at to read a number, so the number should land first.
 */
export function Scorecard({
  entry,
  shot,
}: {
  entry: CommunityEntry;
  shot: string | null;
}) {
  const scanned = new Date(entry.at).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="shell pt-[104px] pb-24 md:pt-[124px]">
      {/* who this is */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="flex flex-wrap items-center gap-x-4 gap-y-3"
      >
        <span className="hair inline-flex items-center gap-2.5 rounded-[9px] bg-white px-3 py-2">
          {entry.favicon ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={entry.favicon}
              alt=""
              aria-hidden
              width={18}
              height={18}
              decoding="async"
              className="size-[18px] shrink-0 rounded-[4px] object-contain"
            />
          ) : (
            <span className="t-label text-ash">{entry.host.slice(0, 1)}</span>
          )}
          <span className="text-[13px] font-medium tracking-[-0.01em] text-ink">
            {entry.host}
          </span>
        </span>

        <a
          href={entry.url}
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

        <p className="t-meta text-ash">Scored {scanned}</p>

        <WaitlistLink
          href={`/analyze?url=${encodeURIComponent(entry.url)}`}
          source="community-card"
          waitlistLabel="Join the waitlist"
          className="ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-[7px] bg-orange px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-warm"
        >
          Scan your own site
          <ArrowRight className="size-3.5" strokeWidth={2} />
        </WaitlistLink>
      </motion.div>

      {/* the number, and the capture it was taken from */}
      <div className="mt-5 grid gap-3 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE, delay: 0.05 }}
          className="dark-zone grain panel relative min-w-0 overflow-hidden rounded-[14px] bg-void p-6 text-white md:p-9 lg:col-span-5"
        >
          <p className="t-label text-white/40">PageWisr score</p>

          <p className="display mt-4 flex items-baseline gap-2 text-[clamp(3.4rem,9vw,5.2rem)] leading-[0.9]">
            {entry.overallScore}
            <span className="t-label translate-y-[-0.4em] text-white/35">
              / 100
            </span>
          </p>

          <p className="mt-4 text-[13.5px] leading-[1.55] text-white/55">
            {entry.name}
            {entry.category && entry.category !== "—" && (
              <span className="text-white/35"> · {entry.category}</span>
            )}
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-white/10 pt-5">
            <div>
              <dt className="t-label text-white/35">Scans</dt>
              <dd className="display mt-1.5 text-[19px] leading-none text-white tabular-nums">
                {entry.runs}
              </dd>
            </div>
            <div>
              <dt className="t-label text-white/35">Since first scan</dt>
              <dd
                className={cn(
                  "display mt-1.5 text-[19px] leading-none tabular-nums",
                  entry.delta > 0
                    ? "text-orange"
                    : entry.delta < 0
                      ? "text-white/50"
                      : "text-white/50",
                )}
              >
                {entry.delta > 0 ? "+" : ""}
                {entry.delta}
              </dd>
            </div>
          </dl>

          {/* Only when the owner separately published the written report. A
              listing is a score; this link is the other switch. */}
          {entry.reportShared && (
            <Link
              href={`/r/${entry.scanId}`}
              className="mt-7 inline-flex h-10 items-center gap-2 rounded-[8px] border border-white/20 px-5 text-[12.5px] font-medium text-white transition-colors hover:border-white/45 hover:bg-white/[0.06]"
            >
              Read the full report
              <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
            </Link>
          )}
        </motion.div>

        {/* The page as it was when it was scored. */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE, delay: 0.12 }}
          className="hair min-w-0 overflow-hidden rounded-[14px] bg-white lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
            <p className="t-label text-ash">The page, as scored</p>
            {/* Says the window moves, since a full-page capture is many times
                taller than the frame it is being shown in. */}
            <p className="t-meta truncate text-ash">
              {shot ? "Scroll the full page" : entry.host}
            </p>
          </div>

          {shot ? (
            /* The whole capture, top to bottom, inside a window of its own.
               Cropping it to a fixed slab showed the hero and hid everything
               the score was actually given for. */
            <div className="relative">
              <div className="no-bar h-[360px] overflow-y-auto bg-offwhite sm:h-[440px] lg:h-[520px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={shot}
                  alt={`${entry.host} captured by PageWisr`}
                  loading="lazy"
                  decoding="async"
                  className="block w-full select-none"
                  draggable={false}
                />
              </div>

              {/* There is always more page below the fold of this window, so
                  the edge fades rather than ending on a hard cut. */}
              <span className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.9))]" />
            </div>
          ) : (
            <div className="grid min-h-[220px] place-items-center p-8">
              <p className="text-[13px] text-ash">
                No capture was kept for this run.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* the nine categories behind the number */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: EASE, delay: 0.18 }}
        className="hair mt-3 rounded-[14px] bg-white p-6 md:p-9"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <p className="t-label text-ash">What makes up the score</p>
          <p className="t-meta text-ash">
            Nine categories, each out of 100
          </p>
        </div>

        <dl className="mt-6 grid gap-x-10 gap-y-4 md:grid-cols-2">
          {CATEGORY_LABELS.map(({ key, label }, i) => {
            const value = entry.scores?.[key] ?? 0;
            const at = 0.24 + i * 0.05;
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE, delay: at }}
                className="rule-t pt-3"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[13px] tracking-[-0.01em] text-ink">
                    {label}
                  </dt>
                  <dd
                    className={cn(
                      "display shrink-0 text-[15px] leading-none tabular-nums",
                      value >= 75
                        ? "text-ink"
                        : value >= 55
                          ? "text-graphite"
                          : "text-orange",
                    )}
                  >
                    {value}
                  </dd>
                </div>

                <span className="mt-2.5 block h-[5px] w-full overflow-hidden rounded-full bg-ink/[0.07]">
                  <motion.span
                    className={cn(
                      "block h-full rounded-full",
                      value >= 75 ? "bg-ink" : "bg-orange",
                    )}
                    initial={{ width: 0 }}
                    animate={{ width: `${value}%` }}
                    transition={{ duration: 0.8, ease: EASE, delay: at }}
                  />
                </span>
              </motion.div>
            );
          })}
        </dl>

        {/* Says plainly what this page is and is not, so nobody has to guess
            whether the rest of the review is hiding behind something. */}
        <p className="measure mt-8 text-[12.5px] leading-[1.6] text-ash">
          {entry.reportShared
            ? "Listing a site publishes its scores. The written review — every finding, every rewrite — is public here only because this site's owner chose to publish it too."
            : "Listing a site publishes its scores and nothing else. The written review stays private unless its owner decides otherwise."}
        </p>
      </motion.div>

      {/* where to go next */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: EASE, delay: 0.3 }}
        className="dark-zone grain panel relative mt-3 overflow-hidden rounded-[14px] bg-void p-8 text-white md:p-12"
      >
        <p className="display text-[clamp(1.4rem,2.6vw,2.1rem)]">
          {entry.host} scored {entry.overallScore}.
          <br />
          <span className="text-white/40 italic">
            Find out what yours would score.
          </span>
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <WaitlistLink
            href="/analyze"
            source="community-compare"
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
            See the whole ranking
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
