"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type {
  Check,
  HealthScores,
  Opportunity,
  PageMetrics,
} from "@/lib/engine/types";
import { Card, EASE, ScoreHeader, Zone } from "@/components/analyze/kit";
import { cn } from "@/lib/utils";

const GROUPS: { key: Check["group"]; label: string }[] = [
  { key: "speed", label: "Speed" },
  { key: "seo", label: "SEO" },
  { key: "content", label: "Content" },
  { key: "accessibility", label: "Accessibility" },
];

const RANK = { fail: 0, warn: 1, unknown: 2, pass: 3 } as const;

const dot = {
  pass: "bg-ink/25",
  warn: "bg-ash",
  fail: "bg-orange",
  /* hollow, because nothing was measured either way */
  unknown: "bg-transparent ring-1 ring-ink/25",
};

const chip = {
  pass: "bg-ink/[0.06] text-graphite",
  warn: "bg-ink/10 text-ink",
  fail: "bg-orange text-white",
  unknown: "border border-ink/20 text-ash",
};

function ms(v: number) {
  return v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${v}ms`;
}

function kb(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(bytes / 1024)} KB`;
}

const SCORE_LABELS: { key: keyof HealthScores; label: string }[] = [
  { key: "speed", label: "Speed" },
  { key: "seo", label: "Search" },
  { key: "accessibility", label: "Accessibility" },
  { key: "content", label: "Content" },
];

/** Measured, deterministic results. Nothing here comes from the model. */
export function Technical({
  checks: allChecks,
  metrics,
  health,
  opportunities: allOpportunities = [],
  groups = ["speed", "seo", "content", "accessibility"],
  showMetrics = true,
}: {
  checks: Check[];
  metrics: PageMetrics | null;
  health?: HealthScores | null;
  opportunities?: Opportunity[];
  /** Which areas this panel covers, so Search and Speed can be separate. */
  groups?: Check["group"][];
  showMetrics?: boolean;
}) {
  const scope = new Set(groups);
  const checks = allChecks.filter((c) => scope.has(c.group));
  const opportunities = allOpportunities.filter((o) => scope.has(o.group));

  const failed = checks.filter((c) => c.status === "fail").length;
  const warned = checks.filter((c) => c.status === "warn").length;

  /* Each headline number carries the threshold it is judged against, so it
     means something without a Lighthouse tab open next to it. */
  const headline = metrics
    ? [
        {
          label: "Main content appears",
          value: metrics.lcp != null ? ms(metrics.lcp) : "—",
          note: "Good is under 2.5s",
          status:
            metrics.lcp == null
              ? "pass"
              : metrics.lcp <= 2500
                ? "pass"
                : metrics.lcp <= 4000
                  ? "warn"
                  : "fail",
        },
        {
          label: "Layout shift",
          value: metrics.cls != null ? metrics.cls.toFixed(3) : "—",
          note: "Good is under 0.1",
          status:
            metrics.cls == null
              ? "pass"
              : metrics.cls <= 0.1
                ? "pass"
                : metrics.cls <= 0.25
                  ? "warn"
                  : "fail",
        },
        {
          label: "Server replies",
          value: metrics.ttfb != null ? ms(metrics.ttfb) : "—",
          note: "Good is under 0.8s",
          status:
            metrics.ttfb == null
              ? "pass"
              : metrics.ttfb <= 800
                ? "pass"
                : metrics.ttfb <= 1800
                  ? "warn"
                  : "fail",
        },
        {
          label: "Page weight",
          value: kb(metrics.transferBytes),
          note: "Good is under 1.5 MB",
          status:
            metrics.transferBytes <= 1_500_000
              ? "pass"
              : metrics.transferBytes <= 3_000_000
                ? "warn"
                : "fail",
        },
        {
          label: "Requests",
          value: String(metrics.requests),
          note: "Good is under 50",
          status:
            metrics.requests <= 50
              ? "pass"
              : metrics.requests <= 85
                ? "warn"
                : "fail",
        },
      ]
    : [];

  const area = SCORE_LABELS.filter((s) => scope.has(s.key as Check["group"]));

  return (
    <div className="space-y-3">
      {/* One panel with the score, the tally and the measured numbers, laid
          out exactly like a category section so Technical does not read as a
          different product. */}
      {((health && area[0]) || (showMetrics && headline.length > 0)) && (
        <Card panel hover={false}>
          {health && area[0] && (
            <ScoreHeader
              label={area[0].label}
              value={health[area[0].key]}
              headline={
                failed > 0
                  ? `${failed} ${failed === 1 ? "check is" : "checks are"} failing`
                  : warned > 0
                    ? `Nothing failing, ${warned} to watch`
                    : "Everything here passes"
              }
              sub={`${failed} failing · ${warned} to watch · ${
                checks.length - failed - warned
              } passing`}
              last={!(showMetrics && headline.length > 0)}
            />
          )}


          {/* core metrics as a hairline-separated row, like the landing audit */}
          {showMetrics && headline.length > 0 && (
            <Zone last>
              <p className="t-label text-ash">Measured on a real load</p>
              <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
                {headline.map((m) => (
                  <div key={m.label} className="rule-t pt-4">
                    <dt className="t-label flex items-center gap-1.5 text-ash">
                      <span
                        className={cn(
                          "size-[6px] shrink-0",
                          m.status === "fail"
                            ? "bg-orange"
                            : m.status === "warn"
                              ? "bg-ash"
                              : "bg-ink/25",
                        )}
                      />
                      {m.label}
                    </dt>
                    <dd
                      className={cn(
                        "display mt-2.5 text-[clamp(1.4rem,2.4vw,1.9rem)] leading-none",
                        m.status === "fail" ? "text-orange" : "text-ink",
                      )}
                    >
                      {m.value}
                    </dd>
                    {m.note && (
                      <p className="t-meta mt-2 text-ash">{m.note}</p>
                    )}
                  </div>
                ))}
              </dl>
            </Zone>
          )}
        </Card>
      )}

      {/* what to fix, with the measured saving */}
      {opportunities.length > 0 && (
        <div>
          <p className="t-label mb-4 text-ink">Worth fixing, biggest first</p>
          <ul className="space-y-2.5">
            {opportunities.map((o, i) => (
              <motion.li
                key={o.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: Math.min(i, 5) * 0.05, ease: EASE }}
                className="hair group grid gap-4 rounded-[12px] bg-white/60 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ink/20 hover:bg-white md:grid-cols-[132px_1fr] md:p-6"
              >
                {/* the saving, as the headline of the row */}
                <div className="flex items-baseline gap-2 md:block">
                  {o.savingsBytes || o.savingsMs ? (
                    <>
                      <p className="display text-[26px] leading-none text-orange">
                        −{o.savingsBytes ? kb(o.savingsBytes) : ms(o.savingsMs ?? 0)}
                      </p>
                      {o.savingsBytes && o.savingsMs ? (
                        <p className="t-meta mt-1.5 text-ash">
                          about {ms(o.savingsMs)} faster
                        </p>
                      ) : (
                        <p className="t-meta mt-1.5 text-ash">saved</p>
                      )}
                    </>
                  ) : (
                    <p className="t-label text-ash">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
                    <p className="text-[14.5px] font-medium tracking-[-0.01em] text-ink">
                      {o.title}
                    </p>
                    <span className="t-label shrink-0 rounded-[4px] bg-ink/[0.06] px-1.5 py-1 text-graphite">
                      {o.effort} effort
                    </span>
                  </div>

                  <p className="mt-2 text-[13px] leading-[1.6] text-graphite">
                    {o.detail}
                  </p>

                  {o.items?.length ? (
                    <ul className="mt-3 space-y-1 border-t border-ink/8 pt-3">
                      {o.items.map((item, j) => (
                        <li key={j} className="t-meta truncate text-ash">
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      )}

      {/* grouped checks */}
      <div className="space-y-2">
        {GROUPS.filter((g) => scope.has(g.key)).map((g) => {
          const items = checks
            .filter((c) => c.group === g.key)
            .sort((a, b) => RANK[a.status] - RANK[b.status]);
          if (!items.length) return null;
          return <Group key={g.key} label={g.label} items={items} />;
        })}
      </div>
    </div>
  );
}

function Group({ label, items }: { label: string; items: Check[] }) {
  const issues = items.filter((c) => c.status !== "pass");
  const [open, setOpen] = useState(true);
  const [showPassed, setShowPassed] = useState(true);

  const visible = open ? (showPassed ? items : issues) : [];
  const passedCount = items.length - issues.length;

  return (
    <div className="hair overflow-hidden rounded-[12px] bg-white/60 transition-colors duration-300 hover:bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-5 py-4 text-left"
      >
        <span className="text-[13.5px] font-medium tracking-[-0.01em] text-ink">
          {label}
        </span>
        <span className="flex gap-1.5">
          {items.some((c) => c.status === "fail") && (
            <span className="t-label rounded-[4px] bg-orange px-1.5 py-0.5 text-white">
              {items.filter((c) => c.status === "fail").length}
            </span>
          )}
          {items.some((c) => c.status === "warn") && (
            <span className="t-label rounded-[4px] bg-ink/10 px-1.5 py-0.5 text-ink">
              {items.filter((c) => c.status === "warn").length}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "ml-auto size-4 text-ash transition-transform duration-300",
            open && "rotate-180",
          )}
          strokeWidth={1.8}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="overflow-hidden"
          >
            <ul className="border-t border-ink/8">
              {visible.map((c) => (
                <li
                  key={c.id}
                  className="grid gap-3 border-b border-ink/8 px-4 py-3.5 last:border-b-0 md:grid-cols-12 md:items-baseline"
                >
                  <div className="flex items-center gap-2.5 md:col-span-3">
                    <span
                      className={cn("size-[7px] rounded-full", dot[c.status])}
                    />
                    <span className="text-[13px] font-medium text-ink">
                      {c.label}
                    </span>
                  </div>

                  <div className="md:col-span-2">
                    <span
                      className={cn(
                        "t-meta rounded-[4px] px-1.5 py-1",
                        chip[c.status],
                      )}
                    >
                      {c.value ?? c.status}
                    </span>
                  </div>

                  <div className="md:col-span-7">
                    <p className="text-[12.5px] leading-[1.55] text-graphite">
                      {c.detail}
                    </p>
                    {c.status !== "pass" && c.fix && (
                      <p className="mt-1.5 text-[12.5px] leading-[1.55] text-ink">
                        <span className="t-label mr-2 text-orange">Fix</span>
                        {c.fix}
                      </p>
                    )}
                  </div>
                </li>
              ))}

              {passedCount > 0 && (
                <li className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setShowPassed((v) => !v)}
                    className="t-label text-ash transition-colors hover:text-ink"
                  >
                    {showPassed
                      ? "Hide passing checks"
                      : `Show ${passedCount} passing check${passedCount === 1 ? "" : "s"}`}
                  </button>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
