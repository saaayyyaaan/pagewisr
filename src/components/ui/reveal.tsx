"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The same rise as `Reveal`, as props rather than a wrapper.
 *
 * `Reveal` renders a div, which is fine around a card and wrong inside a `ul`
 * or a table. Spread this onto a `motion.li` (or anything else) to animate the
 * element itself instead of a box around it.
 *
 * Delays are meant to be clamped by the caller — `Math.min(i, 5) * 0.06` — so a
 * long list does not end with items waiting a second and a half for their turn.
 */
export const riseIn = (delay = 0, y = 18) => ({
  initial: { opacity: 0, y },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.6, delay, ease: EASE },
});

/** Section reveal: opacity 0→1, translateY 30px→0. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 30,
  duration = 0.8,
  amount = 0.2,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
  amount?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Masked line reveal for display headings.
 *
 * The animated span is parked below an `overflow-hidden` mask, so its own
 * intersection ratio is zero — the observer has to live on the unclipped
 * parent and drive the children through variants.
 */
const wrapper: Variants = {
  hidden: {},
  show: (custom: { delay: number; stagger: number }) => ({
    transition: { delayChildren: custom.delay, staggerChildren: custom.stagger },
  }),
};

const line: Variants = {
  hidden: { y: "105%" },
  show: { y: "0%", transition: { duration: 0.9, ease: EASE } },
};

export function RevealLines({
  lines,
  className,
  lineClassName,
  delay = 0,
  stagger = 0.08,
  animateOnMount = false,
}: {
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  stagger?: number;
  animateOnMount?: boolean;
}) {
  const trigger = animateOnMount
    ? { animate: "show" as const }
    : { whileInView: "show" as const, viewport: { once: true, amount: 0.2 } };

  return (
    <motion.span
      className={cn("block", className)}
      variants={wrapper}
      custom={{ delay, stagger }}
      initial="hidden"
      {...trigger}
    >
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span className={cn("block", lineClassName)} variants={line}>
            {l}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.75,
      ease: EASE,
      /* Anything inside a StaggerItem that carries the `part` variants below
         fills in behind the card rather than arriving with it. Harmless where
         a card has no such children — with nothing to stagger, this does
         nothing. */
      delayChildren: 0.18,
      staggerChildren: 0.06,
    },
  },
};

/**
 * For the pieces inside a card: a label, a heading, a row of chips.
 *
 * Shorter and shallower than `item` on purpose. These move while their card is
 * still settling, so a long throw reads as two separate animations fighting
 * rather than one thing assembling.
 */
export const part: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

export function Stagger({
  children,
  className,
  amount = 0.15,
}: {
  children: ReactNode;
  className?: string;
  amount?: number;
}) {
  return (
    <motion.div
      className={className}
      variants={list}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div className={className} variants={item}>
      {children}
    </motion.div>
  );
}
