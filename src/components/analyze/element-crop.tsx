"use client";

import { motion } from "framer-motion";
import type { Rect } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

/* A wide, short strip for a button; a squarer window for a hero image. Kept
   inside these bounds so the report keeps an even rhythm either way. */
const MIN_ASPECT = 1.2;
const MAX_ASPECT = 2.8;
const MIN_WIDTH = 380;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));

/**
 * Works out which part of the page to show around one element: enough room to
 * recognise where you are, tight enough that the thing being talked about is
 * obviously the subject.
 */
function frame(
  rect: Rect,
  page: { width: number; height: number },
  opts: { padded: boolean; minAspect: number; maxAspect: number },
) {
  const padX = opts.padded ? clamp(rect.w * 0.22, 40, 160) : 0;
  const padY = opts.padded ? clamp(rect.h * 0.3, 28, 110) : 0;

  let w = Math.max(rect.w + padX * 2, opts.padded ? MIN_WIDTH : rect.w);
  let h = rect.h + padY * 2;

  const aspect = w / h;
  if (aspect > opts.maxAspect) h = w / opts.maxAspect;
  else if (aspect < opts.minAspect) w = h * opts.minAspect;

  w = Math.min(w, page.width);
  h = Math.min(h, page.height);

  const x = clamp(rect.x + rect.w / 2 - w / 2, 0, Math.max(0, page.width - w));
  const y = clamp(rect.y + rect.h / 2 - h / 2, 0, Math.max(0, page.height - h));

  return { x, y, w, h };
}

/**
 * A close-up of the real screenshot, cropped to the element a finding is
 * about, with the element outlined. Same image as the full-page view, so
 * there is nothing extra to download.
 */
export function ElementCrop({
  screenshot,
  page,
  rect,
  impact = "MEDIUM",
  active = false,
  className,
  /** "band" shows a whole section of the page rather than one element. */
  variant = "element",
  outline = true,
}: {
  screenshot: string;
  page: { width: number; height: number };
  rect: Rect;
  impact?: "HIGH" | "MEDIUM" | "LOW";
  active?: boolean;
  className?: string;
  variant?: "element" | "band";
  outline?: boolean;
}) {
  const box = frame(
    rect,
    page,
    variant === "band"
      ? { padded: false, minAspect: 1.1, maxAspect: 3.2 }
      : { padded: true, minAspect: MIN_ASPECT, maxAspect: MAX_ASPECT },
  );

  /* Percentages resolve against this container, so the crop scales with
     whatever width the layout gives it. */
  const pct = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[8px] bg-offwhite ring-1 transition-shadow duration-300",
        active ? "ring-orange/60" : "ring-ink/10",
        className,
      )}
      style={{ aspectRatio: `${box.w} / ${box.h}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={screenshot}
        alt=""
        aria-hidden
        draggable={false}
        /* A report draws dozens of these, every one of them the full-page
           capture positioned to show a single element. Decoding them all up
           front is the single heaviest thing on the page. */
        loading="lazy"
        decoding="async"
        className="absolute max-w-none select-none"
        style={{
          width: pct(page.width, box.w),
          left: pct(-box.x, box.w),
          top: pct(-box.y, box.h),
        }}
      />

      {!outline ? null : (
      <motion.span
        aria-hidden
        animate={{
          boxShadow: active
            ? "0 0 0 9999px rgba(8,8,8,0.42)"
            : "0 0 0 9999px rgba(8,8,8,0.12)",
        }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "absolute rounded-[2px] outline-2",
          impact === "HIGH" ? "outline-orange" : "outline-ink",
        )}
        style={{
          left: pct(rect.x - box.x, box.w),
          top: pct(rect.y - box.y, box.h),
          width: pct(rect.w, box.w),
          height: pct(rect.h, box.h),
        }}
      />
      )}
    </div>
  );
}
