"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { EASE } from "@/components/ui/reveal";
import type { CommunityEntry } from "@/lib/community-client";
import { cn } from "@/lib/utils";

/**
 * The top ten of the public ranking, on the landing page.
 *
 * Ten is the whole point: enough to see that this is a real leaderboard with
 * real sites on it, few enough that the answer to "where would I land" is one
 * glance rather than a page of scrolling. Everything beyond it is one click
 * away at /community, which is where the tabs, the search and the compare
 * tool live.
 *
 * Fetched in the browser rather than rendered on the server, so the landing
 * page stays static and a slow database never delays the hero.
 *
 * It used to delete itself whenever the board came back empty, on the theory
 * that an empty leaderboard argues against the product. In practice that made
 * a whole section of the landing page vanish with no way to tell a board with
 * nothing on it from a request that failed — so it holds its place now, and
 * says which of the two it is.
 */
export function TopRanked() {
  const [entries, setEntries] = useState<CommunityEntry[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/community?sort=top&limit=10", {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("no ranking");
        const data = await res.json();
        if (controller.signal.aborted) return;
        setEntries((data.entries ?? []).slice(0, 10));
      } catch {
        /* The landing page does not owe anyone an error message about a
           leaderboard. If it cannot be read, it is simply not shown. */
        if (!controller.signal.aborted) setEntries([]);
      }
    })();

    return () => controller.abort();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE }}
      /* Spacing belongs to whatever section places this, not to the board. */
      className="shell"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-white/10 pb-5">
        <div>
          <p className="t-label flex items-center gap-2.5 text-white/45">
            <span className="inline-block h-px w-5 bg-white/25" />
            Top ranked
          </p>
          <p className="mt-3 text-[15px] leading-[1.55] text-white/55">
            The ten highest-scoring sites listed right now.
          </p>
        </div>

        <Link
          href="/community"
          className="group inline-flex items-center gap-2 text-[13px] tracking-[-0.01em] text-white transition-colors hover:text-orange"
        >
          <span className="link-underline">See the full ranking</span>
          <ArrowRight
            className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
            strokeWidth={1.7}
          />
        </Link>
      </div>

      {/* Ten rows of shimmer at the height the real ones will be, so the
          section does not grow under the reader when the fetch lands. */}
      {!entries && (
        <ul className="mt-4 space-y-2">
          {Array.from({ length: 10 }, (_, i) => (
            <li
              key={i}
              className="flex items-center gap-3 rounded-[10px] bg-white px-4 py-3.5 sm:gap-4"
            >
              {/* Not the `skeleton` utility: inside a dark zone that resolves
                  to a white shimmer, which on a white card is invisible. */}
              <span className="h-3 w-3 animate-pulse rounded-[3px] bg-ink/[0.08]" />
              <span className="size-8 shrink-0 animate-pulse rounded-[7px] bg-ink/[0.08]" />
              <span className="min-w-0 flex-1">
                <span className="block h-3 w-[38%] animate-pulse rounded-[3px] bg-ink/[0.08]" />
                <span className="mt-2 block h-2.5 w-[22%] animate-pulse rounded-[3px] bg-ink/[0.06]" />
              </span>
              <span className="h-4 w-12 animate-pulse rounded-[3px] bg-ink/[0.08]" />
            </li>
          ))}
        </ul>
      )}

      {entries?.length === 0 && (
        <p className="mt-8 mb-2 text-[14px] leading-[1.6] text-white/45">
          The board is open and nothing is on it yet. Run a scan, tick the box
          that makes the score public, and the first name up there is yours.
        </p>
      )}

      {/* Each site is its own white card on the dark section, so the sites are
          the objects on the board rather than rows in a table of ours. */}
      <ol className="mt-4 space-y-2">
        {(entries ?? []).map((e, i) => (
          <motion.li
            key={e.host}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
          >
            <Link
              href={`/s/${e.host}`}
              className="group flex items-center gap-3 rounded-[10px] bg-white px-4 py-3.5 transition-colors duration-300 hover:bg-paper sm:gap-4"
            >
              <span className="display w-5 shrink-0 text-[14px] leading-none text-ash tabular-nums transition-colors duration-300 group-hover:text-ink">
                {i + 1}
              </span>

              {/* The site's own mark, resolved before its analysis ran. */}
              <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-[7px] border border-ink/10 bg-offwhite">
                {e.favicon ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={e.favicon}
                    alt=""
                    aria-hidden
                    width={18}
                    height={18}
                    loading="lazy"
                    decoding="async"
                    className="size-[18px] object-contain"
                  />
                ) : (
                  <span className="t-label text-ash">{e.host.slice(0, 1)}</span>
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium tracking-[-0.01em] text-ink">
                  {e.host}
                </span>
                <span className="t-meta mt-0.5 block truncate text-ash">
                  {e.category}
                </span>
              </span>

              {/* Movement since the first public run. Hidden on a phone, where
                  the row only has room for the thing people came for. */}
              {e.delta > 0 && (
                <span className="t-meta hidden shrink-0 rounded-[5px] bg-ink/[0.05] px-1.5 py-1 text-graphite sm:block">
                  +{e.delta} since first scan
                </span>
              )}

              <span className="flex shrink-0 items-baseline gap-1.5">
                <span
                  className={cn(
                    "display text-[20px] leading-none tabular-nums",
                    e.overallScore >= 75 ? "text-ink" : "text-graphite",
                  )}
                >
                  {e.overallScore}
                </span>
                <span className="t-label text-ash">/ 100</span>
              </span>
            </Link>
          </motion.li>
        ))}
      </ol>

      {Boolean(entries?.length) && (
        <p className="mt-5 text-[13px] leading-[1.55] text-white/40">
          Ten of{" "}
          <Link href="/community" className="link-underline text-white/70">
            every listed site
          </Link>
          . Run a scan, tick the box, and yours goes on the same board.
        </p>
      )}
    </motion.div>
  );
}
