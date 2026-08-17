"use client";

import { motion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

const GREEN = "#12996a";
const AMBER = "#e0a32e";
const RED = "#e5352b";
const ORANGE = "#ff5a25";

/* Miniatures of the real report, so the cards show what you actually get
   rather than an abstract shape. */

const frame =
  "relative h-full w-full overflow-hidden rounded-[8px] bg-white ring-1 ring-ink/[0.07]";

const loop = (duration: number, delay = 0) => ({
  duration,
  delay,
  repeat: Infinity,
  ease: EASE,
});

/** The page being photographed, screen by screen. */
export function CaptureVisual() {
  return (
    <div className={frame}>
      <div className="flex items-center gap-1 border-b border-ink/[0.06] px-2.5 py-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-[3px] rounded-full bg-ink/15" />
        ))}
        <span className="ml-1 h-1.5 flex-1 rounded-full bg-ink/[0.06]" />
      </div>

      <div className="relative h-[calc(100%-21px)] overflow-hidden p-2.5">
        <span className="block h-2.5 w-[58%] rounded-full bg-ink/15" />
        <span className="mt-1.5 block h-1.5 w-[74%] rounded-full bg-ink/[0.09]" />
        <span className="mt-2 block h-9 w-full rounded-[3px] bg-ink/[0.07]" />
        <div className="mt-2 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="block h-5 flex-1 rounded-[3px] bg-ink/[0.07]" />
          ))}
        </div>

        <motion.span
          aria-hidden
          className="absolute inset-x-0 h-7 border-y bg-orange/[0.08]"
          style={{ borderColor: "rgba(255,90,37,0.45)" }}
          animate={{ top: ["2%", "70%", "2%"] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
    </div>
  );
}

/** The desktop / phone switch from the report. */
export function DeviceVisual() {
  return (
    <div className={`${frame} grid place-items-center`}>
      <div className="flex flex-col items-center gap-3">
        <span className="flex gap-0.5 rounded-[6px] bg-ink/[0.06] p-0.5">
          <motion.span
            className="rounded-[4px] px-2 py-[3px] text-[8px] font-medium"
            animate={{
              backgroundColor: ["#ffffff", "#ffffff", "rgba(0,0,0,0)", "#ffffff"],
              color: ["#080808", "#080808", "#8a8a85", "#080808"],
            }}
            transition={loop(4)}
          >
            Desktop
          </motion.span>
          <motion.span
            className="rounded-[4px] px-2 py-[3px] text-[8px] font-medium"
            animate={{
              backgroundColor: ["rgba(0,0,0,0)", "rgba(0,0,0,0)", "#ffffff", "rgba(0,0,0,0)"],
              color: ["#8a8a85", "#8a8a85", "#080808", "#8a8a85"],
            }}
            transition={loop(4)}
          >
            Phone
          </motion.span>
        </span>

        <div className="flex items-end gap-2.5">
          <motion.span
            className="block h-[44px] w-[68px] rounded-[4px] border bg-offwhite"
            animate={{ borderColor: [ORANGE, ORANGE, "rgba(8,8,8,0.12)", ORANGE] }}
            transition={loop(4)}
          />
          <motion.span
            className="block h-[36px] w-[22px] rounded-[4px] border bg-offwhite"
            animate={{ borderColor: ["rgba(8,8,8,0.12)", "rgba(8,8,8,0.12)", ORANGE, "rgba(8,8,8,0.12)"] }}
            transition={loop(4)}
          />
        </div>
      </div>
    </div>
  );
}

/** An issue being pinned to an element, with its close-up. */
export function PageVisual() {
  return (
    <div className={`${frame} flex gap-1.5 p-2`}>
      <div className="relative flex-1 overflow-hidden rounded-[5px] bg-offwhite/80">
        <span className="absolute inset-x-1.5 top-1.5 block h-1.5 rounded-full bg-ink/12" />
        <span className="absolute inset-x-1.5 top-4 block h-1 w-[60%] rounded-full bg-ink/[0.09]" />
        <motion.span
          className="absolute right-1.5 bottom-1.5 left-1.5 block h-7 rounded-[3px]"
          animate={{
            boxShadow: [
              "inset 0 0 0 1px rgba(8,8,8,0.06)",
              `inset 0 0 0 1.5px ${ORANGE}`,
              `inset 0 0 0 1.5px ${ORANGE}`,
              "inset 0 0 0 1px rgba(8,8,8,0.06)",
            ],
            backgroundColor: [
              "rgba(8,8,8,0.05)",
              "rgba(255,90,37,0.10)",
              "rgba(255,90,37,0.10)",
              "rgba(8,8,8,0.05)",
            ],
          }}
          transition={loop(3.8)}
        >
          <motion.span
            className="absolute -top-1.5 -left-1.5 grid size-3.5 place-items-center rounded-full bg-orange text-[7px] font-medium text-white"
            animate={{ scale: [0, 1, 1, 0] }}
            transition={loop(3.8)}
          >
            1
          </motion.span>
        </motion.span>
      </div>

      {/* the close-up that appears beside each finding */}
      <motion.div
        className="w-[38%] shrink-0 rounded-[5px] bg-offwhite/80 p-1.5 ring-1"
        /* The ring here is a box-shadow, not a border — this element has no
           border width at all — so the `borderColor: "transparent"` that used
           to sit alongside was drawing nothing and only produced a console
           warning: the computed start value is `rgb(17,17,17)` and Motion
           cannot interpolate a colour to the keyword `transparent`. */
        animate={{ boxShadow: ["0 0 0 0 rgba(255,90,37,0)", "0 0 0 1px rgba(255,90,37,0.5)", "0 0 0 1px rgba(255,90,37,0.5)", "0 0 0 0 rgba(255,90,37,0)"] }}
        transition={loop(3.8)}
        style={{ boxShadow: "0 0 0 1px rgba(8,8,8,0.06)" }}
      >
        <span className="block h-1 w-full rounded-full bg-ink/12" />
        <span className="mt-1 block h-1 w-[70%] rounded-full bg-ink/[0.09]" />
        <span
          className="mt-1.5 block h-6 w-full rounded-[3px]"
          style={{ background: "rgba(255,90,37,0.10)", outline: `1px solid ${ORANGE}` }}
        />
      </motion.div>
    </div>
  );
}

/** A category score card, exactly as it appears in the report. */
export function MeterVisual() {
  return (
    <div className={`${frame} flex flex-col justify-center gap-2.5 p-3`}>
      {[
        { label: "Speed", to: 42, color: RED },
        { label: "Search", to: 88, color: GREEN },
        { label: "Content", to: 66, color: AMBER },
      ].map((row, i) => (
        <div key={row.label}>
          <div className="flex items-baseline justify-between">
            <span className="text-[8px] font-medium tracking-[-0.01em] text-ink">
              {row.label}
            </span>
            <motion.span
              className="text-[11px] leading-none font-medium"
              style={{ color: row.color }}
              animate={{ opacity: [0.35, 1, 1, 0.35] }}
              transition={loop(4.2, i * 0.15)}
            >
              {row.to}
            </motion.span>
          </div>
          <span className="mt-1 block h-[3px] w-full rounded-full bg-ink/[0.08]">
            <motion.span
              className="block h-[3px] rounded-full"
              style={{ background: row.color, originX: 0 }}
              animate={{ width: ["6%", `${row.to}%`, `${row.to}%`, "6%"] }}
              transition={loop(4.2, i * 0.15)}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

/** The Google result preview from the Search tab. */
export function ScanVisual() {
  return (
    <div className={`${frame} p-3`}>
      <span className="block text-[7.5px] text-graphite">yoursite.com › pricing</span>
      <motion.span
        className="mt-1 block h-2 rounded-full"
        style={{ background: "#1a0dab", opacity: 0.85 }}
        animate={{ width: ["30%", "76%", "76%", "30%"] }}
        transition={loop(4)}
      />
      <motion.span
        className="mt-1.5 block h-1.5 rounded-full bg-ink/12"
        animate={{ width: ["20%", "92%", "92%", "20%"] }}
        transition={loop(4, 0.12)}
      />
      <motion.span
        className="mt-1 block h-1.5 rounded-full bg-ink/12"
        animate={{ width: ["10%", "64%", "64%", "10%"] }}
        transition={loop(4, 0.24)}
      />

      <div className="mt-2.5 flex gap-1">
        <motion.span
          className="rounded-[3px] px-1.5 py-[3px] text-[7px] font-medium"
          style={{ background: "rgba(18,153,106,0.12)", color: GREEN }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={loop(4, 0.4)}
        >
          Title fits
        </motion.span>
        <motion.span
          className="rounded-[3px] px-1.5 py-[3px] text-[7px] font-medium"
          style={{ background: "rgba(229,53,43,0.12)", color: RED }}
          animate={{ opacity: [0, 0, 1, 0] }}
          transition={loop(4, 0.4)}
        >
          Cut off
        </motion.span>
      </div>
    </div>
  );
}

/** Design, UX and copy being marked up the way a designer would. */
export function DesignVisual() {
  const marks = [
    { label: "Hierarchy", d: 0 },
    { label: "Spacing", d: 1.1 },
    { label: "Copy", d: 2.2 },
  ];

  return (
    <div className={`${frame} p-3`}>
      <div className="relative h-full">
        <span className="block h-3 w-[62%] rounded-[2px] bg-ink/15" />
        <span className="mt-1.5 block h-1.5 w-[80%] rounded-full bg-ink/[0.09]" />
        <span className="mt-1 block h-1.5 w-[52%] rounded-full bg-ink/[0.09]" />
        <span
          className="mt-2.5 block h-4 w-[34%] rounded-[3px]"
          style={{ background: ORANGE, opacity: 0.85 }}
        />

        {/* measurement marks sweeping across, like a design review */}
        {marks.map((m, i) => (
          <motion.span
            key={m.label}
            className="absolute right-0 flex items-center gap-1"
            style={{ top: `${8 + i * 26}%` }}
            animate={{ opacity: [0, 1, 1, 0], x: [8, 0, 0, 8] }}
            transition={{
              duration: 3.6,
              times: [0, 0.12, 0.72, 1],
              delay: m.d,
              repeat: Infinity,
              repeatDelay: 1.8,
              ease: EASE,
            }}
          >
            <span className="h-px w-4" style={{ background: ORANGE }} />
            <span
              className="rounded-[3px] px-1 py-[2px] text-[7px] font-medium"
              style={{ background: "rgba(255,90,37,0.12)", color: ORANGE }}
            >
              {m.label}
            </span>
          </motion.span>
        ))}
      </div>
    </div>
  );
}

/** The site type being recognised before anything is judged. */
export function TypeVisual() {
  const kinds = ["Landing", "Directory", "Shop", "Blog", "Docs", "News"];

  return (
    <div className={`${frame} grid place-items-center p-3`}>
      <div className="flex flex-wrap justify-center gap-1">
        {kinds.map((k, i) => (
          <motion.span
            key={k}
            className="rounded-[4px] px-1.5 py-[3px] text-[7.5px] font-medium"
            animate={{
              backgroundColor:
                i === 1
                  ? ["rgba(8,8,8,0.05)", "rgba(255,90,37,0.14)", "rgba(255,90,37,0.14)", "rgba(8,8,8,0.05)"]
                  : ["rgba(8,8,8,0.05)"],
              color:
                i === 1
                  ? ["#8a8a85", ORANGE, ORANGE, "#8a8a85"]
                  : ["#8a8a85"],
              scale: i === 1 ? [1, 1.08, 1.08, 1] : [1],
            }}
            transition={loop(4)}
          >
            {k}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

/** Links being opened and checked, with their real status codes. */
export function LinkVisual() {
  const rows = [
    { label: "/pricing", code: "200", color: GREEN, d: 0 },
    { label: "/about", code: "200", color: GREEN, d: 0.45 },
    { label: "/blog/old", code: "404", color: RED, d: 0.9 },
    { label: "/contact", code: "200", color: GREEN, d: 1.35 },
  ];

  return (
    <div className={`${frame} flex flex-col justify-center gap-2 p-3`}>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          <span className="font-mono text-[7.5px] text-graphite">{r.label}</span>
          <span className="h-px flex-1 bg-ink/[0.08]" />
          <motion.span
            className="rounded-[3px] px-1 py-[2px] font-mono text-[7px] font-medium"
            style={{ color: r.color }}
            animate={{
              opacity: [0, 0, 1, 1, 0],
              backgroundColor: [
                "rgba(0,0,0,0)",
                "rgba(0,0,0,0)",
                r.color === GREEN ? "rgba(18,153,106,0.12)" : "rgba(229,53,43,0.12)",
                r.color === GREEN ? "rgba(18,153,106,0.12)" : "rgba(229,53,43,0.12)",
                "rgba(0,0,0,0)",
              ],
            }}
            transition={{
              duration: 4.5,
              times: [0, 0.12, 0.22, 0.85, 1],
              delay: r.d,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            {r.code}
          </motion.span>
        </div>
      ))}
    </div>
  );
}
