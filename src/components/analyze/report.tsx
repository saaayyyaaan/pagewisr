"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Copy, Minus, Plus, X } from "lucide-react";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Evidence, Label, Tick } from "@/components/ui/marks";
import { ScoreRing } from "@/components/analyze/score-ring";
import { PageMap, type Pin } from "@/components/analyze/page-map";
import { PageShot } from "@/components/analyze/page-shot";
import { ElementCrop } from "@/components/analyze/element-crop";
import { SectionTour } from "@/components/analyze/section-tour";
import { LinkMap } from "@/components/analyze/link-map";
import {
  ReportNav,
  SectionPager,
  type NavGroup,
  type NavItem,
} from "@/components/analyze/report-nav";
import { Technical } from "@/components/analyze/technical";
import { Card, ScoreHeader, ScoreTile, Zone } from "@/components/analyze/kit";
import type {
  Check as CheckResult,
  Evaluation,
  HealthScores,
  PageEvidence,
  Rect,
  ScoreNote,
} from "@/lib/engine/types";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const SCORE_LABELS: { key: keyof Evaluation["scores"]; label: string }[] = [
  { key: "design", label: "Design" },
  { key: "ux", label: "UX" },
  { key: "copy", label: "Copy" },
  { key: "branding", label: "Branding" },
  { key: "productClarity", label: "Product clarity" },
  { key: "positioning", label: "Positioning" },
  { key: "trust", label: "Trust" },
  { key: "conversionPotential", label: "Conversion" },
  { key: "productIdea", label: "Product idea" },
];

const IMPACT_WEIGHT = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

/** Every score is its own destination, so the tab bar is built, not listed. */
type Tab = {
  key: string;
  label: string;
  /** Which named run of the index this section belongs to. */
  group: "start" | "judged" | "conversion" | "market" | "measured";
  kind: "overview" | "category" | "cro" | "health" | "links" | "page" | "fixes";
  score?: number;
  count?: number;
  categoryKey?: keyof Evaluation["scores"];
  healthKey?: keyof HealthScores;
};

/** One thing worth doing, gathered from everywhere it was mentioned. */
type Fix = {
  id: string;
  title: string;
  detail: string;
  source: string;
  effort?: string;
  impact?: string;
  steps?: string[];
  prompt?: string;
  /** Other sections that raised this same fix, kept for context not repetition. */
  alsoFrom?: string[];
};

export function Report({
  evaluation: e,
  evidence,
  archived = false,
}: {
  /** Null when Google could not write the report. Everything measured still renders. */
  evaluation: Evaluation | null;
  evidence: PageEvidence | null;
  /** A stored report: screenshots were dropped on purpose, not lost. */
  archived?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  // eslint-disable-next-line prefer-const
  let [tab, setTab] = useState<string>("overview");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const tabBar = useRef<HTMLDivElement>(null);

  /* Switching tabs while scrolled halfway down would drop you into the middle
     of the new panel, so come back to the top of it. */
  const openTab = (key: string) => {
    setTab(key);
    requestAnimationFrame(() => {
      tabBar.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const findings = useMemo(
    () =>
      [...(e?.findings ?? [])].sort(
        (a, b) => IMPACT_WEIGHT[a.impact] - IMPACT_WEIGHT[b.impact],
      ),
    [e],
  );

  const blocks = useMemo(() => evidence?.blocks ?? [], [evidence]);
  const blockIds = useMemo(() => new Set(blocks.map((b) => b.id)), [blocks]);

  /* Pins are only drawn where the model anchored a finding to a real element. */
  const pinned = findings.filter(
    (f) => f.anchorBlock != null && blockIds.has(f.anchorBlock),
  );
  const unpinned = findings.filter(
    (f) => f.anchorBlock == null || !blockIds.has(f.anchorBlock),
  );

  const pins = useMemo(() => {
    const map: Record<number, Pin> = {};
    pinned.forEach((f, i) => {
      map[f.anchorBlock as number] = {
        n: i + 1,
        impact: f.impact,
        title: f.what,
      };
    });
    return map;
  }, [pinned]);

  const highCount = findings.filter((f) => f.impact === "HIGH").length;
  const weakest = [...SCORE_LABELS]
    .map((s) => ({ ...s, value: e?.scores?.[s.key] ?? 0 }))
    .sort((a, b) => a.value - b.value)[0];

  /* What the phone render found, so the Phone view has something to say. */
  const MOBILE_CHECKS = new Set([
    "mobile-overflow",
    "tap-targets",
    "mobile-text",
    "zoom",
    "viewport",
  ]);
  const mobileIssues = (evidence?.checks ?? []).filter(
    (c) => MOBILE_CHECKS.has(c.id) && c.status !== "pass",
  );
  const mobilePassing = (evidence?.checks ?? []).filter(
    (c) => MOBILE_CHECKS.has(c.id) && c.status === "pass",
  );
  const mobileMarks = (evidence?.mobile?.smallTapTargets ?? [])
    .filter((t) => t.rect)
    .map((t, i) => ({ n: i + 1, rect: t.rect!, label: `${t.text} — ${t.size}` }));

  const cro = e?.cro;

  /* Every fix, wherever it was raised, gathered in one place — then deduped,
     because the same change surfacing four times reads as four problems. */
  const rawFixes: Fix[] = [
    ...(e?.recommendations ?? []).map((r) => ({
      id: `rec-${r.rank}`,
      title: r.title,
      detail: r.reason,
      source: "Priority",
      effort: r.effort,
      impact: r.impact,
      steps: r.implementationSteps,
      prompt: r.agentPrompt,
    })),
    ...SCORE_LABELS.flatMap(({ key, label }) => {
      const note = e?.scoreNotes?.[key];
      if (!note?.agentPrompt) return [];
      return [
        {
          id: `score-${key}`,
          title: note.improve || `Raise your ${label} score`,
          detail: note.why ?? "",
          source: label,
          steps: note.steps,
          prompt: note.agentPrompt,
        },
      ];
    }),
    ...(e?.visualDesign?.suggestions ?? []).map((s, i) => ({
      id: `design-${i}`,
      title: s.change,
      detail: s.problem,
      source: `Design · ${s.area}`,
    })),
    ...(e?.cro?.frictionPoints ?? []).map((f, i) => ({
      id: `cro-friction-${i}`,
      title: f.fix,
      detail: `${f.problem} ${f.cost}`.trim(),
      source: `CRO · ${f.where}`,
      impact: f.severity,
    })),
    ...(e?.cro?.experiments ?? []).map((x, i) => ({
      id: `cro-exp-${i}`,
      title: x.change,
      detail: x.hypothesis,
      source: `Experiment · ${x.area}`,
      effort: x.effort,
      prompt: x.agentPrompt,
    })),
    ...(evidence?.opportunities ?? []).map((o) => ({
      id: `opp-${o.id}`,
      title: o.title,
      detail: o.detail,
      source: "Measured",
      effort: o.effort,
    })),
  ];

  /* Two entries are the same fix when their titles reduce to the same words.
     The first one wins because the list is already in priority order, but it
     absorbs the other's steps and prompt so nothing useful is thrown away. */
  const allFixes: Fix[] = (() => {
    const seen = new Map<string, Fix>();
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 3)
        .sort()
        .join(" ");

    for (const f of rawFixes) {
      const k = norm(f.title);
      if (!k) continue;
      const hit = seen.get(k);
      if (!hit) {
        seen.set(k, { ...f, alsoFrom: [] });
        continue;
      }
      hit.alsoFrom = [...(hit.alsoFrom ?? []), f.source];
      hit.steps = hit.steps?.length ? hit.steps : f.steps;
      hit.prompt = hit.prompt || f.prompt;
      hit.impact = hit.impact ?? f.impact;
      hit.effort = hit.effort ?? f.effort;
    }
    return [...seen.values()];
  })();

  /* The report is too big for one row of tabs, so it is an index instead:
     a few named groups, each holding a handful of sections. Conversion is not
     listed as a category because the CRO section already covers it in full. */
  const cat = (key: keyof Evaluation["scores"]): Tab | null => {
    if (!e) return null;
    const label = SCORE_LABELS.find((s) => s.key === key)?.label ?? key;
    return {
      key: `c:${key}`,
      label,
      group: "judged",
      kind: "category",
      categoryKey: key,
      score: e.scores?.[key] ?? 0,
    };
  };

  const sections: Tab[] = [
    ...(e ? [{ key: "overview", label: "Summary", group: "start", kind: "overview" } as Tab] : []),
    ...(allFixes.length
      ? [{ key: "fixes", label: "Fix list", group: "start", kind: "fixes", count: allFixes.length } as Tab]
      : []),
    ...(e && findings.length
      ? [{ key: "page", label: "Page review", group: "start", kind: "page", count: findings.length } as Tab]
      : []),

    ...(["design", "ux", "copy", "branding"] as const)
      .map(cat)
      .filter((t): t is Tab => t != null),

    ...(cro
      ? [{ key: "cro", label: "Conversion", group: "conversion", kind: "cro", score: cro.score || undefined } as Tab]
      : []),

    ...(["positioning", "productClarity", "trust", "productIdea"] as const)
      .map(cat)
      .filter((t): t is Tab => t != null),

    ...(evidence?.health
      ? (
          [
            { k: "speed", label: "Speed" },
            { k: "seo", label: "Search" },
            { k: "accessibility", label: "Accessibility" },
            { k: "content", label: "Content" },
          ] as const
        ).map(
          ({ k, label }): Tab => ({
            key: `h:${k}`,
            label,
            group: "measured",
            kind: "health",
            healthKey: k,
            /* Undefined hides the number in the index rather than showing a
               zero we never measured. */
            score: evidence.health![k] ?? undefined,
          }),
        )
      : []),
    ...(evidence?.linkAudit
      ? [{ key: "links", label: "Links", group: "measured", kind: "links" } as Tab]
      : []),
  ];

  const GROUP_LABEL: Record<string, string> = {
    start: "Start here",
    judged: "Craft",
    conversion: "Conversion",
    market: "Market",
    measured: "Technical",
  };

  /* Craft and Market share the "judged" kind, so split them by position. */
  const groupOf = (t: Tab) =>
    t.group === "judged" &&
    ["c:positioning", "c:productClarity", "c:trust", "c:productIdea"].includes(t.key)
      ? "market"
      : t.group;

  const navGroups: NavGroup[] = ["start", "judged", "conversion", "market", "measured"]
    .map((g) => ({
      key: g,
      label: GROUP_LABEL[g],
      items: sections
        .filter((t) => groupOf(t) === g)
        .map((t) => ({ key: t.key, label: t.label, score: t.score, count: t.count })),
    }))
    .filter((g) => g.items.length > 0);

  /* Never sit on a section that has nothing behind it. */
  if (!sections.some((t) => t.key === tab)) tab = sections[0]?.key ?? "overview";
  const current = sections.find((t) => t.key === tab);
  const at = sections.findIndex((t) => t.key === tab);
  const toNav = (t?: Tab): NavItem | undefined =>
    t && { key: t.key, label: t.label, score: t.score, count: t.count };

  return (
    <div className="mt-10 md:mt-14">
      {/* When the browser could not render the page there is no screenshot,
          no element map and no measurements — and the run appears to jump
          straight to a report. Say so, rather than leaving the reader to
          wonder where the picture of their page went. */}
      {evidence && !evidence.screenshot && !archived && (
        <div className="hair mb-3 rounded-[12px] bg-orange/[0.05] p-5">
          <p className="t-label text-orange">Your page could not be rendered</p>
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-[1.6] text-ink">
            {evidence.captureError
              ? `The browser could not open your page: ${evidence.captureError}`
              : "The browser could not photograph your page on this run."}{" "}
            Everything below was read from the page source instead, so there is
            no screenshot, no element map and no speed measurements. Nothing
            here is a fault we found — it is simply what we could not check.
          </p>
        </div>
      )}

      {/* ---------------- verdict ---------------- */}
      {e && (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="dark-zone panel relative isolate bg-void text-white"
      >
        <ShaderBackdrop />

        <div className="relative grid gap-10 p-6 md:grid-cols-[auto_1fr] md:items-center md:gap-12 md:p-10">
          <ScoreRing score={e.overallScore} />

          <div>
            <Label invert>Verdict</Label>
            <h2 className="display mt-4 text-[clamp(1.5rem,2.6vw,2.35rem)] text-white">
              {e.verdict?.biggestProblem}
            </h2>
            <p className="mt-4 max-w-2xl text-[14px] leading-[1.6] text-white/55">
              {e.verdict?.summary}
            </p>

            {e.verdict?.biggestOpportunity && (
              <p className="mt-5 flex max-w-2xl gap-3 border-l-2 border-orange pl-4 text-[13.5px] leading-[1.6] text-white/75">
                <span className="t-label shrink-0 pt-[3px] text-orange">
                  Best move
                </span>
                {e.verdict.biggestOpportunity}
              </p>
            )}

            <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-white/10 pt-6 sm:grid-cols-4">
              <Metric label="Site" value={e.website?.name ?? "—"} />
              <Metric label="Category" value={e.website?.category ?? "—"} />
              <Metric
                label="High impact"
                value={String(highCount)}
                accent={highCount > 0}
              />
              <Metric label="Weakest area" value={weakest?.label ?? "—"} />
            </dl>
          </div>
        </div>
      </motion.section>
      )}

      {/* ---------------- index + section ---------------- */}
      <div
        ref={tabBar}
        style={
          {
            "--report-nav-top": "88px",
          } as React.CSSProperties
        }
        className="mt-3 grid scroll-mt-[96px] gap-4 lg:grid-cols-[248px_1fr] lg:gap-10 md:scroll-mt-[104px]"
      >
        <div className="sticky top-[80px] z-30 bg-offwhite py-2 lg:static lg:z-auto lg:bg-transparent lg:py-0">
          <ReportNav groups={navGroups} active={tab} onSelect={openTab} />
        </div>

        <div className="min-w-0">
          {/* One heading per section, so you always know where you are. */}
          {current && (
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="display text-[clamp(1.3rem,2.4vw,1.9rem)] text-ink">
                {current.label}
              </h2>
              <p className="t-label text-ash">
                {at + 1} of {sections.length}
              </p>
            </div>
          )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.28, ease: EASE }}
          className="space-y-3"
        >
          {tab === "overview" && e && (
            <>
              <Section
                title="Category scores"
                hint="Open any one for the full report behind the number."
              >
                {/* Conversion is not tiled here: the CRO section owns it, and
                    two conversion numbers side by side only raises questions. */}
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {SCORE_LABELS.filter(
                    ({ key }) => key !== "conversionPotential",
                  ).map(({ key, label }, i) => (
                    <ScoreTile
                      key={key}
                      label={label}
                      value={e.scores?.[key] ?? 0}
                      index={i}
                      onOpen={() => openTab(`c:${key}`)}
                    />
                  ))}
                  {cro && (
                    <ScoreTile
                      label="Conversion"
                      value={cro.score}
                      note="Full CRO teardown"
                      index={8}
                      onOpen={() => openTab("cro")}
                    />
                  )}
                </ul>
              </Section>

              {e.whatWorks?.length > 0 && (
                <Section
                  title="What works"
                  hint="The decisions that pay off. Do not break these in a redesign."
                >
                  <ul className="grid gap-3 md:grid-cols-2">
                    {e.whatWorks.map((s, i) => {
                      const rect = blocks.find(
                        (b) => b.id === s.anchorBlock,
                      )?.rect;
                      return (
                        <motion.li
                          key={i}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.5,
                            delay: Math.min(i, 6) * 0.05,
                            ease: EASE,
                          }}
                          whileHover={{ y: -3 }}
                          className="hair group relative overflow-hidden rounded-[12px] bg-white p-5 transition-colors duration-300 hover:border-ink/20 md:p-6"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <span
                              className="t-label inline-flex items-center gap-1.5 rounded-[4px] bg-ink/[0.06] px-1.5 py-1 text-graphite"
                            >
                              <Check className="size-3" strokeWidth={3} />
                              Works
                            </span>
                            <span className="t-meta text-ash">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                          </div>

                          <p className="display mt-5 text-[clamp(1rem,1.4vw,1.3rem)] text-ink">
                            {s.what}
                          </p>

                          {evidence?.screenshot && evidence.page && rect ? (
                            <ElementCrop
                              screenshot={evidence.screenshot}
                              page={evidence.page}
                              rect={rect}
                              impact="LOW"
                              className="mt-4"
                            />
                          ) : null}

                          <div className="mt-4 space-y-3 border-t border-ink/8 pt-4">
                            <div>
                              <p className="t-label text-ash">Why it works</p>
                              <p className="mt-1.5 text-[13px] leading-[1.6] text-graphite">
                                {s.why}
                              </p>
                            </div>
                            {s.keep && (
                              <div>
                                <p className="t-label text-ash">Keep it</p>
                                <p className="mt-1.5 text-[13px] leading-[1.6] text-ink">
                                  {s.keep}
                                </p>
                              </div>
                            )}
                          </div>
                        </motion.li>
                      );
                    })}
                  </ul>
                </Section>
              )}

              {/* Weaknesses used to sit here, but every one of them is already
                  a finding in Page review and a card in the Fix list. Only the
                  things we genuinely could not judge are unique to this view. */}
              {e.unknowns?.length > 0 && (
                <Section
                  title="Not enough evidence"
                  hint="Things we could not judge from the page alone."
                >
                  <List label="Unknowns" items={e.unknowns} />
                </Section>
              )}


            </>
          )}

          {tab === "page" && e && (
            <>
              {blocks.length > 0 &&
                (pinned.length > 0 || !!evidence?.screenshot) && (
                  <Section
                    title="Where it goes wrong"
                    hint="Your actual page. Every issue is drawn on the element it was found on."
                  >
                    <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
                      {/* min-w-0: grid items refuse to shrink past their
                          content by default, which is how a wide screenshot
                          pushes the column over the edge of a phone. */}
                      <div className="min-w-0 lg:col-span-7">
                        <div className="lg:sticky lg:top-[222px]">
                          {evidence?.screenshot && evidence.page ? (
                            <PageShot
                              url={evidence.finalUrl || e.website?.url || ""}
                              desktop={{
                                screenshot: evidence.screenshot,
                                size: evidence.page,
                              }}
                              mobile={
                                evidence.mobile?.screenshot &&
                                evidence.mobile.page
                                  ? {
                                      screenshot: evidence.mobile.screenshot,
                                      size: evidence.mobile.page,
                                    }
                                  : null
                              }
                              blocks={blocks}
                              pins={pins}
                              activeId={active}
                              onSelect={setActive}
                              device={device}
                              onDevice={setDevice}
                              mobileMarks={mobileMarks}
                            />
                          ) : (
                            <PageMap
                              url={e.website?.url ?? evidence?.finalUrl ?? ""}
                              blocks={blocks}
                              pins={pins}
                              activeId={active}
                              onSelect={setActive}
                              note={evidence?.captureError}
                            />
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 lg:col-span-5">
                        {device === "mobile" && evidence?.mobile ? (
                          <MobileIssues
                            issues={mobileIssues}
                            passing={mobilePassing.length}
                            mobile={evidence.mobile}
                          />
                        ) : (
                          <ul>
                        {pinned.map((f, i) => {
                          const isActive = active === f.anchorBlock;
                          const rect = blocks.find(
                            (b) => b.id === f.anchorBlock,
                          )?.rect;
                          return (
                            <li key={i}>
                              <button
                                type="button"
                                onMouseEnter={() =>
                                  setActive(f.anchorBlock ?? null)
                                }
                                onMouseLeave={() => setActive(null)}
                                onFocus={() => setActive(f.anchorBlock ?? null)}
                                onBlur={() => setActive(null)}
                                className={cn(
                                  "w-full border-b border-ink/8 py-4 text-left transition-colors",
                                  isActive && "bg-orange/[0.04]",
                                )}
                              >
                                <div className="flex items-start gap-3">
                                  <span
                                    className={cn(
                                      "mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full text-[10px] font-medium text-white transition-transform duration-300",
                                      f.impact === "HIGH"
                                        ? "bg-orange"
                                        : "bg-ink",
                                      isActive && "scale-110",
                                    )}
                                  >
                                    {i + 1}
                                  </span>

                                  <span className="min-w-0 flex-1">
                                    <span className="block text-[13.5px] leading-[1.4] font-medium text-ink">
                                      {f.what}
                                    </span>

                                    {evidence?.screenshot &&
                                    evidence.page &&
                                    rect ? (
                                      <ElementCrop
                                        screenshot={evidence.screenshot}
                                        page={evidence.page}
                                        rect={rect}
                                        impact={f.impact}
                                        active={isActive}
                                        className="mt-3"
                                      />
                                    ) : null}

                                    {f.anchorText && (
                                      <span className="mt-2 block truncate font-mono text-[11px] text-ash">
                                        “{f.anchorText}”
                                      </span>
                                    )}
                                    <span className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                      <Evidence level={f.confidence} />
                                      <span
                                        className={cn(
                                          "t-label rounded-[4px] px-1.5 py-1",
                                          f.impact === "HIGH"
                                            ? "bg-orange/12 text-orange"
                                            : "bg-ink/8 text-graphite",
                                        )}
                                      >
                                        {f.impact}
                                      </span>
                                    </span>
                                  </span>
                                </div>
                              </button>
                            </li>
                          );
                        })}

                        {unpinned.length > 0 && (
                          <li className="pt-5">
                            <p className="t-label text-ash">Page-wide</p>
                            <ul className="mt-3 space-y-2">
                              {unpinned.map((f, i) => (
                                <li
                                  key={i}
                                  className="flex gap-3 text-[13px] leading-[1.5] text-graphite"
                                >
                                  <Tick className="mt-[6px]" />
                                  {f.what}
                                </li>
                              ))}
                            </ul>
                          </li>
                        )}
                          </ul>
                        )}
                      </div>
                    </div>
                  </Section>
                )}

              {evidence?.sections && evidence.sections.length > 0 && (
                <Section
                  title="Section by section"
                  hint="Every band of the page, in the order a visitor scrolls through it."
                >
                  <SectionTour
                    sections={evidence.sections}
                    notes={e.userJourney ?? []}
                    screenshot={evidence.screenshot}
                    page={evidence.page}
                  />
                </Section>
              )}

            </>
          )}

          {current?.kind === "category" && e && (
            <CategoryReport
              label={current.label}
              value={current.score ?? 0}
              note={e.scoreNotes?.[current.categoryKey!]}
              shot={
                evidence?.screenshot && evidence.page
                  ? {
                      screenshot: evidence.screenshot,
                      page: evidence.page,
                      rect: blocks.find(
                        (b) =>
                          b.id === e.scoreNotes?.[current.categoryKey!]?.anchorBlock,
                      )?.rect,
                    }
                  : undefined
              }
              design={
                current.categoryKey === "design"
                  ? { visual: e.visualDesign, branding: e.branding }
                  : undefined
              }
            />
          )}

          {current?.kind === "health" && evidence?.checks && (
            <Technical
              checks={evidence.checks}
              metrics={evidence.metrics}
              /* Without this the score header silently never rendered, which
                 is why Speed and Search looked unlike every other section. */
              health={evidence.health}
              opportunities={evidence.opportunities}
              groups={[current.healthKey as CheckResult["group"]]}
              showMetrics={current.healthKey === "speed"}
            />
          )}

          {current?.kind === "links" && evidence?.linkAudit && (
            <LinkMap audit={evidence.linkAudit} review={e?.linkReview} />
          )}

          {current?.kind === "cro" && cro && (
            <CroPanel
              cro={cro}
              note={e?.scoreNotes?.conversionPotential}
              shot={
                evidence?.screenshot && evidence.page
                  ? { screenshot: evidence.screenshot, page: evidence.page }
                  : undefined
              }
              blocks={blocks}
            />
          )}


          {tab === "fixes" && (
            <>
              {e?.hero && (
                <Section
                  title="Hero rewrite"
                  hint="The single highest-leverage change on most pages."
                >
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="hair rounded-[12px] bg-offwhite p-5 md:p-6">
                      <span className="t-label inline-flex items-center gap-2 text-ash">
                        <Minus className="size-3" strokeWidth={2.5} />
                        On the page now
                      </span>
                      <p className="display mt-4 text-[clamp(1.1rem,1.8vw,1.5rem)] text-graphite">
                        {e.hero.currentHeadline}
                      </p>
                      <p className="mt-3 text-[13px] leading-[1.55] text-ash">
                        {e.hero.currentSubheadline}
                      </p>
                      <p className="t-label mt-6 text-ash">
                        CTA — {e.hero.primaryCta}
                      </p>
                    </div>

                    <div className="dark-zone rounded-[12px] bg-ink p-5 text-white md:p-6">
                      <span className="t-label inline-flex items-center gap-2 text-orange">
                        <Plus className="size-3" strokeWidth={2.5} />
                        Suggested
                      </span>
                      <p className="display mt-4 text-[clamp(1.1rem,1.8vw,1.5rem)]">
                        {e.hero.betterHeadline}
                      </p>
                      <p className="mt-3 text-[13px] leading-[1.55] text-white/55">
                        {e.hero.betterSubheadline}
                      </p>
                      <p className="t-label mt-6 text-white/45">
                        CTA — {e.hero.betterPrimaryCta}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 max-w-3xl text-[13px] leading-[1.6] text-graphite">
                    {e.hero.reasoning}
                  </p>
                </Section>
              )}

              <Section
                title="Everything worth fixing"
                hint="Ranked by impact. Open one for the steps and the prompt."
              >
                <Card panel hover={false}>
                  <ul>
                    {allFixes.map((f, i) => (
                      <li
                        key={f.id}
                        className="border-b border-ink/8 p-5 last:border-b-0 md:p-7"
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="t-meta text-ash">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span
                            className={cn(
                              "t-label rounded-[5px] px-2 py-1",
                              f.impact === "HIGH"
                                ? "bg-orange text-white"
                                : "bg-ink/10 text-graphite",
                            )}
                          >
                            {f.impact ?? "FIX"}
                          </span>
                          <span className="t-meta text-ash">{f.source}</span>
                          {f.effort && (
                            <span className="t-meta ml-auto text-ash">
                              {f.effort} effort
                            </span>
                          )}
                        </div>

                        <p className="display mt-3 max-w-2xl text-[clamp(1.05rem,1.6vw,1.4rem)] text-ink">
                          {f.title}
                        </p>

                        {(f.detail || f.steps?.length || f.prompt) && (
                          <Details summary="Why, and how to do it">
                            {f.detail && (
                              <p className="mt-4 max-w-2xl text-[13px] leading-[1.6] text-graphite">
                                {f.detail}
                              </p>
                            )}
                            {f.alsoFrom?.length ? (
                              <p className="t-meta mt-3 text-ash">
                                Also raised in {f.alsoFrom.join(", ")}
                              </p>
                            ) : null}
                            {f.steps?.length ? (
                              <ol className="mt-5 space-y-3">
                                {f.steps.map((s, n) => (
                                  <li key={n} className="flex gap-3.5">
                                    <Tick className="mt-[7px]" />
                                    <span className="text-[13px] leading-[1.5] text-graphite">
                                      <span className="t-meta mr-2 text-ash">
                                        {String(n + 1).padStart(2, "0")}
                                      </span>
                                      {s}
                                    </span>
                                  </li>
                                ))}
                              </ol>
                            ) : null}
                            {f.prompt && <CopyPrompt prompt={f.prompt} />}
                          </Details>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
              </Section>

            </>
          )}
          </motion.div>
        </AnimatePresence>

          {/* Read the report straight through without returning to the index. */}
          <SectionPager
            prev={toNav(sections[at - 1])}
            next={toNav(sections[at + 1])}
            onSelect={openTab}
          />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/** What the phone render found, shown beside the phone screenshot. */
function MobileIssues({
  issues,
  passing,
  mobile,
}: {
  issues: CheckResult[];
  passing: number;
  mobile: NonNullable<PageEvidence["mobile"]>;
}) {
  return (
    <div>
      <p className="t-label text-ash">On a 390px phone</p>

      <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-1 border-y border-ink/8 py-3.5">
        <MobileStat
          label="Sideways scroll"
          value={
            mobile.horizontalOverflow ? `${mobile.horizontalOverflow}px` : "none"
          }
          alarm={mobile.horizontalOverflow > 0}
        />
        <MobileStat
          label="Small taps"
          value={String(mobile.smallTapTargets.length)}
          alarm={mobile.smallTapTargets.length > 0}
        />
        <MobileStat
          label="Tiny text"
          value={String(mobile.smallText)}
          alarm={mobile.smallText > 0}
        />
      </dl>

      {issues.length === 0 ? (
        <p className="mt-5 text-[13px] leading-[1.6] text-graphite">
          Nothing is broken on a phone. All {passing} phone checks passed — the
          page fits the screen, the text is readable and everything is big
          enough to tap.
        </p>
      ) : (
        <ul className="mt-2">
          {issues.map((c, i) => (
            <li key={c.id} className="border-b border-ink/8 py-4 last:border-b-0">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full text-[10px] font-medium text-white",
                    c.status === "fail" ? "bg-orange" : "bg-ink",
                  )}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] leading-[1.45] font-medium text-ink">
                    {c.detail}
                  </p>
                  {c.fix && (
                    <p className="mt-1.5 text-[12.5px] leading-[1.55] text-graphite">
                      <span className="t-label mr-2 text-orange">Fix</span>
                      {c.fix}
                    </p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {mobile.smallTapTargets.length > 0 && (
        <div className="mt-6">
          <p className="t-label text-ash">Too small to tap, outlined on the left</p>
          <ul className="mt-3 space-y-1.5">
            {mobile.smallTapTargets.slice(0, 8).map((t, i) => (
              <li
                key={i}
                className="flex items-baseline justify-between gap-3 text-[12.5px] text-graphite"
              >
                <span className="min-w-0 truncate">{t.text}</span>
                <span className="t-meta shrink-0 text-orange">{t.size}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MobileStat({
  label,
  value,
  alarm,
}: {
  label: string;
  value: string;
  alarm: boolean;
}) {
  return (
    <div>
      <dt className="t-label text-ash">{label}</dt>
      <dd
        className={cn(
          "display mt-1 text-[17px]",
          alarm ? "text-orange" : "text-ink",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/**
 * One category, as a single panel divided into zones — the same shape as the
 * audit card on the landing page. The point of the section is the picture of
 * the page with the problem outlined; the words are captions for it.
 */
function CategoryReport({
  label,
  value,
  note,
  shot,
  design,
}: {
  label: string;
  value: number;
  note?: ScoreNote;
  /** The screenshot and the element this score is about, when we could pin it. */
  shot?: { screenshot: string; page: { width: number; height: number }; rect?: Rect };
  design?: {
    visual?: Evaluation["visualDesign"];
    branding?: Evaluation["branding"];
  };
}) {
  return (
    <div className="space-y-3">
      <Card panel hover={false}>
        <ScoreHeader
          label={label}
          value={value}
          headline={note?.why ?? note?.judged ?? "—"}
          sub={note?.why ? note.judged : undefined}
        />

        {/* the page itself, with the thing in question outlined */}
        {shot?.rect && (
          <Zone>
            <div className="flex items-center justify-between gap-4">
              <p className="t-label text-ash">Where it shows</p>
              {note?.anchorText && (
                <p className="t-meta max-w-[60%] truncate text-ash">
                  {note.anchorText}
                </p>
              )}
            </div>
            <ElementCrop
              screenshot={shot.screenshot}
              page={shot.page}
              rect={shot.rect}
              impact={value < 55 ? "HIGH" : "MEDIUM"}
              active
              className="mt-4"
            />
          </Zone>
        )}

        {/* the fix, and nothing else */}
        {note?.improve && (
          <Zone last={!note.agentPrompt}>
            <p className="t-label text-orange">The fix</p>
            <p className="mt-3 max-w-2xl text-[14.5px] leading-[1.5] tracking-[-0.02em] text-ink">
              {note.improve}
            </p>

            {note.steps?.length ? (
              <Details summary={`${note.steps.length} steps`}>
                <ol className="mt-4 space-y-3">
                  {note.steps.map((step, i) => (
                    <li key={i} className="flex gap-3.5">
                      <Tick className="mt-[7px]" />
                      <span className="text-[13px] leading-[1.5] text-graphite">
                        <span className="t-meta mr-2 text-ash">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </Details>
            ) : null}
          </Zone>
        )}

        {note?.agentPrompt && (
          <Zone last>
            <CopyPrompt prompt={note.agentPrompt} />
          </Zone>
        )}
      </Card>

      {/* Design carries the craft review, kept to one line per aspect. */}
      {design?.visual && (
        <Card panel hover={false} index={1}>
          <Zone className="flex flex-wrap items-center gap-3">
            <span className="t-label rounded-[5px] bg-ink px-2 py-1 text-white">
              {design.visual.verdict?.replace(/_/g, " ")}
            </span>
            <p className="max-w-xl text-[13px] leading-[1.55] text-graphite">
              {design.visual.reasoning}
            </p>
          </Zone>

          <Zone last={!design.visual.suggestions?.length} className="!p-0">
            <dl className="grid md:grid-cols-2">
              {(
                [
                  ["Typography", design.visual.typography],
                  ["Spacing and grid", design.visual.spacingAndGrid],
                  ["Hierarchy", design.visual.hierarchy],
                  ["Colour", design.visual.colorPalette],
                  ["Logo", design.branding?.logo],
                  ["Tone of voice", design.branding?.tone],
                ] as const
              )
                .filter(([, text]) => text)
                .map(([k, text], i) => (
                  <div
                    key={k}
                    className={cn(
                      "border-ink/8 p-5 md:p-7",
                      i % 2 === 0 && "md:border-r",
                      i > 1 && "border-t",
                      i === 1 && "border-t md:border-t-0",
                    )}
                  >
                    <dt className="t-label text-ash">{k}</dt>
                    <dd className="mt-2.5 text-[13px] leading-[1.55] text-graphite">
                      {text}
                    </dd>
                  </div>
                ))}
            </dl>
          </Zone>
        </Card>
      )}
    </div>
  );
}

/** A disclosure, so detail is available without being in the way. */
function Details({
  summary,
  children,
}: {
  summary: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2 text-[13px] tracking-[-0.01em] text-ash transition-colors hover:text-ink"
      >
        <span className="grid size-5 shrink-0 place-items-center rounded-[5px] border border-ink/12">
          <Plus
            className={cn(
              "size-3 transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              open && "rotate-45",
            )}
            strokeWidth={1.7}
          />
        </span>
        {summary}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */

/**
 * The CRO teardown. Built around the funnel and the friction crops: you should
 * be able to see where the page loses people before reading a word.
 */
function CroPanel({
  cro,
  note,
  shot,
  blocks,
}: {
  cro: NonNullable<Evaluation["cro"]>;
  note?: ScoreNote;
  shot?: { screenshot: string; page: { width: number; height: number } };
  blocks: PageEvidence["blocks"];
}) {
  const unanswered = cro.objections?.filter((o) => !o.answered) ?? [];

  return (
    <div className="space-y-3">
      <Card panel hover={false}>
        <ScoreHeader
          label="What this page wants"
          value={cro.score}
          headline={cro.primaryAction || cro.summary || note?.why || "—"}
          sub={cro.primaryActionClarity}
        />

        {/* the funnel as a single row of hairline gauges */}
        {cro.funnel?.length > 0 && (
          <Zone last={!cro.trustGaps?.length}>
            <p className="t-label text-ash">The path to converting</p>
            <ol className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {cro.funnel.map((s, i) => (
                <li key={i} className="rule-t pt-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="t-label text-ink">{s.stage}</span>
                    <span
                      className={cn(
                        "t-meta",
                        s.status === "fail"
                          ? "text-orange"
                          : s.status === "warn"
                            ? "text-graphite"
                            : "text-ash",
                      )}
                    >
                      {s.status}
                    </span>
                  </div>
                  <span className="mt-3 block h-px w-full bg-ink/10">
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 1, delay: i * 0.06, ease: EASE }}
                      style={{ originX: 0 }}
                      className={cn(
                        "block h-px",
                        s.status === "fail" ? "bg-orange" : "bg-ink",
                      )}
                    />
                  </span>
                  <p className="mt-3 text-[12.5px] leading-[1.5] text-graphite">
                    {s.note}
                  </p>
                </li>
              ))}
            </ol>
          </Zone>
        )}

        {cro.trustGaps?.length > 0 && (
          <Zone last>
            <p className="t-label text-ash">Proof a buyer cannot find</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {cro.trustGaps.map((g, i) => (
                <li
                  key={i}
                  className="hair flex items-center gap-2.5 rounded-[10px] px-4 py-3"
                >
                  <Tick />
                  <span className="text-[13px] tracking-[-0.01em] text-graphite">
                    {g}
                  </span>
                </li>
              ))}
            </ul>
          </Zone>
        )}
      </Card>

      {/* friction: a picture of the spot, one line about it */}
      {cro.frictionPoints?.length > 0 && (
        <Section
          title="Where visitors stall"
          hint="Each one is a real place on your page."
        >
          <ul className="grid gap-3 md:grid-cols-2">
            {cro.frictionPoints.map((f, i) => {
              const rect = blocks.find((b) => b.id === f.anchorBlock)?.rect;
              return (
                <Card key={i} index={i} className="flex h-full flex-col p-5 md:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="t-label text-ink">{f.where}</span>
                    <span
                      className={cn(
                        "t-label rounded-[5px] px-2 py-1",
                        f.severity === "HIGH"
                          ? "bg-orange text-white"
                          : "bg-ink/10 text-graphite",
                      )}
                    >
                      {f.severity}
                    </span>
                  </div>

                  {shot && rect && (
                    <ElementCrop
                      screenshot={shot.screenshot}
                      page={shot.page}
                      rect={rect}
                      impact={f.severity}
                      className="mt-5"
                    />
                  )}

                  <p className="display mt-5 text-[clamp(1rem,1.35vw,1.25rem)] text-ink">
                    {f.problem}
                  </p>
                  <p className="mt-auto flex gap-3 pt-5 text-[13px] leading-[1.5] text-ink">
                    <span className="t-label mt-[3px] shrink-0 text-ash">Fix</span>
                    {f.fix}
                  </p>
                </Card>
              );
            })}
          </ul>
        </Section>
      )}

      {/* objections as a compact answered / not answered ledger */}
      {cro.objections?.length > 0 && (
        <Section
          title="Questions in the visitor's head"
          hint={`${unanswered.length} of ${cro.objections.length} go unanswered`}
        >
          <Card panel hover={false}>
            <ul>
              {cro.objections.map((o, i) => (
                <li
                  key={i}
                  className="grid gap-x-10 gap-y-2 border-b border-ink/8 p-5 last:border-b-0 md:grid-cols-12 md:p-7"
                >
                  <div className="flex items-start gap-3 md:col-span-6">
                    <span
                      className={cn(
                        "mt-[3px] grid size-5 shrink-0 place-items-center rounded-[5px]",
                        o.answered
                          ? "bg-ink text-white"
                          : "border border-ink/15 text-ash",
                      )}
                    >
                      {o.answered ? (
                        <Check className="size-3" strokeWidth={2.4} />
                      ) : (
                        <X className="size-3" strokeWidth={2.4} />
                      )}
                    </span>
                    <span className="text-[14px] leading-[1.4] tracking-[-0.02em] text-ink">
                      {o.objection}
                    </span>
                  </div>
                  <p className="text-[13px] leading-[1.55] text-graphite md:col-span-6">
                    {o.answered ? o.where : o.fix}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      {/* experiments, one line each until you open them */}
      {cro.experiments?.length > 0 && (
        <Section title="Tests worth running" hint="Ranked by expected lift.">
          <Card panel hover={false}>
            <ul>
              {cro.experiments.map((x, i) => (
                <li
                  key={i}
                  className="border-b border-ink/8 p-5 last:border-b-0 md:p-7"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="t-meta text-ash">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="t-label rounded-[5px] bg-ink/10 px-2 py-1 text-graphite">
                      {x.area}
                    </span>
                    <span className="ml-auto flex items-center gap-1.5">
                      <ArrowUpRight className="size-4 text-orange" strokeWidth={2} />
                      <span className="display text-[20px] text-ink">
                        {x.expectedLift}
                      </span>
                    </span>
                  </div>

                  <p className="display mt-3 text-[clamp(1.05rem,1.6vw,1.4rem)] text-ink">
                    {x.change}
                  </p>

                  <Details summary="Hypothesis, metric and prompt">
                    <p className="mt-4 max-w-2xl text-[13px] leading-[1.6] text-graphite">
                      {x.hypothesis}
                    </p>
                    <dl className="rule-t mt-5 flex flex-wrap gap-x-10 gap-y-3 pt-4">
                      <div>
                        <dt className="t-label text-ash">Metric</dt>
                        <dd className="mt-1.5 text-[13px] text-ink">{x.metric}</dd>
                      </div>
                      <div>
                        <dt className="t-label text-ash">Effort</dt>
                        <dd className="mt-1.5 text-[13px] text-ink">{x.effort}</dd>
                      </div>
                      <div>
                        <dt className="t-label text-ash">Confidence</dt>
                        <dd className="mt-1.5 text-[13px] text-ink">
                          {x.confidence}
                        </dd>
                      </div>
                    </dl>
                    {x.agentPrompt && <CopyPrompt prompt={x.agentPrompt} />}
                  </Details>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}
    </div>
  );
}


function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="hair rounded-[14px] bg-white p-4 sm:p-5 md:p-8"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 sm:mb-7">
        <Label>{title}</Label>
        {hint && <p className="text-[12px] text-ash">{hint}</p>}
      </div>
      {children}
    </motion.section>
  );
}

function Metric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <dt className="t-label text-white/35">{label}</dt>
      <dd
        className={cn(
          "mt-2 truncate text-[14px] font-medium tracking-[-0.01em]",
          accent ? "text-orange" : "text-white",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function List({
  label,
  items,
  accent = false,
}: {
  label: string;
  items?: string[];
  accent?: boolean;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className={cn("t-label", accent ? "text-orange" : "text-ash")}>
          {label}
        </p>
        <span
          className={cn(
            "display text-[19px] leading-none",
            accent ? "text-orange" : "text-ink/25",
          )}
        >
          {String(items?.length ?? 0).padStart(2, "0")}
        </span>
      </div>

      <ul className="mt-4 space-y-px">
        {items?.length ? (
          items.map((item, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: 0.45,
                delay: Math.min(i, 6) * 0.05,
                ease: EASE,
              }}
              className={cn(
                "flex gap-3 rounded-[8px] px-3 py-2.5 text-[13px] leading-[1.5] text-ink transition-colors duration-200",
                accent ? "bg-orange/[0.05] hover:bg-orange/[0.09]" : "hover:bg-ink/[0.03]",
              )}
            >
              <Tick className={cn("mt-[6px] shrink-0", !accent && "bg-ink/25")} />
              {item}
            </motion.li>
          ))
        ) : (
          <li className="px-3 py-2.5 text-[13px] text-ash">Nothing recorded.</li>
        )}
      </ul>
    </div>
  );
}

function CopyPrompt({ prompt }: { prompt: string }) {
  const [copied, setCopied] = useState(false);
  if (!prompt) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(prompt);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
      className="group mt-5 inline-flex h-9 items-center gap-2 rounded-[7px] bg-ink px-4 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-void"
    >
      {copied ? (
        <Check className="size-3.5" strokeWidth={2.2} />
      ) : (
        <Copy className="size-3.5" strokeWidth={2} />
      )}
      {copied ? "Prompt copied" : "Copy agent prompt"}
      {!copied && (
        <ArrowRight
          className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
          strokeWidth={1.8}
        />
      )}
    </button>
  );
}
