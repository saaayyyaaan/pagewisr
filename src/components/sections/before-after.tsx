"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Label } from "@/components/ui/marks";
import { CountUp } from "@/components/ui/count-up";
import { Reveal, RevealLines, part } from "@/components/ui/reveal";
import { Button } from "@/components/ui/button";
import { Compare } from "@/components/ui/compare";
import { AGENTS } from "@/components/ui/tool-marks";
import { demoFontVars } from "@/lib/demo-fonts";
import {
  CollectionBefore,
  CollectionAfter,
  NewsletterBefore,
  NewsletterAfter,
  AppBefore,
  AppAfter,
} from "./demo-sites";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Four page archetypes, each as it shipped and as the agent rewrote it.
 *
 * `faults` is ordered: item one is the element wearing marker 1 on the before
 * page. The sentences live out here rather than beside the markers because a
 * label floated over a 490px mock lands on top of the copy it is accusing.
 */
const SITES = [
  {
    tab: "Product grid",
    fixed: "A type scale, real prices and photography you can judge",
    Before: CollectionBefore,
    After: CollectionAfter,
    score: { before: 52, after: 94 },
    faults: [
      "1,128 products and a single sort dropdown — nothing to narrow by price, type or stock",
      "“From $38.00” on every card, with no option shown anywhere that explains the “from”",
      "47 pages of pagination as the only route through the catalogue",
    ],
    deltas: [
      { label: "Conversion", value: 24 },
      { label: "Design", value: 18 },
      { label: "Trust", value: 16 },
      { label: "Copy", value: 11 },
    ],
  },
  {
    tab: "Newsletter",
    fixed: "Names the writer, the schedule and what lands in the inbox",
    Before: NewsletterBefore,
    After: NewsletterAfter,
    score: { before: 44, after: 96 },
    faults: [
      "“Get the latest posts delivered right to your inbox” — never says what arrives, or how often",
      "Privacy boilerplate standing where the actual promise should be",
      "The archive's newest post is five months old, and nobody is named as the writer",
    ],
    deltas: [
      { label: "Conversion", value: 31 },
      { label: "Copy", value: 23 },
      { label: "Trust", value: 17 },
      { label: "Design", value: 10 },
    ],
  },
  {
    tab: "App landing",
    fixed: "Shows the app, and names the one thing it does better",
    Before: AppBefore,
    After: AppAfter,
    score: { before: 49, after: 93 },
    faults: [
      "“The all-in-one fitness tracking app” names a category, not a reason to install",
      "A grey placeholder box standing in for the one thing a visitor wants — the app itself",
      "Three bullets that all say “powerful and easy to use” where the proof should be",
    ],
    deltas: [
      { label: "Conversion", value: 22 },
      { label: "Design", value: 19 },
      { label: "Copy", value: 18 },
      { label: "Trust", value: 12 },
    ],
  },
];

/** What the agent is doing while that happens. */
const AGENT_STEPS = [
  "Rendering the page in a headless browser",
  "Measuring hierarchy, contrast & cognitive friction",
  "Detecting competing CTAs & vague copy",
  "Generating the optimized UI with proven fixes",
];

export function BeforeAfter() {
  const [i, setI] = useState(0);
  const f = SITES[i];
  const { Before, After } = f;
  const delta = f.score.after - f.score.before;

  return (
    /* The demo typefaces are scoped to this section — see
       `src/lib/demo-fonts.ts` for why they are not in the root layout. */
    <section
      id="progress"
      className={`bg-offwhite section-y ${demoFontVars}`}
    >
      <div className="shell">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-2">
            <Reveal>
              <Label>The rewrite</Label>
            </Reveal>
          </div>
          <div className="lg:col-span-7">
            <h2 className="display t-medium">
              <RevealLines
                lines={[
                  <span key="1">It doesn&apos;t just tell you.</span>,
                  <span key="2" className="text-ash italic">
                    It visualizes the fix.
                  </span>,
                ]}
              />
            </h2>
          </div>
          <div className="flex items-end lg:col-span-3">
            <Reveal delay={0.15}>
              <p className="measure-sm text-[13.5px] leading-[1.55] text-graphite">
                Drag the handle across the frame. Left is the page as it
                shipped, with every fault marked on the element that has it.
                Right is what the agent rewrote it into.
              </p>
            </Reveal>
          </div>
        </div>

        {/* which page */}
        <Reveal className="mt-12 md:mt-16">
          <div className="flex flex-wrap items-center gap-2">
            {SITES.map((r, n) => (
              <button
                key={r.tab}
                type="button"
                onClick={() => setI(n)}
                aria-pressed={n === i}
                className={`rounded-[9px] border px-3.5 py-2 text-[12.5px] tracking-[-0.01em] transition-colors duration-300 ${
                  n === i
                    ? "border-ink/20 bg-white text-ink"
                    : "border-transparent text-ash hover:text-ink"
                }`}
              >
                {r.tab}
              </button>
            ))}
          </div>
        </Reveal>

        {/* the frame */}
        <Reveal y={40} className="mt-4">
          <div className="dark-zone hair overflow-hidden rounded-[14px] bg-[#0b0d12] p-3 md:p-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={f.tab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                <Compare
                  className="min-h-[500px] border border-white/[0.08] md:min-h-[540px]"
                  beforeLabel="Before"
                  afterLabel="After"
                  before={<Before />}
                  after={<After />}
                />
              </motion.div>
            </AnimatePresence>

            {/* what the markers on the before page are pointing at */}
            <ol
              key={`faults-${f.tab}`}
              className="mt-4 grid gap-x-6 gap-y-2 px-1 sm:grid-cols-3"
            >
              {f.faults.map((t, n) => (
                <li key={t} className="flex items-start gap-2">
                  <span className="mt-[1px] grid size-4 shrink-0 place-items-center rounded-full bg-orange font-mono text-[9px] leading-none text-white">
                    {n + 1}
                  </span>
                  <span className="text-[11.5px] leading-[1.45] text-white/50">
                    {t}
                  </span>
                </li>
              ))}
            </ol>

            {/* the two scores, and the one-line reason for the gap */}
            <div className="mt-4 flex flex-wrap items-end justify-between gap-6 border-t border-white/[0.08] px-1 pt-4 pb-1">
              <div className="flex items-end gap-6">
                <Score
                  key={`b-${f.tab}`}
                  label="Before"
                  value={f.score.before}
                  muted
                />
                <div className="flex items-end gap-1.5 pb-1">
                  <ArrowUpRight className="size-4 text-orange" strokeWidth={2} />
                  <CountUp
                    key={`d-${f.tab}`}
                    to={delta}
                    className="display text-[clamp(1.4rem,2.4vw,2rem)] text-orange"
                  />
                </div>
                <Score key={`a-${f.tab}`} label="After" value={f.score.after} />
              </div>

              <p className="max-w-[44ch] text-right text-[12.5px] leading-[1.5] text-white/50">
                {f.fixed}
              </p>
            </div>
          </div>
        </Reveal>

        {/* deltas */}
        <motion.div
          /* Keyed on the tab, so switching tabs replays the stagger */
          key={`deltas-${f.tab}`}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
          }}
          className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {f.deltas.map((d) => (
            <motion.div key={d.label} variants={part} className="group">
              <div className="hair flex items-center justify-between rounded-[10px] bg-white px-5 py-4 transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_16px_36px_-26px_rgba(0,0,0,0.4)]">
                <span className="t-label text-ash">{d.label}</span>
                <span className="flex items-center gap-1.5">
                  <ArrowUpRight
                    className="size-4 text-orange transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={2}
                  />
                  <span className="display text-[20px] text-ink">
                    +{d.value}
                  </span>
                </span>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* who did the work */}
        <Reveal delay={0.1} className="mt-3">
          <div className="dark-zone grain overflow-hidden rounded-[12px] bg-void p-5 text-white md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div>
                <span className="t-label flex items-center gap-2.5 text-white/45">
                  {/* the pulse is the only thing that says "still running" */}
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange opacity-70" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-orange" />
                  </span>
                  An agent does this, not a checklist
                </span>

                <p className="measure mt-4 text-[14px] leading-[1.6] text-white/60">
                  PageWisr drives a real browser, analyzes visual hierarchy and
                  friction points, and delivers precise design and copy fixes.
                  You can inspect the live rendered improvements and deploy
                  immediately.
                </p>
              </div>

              <ol className="grid gap-2">
                {AGENT_STEPS.map((s, n) => (
                  <li
                    key={s}
                    className="flex items-center gap-2.5 text-[12px] text-white/50"
                  >
                    <span className="t-meta w-4 shrink-0 text-white/25">
                      0{n + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-5">
              <span className="t-label mr-1 text-white/35">Prompts for</span>
              {AGENTS.map(({ name, Mark }) => (
                <span
                  key={name}
                  className="group inline-flex items-center gap-2 rounded-[8px] border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-[12px] text-white/60 transition-all duration-300 hover:-translate-y-px hover:border-white/30 hover:bg-white/[0.08] hover:text-white"
                >
                  <Mark className="size-3.5 text-white/45 transition-colors duration-300 group-hover:text-orange" />
                  {name}
                </span>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.15} className="mt-12 md:mt-14">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/8 pt-8">
            <p className="measure text-[13.5px] leading-[1.55] text-graphite">
              Scan again after you ship. Every run is kept, so you can see
              exactly which changes moved the number.
            </p>
            <Button href="/analyze" variant="ink" size="md">
              Get your first score
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Score({
  label,
  value,
  muted = false,
}: {
  label: string;
  value: number;
  muted?: boolean;
}) {
  return (
    <span className="flex flex-col">
      <span className="t-label text-white/35">{label}</span>
      <span className="mt-1 flex items-end gap-1">
        <CountUp
          to={value}
          className={`display text-[clamp(1.4rem,2vw,1.9rem)] ${
            muted ? "text-white/40" : "text-white"
          }`}
        />
        <span className="t-meta pb-1 text-white/30">/100</span>
      </span>
    </span>
  );
}
