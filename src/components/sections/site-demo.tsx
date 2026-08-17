"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;
const ORANGE = "#ff5a25";

import type { Pin } from "@/lib/demos";

/**
 * A real capture with the findings drawn on it. `phase` lets a parent drive
 * the reveal so the screenshot, the sweep and the boxes stay in step with
 * whatever caption is being shown.
 */
export function AnnotatedShot({
  src,
  alt,
  pins = [],
  phase = "pinned",
  sizes = "(max-width: 1024px) 90vw, 520px",
  rounded = "rounded-[10px]",
  priority = false,
}: {
  src: string;
  alt: string;
  pins?: readonly Pin[];
  /** loading → blurred · shooting → sweep · pinned → boxes on */
  phase?: "loading" | "shooting" | "pinned";
  sizes?: string;
  rounded?: string;
  priority?: boolean;
}) {
  const reduced = useReducedMotion();
  const pinned = phase === "pinned";

  return (
    <div
      className={`relative aspect-[1100/739] overflow-hidden bg-paper ${rounded}`}
    >
      {/* The capture is at full strength from the first frame. The `loading`
          phase used to fade it to 0.16 behind a blur, which let the panel's
          own background through and read as a white sheet over the page —
          the site looked broken rather than mid-analysis. The progression is
          carried by the sweep and the pins instead, which sit *on* the
          screenshot rather than hiding it. */}
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover object-top"
        priority={priority}
      />


      {pins.map((p, i) => (
        <motion.span
          key={p.n}
          aria-hidden
          initial={false}
          animate={{ opacity: pinned ? 1 : 0, scale: pinned ? 1 : 0.96 }}
          transition={{ duration: 0.45, delay: pinned ? i * 0.14 : 0, ease: EASE }}
          className="absolute rounded-[3px]"
          style={{
            top: p.top,
            left: p.left,
            width: p.w,
            height: p.h,
            outline: `1.5px solid ${ORANGE}`,
            boxShadow: `0 0 0 9999px rgba(8,8,8,${pinned ? 0.12 : 0})`,
            background: `${ORANGE}0f`,
          }}
        >
          <span
            className="absolute -top-2.5 -left-2.5 grid size-5 place-items-center rounded-full text-[9px] font-medium text-white"
            style={{ background: ORANGE }}
          >
            {p.n}
          </span>

          <motion.span
            initial={false}
            animate={{ opacity: pinned ? 1 : 0, y: pinned ? 0 : 4 }}
            transition={{ duration: 0.4, delay: pinned ? 0.25 + i * 0.14 : 0 }}
            className={`absolute left-0 rounded-[5px] bg-ink px-2 py-1 text-[9px] whitespace-nowrap text-white ${
              p.side === "above" ? "bottom-full mb-1.5" : "top-full mt-1.5"
            }`}
          >
            {p.note}
          </motion.span>
        </motion.span>
      ))}

      {/* the capture sweep */}
      {!reduced && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 h-20"
          style={{
            background: `linear-gradient(180deg,transparent,${ORANGE}38,transparent)`,
          }}
          animate={{ top: phase === "shooting" ? ["-20%", "110%"] : "-40%" }}
          transition={
            phase === "shooting"
              ? { duration: 1.6, repeat: Infinity, ease: "linear" }
              : { duration: 0.3 }
          }
        />
      )}
    </div>
  );
}

/** A capture inside browser chrome, for when it needs to read as a page. */
export function BrowserFrame({
  host,
  status,
  children,
  className = "",
}: {
  host: string;
  status?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-[12px] border border-ink/10 bg-white ${className}`}
    >
      <div className="flex items-center gap-2 border-b border-ink/[0.07] px-3 py-2">
        <span className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-[5px] rounded-full bg-ink/12" />
          ))}
        </span>
        <span className="ml-1 flex-1 truncate rounded-[5px] bg-ink/[0.05] px-2 py-0.5 text-[9.5px] text-ash">
          {host}
        </span>
        {status}
      </div>
      {children}
    </div>
  );
}
