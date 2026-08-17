"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Label } from "@/components/ui/marks";
import { Reveal, RevealLines, part, EASE } from "@/components/ui/reveal";
import { cn } from "@/lib/utils";

/**
 * The header every standalone page opens with.
 *
 * Same gradient as the hero, the analyze page, the community page and the
 * footer, and the same entrance: the label fades up, the title unmasks line by
 * line, the lead follows. Arriving here from the landing page should feel like
 * the same site, and half of that feeling is the timing.
 */
export function PageHero({
  label,
  title,
  lead,
  children,
}: {
  label: string;
  /** One entry per masked line, exactly like the landing page headings. */
  title: ReactNode[];
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="dark-zone relative isolate -mx-[var(--edge)] overflow-hidden bg-[#000208] text-white">
      <ShaderBackdrop />

      <div className="shell relative pt-[104px] pb-14 md:pt-[132px] md:pb-20">
        {/* Animated on mount rather than on scroll: this is already on screen
            when the page loads, so waiting for an intersection would mean
            waiting forever. */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <Label invert>{label}</Label>
        </motion.div>

        <h1 className="display t-medium mt-6 max-w-[18ch] text-white">
          <RevealLines animateOnMount delay={0.15} stagger={0.09} lines={title} />
        </h1>

        {lead && (
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4, ease: EASE }}
            className="mt-5 max-w-[52ch] text-[15px] leading-[1.6] text-white/55"
          >
            {lead}
          </motion.p>
        )}

        {children}
      </div>
    </div>
  );
}

/**
 * One numbered clause of a policy.
 *
 * Legal pages get read by someone looking for one specific answer, so every
 * section is numbered, titled in plain words and short enough to scan — and
 * rises into place as it is scrolled to, like every card on the landing page.
 */
export function DocSection({
  n,
  title,
  children,
  className,
}: {
  n: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, ease: EASE }}
      className={cn(
        "rule-t grid gap-y-4 py-8 md:grid-cols-12 md:gap-x-10",
        className,
      )}
    >
      <div className="md:col-span-4">
        <p className="t-meta text-ash">{n}</p>
        <h2 className="t-small-display mt-2 text-ink">{title}</h2>
      </div>
      <div className="space-y-4 text-[14px] leading-[1.65] text-graphite md:col-span-7 md:col-start-6">
        {children}
      </div>
    </motion.section>
  );
}

/**
 * A list inside a clause, marked with the orange square used everywhere else.
 *
 * The items arrive one after another rather than together — the same stagger
 * the feature grids use, so a policy reads as part of the product.
 */
export function DocList({ items }: { items: ReactNode[] }) {
  return (
    <motion.ul
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
      }}
      className="space-y-2.5"
    >
      {items.map((item, i) => (
        <motion.li key={i} variants={part} className="flex gap-3">
          <span
            aria-hidden
            className="mt-[8px] inline-block size-[5px] shrink-0 bg-orange"
          />
          <span>{item}</span>
        </motion.li>
      ))}
    </motion.ul>
  );
}

/** Re-exported so pages can pull their whole animation kit from one place. */
export { Reveal };
