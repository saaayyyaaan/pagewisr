"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Bar, Card, EASE, Zone, gradeOf, GRADE_WORD } from "@/components/analyze/kit";
import { DashboardShell, EmptyState } from "@/components/dashboard/shell";
import { BeforeAfter, Delta, Metric, Trend, when } from "@/components/dashboard/bits";
import { SiteHistorySkeleton } from "@/components/ui/skeleton";
import { useScans } from "@/lib/scans-client";
import { cn } from "@/lib/utils";

const SCORE_LABELS = [
  { key: "design", label: "Design" },
  { key: "ux", label: "UX" },
  { key: "copy", label: "Copy" },
  { key: "branding", label: "Branding" },
  { key: "productClarity", label: "Product clarity" },
  { key: "positioning", label: "Positioning" },
  { key: "trust", label: "Trust" },
  { key: "conversionPotential", label: "Conversion" },
  { key: "productIdea", label: "Product idea" },
] as const;

const HEALTH = [
  { key: "speed", label: "Speed" },
  { key: "seo", label: "Search" },
  { key: "accessibility", label: "Accessibility" },
  { key: "content", label: "Content" },
] as const;

/**
 * A section's heading, arriving just ahead of the card it introduces.
 *
 * Mount-animated rather than scroll-triggered, for the same reason `Card` is:
 * a history page is read top to bottom, and anything below the fold waiting
 * on an observer makes a long page look empty.
 */
function SectionLabel({
  children,
  index = 0,
}: {
  children: React.ReactNode;
  index?: number;
}) {
  return (
    <motion.p
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: Math.min(index, 8) * 0.05,
        ease: EASE,
      }}
      className="t-label mb-4 text-ink"
    >
      {children}
    </motion.p>
  );
}

export function SiteHistory({ host }: { host: string }) {
  const { scans: all, sites, loading } = useScans();
  const ready = !loading;
  const scans = all
    .filter((s) => s.host === host)
    .sort((a, b) => +new Date(a.at) - +new Date(b.at));

  if (!ready) {
    return (
      <DashboardShell sites={[]} title={host}>
        <SiteHistorySkeleton />
      </DashboardShell>
    );
  }

  if (!scans.length) {
    return (
      <DashboardShell sites={sites} title={host}>
        <EmptyState
          title="No scans for this site"
          body="Analyze it once and every run after that will be compared against the first."
        />
      </DashboardShell>
    );
  }

  const first = scans[0];
  const latest = scans[scans.length - 1];
  const delta = latest.overallScore - first.overallScore;
  const multiple = scans.length > 1;

  return (
    <DashboardShell
      sites={sites}
      title={host}
      hint={`${scans.length} scan${scans.length === 1 ? "" : "s"} · latest ${when(latest.at)}`}
    >
      {/* where it stands, and how far it has come */}
      <Card panel hover={false} className="mb-3">
        <Zone
          last={!multiple}
          className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="t-label text-ash">Latest score</p>
              <span
                className={cn(
                  "t-label rounded-[5px] px-2 py-1",
                  gradeOf(latest.overallScore) === "good"
                    ? "bg-ink/10 text-graphite"
                    : gradeOf(latest.overallScore) === "fair"
                      ? "bg-ink/10 text-ink"
                      : "bg-orange text-white",
                )}
              >
                {GRADE_WORD[gradeOf(latest.overallScore)]}
              </span>
            </div>
            <p className="display mt-3 max-w-xl text-[clamp(1.15rem,2vw,1.6rem)] text-ink">
              {latest.biggestProblem || latest.summary}
            </p>
            <a
              href={latest.url}
              target="_blank"
              rel="noreferrer noopener"
              className="t-meta mt-4 inline-flex items-center gap-1.5 text-ash transition-colors hover:text-ink"
            >
              {latest.url}
              <ExternalLink className="size-3" strokeWidth={2} />
            </a>
            <span className="mt-5 block max-w-md">
              <Bar value={latest.overallScore} graded />
            </span>
          </div>

          <div className="flex items-end gap-1">
            <span className="display text-[clamp(2.4rem,5vw,3.75rem)] leading-none text-ink">
              {latest.overallScore}
            </span>
            <span className="t-meta pb-2 text-ash">/100</span>
          </div>
        </Zone>

        {multiple && (
          <Zone last>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="t-label text-ash">Since your first scan</p>
              <Delta value={delta} />
            </div>

            <div className="mt-5 max-w-md">
              <BeforeAfter
                before={first.overallScore}
                after={latest.overallScore}
              />
            </div>

            <div className="mt-6">
              <Trend
                points={scans.map((s) => ({ at: s.at, value: s.overallScore }))}
              />
              <div className="mt-2 flex justify-between">
                <span className="t-meta text-ash">
                  {new Date(first.at).toLocaleDateString()}
                </span>
                <span className="t-meta text-ash">
                  {new Date(latest.at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </Zone>
        )}
      </Card>

      {/* category by category, first run against latest */}
      <section className="mb-3">
        <SectionLabel index={1}>
          {multiple ? "What moved, category by category" : "Category scores"}
        </SectionLabel>
        <Card panel hover={false} index={1}>
          <ul>
            {SCORE_LABELS.map(({ key, label }) => {
              const now = latest.scores?.[key] ?? 0;
              const was = first.scores?.[key] ?? 0;
              const moved = now - was;
              return (
                <li
                  key={key}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-b border-ink/8 p-5 last:border-b-0 md:grid-cols-[180px_1fr_auto_auto] md:p-6"
                >
                  <span className="text-[13.5px] tracking-[-0.01em] text-ink">
                    {label}
                  </span>
                  <span className="col-span-2 md:col-span-1">
                    <Bar value={now} graded />
                  </span>
                  <span className="display w-8 text-right text-[17px] text-ink tabular-nums">
                    {now}
                  </span>
                  {multiple && (
                    <span className="w-14 text-right">
                      <Delta value={moved} size="sm" />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      {/* the measured half */}
      {latest.health && (
        <section className="mb-3">
          <SectionLabel index={2}>Measured</SectionLabel>
          <Card panel hover={false} index={2}>
            <Zone last>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
                {HEALTH.map(({ key, label }) => {
                  const now = latest.health?.[key];
                  const was = first.health?.[key];
                  return (
                    <div key={key}>
                      <Metric
                        label={label}
                        value={now == null ? "—" : String(now)}
                        note={
                          multiple && now != null && was != null
                            ? `${now - was >= 0 ? "+" : ""}${now - was} since first`
                            : now == null
                              ? "not measured"
                              : undefined
                        }
                        alarm={now != null && now < 55}
                      />
                    </div>
                  );
                })}
              </dl>
            </Zone>
          </Card>
        </section>
      )}

      <section>
        <SectionLabel index={3}>Every scan</SectionLabel>
        <Card panel hover={false} index={3}>
          <ul>
            {[...scans].reverse().map((s, i, arr) => {
              const prev = arr[i + 1];
              return (
                <li key={s.id}>
                  <Link
                    href={`/dashboard/${encodeURIComponent(host)}/${s.id}`}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-ink/8 p-5 transition-colors last:border-b-0 hover:bg-ink/[0.02] md:grid-cols-12 md:p-6"
                  >
                    <div className="min-w-0 md:col-span-4">
                      <p className="text-[14px] font-medium tracking-[-0.01em] text-ink">
                        {new Date(s.at).toLocaleString()}
                      </p>
                      <p className="t-meta mt-1 text-ash">
                        {when(s.at)} · {s.findings} findings · {s.fixes} fixes
                      </p>
                    </div>

                    <p className="col-span-2 line-clamp-2 text-[13px] leading-[1.5] text-graphite md:col-span-6">
                      {s.biggestProblem}
                    </p>

                    <div className="flex items-center justify-end gap-3 md:col-span-2">
                      {prev && <Delta value={s.overallScore - prev.overallScore} size="sm" />}
                      <span
                        className={cn(
                          "display text-[20px] leading-none tabular-nums",
                          s.overallScore < 55 ? "text-orange" : "text-ink",
                        )}
                      >
                        {s.overallScore}
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-ash" strokeWidth={1.8} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>
    </DashboardShell>
  );
}
