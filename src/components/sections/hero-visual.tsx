"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { AnnotatedShot } from "@/components/sections/site-demo";
import { DEMOS } from "@/lib/demos";

const EASE = [0.22, 1, 0.36, 1] as const;
const ORANGE = "#ff5a25";

/**
 * A real analysis, on a real page, running beside the input box.
 *
 * The screenshot is framer.com, captured with this product's own browser
 * pipeline, so the demo is the thing itself rather than an illustration of
 * it. The pins sit on genuine coordinates of that capture — they come from
 * `DEMOS.framer.pins`, so the hero and the rest of the page can never drift
 * apart — and the notes are plain observations: what is on the page, not
 * judgements about somebody else's business.
 */

const SITE = DEMOS.framer;

const STAGES = [
  {
    key: "open",
    label: `Opening ${SITE.host}`,
    sub: "Real browser · fonts, scripts and images settled",
  },
  {
    key: "shoot",
    label: "Photographing it, section by section",
    sub: "1100 × 739 · first view captured",
  },
  {
    key: "pin",
    label: "Pinning findings to real elements",
    sub: "4 placed on the page itself",
  },
  {
    key: "score",
    label: "Writing the report",
    sub: "Design · Copy · Conversion · Trust",
  },
] as const;

type Stage = (typeof STAGES)[number]["key"];

const SCORE = 82;

const CATEGORIES = [
  { label: "Design", value: 96 },
  { label: "Copy", value: 84 },
  { label: "Conversion", value: 71 },
  { label: "Trust", value: 79 },
];

/** Each finding points back at the pin it came from, so the report and the
    page are visibly the same object. */
const FINDINGS = [
  { pin: 2, text: "Two buttons compete for the same first click" },
  { pin: 3, text: "Cookie prompt sits over the hero on load" },
  { pin: 1, text: "Headline runs two lines before any proof" },
];

export function HeroVisual() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);

  /* One clock drives everything, so the caption and the artwork can never
     disagree about what is happening. */
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setStep((n) => (n + 1) % STAGES.length), 2800);
    return () => clearInterval(id);
  }, [reduced]);

  const index = reduced ? STAGES.length - 1 : step;
  const stage: Stage = STAGES[index].key;
  const scored = stage === "score";
  const shooting = stage === "shoot";

  return (
    <div className="relative w-full">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.9, ease: EASE }}
        className="relative overflow-hidden rounded-[14px] border border-white/12 bg-white shadow-[0_40px_90px_-40px_rgba(0,0,0,0.85)]"
      >
        {/* ---------------- browser chrome ---------------- */}
        <div className="flex items-center gap-2 border-b border-ink/[0.07] px-3.5 py-2.5">
          <span className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-[6px] rounded-full bg-ink/12" />
            ))}
          </span>
          <span className="ml-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-[5px] bg-ink/[0.05] px-2.5 py-1 text-[10px] text-ash">
            <Lock />
            <span className="truncate">{SITE.host}</span>
          </span>

          <AnimatePresence mode="wait">
            <motion.span
              key={scored ? "done" : "live"}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.25 }}
              className="t-label flex shrink-0 items-center gap-1.5 text-ash"
            >
              {scored ? (
                <>
                  <span
                    className="grid size-3 place-items-center rounded-full text-white"
                    style={{ background: ORANGE }}
                  >
                    <Check className="size-2" strokeWidth={4} />
                  </span>
                  Report ready
                </>
              ) : (
                <>
                  <motion.span
                    className="block size-3 rounded-full border-[1.5px] border-ink/12 border-t-orange"
                    animate={reduced ? {} : { rotate: 360 }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
                  />
                  Analyzing
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* ---------------- the page ---------------- */}
        <div className="relative">
          {/* the capture steps back as the report comes forward */}
          <motion.div
            animate={{ scale: scored && !reduced ? 0.985 : 1 }}
            transition={{ duration: 0.7, ease: EASE }}
            className="origin-top"
          >
            <AnnotatedShot
              src={SITE.src}
              alt={`${SITE.host} captured by PageWisr`}
              pins={SITE.pins}
              phase={
                stage === "open" ? "loading" : shooting ? "shooting" : "pinned"
              }
              rounded="rounded-none"
              sizes="(max-width: 1024px) 90vw, 620px"
              priority
            />
          </motion.div>

          {/* ---------------- the report, sliding over the page ---------------- */}
          <AnimatePresence>
            {scored && (
              <motion.aside
                initial={{ opacity: 0, x: 34 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 34 }}
                transition={{ duration: 0.55, ease: EASE }}
                className="absolute top-3 right-3 w-[44%] overflow-hidden rounded-[10px] border border-ink/10 bg-white/95 p-3.5 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.65)] backdrop-blur-sm"
              >
                <div className="flex items-start justify-between">
                  <p className="t-label text-ash">PageWisr score</p>
                  <motion.span
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, delay: 0.75, ease: EASE }}
                    className="rounded-[4px] bg-ink/[0.06] px-1.5 py-[2px] text-[8px] tracking-[0.06em] text-graphite uppercase"
                  >
                    {SITE.host}
                  </motion.span>
                </div>

                <div className="mt-1.5 flex items-end gap-1">
                  <Ticker to={SCORE} run={scored} className="text-[30px] text-ink" />
                  <span className="t-meta pb-1 text-ash">/100</span>
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.9, ease: EASE }}
                    className="mb-1 ml-auto text-[8.5px] tracking-[0.05em] text-ash uppercase"
                  >
                    3 fixes ranked
                  </motion.span>
                </div>

                <div className="mt-3.5 space-y-2">
                  {CATEGORIES.map((c, i) => (
                    <div key={c.label}>
                      <div className="flex items-baseline justify-between">
                        <span className="text-[9px] tracking-[-0.01em] text-graphite">
                          {c.label}
                        </span>
                        <span className="display text-[9.5px] text-ink tabular-nums">
                          {c.value}
                        </span>
                      </div>
                      <span className="mt-1 block h-[2px] w-full rounded-full bg-ink/[0.08]">
                        <motion.span
                          className="block h-[2px] rounded-full"
                          style={{
                            originX: 0,
                            background: c.value < 80 ? ORANGE : "#111111",
                          }}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: c.value / 100 }}
                          transition={{
                            duration: 0.9,
                            delay: 0.25 + i * 0.08,
                            ease: EASE,
                          }}
                        />
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3.5 space-y-1.5 border-t border-ink/[0.07] pt-3">
                  {FINDINGS.map((f, i) => (
                    <motion.p
                      key={f.text}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.6 + i * 0.14,
                        ease: EASE,
                      }}
                      className="flex items-start gap-1.5 text-[9px] leading-[1.45] text-graphite"
                    >
                      <span
                        className="mt-[1px] grid size-2.5 shrink-0 place-items-center rounded-full text-[6.5px] font-medium text-white"
                        style={{ background: ORANGE }}
                      >
                        {f.pin}
                      </span>
                      {f.text}
                    </motion.p>
                  ))}
                </div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4, delay: 1.05 }}
                  className="mt-3 flex items-center justify-between border-t border-ink/[0.07] pt-2.5"
                >
                  <span className="text-[8.5px] text-ash">11 checks · 8 passed</span>
                  <span className="flex items-center gap-1 text-[8.5px] font-medium text-ink">
                    Open full report
                    <span aria-hidden>→</span>
                  </span>
                </motion.div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>

        {/* ---------------- what is happening, in words ---------------- */}
        <div className="flex items-center gap-2.5 border-t border-ink/[0.07] px-3.5 py-2.5">
          <motion.span
            className="size-1.5 shrink-0 rounded-full"
            style={{ background: ORANGE }}
            animate={reduced ? {} : { opacity: [1, 0.35, 1], scale: [1, 0.8, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />

          <div className="min-w-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: EASE }}
                className="flex min-w-0 items-baseline gap-2"
              >
                <span className="truncate text-[10.5px] text-graphite">
                  {STAGES[index].label}
                </span>
                <span className="hidden truncate text-[9.5px] text-ash sm:block">
                  {STAGES[index].sub}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          <span className="flex shrink-0 gap-1">
            {STAGES.map((s, i) => (
              <span
                key={s.key}
                className="relative h-[3px] w-4 overflow-hidden rounded-full bg-ink/[0.10]"
              >
                <motion.span
                  className="absolute inset-0 rounded-full"
                  style={{ background: ORANGE, originX: 0 }}
                  animate={{ scaleX: i <= index ? 1 : 0 }}
                  transition={{ duration: i === index ? 0.5 : 0.25, ease: EASE }}
                />
              </span>
            ))}
          </span>
        </div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Lock() {
  return (
    <svg viewBox="0 0 24 24" className="size-2.5 shrink-0" aria-hidden>
      <path
        d="M7 10V7a5 5 0 0 1 10 0v3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="4" y="10" width="16" height="10" rx="2.5" fill="currentColor" />
    </svg>
  );
}

/** Counts to a number each time it is asked to run, not once on mount. */
function Ticker({
  to,
  run,
  duration = 900,
  className = "text-[30px]",
}: {
  to: number;
  run: boolean;
  duration?: number;
  className?: string;
}) {
  const [n, setN] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (!run) {
        setN(0);
        return;
      }
      const t = Math.min(1, (now - start) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to, duration]);

  return (
    <span className={`display leading-none tabular-nums ${className}`}>{n}</span>
  );
}
