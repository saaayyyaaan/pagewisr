"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { DEMOS } from "@/lib/demos";

const EASE = [0.22, 1, 0.36, 1] as const;
const ORANGE = "#ff5a25";
const GREEN = "#12996a";

const loop = (duration: number, delay = 0) => ({
  duration,
  delay,
  repeat: Infinity,
  ease: EASE,
});

/* Miniatures of the real interface. Each one shows the step it illustrates
   actually happening, because the argument of this section is that the work
   is visible. */

const surface = "absolute inset-0 p-4";

/** 01 — the real page, photographed on both devices at once. */
export function CaptureStep() {
  return (
    <div className={surface}>
      <div className="flex h-full items-end justify-center gap-3">
        {/* desktop — a genuine capture of vercel.com */}
        <div className="relative h-[86%] flex-1 overflow-hidden rounded-[6px] bg-white ring-1 ring-ink/[0.08]">
          <div className="flex items-center gap-1 border-b border-ink/[0.06] px-2 py-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-[3px] rounded-full bg-ink/15" />
            ))}
            <span className="ml-1 truncate text-[7px] text-ash">vercel.com</span>
          </div>
          <div className="relative h-[calc(100%-19px)]">
            <Image
              src={DEMOS.vercel.src}
              alt="vercel.com captured on desktop"
              fill
              sizes="(max-width: 768px) 60vw, 320px"
              className="object-cover object-top"
            />
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 h-10"
              style={{
                background: `linear-gradient(180deg,transparent,${ORANGE}3d,transparent)`,
              }}
              animate={{ top: ["-25%", "115%"] }}
              transition={loop(2.4)}
            />
          </div>
        </div>

        {/* phone — the same page, rendered again at 390px */}
        <div className="relative h-[70%] w-[24%] overflow-hidden rounded-[6px] bg-white ring-1 ring-ink/[0.08]">
          <div className="relative h-full">
            <Image
              src={DEMOS.vercel.mobile}
              alt="vercel.com captured on a phone"
              fill
              sizes="120px"
              className="object-cover object-top"
            />
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 h-8"
              style={{
                background: `linear-gradient(180deg,transparent,${ORANGE}3d,transparent)`,
              }}
              animate={{ top: ["-30%", "120%"] }}
              transition={loop(2.4, 0.5)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** 02 — the measurements landing, one after another. */
export function MeasureStep() {
  const rows = [
    { label: "Largest paint", value: "1.7s", tone: GREEN, w: "78%" },
    { label: "Layout shift", value: "0.02", tone: GREEN, w: "92%" },
    { label: "Page weight", value: "3.2 MB", tone: ORANGE, w: "44%" },
    { label: "Tap targets", value: "3 small", tone: ORANGE, w: "58%" },
    { label: "Alt text", value: "100%", tone: GREEN, w: "100%" },
  ];

  return (
    <div className={surface}>
      <div className="flex h-full flex-col justify-center gap-2.5">
        {rows.map((r, i) => (
          <motion.div
            key={r.label}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.15 + i * 0.13, ease: EASE }}
          >
            <div className="flex items-baseline justify-between">
              <span className="text-[8.5px] tracking-[-0.01em] text-graphite">
                {r.label}
              </span>
              <span
                className="display text-[9px] tabular-nums"
                style={{ color: r.tone }}
              >
                {r.value}
              </span>
            </div>
            <span className="mt-1 block h-px w-full bg-ink/10">
              <motion.span
                className="block h-px"
                style={{ background: r.tone, originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: parseFloat(r.w) / 100 }}
                transition={{ duration: 0.9, delay: 0.3 + i * 0.13, ease: EASE }}
              />
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/** 03 — findings pinned to the real elements they are about. */
export function ReadStep() {
  return (
    <div className={surface}>
      <div className="relative h-full overflow-hidden rounded-[6px] ring-1 ring-ink/[0.08]">
        <Image
          src={DEMOS.vercel.src}
          alt="Findings pinned to elements on vercel.com"
          fill
          sizes="(max-width: 768px) 80vw, 380px"
          className="object-cover object-top"
        />

        {/* each box appears, holds, then hands over to the next */}
        {DEMOS.vercel.pins.map((p, i) => (
          <motion.span
            key={p.n}
            aria-hidden
            className="absolute rounded-[2px]"
            style={{
              top: p.top,
              left: p.left,
              width: p.w,
              height: p.h,
              outline: `1.5px solid ${ORANGE}`,
              background: `${ORANGE}12`,
            }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={loop(3.4, i * 0.35)}
          >
            <span
              className="absolute -top-1.5 -left-1.5 grid size-3 place-items-center rounded-full text-[6.5px] font-medium text-white"
              style={{ background: ORANGE }}
            >
              {p.n}
            </span>
          </motion.span>
        ))}

        {/* the note for the first finding */}
        <motion.div
          className="absolute right-2 bottom-2 left-2 rounded-[5px] bg-ink px-2.5 py-2"
          animate={{ opacity: [0, 1, 1, 0], y: [6, 0, 0, 6] }}
          transition={loop(3.4)}
        >
          <p className="text-[8px] leading-[1.4] text-white">
            H1 is two words — it names the category, not the outcome
          </p>
          <p className="mt-1 text-[7.5px] text-white/45">
            vercel.com · hero · h1 · OBSERVED
          </p>
        </motion.div>
      </div>
    </div>
  );
}

/** 04 — the fix, copied and shipped. */
export function ShipStep() {
  return (
    <div className={surface}>
      <div className="flex h-full flex-col justify-center">
        <div className="rounded-[6px] bg-ink p-3">
          <div className="flex items-center gap-1.5">
            <span className="t-label text-white/40">Agent prompt</span>
            <motion.span
              className="ml-auto flex items-center gap-1 rounded-[4px] bg-white/10 px-1.5 py-0.5 text-[7.5px] text-white"
              animate={{ opacity: [1, 1, 0, 0, 1] }}
              transition={loop(4)}
            >
              <Copy className="size-2" strokeWidth={2.4} />
              Copy
            </motion.span>
            <motion.span
              className="absolute right-6 flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[7.5px] text-white"
              style={{ background: GREEN }}
              animate={{ opacity: [0, 0, 1, 1, 0] }}
              transition={loop(4)}
            >
              <Check className="size-2" strokeWidth={3} />
              Copied
            </motion.span>
          </div>

          <div className="mt-2 space-y-1">
            {["Rewrite the hero headline so it names", "the outcome. Keep under 60 chars.", "Acceptance: states a result, not a feature."].map(
              (l, i) => (
                <motion.span
                  key={l}
                  className="block text-[7.5px] leading-[1.4] text-white/70"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.2 + i * 0.15, ease: EASE }}
                >
                  {l}
                </motion.span>
              ),
            )}
          </div>
        </div>

        {/* the score moving after you ship */}
        <div className="mt-3 flex items-center gap-2.5 rounded-[6px] bg-white p-2.5 ring-1 ring-ink/[0.08]">
          <span className="display text-[13px] text-ash line-through decoration-1">68</span>
          <span className="text-[9px] text-ash">→</span>
          <motion.span
            className="display text-[17px] text-ink"
            animate={{ opacity: [0.3, 1], scale: [0.94, 1] }}
            transition={loop(4)}
          >
            82
          </motion.span>
          <motion.span
            className="ml-auto rounded-[4px] px-1.5 py-0.5 text-[7.5px] font-medium text-white"
            style={{ background: GREEN }}
            animate={{ opacity: [0, 1] }}
            transition={loop(4)}
          >
            +14
          </motion.span>
        </div>
      </div>
    </div>
  );
}
