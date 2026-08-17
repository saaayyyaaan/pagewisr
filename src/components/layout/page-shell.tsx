import type { ReactNode } from "react";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Label } from "@/components/ui/marks";
import { cn } from "@/lib/utils";

/**
 * The header every standalone page opens with.
 *
 * Same gradient as the hero, the analyze page, the community page and the
 * footer, so arriving here from any of them is continuous rather than a jump
 * to a different product.
 */
export function PageHero({
  label,
  title,
  lead,
  children,
}: {
  label: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="dark-zone relative isolate -mx-[var(--edge)] overflow-hidden bg-[#000208] text-white">
      <ShaderBackdrop />

      <div className="shell relative pt-[104px] pb-14 md:pt-[132px] md:pb-20">
        <Label invert>{label}</Label>

        <h1 className="display t-medium mt-6 max-w-[18ch] text-white">
          {title}
        </h1>

        {lead && (
          <p className="mt-5 max-w-[52ch] text-[15px] leading-[1.6] text-white/55">
            {lead}
          </p>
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
 * section is numbered, titled in plain words and short enough to scan.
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
    <section className={cn("rule-t grid gap-y-4 py-8 md:grid-cols-12 md:gap-x-10", className)}>
      <div className="md:col-span-4">
        <p className="t-meta text-ash">{n}</p>
        <h2 className="t-small-display mt-2 text-ink">{title}</h2>
      </div>
      <div className="space-y-4 text-[14px] leading-[1.65] text-graphite md:col-span-7 md:col-start-6">
        {children}
      </div>
    </section>
  );
}

/** A list inside a clause, marked with the orange square used everywhere else. */
export function DocList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span
            aria-hidden
            className="mt-[8px] inline-block size-[5px] shrink-0 bg-orange"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
