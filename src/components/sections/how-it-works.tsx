"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Label } from "@/components/ui/marks";
import {
  Reveal,
  RevealLines,
  Stagger,
  StaggerItem,
  part,
} from "@/components/ui/reveal";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Button } from "@/components/ui/button";
import {
  CaptureStep,
  MeasureStep,
  ReadStep,
  ShipStep,
} from "@/components/sections/how-visuals";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * What the product actually does, in the order it does it, with the outcome
 * of each step stated in the reader's terms rather than ours.
 *
 * The four visuals are miniatures of the real interface, not icons: showing
 * the work is the argument, because "an AI looked at your site" is only
 * worth anything if you can see what it looked at.
 */
const STEPS = [
  {
    n: "01",
    title: "We open your page in a real browser",
    body: "Not a crawl of your HTML. A full render on desktop and on a phone, with your JavaScript executed, your fonts loaded and your images decoded — the page as a visitor actually receives it.",
    outcome: "Catches what source-only tools cannot see",
    visual: <CaptureStep />,
  },
  {
    n: "02",
    title: "Everything is measured before anything is judged",
    body: "Load time, layout shift, tap targets, contrast, alt text, link health, page weight. Every number comes from that render, and anything we could not measure is marked unknown rather than guessed.",
    outcome: "Facts first, so the opinions have something to stand on",
    visual: <MeasureStep />,
  },
  {
    n: "03",
    title: "The page is read the way a visitor reads it",
    body: "Design, copy, positioning, trust and conversion — scored against what good looks like for your kind of site. Every finding is pinned to the exact element it is about, with a crop of your own page beside it.",
    outcome: "You see the problem, not a description of it",
    visual: <ReadStep />,
  },
  {
    n: "04",
    title: "Each fix ships as a prompt you can paste",
    body: "Every recommendation comes with context, the task, the constraints and how to know it worked — written for Claude, Cursor, Codex or Gemini. Scan again afterwards and the score tells you if it landed.",
    outcome: "From diagnosis to shipped change in one sitting",
    visual: <ShipStep />,
  },
];

/** Who it changes the day for, and how. */
const AUDIENCES = [
  {
    who: "Founders",
    line: "Know why visitors leave",
    body: "You have a page you cannot see objectively any more. This tells you which part loses people, ranked by what it costs you — not a list of 40 lint warnings.",
  },
  {
    who: "Developers",
    line: "Skip the audit write-up",
    body: "Measured performance and accessibility with the offending element attached, then a paste-ready prompt per fix. The diagnosis and the patch arrive together.",
  },
  {
    who: "Designers",
    line: "Argue with evidence",
    body: "Typography, hierarchy, spacing and colour reviewed against the render, with a crop of the exact element. Something concrete to put in front of a stakeholder.",
  },
  {
    who: "Marketers",
    line: "Find the leak in the funnel",
    body: "A CRO teardown of the path from landing to converting — where people stall, which objections go unanswered, and the tests worth running next.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="bg-offwhite section-y">
      <div className="shell">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-2">
            <Reveal>
              <Label>How it works</Label>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <h2 className="display t-medium">
              <RevealLines
                lines={[
                  <span key="1" className="text-ash">
                    Four steps, about a minute,
                  </span>,
                  <span key="2" className="text-ink">
                    and nothing invented.
                  </span>,
                ]}
              />
            </h2>
          </div>

          <div className="flex items-end lg:col-span-3">
            <Reveal delay={0.15}>
              <p className="measure-sm text-[13.5px] leading-[1.55] text-graphite">
                Every claim in your report traces back to something on this
                page. Here is what happens between pasting a URL and getting
                one.
              </p>
            </Reveal>
          </div>
        </div>

        {/* the four steps */}
        <div className="mt-14 space-y-3 md:mt-20">
          {STEPS.map((s, i) => (
            <Step key={s.n} {...s} flip={i % 2 === 1} />
          ))}
        </div>

        {/* who it changes the day for */}
        <div className="mt-20 md:mt-28">
          <Reveal>
            <h3 className="display text-[clamp(1.4rem,2.4vw,2.1rem)] text-ink">
              What that gets you
            </h3>
          </Reveal>

          <Stagger className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCES.map((a) => (
              <StaggerItem key={a.who}>
                <SpotlightCard
                  radius={220}
                  className="flex flex-col p-5 md:p-6"
                >
                  <motion.div
                    variants={part}
                    className="flex items-center justify-between"
                  >
                    <span className="t-label text-ash transition-colors duration-300 group-hover:text-ink">
                      {a.who}
                    </span>
                    <ArrowUpRight
                      className="size-3.5 -translate-x-1 text-ash opacity-0 transition-all duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:text-orange group-hover:opacity-100"
                      strokeWidth={2}
                    />
                  </motion.div>

                  <motion.p
                    variants={part}
                    className="display mt-6 text-[clamp(1.05rem,1.5vw,1.35rem)] text-ink"
                  >
                    {a.line}
                  </motion.p>

                  <motion.div variants={part} className="mt-auto pt-5">
                    <span className="mb-4 block h-px w-full bg-ink/8">
                      <span className="block h-px w-full origin-left scale-x-0 bg-orange/40 transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
                    </span>
                    <p className="text-[13px] leading-[1.6] text-graphite">
                      {a.body}
                    </p>
                  </motion.div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </Stagger>

          <Reveal delay={0.15}>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/8 pt-8">
              <p className="measure text-[13.5px] leading-[1.55] text-graphite">
                Run it on your own page and see which of these you recognise.
              </p>
              <Button href="/analyze" variant="ink" size="md">
                Analyze my website
              </Button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** One step: the miniature on one side, the claim on the other. */
function Step({
  n,
  title,
  body,
  outcome,
  visual,
  flip,
}: {
  n: string;
  title: string;
  body: string;
  outcome: string;
  visual: React.ReactNode;
  flip: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  /* once: true latches, so the miniature mounts when the step first reaches
     the screen and keeps running — four loops never animate off-screen. */
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const reduced = useReducedMotion();

  /* The card arrives, then its own contents fill in behind it. Driven by
     variants rather than delays so the copy cannot start before the card it
     sits on has finished moving. */
  return (
    <motion.div
      ref={ref}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={{
        hidden: { opacity: 0, y: 26 },
        show: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.7,
            ease: EASE,
            delayChildren: 0.2,
            staggerChildren: 0.07,
          },
        },
      }}
      className="hair group overflow-hidden rounded-[14px] bg-white transition-[border-color,box-shadow] duration-500 hover:border-ink/15 hover:shadow-[0_26px_60px_-42px_rgba(0,0,0,0.45)]"
    >
      <div className="grid items-center gap-8 p-5 md:grid-cols-2 md:gap-12 md:p-8">
        <div className={flip ? "md:order-2" : undefined}>
          <motion.div variants={part} className="flex items-center gap-3">
            <span className="t-meta text-ash">{n}</span>
            {/* A rule that grows out of the step number as the card lands, and
                again on hover — the step index made physical. */}
            <motion.span
              variants={{
                hidden: { scaleX: 0 },
                show: {
                  scaleX: 1,
                  transition: { duration: 0.8, ease: EASE },
                },
              }}
              style={{ originX: 0 }}
              className="h-px w-10 bg-ink/15 transition-[width] duration-500 group-hover:w-16"
            />
          </motion.div>

          <motion.h3
            variants={part}
            className="display mt-3 text-[clamp(1.15rem,2vw,1.6rem)] text-ink"
          >
            {title}
          </motion.h3>

          <motion.p
            variants={part}
            className="mt-4 max-w-lg text-[13.5px] leading-[1.6] text-graphite"
          >
            {body}
          </motion.p>

          <motion.p
            variants={part}
            className="mt-5 flex items-start gap-2.5 border-t border-ink/8 pt-4 text-[13px] leading-[1.5] text-ink"
          >
            <span className="t-label mt-[3px] shrink-0 text-orange">Result</span>
            {outcome}
          </motion.p>
        </div>

        <motion.div
          variants={{
            hidden: { opacity: 0, scale: 0.97 },
            show: {
              opacity: 1,
              scale: 1,
              transition: { duration: 0.8, ease: EASE },
            },
          }}
          className={flip ? "md:order-1" : undefined}
        >
          <div className="hair relative aspect-[4/3] overflow-hidden rounded-[10px] bg-paper">
            {inView || reduced ? visual : null}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
