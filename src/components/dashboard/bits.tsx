"use client";

import { motion } from "framer-motion";
import { MoveDownRight, MoveUpRight, Minus } from "lucide-react";
import { EASE } from "@/components/analyze/kit";
import { cn } from "@/lib/utils";

/** How much a score moved, in the landing page's before/after idiom. */
export function Delta({
  value,
  size = "md",
}: {
  value: number;
  size?: "sm" | "md";
}) {
  const flat = value === 0;
  const up = value > 0;
  const Icon = flat ? Minus : up ? MoveUpRight : MoveDownRight;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1",
        flat ? "text-ash" : up ? "text-[#12996a]" : "text-orange",
      )}
    >
      <Icon
        className={size === "sm" ? "size-3.5" : "size-4"}
        strokeWidth={2.2}
      />
      <span
        className={cn(
          "display leading-none",
          size === "sm" ? "text-[15px]" : "text-[20px]",
        )}
      >
        {flat ? "0" : `${up ? "+" : ""}${value}`}
      </span>
    </span>
  );
}

/** The before → after pair, struck-through old value then the new one. */
export function BeforeAfter({
  before,
  after,
  unit = "/100",
}: {
  before: number;
  after: number;
  unit?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="display text-[18px] text-ash line-through decoration-1">
        {before}
      </span>
      <span className="text-ash">→</span>
      <span className="display text-[24px] text-ink">{after}</span>
      <span className="t-meta text-ash">{unit}</span>
      <span className="ml-auto">
        <Delta value={after - before} size="sm" />
      </span>
    </div>
  );
}

/**
 * The score over time. A hairline sparkline rather than a charting library —
 * a dozen points do not justify a dependency, and it matches the report's
 * own hairline bars.
 */
export function Trend({
  points,
  height = 120,
}: {
  points: { at: number | string; value: number }[];
  height?: number;
}) {
  if (points.length < 2) return null;

  const w = 100;
  const h = 100;
  const values = points.map((p) => p.value);
  const min = Math.max(0, Math.min(...values) - 6);
  const max = Math.min(100, Math.max(...values) + 6);
  const span = Math.max(1, max - min);

  const xy = points.map((p, i) => ({
    x: (i / (points.length - 1)) * w,
    y: h - ((p.value - min) / span) * h,
    value: p.value,
  }));

  const line = xy.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const rising = values[values.length - 1] >= values[0];
  const stroke = rising ? "#12996a" : "#ff5a25";

  return (
    <div className="relative w-full" style={{ height }}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <motion.path
          d={area}
          fill={rising ? "rgba(18,153,106,0.10)" : "rgba(255,90,37,0.10)"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: EASE }}
        />
        <motion.path
          d={line}
          fill="none"
          stroke={stroke}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: EASE }}
        />
        {xy.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={2}
            fill="#fff"
            stroke={stroke}
            strokeWidth={1.4}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </div>
  );
}

/** A single headline number, sized the way the report sizes numbers. */
export function Metric({
  label,
  value,
  note,
  alarm = false,
}: {
  label: string;
  value: string;
  note?: string;
  alarm?: boolean;
}) {
  return (
    <div className="rule-t pt-4">
      <p className="t-label text-ash">{label}</p>
      <p
        className={cn(
          "display mt-2.5 text-[clamp(1.5rem,2.6vw,2.1rem)] leading-none",
          alarm ? "text-orange" : "text-ink",
        )}
      >
        {value}
      </p>
      {note && <p className="t-meta mt-2 text-ash">{note}</p>}
    </div>
  );
}

/** A number on the dark hero panel. */
export function DarkStat({
  label,
  value,
  note,
  accent = false,
}: {
  label: string;
  value: string;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div className="rule-t pt-4">
      <dt className="t-label text-white/40">{label}</dt>
      <dd
        className={cn(
          "display mt-2.5 text-[clamp(1.5rem,2.4vw,2.1rem)] leading-none",
          accent ? "text-orange" : "text-white",
        )}
      >
        {value}
      </dd>
      {note && <p className="t-meta mt-2 text-white/35">{note}</p>}
    </div>
  );
}

/**
 * A card with a soft wash of colour behind it. Used sparingly — only where a
 * card is saying something genuinely good or genuinely urgent — so the colour
 * still means something when it appears.
 */
export function GradientCard({
  children,
  tone = "ink",
  index = 0,
  className,
}: {
  children: React.ReactNode;
  tone?: "green" | "orange" | "ink";
  index?: number;
  className?: string;
}) {
  /* A soft wash of the tone behind the card. Used only where a card says
     something genuinely good, so the colour still means something. */
  const wash = {
    green:
      "bg-[radial-gradient(120%_90%_at_100%_0%,rgba(18,153,106,0.16),transparent_62%)]",
    orange:
      "bg-[radial-gradient(120%_90%_at_100%_0%,rgba(255,90,37,0.16),transparent_62%)]",
    ink: "bg-[radial-gradient(120%_90%_at_100%_0%,rgba(22,73,165,0.14),transparent_62%)]",
  }[tone];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: Math.min(index, 6) * 0.06, ease: EASE }}
      className={cn(
        "hair group relative overflow-hidden rounded-[14px] bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ink/20 md:p-6",
        className,
      )}
    >
      <span aria-hidden className={cn("pointer-events-none absolute inset-0", wash)} />
      <div className="relative">{children}</div>
    </motion.div>
  );
}

export const when = (at: number | string) => {
  const ms = typeof at === "string" ? Date.parse(at) : at;
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ms).toLocaleDateString();
};
