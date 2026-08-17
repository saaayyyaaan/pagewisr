"use client";

import { motion } from "framer-motion";
import { CountUp } from "@/components/ui/count-up";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ *
 * The grade scale. Red is severe, green is right. One scale for every
 * score in the report so a colour always means the same thing.
 * ------------------------------------------------------------------ */

export type Grade = "critical" | "poor" | "fair" | "good";

export const gradeOf = (v: number): Grade =>
  v >= 80 ? "good" : v >= 60 ? "fair" : v >= 40 ? "poor" : "critical";

export const GRADE_HEX: Record<Grade, string> = {
  good: "#12996a",
  fair: "#e0a32e",
  poor: "#ff7a1a",
  critical: "#e5352b",
};

/** Faint version of the same colour, for fills and washes. */
export const GRADE_SOFT: Record<Grade, string> = {
  good: "rgba(18,153,106,0.12)",
  fair: "rgba(224,163,46,0.14)",
  poor: "rgba(255,122,26,0.13)",
  critical: "rgba(229,53,43,0.12)",
};

export const GRADE_WORD: Record<Grade, string> = {
  good: "Strong",
  fair: "Fair",
  poor: "Weak",
  critical: "Critical",
};

/* The pass/warn/fail tone used by the measured checks. */
export type Tone = "good" | "watch" | "bad";

export const toneOf = (value: number, good = 80, watch = 55): Tone =>
  value >= good ? "good" : value >= watch ? "watch" : "bad";

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-ink",
  watch: "text-graphite",
  bad: "text-orange",
};

export const TONE_FILL: Record<Tone, string> = {
  good: "bg-ink",
  watch: "bg-ash",
  bad: "bg-orange",
};

export const TONE_CHIP: Record<Tone, string> = {
  good: "bg-ink/[0.06] text-graphite",
  watch: "bg-ink/10 text-ink",
  bad: "bg-orange text-white",
};

export const TONE_STROKE: Record<Tone, string> = {
  good: "#080808",
  watch: "#8a8a85",
  bad: "#ff5a25",
};

/** A score as a dial. Reads in a glance, which a bar never does. */
export function Dial({
  value,
  size = 84,
  stroke = 5,
  label,
  suffix,
  delay = 0,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  suffix?: string;
  delay?: number;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3.5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(8,8,8,0.08)"
            strokeWidth={stroke}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={value < 55 ? GRADE_HEX.critical : "#080808"}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c - (c * value) / 100 }}
            transition={{ duration: 1.2, delay, ease: EASE }}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center">
          <CountUp
            to={value}
            className="display text-[22px] leading-none text-ink"
          />
        </span>
      </div>

      {label && (
        <div className="min-w-0">
          <p className="text-[13px] font-medium tracking-[-0.01em] text-ink">
            {label}
          </p>
          {suffix && (
            <p className="mt-1 text-[12px] leading-[1.45] text-ash">{suffix}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A measurement, sized like it matters. The landing page anchors on big
 * numbers; a report full of 13px grey text gives the eye nothing to land on.
 */
export function BigStat({
  label,
  value,
  note,
  tone = "good",
  index = 0,
}: {
  label: string;
  value: string;
  note?: string;
  tone?: Tone;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: Math.min(index, 6) * 0.05, ease: EASE }}
      className="rule-t pt-4"
    >
      <p className="t-label flex items-center gap-1.5 text-ash">
        <span
          className={cn(
            "size-[6px] shrink-0 rounded-full",
            tone === "bad" ? "bg-orange" : tone === "watch" ? "bg-ash" : "bg-ink/25",
          )}
        />
        {label}
      </p>
      <p
        className={cn(
          "display mt-2.5 text-[clamp(1.5rem,2.6vw,2.1rem)] leading-none",
          TONE_TEXT[tone],
        )}
      >
        {value}
      </p>
      {note && (
        <p className="mt-2 text-[11.5px] leading-[1.45] text-ash">{note}</p>
      )}
    </motion.div>
  );
}

/** A thin progress rule that inherits the same three-tone scale. */
export function Bar({
  value,
  tone,
  delay = 0,
  graded = false,
  /* A hairline by default, like the landing audit card. Thick meters read as
     dashboard chrome and fight the type for attention. */
  height = 1,
}: {
  value: number;
  tone?: Tone;
  delay?: number;
  /** Use the red-to-green grade scale rather than the pass/fail tone. */
  graded?: boolean;
  height?: number;
}) {
  const t = tone ?? toneOf(value);
  /* Monochrome like the landing page: ink, and orange only when it matters. */
  const hex = value < 55 ? GRADE_HEX.critical : "#080808";

  return (
    <span
      className="relative block w-full rounded-full bg-ink/10"
      style={{ height }}
    >
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.max(0, Math.min(value, 100)) / 100 }}
        transition={{ duration: 1, delay, ease: EASE }}
        style={{
          originX: 0,
          height,
          ...(graded ? { background: hex } : {}),
        }}
        className={cn(
          "absolute inset-0 block rounded-full",
          !graded && TONE_FILL[t],
        )}
      />
    </span>
  );
}

/**
 * The graded score card used for every area score in the report, so Speed,
 * Search and the nine categories all read the same way.
 */
export function ScoreTile({
  label,
  value,
  note,
  index = 0,
  onOpen,
}: {
  label: string;
  value: number;
  note?: string;
  index?: number;
  /** Makes the whole tile a doorway into that score's own tab. */
  onOpen?: () => void;
}) {
  const grade = gradeOf(value);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.05, ease: EASE }}
      whileHover={{ y: -4 }}
      onClick={onOpen}
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onKeyDown={
        onOpen
          ? (ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      className={cn(
        "hair group flex h-full min-h-[150px] flex-col justify-between rounded-[12px] bg-white/60 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ink/20 hover:bg-white md:p-6",
        onOpen &&
          "cursor-pointer focus-visible:outline-2 focus-visible:outline-orange focus-visible:outline-offset-[3px]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="t-label text-ink">{label}</span>
        <span className="t-meta text-ash">{note ?? GRADE_WORD[grade]}</span>
      </div>

      <div className="mt-8 flex items-end gap-1">
        <CountUp
          to={value}
          duration={1500}
          className="display text-[clamp(2rem,3.4vw,2.75rem)] leading-none text-ink"
        />
        <span className="t-meta pb-1.5 text-ash">/100</span>
      </div>

      <span className="mt-5 block">
        <Bar value={value} graded delay={0.1 + index * 0.05} />
      </span>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ *
 * Cards. A report made of flat white rectangles reads as one grey
 * slab, so these carry real elevation, a top accent, and a hover lift.
 * ------------------------------------------------------------------ */

/**
 * The shared card surface. Deliberately the landing page's card and not a
 * heavier "dashboard" one: a hairline, a translucent fill that goes solid on
 * hover, and a small lift. Depth comes from the lift, never from a shadow.
 */
export function Card({
  children,
  className,
  index = 0,
  hover = true,
  /** A large panel that holds its own zones, rather than a small card. */
  panel = false,
}: {
  children: React.ReactNode;
  className?: string;
  index?: number;
  hover?: boolean;
  panel?: boolean;
}) {
  return (
    <motion.div
      /* Animates on mount rather than on scroll. A report is read top to
         bottom, and scroll-triggered cards left everything below the fold
         invisible, which made a long page look almost empty. */
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: Math.min(index, 8) * 0.05, ease: EASE }}
      className={cn(
        "hair group relative overflow-hidden",
        panel ? "rounded-[14px] bg-white" : "rounded-[12px] bg-white/60",
        hover &&
          !panel &&
          "transition-all duration-300 hover:-translate-y-1 hover:border-ink/20 hover:bg-white",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

/**
 * The header every scored section opens with: what it is, the one line that
 * sums it up, and the number — counted up and underlined by its own bar.
 * One component so Speed, Search, Links and the judged categories cannot
 * drift apart.
 */
export function ScoreHeader({
  label,
  headline,
  sub,
  value,
  /** Shown instead of a score where a section is not scored out of 100. */
  stat,
  last = false,
}: {
  label: string;
  headline: string;
  sub?: string;
  value?: number | null;
  stat?: { value: string; caption: string; alarm?: boolean };
  last?: boolean;
}) {
  const grade = value != null ? gradeOf(value) : null;

  return (
    <Zone
      last={last}
      className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="t-label text-ash">{label}</p>
          {grade && (
            <span
              className={cn(
                "t-label rounded-[5px] px-2 py-1",
                grade === "good"
                  ? "bg-ink/10 text-graphite"
                  : grade === "fair"
                    ? "bg-ink/10 text-ink"
                    : "bg-orange text-white",
              )}
            >
              {GRADE_WORD[grade]}
            </span>
          )}
        </div>

        <p className="display mt-3 max-w-xl text-[clamp(1.15rem,2vw,1.6rem)] text-ink">
          {headline}
        </p>

        {sub && (
          <p className="mt-3 max-w-xl text-[13px] leading-[1.55] text-graphite">
            {sub}
          </p>
        )}

        {value != null && (
          <span className="mt-5 block max-w-md">
            <Bar value={value} graded />
          </span>
        )}
      </div>

      {value != null ? (
        <div className="flex items-end gap-1">
          <CountUp
            to={value}
            duration={1400}
            className="display text-[clamp(2.4rem,5vw,3.75rem)] text-ink"
          />
          <span className="t-meta pb-2 text-ash">/100</span>
        </div>
      ) : stat ? (
        <div className="text-right">
          <p
            className={cn(
              "display text-[clamp(2.4rem,5vw,3.75rem)] leading-none",
              stat.alarm ? "text-orange" : "text-ink",
            )}
          >
            {stat.value}
          </p>
          <p className="t-label mt-2 text-ash">{stat.caption}</p>
        </div>
      ) : (
        /* Nothing measured. Saying so beats printing a confident zero. */
        <p className="t-label text-ash">Not measured</p>
      )}
    </Zone>
  );
}

/** A zone inside a panel, separated by a hairline like the landing audit card. */
export function Zone({
  children,
  className,
  last = false,
}: {
  children: React.ReactNode;
  className?: string;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "p-4 sm:p-5 md:p-7",
        !last && "border-b border-ink/8",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A number, set the way every number on the landing page is set. */
export function Stat({
  value,
  unit = "/100",
  size = "text-[clamp(2.4rem,5vw,3.75rem)]",
  count = true,
}: {
  value: number;
  unit?: string;
  size?: string;
  count?: boolean;
}) {
  return (
    <span className="flex items-end gap-1">
      {count ? (
        <CountUp to={value} className={cn("display text-ink", size)} />
      ) : (
        <span className={cn("display text-ink", size)}>{value}</span>
      )}
      {unit && <span className="t-meta pb-1.5 text-ash">{unit}</span>}
    </span>
  );
}

/** A small status pill. One shape for pass/warn/fail everywhere. */
export function Pill({
  children,
  tone = "neutral",
  solid = false,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "good" | "watch" | "bad" | "accent";
  solid?: boolean;
}) {
  const map: Record<string, string> = {
    neutral: solid ? "bg-ink text-white" : "bg-ink/[0.06] text-graphite",
    good: solid ? "bg-[#12996a] text-white" : "bg-[#12996a]/12 text-[#0d7a54]",
    watch: solid ? "bg-[#e0a32e] text-white" : "bg-[#e0a32e]/16 text-[#8a6410]",
    bad: solid ? "bg-[#e5352b] text-white" : "bg-[#e5352b]/12 text-[#b8261e]",
    accent: solid ? "bg-orange text-white" : "bg-orange/12 text-orange",
  };
  return (
    <span
      className={cn(
        "t-label inline-flex shrink-0 items-center gap-1.5 rounded-[5px] px-2 py-1",
        map[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Section heading used inside panels, matching the landing page rhythm. */
export function Heading({
  label,
  hint,
  className,
}: {
  label: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1",
        className,
      )}
    >
      <p className="t-label text-ink">{label}</p>
      {hint && <p className="text-[12px] text-ash">{hint}</p>}
    </div>
  );
}
