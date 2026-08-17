"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Plus, ScanLine } from "lucide-react";
import { EASE } from "@/components/analyze/kit";
import { type SiteGroup } from "@/lib/scans-client";
import { cn } from "@/lib/utils";

/**
 * The dashboard frame: a permanent index on the left, content on the right.
 * Same shape as the report's own navigation, so moving between a report and
 * the dashboard does not feel like moving between two products.
 */
export function DashboardShell({
  sites,
  children,
  title,
  hint,
}: {
  sites: SiteGroup[];
  children: React.ReactNode;
  title: string;
  hint?: string;
}) {
  const path = usePathname();

  /* Stays put and scrolls inside itself once the list of sites outgrows the
     space, earning a scrollbar only when it actually needs one. */
  const box = useRef<HTMLElement>(null);
  const [overflows, setOverflows] = useState(false);

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    setOverflows(el.scrollHeight > el.clientHeight + 1);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, sites]);

  return (
    <div className="shell-wide pt-[104px] pb-24 md:pt-[124px]">
      <div className="grid gap-4 lg:grid-cols-[248px_1fr] lg:gap-10">
        <nav
          ref={box}
          aria-label="Dashboard"
          className={cn(
            "hair h-fit self-start rounded-[14px] bg-white/60 p-2.5 lg:sticky lg:top-[110px]",
            /* Below lg the index is a block stacked above the content, so a
               full-height one would push the page itself off the screen. */
            "[--dash-nav-max:300px] lg:[--dash-nav-max:calc(100vh-110px-var(--edge)-16px)]",
            overflows ? "no-bar overscroll-contain overflow-y-auto" : "overflow-hidden",
          )}
          style={{ maxHeight: "var(--dash-nav-max)" }}
        >
          <div className="space-y-6">
            <div>
              <p className="t-label flex items-center gap-2.5 px-3 pb-2.5 text-ash">
                <span className="inline-block h-px w-4 bg-ink/20" />
                Workspace
              </p>
              <ul>
                <NavRow href="/dashboard" label="Overview" active={path === "/dashboard"} />
                <NavRow
                  href="/dashboard/subscription"
                  label="Subscription"
                  active={path === "/dashboard/subscription"}
                />
              </ul>

              {/* The primary action lives in the sidebar, not buried in a page. */}
              <Link
                href="/analyze"
                className="mt-2 flex items-center gap-2.5 rounded-[9px] bg-ink px-3 py-2.5 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-void"
              >
                <Plus className="size-3.5 shrink-0" strokeWidth={2.4} />
                New analysis
              </Link>
            </div>

            <div>
              <p className="t-label flex items-center gap-2.5 px-3 pb-2.5 text-ash">
                <span className="inline-block h-px w-4 bg-ink/20" />
                Your sites
              </p>
              {sites.length === 0 ? (
                <p className="px-3 pb-2 text-[12.5px] leading-[1.5] text-ash">
                  Nothing scanned yet.
                </p>
              ) : (
                <ul>
                  {sites.map((s) => (
                    <NavRow
                      key={s.host}
                      href={`/dashboard/${encodeURIComponent(s.host)}`}
                      label={s.host}
                      score={s.latest.overallScore}
                      active={path === `/dashboard/${encodeURIComponent(s.host)}`}
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>
        </nav>

        <div className="min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h1 className="display text-[clamp(1.6rem,3vw,2.4rem)] text-ink">
                {title}
              </h1>
              {hint && <p className="t-meta text-ash">{hint}</p>}
            </div>
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function NavRow({
  href,
  label,
  score,
  active,
}: {
  href: string;
  label: string;
  score?: number;
  active: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 transition-colors duration-200",
          active ? "bg-ink text-white" : "text-graphite hover:bg-ink/[0.04] hover:text-ink",
        )}
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[13px] tracking-[-0.01em]",
            active && "font-medium",
          )}
        >
          {label}
        </span>
        {score != null && (
          <span
            className={cn(
              "display text-[14px] leading-none tabular-nums",
              active ? "text-white" : score < 55 ? "text-orange" : "text-ash",
            )}
          >
            {score}
          </span>
        )}
      </Link>
    </li>
  );
}

/**
 * Nothing here yet, with the one action that changes that.
 *
 * That action is usually a scan — but not always. An expired session needs
 * signing in first, and sending someone to the analyze form instead would only
 * turn them away there, so callers can supply their own.
 */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="hair relative overflow-hidden rounded-[14px] bg-white p-8 text-center md:p-14">
      <div className="relative">
        <span className="grid mx-auto size-11 place-items-center rounded-[11px] bg-ink text-white">
          <ScanLine className="size-5" strokeWidth={1.8} />
        </span>
        <p className="display mt-6 text-[clamp(1.3rem,2.4vw,1.9rem)] text-ink">
          {title}
        </p>
        <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-[1.6] text-graphite">
          {body}
        </p>
        {action ?? (
          <Link
            href="/analyze"
            className="group mt-8 inline-flex h-10 items-center gap-2 rounded-[8px] bg-orange px-5 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-warm"
          >
            Analyze a page
            <ArrowRight
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
              strokeWidth={2}
            />
          </Link>
        )}
      </div>
    </div>
  );
}
