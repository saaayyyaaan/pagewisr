"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Search, X } from "lucide-react";
import { Reveal, RevealLines } from "@/components/ui/reveal";
import { Label } from "@/components/ui/marks";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import {
  CATEGORY_LABELS,
  COMMUNITY_TABS,
  useCommunity,
  type CommunityEntry,
  type CommunitySort,
} from "@/lib/community-client";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const scoreTone = (score: number) =>
  score >= 75 ? "text-ink" : score >= 55 ? "text-graphite" : "text-orange";

/**
 * The community.
 *
 * Everything on this page was put here by the account that owns the site —
 * the analyze form asks before it runs, and the ranking is built from those
 * answers only. Four ways to read the same set, because "who scores highest"
 * and "who improved most" are different questions and both are worth asking.
 */
export function CommunityBrowse() {
  const [sort, setSort] = useState<CommunitySort>("top");
  const [q, setQ] = useState("");
  /* Hosts, because a host is the identity of a listing. */
  const [picked, setPicked] = useState<string[]>([]);

  const { entries, count, loading, error } = useCommunity(sort, q);

  const byHost = useMemo(
    () => new Map(entries.map((e) => [e.host, e])),
    [entries],
  );

  /* A site picked on one tab must survive switching to another, so the pair
     is resolved from whatever the current list holds. */
  const pair = picked
    .map((h) => byHost.get(h))
    .filter((e): e is CommunityEntry => Boolean(e));

  const toggle = (host: string) =>
    setPicked((prev) =>
      prev.includes(host)
        ? prev.filter((h) => h !== host)
        : /* Two at a time: a comparison of five columns is a spreadsheet. */
          [...prev, host].slice(-2),
    );

  const tab = COMMUNITY_TABS.find((t) => t.key === sort);

  return (
    <>
      {/* The same gradient the hero, the analyze page and the footer carry, so
          arriving here from any of them is continuous. */}
      <div className="dark-zone relative isolate -mx-[var(--edge)] overflow-hidden bg-[#000208] text-white">
        <ShaderBackdrop />

        <div className="shell relative pt-[104px] pb-14 md:pt-[128px] md:pb-16">
          <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
            <div className="lg:col-span-3">
              <Reveal>
                <Label invert>The community</Label>
              </Reveal>
            </div>

            <div className="lg:col-span-9">
              <h1 className="display t-medium text-white">
                <RevealLines
                  lines={[
                    <span key="1" className="text-white/40">
                      Every score, in the open.
                    </span>,
                    <span key="2">See where you stand.</span>,
                  ]}
                />
              </h1>

              <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <Reveal delay={0.15}>
                  <p className="measure text-[15px] leading-[1.55] text-white/55">
                    Sites whose owners chose to be listed, scored on the same
                    standard and ranked against each other. Pick any two and
                    compare them category by category.
                  </p>
                </Reveal>

                <Reveal delay={0.25}>
                  <div className="flex items-baseline gap-2.5">
                    <span className="display text-[34px] leading-none text-white">
                      {count}
                    </span>
                    <span className="t-label text-white/40">
                      {count === 1 ? "site listed" : "sites listed"}
                    </span>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="shell pt-8 pb-24 md:pt-10">
        {/* the four ways to read the list, and the search */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="no-bar -mx-1 flex gap-1 overflow-x-auto px-1">
            {COMMUNITY_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setSort(t.key)}
                className={cn(
                  "relative shrink-0 rounded-[8px] px-3.5 py-2 text-[12.5px] font-medium tracking-[-0.01em] transition-colors duration-200",
                  sort === t.key
                    ? "text-white"
                    : "text-graphite hover:bg-ink/[0.04] hover:text-ink",
                )}
              >
                {/* The pill is painted underneath the label inside this
                    button's own stacking context. A negative z-index would
                    send it behind the page background instead, which left the
                    active tab as white text on white. */}
                {sort === t.key && (
                  <motion.span
                    layoutId="community-tab"
                    transition={{ duration: 0.35, ease: EASE }}
                    className="absolute inset-0 rounded-[8px] bg-ink"
                  />
                )}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>

          <label className="hair flex h-10 items-center gap-2.5 rounded-[9px] bg-white px-3 md:w-[280px]">
            <Search className="size-3.5 shrink-0 text-ash" strokeWidth={2} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a site or a category"
              aria-label="Search the community"
              style={{ outline: "none" }}
              className="min-w-0 flex-1 bg-transparent text-[13px] tracking-[-0.01em] text-ink placeholder:text-ash"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear the search"
                className="shrink-0 text-ash transition-colors hover:text-ink"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            )}
          </label>
        </div>

        {tab && <p className="t-meta mt-3 text-ash">{tab.blurb}</p>}

        {/* the comparison, once two sites are picked */}
        <AnimatePresence initial={false}>
          {pair.length === 2 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="overflow-hidden"
            >
              <Compare
                a={pair[0]}
                b={pair[1]}
                onClear={() => setPicked([])}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* the ranking */}
        <div className="mt-6">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="hair h-[68px] animate-pulse rounded-[12px] bg-white/60"
                  style={{ animationDelay: `${i * 60}ms` }}
                />
              ))}
            </div>
          ) : error ? (
            <p className="hair rounded-[12px] bg-white p-6 text-[13.5px] text-orange">
              {error}
            </p>
          ) : entries.length === 0 ? (
            <Empty searched={Boolean(q)} />
          ) : (
            <ul className="space-y-2">
              {entries.map((e, i) => (
                <Row
                  key={e.host}
                  entry={e}
                  rank={i + 1}
                  sort={sort}
                  picked={picked.includes(e.host)}
                  onPick={() => toggle(e.host)}
                />
              ))}
            </ul>
          )}
        </div>

        {/* one picked, waiting for its opponent */}
        <AnimatePresence>
          {pair.length === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
            >
              <div className="pointer-events-auto flex items-center gap-3 rounded-[10px] bg-ink px-4 py-2.5 text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.7)]">
                <span className="text-[12.5px]">
                  <span className="font-medium">{pair[0].host}</span> selected —
                  pick one more to compare
                </span>
                <button
                  type="button"
                  onClick={() => setPicked([])}
                  aria-label="Clear the selection"
                  className="text-white/50 transition-colors hover:text-white"
                >
                  <X className="size-3.5" strokeWidth={2} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/** One site in the ranking. */
function Row({
  entry,
  rank,
  sort,
  picked,
  onPick,
}: {
  entry: CommunityEntry;
  rank: number;
  sort: CommunitySort;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: Math.min(rank, 12) * 0.02 }}
      className={cn(
        "hair group flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[12px] bg-white/60 px-4 py-3.5 transition-all duration-300 hover:border-ink/20 hover:bg-white",
        picked && "border-orange/50 bg-white",
      )}
    >
      <span className="display w-7 shrink-0 text-[15px] leading-none text-ash tabular-nums">
        {rank}
      </span>

      {/* The site's own mark, fetched before its analysis ran. */}
      <span className="hair grid size-9 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-white">
        {entry.favicon ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={entry.favicon}
            alt=""
            aria-hidden
            width={20}
            height={20}
            className="size-5 object-contain"
          />
        ) : (
          <span className="t-label text-ash">{entry.host.slice(0, 1)}</span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        <Link
          href={`/r/${entry.scanId}`}
          className="block truncate text-[13.5px] font-medium tracking-[-0.01em] text-ink transition-colors hover:text-orange"
        >
          {entry.host}
        </Link>
        <span className="t-meta mt-0.5 block truncate text-ash">
          {entry.category}
          {entry.runs > 1 && ` · ${entry.runs} scans`}
        </span>
      </span>

      {/* Movement since the first public run, which is what "most improved"
          is actually measuring. */}
      {entry.delta !== 0 && (
        <span
          className={cn(
            "t-meta shrink-0 rounded-[5px] px-1.5 py-1",
            entry.delta > 0
              ? "bg-ink/[0.05] text-ink"
              : "bg-orange/10 text-orange",
            sort === "improved" && entry.delta > 0 && "bg-orange/10 text-orange",
          )}
        >
          {entry.delta > 0 ? "+" : ""}
          {entry.delta} since first scan
        </span>
      )}

      <span className="flex shrink-0 items-baseline gap-1.5">
        <span
          className={cn(
            "display text-[22px] leading-none tabular-nums",
            scoreTone(entry.overallScore),
          )}
        >
          {entry.overallScore}
        </span>
        <span className="t-label text-ash">/ 100</span>
      </span>

      <span className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onPick}
          aria-pressed={picked}
          className={cn(
            "h-8 rounded-[7px] px-3 text-[12px] font-medium transition-colors duration-300",
            picked
              ? "bg-orange text-white hover:bg-warm"
              : "border border-ink/15 text-ink hover:border-ink/40 hover:bg-ink/[0.03]",
          )}
        >
          {picked ? "Selected" : "Compare"}
        </button>

        <a
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={`Open ${entry.host}`}
          className="grid size-8 place-items-center rounded-[7px] border border-ink/15 text-graphite transition-colors hover:border-ink/40 hover:text-ink"
        >
          <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
        </a>
      </span>
    </motion.li>
  );
}

/**
 * Two sites, side by side.
 *
 * The full category scores travel with the list, so this needs no request of
 * its own — picking a second site draws the table immediately.
 */
function Compare({
  a,
  b,
  onClear,
}: {
  a: CommunityEntry;
  b: CommunityEntry;
  onClear: () => void;
}) {
  return (
    <div className="dark-zone panel relative mt-6 overflow-hidden rounded-[14px] bg-void p-5 text-white md:p-7">
      <div className="flex items-start justify-between gap-4">
        <p className="t-label text-white/45">Side by side</p>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1.5 text-[12px] text-white/50 transition-colors hover:text-white"
        >
          Clear
          <X className="size-3.5" strokeWidth={2} />
        </button>
      </div>

      {/* the two headers, with the overall score each */}
      <div className="mt-5 grid grid-cols-2 gap-4">
        {[a, b].map((e) => (
          <div key={e.host} className="min-w-0">
            <div className="flex items-center gap-2.5">
              {e.favicon && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={e.favicon}
                  alt=""
                  aria-hidden
                  width={20}
                  height={20}
                  className="size-5 shrink-0 rounded-[5px] object-contain"
                />
              )}
              <Link
                href={`/r/${e.scanId}`}
                className="truncate text-[13.5px] font-medium tracking-[-0.01em] text-white transition-colors hover:text-orange"
              >
                {e.host}
              </Link>
            </div>
            <p className="display mt-3 text-[40px] leading-none text-white">
              {e.overallScore}
              <span className="t-label ml-2 text-white/35">/ 100</span>
            </p>
            <p className="t-meta mt-2 truncate text-white/35">{e.category}</p>
          </div>
        ))}
      </div>

      {/* the nine categories, each as a pair of opposing bars so the winner
          of a row is visible without reading two numbers */}
      <dl className="mt-7 space-y-3">
        {CATEGORY_LABELS.map(({ key, label }) => {
          const av = a.scores?.[key] ?? 0;
          const bv = b.scores?.[key] ?? 0;
          return (
            <div
              key={key}
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-white/10 pt-3"
            >
              <div className="flex items-center justify-end gap-3">
                <span
                  className={cn(
                    "display text-[15px] leading-none tabular-nums",
                    av >= bv ? "text-white" : "text-white/35",
                  )}
                >
                  {av}
                </span>
                <span className="h-[5px] w-full max-w-[180px] overflow-hidden rounded-full bg-white/10">
                  <motion.span
                    className={cn(
                      "ml-auto block h-full rounded-full",
                      av >= bv ? "bg-orange" : "bg-white/25",
                    )}
                    initial={{ width: 0 }}
                    animate={{ width: `${av}%` }}
                    transition={{ duration: 0.7, ease: EASE }}
                    style={{ marginLeft: "auto" }}
                  />
                </span>
              </div>

              <dt className="t-label w-[104px] shrink-0 text-center text-white/45">
                {label}
              </dt>

              <div className="flex items-center gap-3">
                <span className="h-[5px] w-full max-w-[180px] overflow-hidden rounded-full bg-white/10">
                  <motion.span
                    className={cn(
                      "block h-full rounded-full",
                      bv >= av ? "bg-orange" : "bg-white/25",
                    )}
                    initial={{ width: 0 }}
                    animate={{ width: `${bv}%` }}
                    transition={{ duration: 0.7, ease: EASE }}
                  />
                </span>
                <span
                  className={cn(
                    "display text-[15px] leading-none tabular-nums",
                    bv >= av ? "text-white" : "text-white/35",
                  )}
                >
                  {bv}
                </span>
              </div>
            </div>
          );
        })}
      </dl>

      {/* what each report actually concluded, in one line each */}
      <div className="mt-7 grid gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
        {[a, b].map((e) => (
          <div key={e.host}>
            <p className="t-label text-white/35">
              {e.host} — biggest problem
            </p>
            <p className="mt-2 text-[12.5px] leading-[1.55] text-white/55">
              {e.biggestProblem || "Nothing serious was flagged."}
            </p>
            <Link
              href={`/r/${e.scanId}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[12px] text-white transition-colors hover:text-orange"
            >
              Read the full report
              <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function Empty({ searched }: { searched: boolean }) {
  return (
    <div className="hair rounded-[14px] bg-white p-8 text-center md:p-14">
      <p className="display text-[clamp(1.3rem,2.4vw,1.9rem)] text-ink">
        {searched ? "Nothing matches that." : "Nobody is listed yet."}
      </p>
      <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-[1.6] text-graphite">
        {searched
          ? "Try the host on its own — the search looks at the address, the name and the category."
          : "Run an analysis and tick “list my score in the community”. The first site here will be somebody's, and it may as well be yours."}
      </p>
      <Link
        href="/analyze"
        className="mt-8 inline-flex h-10 items-center gap-2 rounded-[8px] bg-orange px-5 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-warm"
      >
        Get your score
      </Link>
    </div>
  );
}
