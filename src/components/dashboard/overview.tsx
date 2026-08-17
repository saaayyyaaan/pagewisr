"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Card, EASE, ScoreTile, gradeOf, GRADE_WORD } from "@/components/analyze/kit";
import { motion } from "framer-motion";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Label } from "@/components/ui/marks";
import { useAuthDialog } from "@/components/auth/auth-dialog";
import { DashboardShell, EmptyState } from "@/components/dashboard/shell";
import {
  LoadingAnnounce,
  OverviewBodySkeleton,
  Skeleton,
} from "@/components/ui/skeleton";
import {
  BeforeAfter,
  DarkStat,
  GradientCard,
  when,
} from "@/components/dashboard/bits";
import { avg, useScans } from "@/lib/scans-client";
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

export function DashboardOverview() {
  const router = useRouter();
  const auth = useAuthDialog();
  const [url, setUrl] = useState("");

  /* History is an external store, read through useSyncExternalStore so it
     stays in step without an effect and updates if another tab scans. */
  const { scans, sites, loading, signedOut } = useScans();
  const ready = !loading;

  const improving = sites.filter((s) => s.delta > 0);
  const average = avg(sites.map((s) => s.latest.overallScore));
  const best = [...sites].sort(
    (a, b) => b.latest.overallScore - a.latest.overallScore,
  )[0];
  const biggestGain = [...sites].sort((a, b) => b.delta - a.delta)[0];

  /* The average of each category across the latest run of every site, so the
     dashboard says something the individual reports cannot. */
  const categoryAverages = SCORE_LABELS.map(({ key, label }) => ({
    key,
    label,
    value:
      avg(sites.map((s) => s.latest.scores?.[key])) ?? 0,
  }));

  /* The page redirects signed-out visitors, so this only shows if a session
     expires while the tab is open. */
  if (signedOut) {
    return (
      <DashboardShell sites={[]} title="Overview">
        <EmptyState
          title="Your session has ended"
          body="Sign in again to see your saved reports."
          action={
            <button
              type="button"
              onClick={() =>
                auth.open({
                  next: "/dashboard",
                  reason: "Your reports are saved to your account. Sign back in and they are all still here.",
                })
              }
              className="mt-8 inline-flex h-10 items-center gap-2 rounded-[8px] bg-orange px-5 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-warm"
            >
              Sign in
            </button>
          }
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      sites={sites}
      title="Overview"
      hint={
        ready && scans.length
          ? `${scans.length} scan${scans.length === 1 ? "" : "s"} · ${sites.length} site${sites.length === 1 ? "" : "s"}`
          : undefined
      }
    >
      {!ready && <LoadingAnnounce what="your dashboard" />}

      {/* The dark panel the whole product opens with, carried into the
          dashboard so this does not read as a different application.

          It is drawn on the first frame whether or not the history has
          arrived, and that is deliberate: the shader inside it is the slowest
          thing on the page to start, so putting it behind a data fetch meant
          the dashboard opened on a flat placeholder and then swapped it for
          the real gradient a moment later — a second loading state for
          something that never needed to load at all. The panel, the shader
          and the input box need nothing from the server, so they are simply
          here. Only the headline and the four figures wait, and they wait as
          placeholders inside a panel that is already finished. */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="dark-zone panel relative isolate mb-3 overflow-hidden bg-void text-white"
      >
        <ShaderBackdrop />

        <div className="relative grid gap-10 p-6 md:grid-cols-[1fr_auto] md:items-end md:gap-14 md:p-10">
          <div className="min-w-0">
            <Label invert>Your workspace</Label>

            {ready ? (
              <h2 className="display mt-5 max-w-xl text-[clamp(1.5rem,2.8vw,2.35rem)] text-white">
                {sites.length === 0
                  ? "Analyze your first page."
                  : improving.length > 0
                    ? `${improving.length} of your ${sites.length} ${sites.length === 1 ? "site is" : "sites are"} improving.`
                    : "Scan again to see what your changes were worth."}
              </h2>
            ) : (
              /* One line of the same size, in the same place, so the sentence
                 lands where the bar was instead of pushing the form down. */
              <Skeleton className="mt-5 h-8 w-[min(420px,85%)]" />
            )}

            <form
              className="mt-8 flex w-full max-w-[520px] items-center gap-2 rounded-[13px] border border-white/15 bg-white/[0.06] p-2 backdrop-blur-sm"
              onSubmit={(e) => {
                e.preventDefault();
                const v = url.trim();
                if (v) router.push(`/analyze?url=${encodeURIComponent(v)}`);
              }}
            >
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="yourwebsite.com"
                aria-label="Website address"
                className="min-w-0 flex-1 bg-transparent px-3 text-[15px] tracking-[-0.02em] text-white outline-none placeholder:text-white/30"
              />
              <button
                type="submit"
                className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-[9px] bg-orange px-4 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-warm"
              >
                Analyze
                <ArrowRight
                  className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={2}
                />
              </button>
            </form>
          </div>

          {!ready ? (
            <dl className="grid grid-cols-2 gap-x-10 gap-y-6 sm:grid-cols-4 md:gap-x-12">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i}>
                  <Skeleton className="h-[9px] w-14" />
                  <Skeleton className="mt-3 h-7 w-12" />
                </div>
              ))}
            </dl>
          ) : (
            sites.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-10 gap-y-6 sm:grid-cols-4 md:gap-x-12">
                <DarkStat label="Sites" value={String(sites.length)} />
                <DarkStat label="Scans" value={String(scans.length)} />
                <DarkStat
                  label="Average"
                  value={average != null ? String(average) : "—"}
                  note={average != null ? GRADE_WORD[gradeOf(average)] : undefined}
                />
                <DarkStat
                  label="Improving"
                  value={`${improving.length}`}
                  note={`of ${sites.length}`}
                  accent={improving.length > 0}
                />
              </dl>
            )
          )}
        </div>
      </motion.section>

      {!ready ? (
        <OverviewBodySkeleton />
      ) : sites.length === 0 ? (
        <EmptyState
          title="No scans yet"
          body="Analyze a page and it will be kept here, so you can come back to the report and watch the score move as you fix things."
        />
      ) : (
        <>
          {/* the two things worth knowing at a glance */}
          <div className="mb-3 grid gap-3 md:grid-cols-2">
            {biggestGain && biggestGain.count > 1 && (
              <GradientCard tone="green" index={0}>
                <p className="t-label text-ash">Biggest improvement</p>
                <p className="display mt-3 text-[clamp(1.05rem,1.6vw,1.35rem)] text-ink">
                  {biggestGain.host}
                </p>
                <div className="mt-5">
                  <BeforeAfter
                    before={biggestGain.first.overallScore}
                    after={biggestGain.latest.overallScore}
                  />
                </div>
                <p className="t-meta mt-4 text-ash">
                  across {biggestGain.count} scans
                </p>
              </GradientCard>
            )}

            {best && (
              <GradientCard tone="ink" index={1}>
                <p className="t-label text-ash">Best scoring</p>
                <p className="display mt-3 text-[clamp(1.05rem,1.6vw,1.35rem)] text-ink">
                  {best.host}
                </p>
                <div className="mt-5 flex items-end gap-1">
                  <span className="display text-[clamp(2rem,3.4vw,2.75rem)] leading-none text-ink">
                    {best.latest.overallScore}
                  </span>
                  <span className="t-meta pb-1.5 text-ash">/100</span>
                </div>
                <p className="t-meta mt-4 text-ash">{best.latest.category}</p>
              </GradientCard>
            )}
          </div>

          {/* where the whole portfolio stands, category by category */}
          <section className="mb-3">
            <p className="t-label mb-4 text-ink">Average across your sites</p>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categoryAverages.map((c, i) => (
                <ScoreTile key={c.key} label={c.label} value={c.value} index={i} />
              ))}
            </ul>
          </section>

          <section>
            <p className="t-label mb-4 text-ink">Recent scans</p>
            <Card panel hover={false}>
              <ul>
                {scans.slice(0, 12).map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/dashboard/${encodeURIComponent(s.host)}/${s.id}`}
                      className="grid gap-x-6 gap-y-2 border-b border-ink/8 p-5 transition-colors last:border-b-0 hover:bg-ink/[0.02] md:grid-cols-12 md:items-center md:p-6"
                    >
                      <div className="min-w-0 md:col-span-5">
                        <p className="truncate text-[14px] font-medium tracking-[-0.01em] text-ink">
                          {s.host}
                        </p>
                        <p className="t-meta mt-1 text-ash">
                          {when(s.at)} · {s.category}
                        </p>
                      </div>

                      <p className="line-clamp-2 text-[13px] leading-[1.5] text-graphite md:col-span-5">
                        {s.biggestProblem || s.summary}
                      </p>

                      <div className="flex items-center gap-3 md:col-span-2 md:justify-end">
                        <span
                          className={cn(
                            "display text-[22px] leading-none",
                            s.overallScore < 55 ? "text-orange" : "text-ink",
                          )}
                        >
                          {s.overallScore}
                        </span>
                        <ArrowRight
                          className="size-4 shrink-0 text-ash"
                          strokeWidth={1.8}
                        />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        </>
      )}
    </DashboardShell>
  );
}


