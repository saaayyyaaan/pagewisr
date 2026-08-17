"use client";

import { motion } from "framer-motion";
import { CountUp } from "@/components/ui/count-up";

/** Animated score dial. Orange only when the number deserves alarm. */
export function ScoreRing({
  score,
  size = 168,
  label = "PageWisr score",
}: {
  score: number;
  size?: number;
  label?: string;
}) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = score >= 75 ? "#ffffff" : score >= 55 ? "#8fb6ff" : "#ff5a25";

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${score} out of 100`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * score) / 100 }}
          transition={{ duration: 1.4, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <CountUp
          to={score}
          duration={1400}
          className="display text-[46px] leading-none text-white"
        />
        <span className="t-label mt-2 text-white/40">/ 100</span>
      </div>
    </div>
  );
}
