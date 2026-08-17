"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { isGatedHref, useWaitlist } from "@/components/waitlist/waitlist";

type Variant = "orange" | "white" | "ink" | "outline" | "outline-light";

const base =
  "group inline-flex items-center justify-center gap-2 rounded-[7px] text-[12px] font-medium tracking-[-0.01em] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]";

const sizes = {
  sm: "h-[32px] px-3.5",
  md: "h-[38px] px-4.5 text-[12.5px]",
  lg: "h-[44px] px-5.5 text-[13px]",
};

const variants: Record<Variant, string> = {
  orange: "bg-orange text-white hover:bg-warm hover:scale-[1.015]",
  white: "bg-white text-ink hover:bg-paper",
  ink: "bg-ink text-white hover:bg-void",
  outline: "border border-ink/15 text-ink hover:border-ink/40 hover:bg-ink/[0.03]",
  "outline-light":
    "border border-white/20 text-white hover:border-white/45 hover:bg-white/[0.06]",
};

export function Button({
  href,
  children,
  variant = "orange",
  size = "md",
  className,
  icon = "arrow",
  waitlistLabel = "Join the waitlist",
  ...rest
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: keyof typeof sizes;
  className?: string;
  icon?: "arrow" | "up-right" | "none";
  /** What this button says instead, while the door is shut. */
  waitlistLabel?: string;
} & Omit<ComponentProps<typeof Link>, "href" | "children" | "className">) {
  const waitlist = useWaitlist();
  const held = waitlist.active && isGatedHref(href);

  const styles = cn(base, sizes[size], variants[variant], className);

  const decoration = (
    <>
      {icon === "arrow" && (
        <ArrowRight
          className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
          strokeWidth={1.7}
        />
      )}
      {icon === "up-right" && (
        <ArrowUpRight
          className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          strokeWidth={1.7}
        />
      )}
    </>
  );

  /* Same size, same colour, same place on the page — it asks for an email
     instead of opening a product that is not there yet. */
  if (held) {
    return (
      <button
        type="button"
        onClick={() => waitlist.open(href)}
        className={styles}
      >
        {waitlistLabel}
        {decoration}
      </button>
    );
  }

  return (
    <Link href={href} className={styles} {...rest}>
      {children}
      {decoration}
    </Link>
  );
}

/** Quiet inline link with a sliding arrow. */
export function TextLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2 text-[13px] tracking-[-0.01em] transition-opacity hover:opacity-70",
        className,
      )}
    >
      <span className="link-underline">{children}</span>
      <ArrowRight
        className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
        strokeWidth={1.6}
      />
    </Link>
  );
}
