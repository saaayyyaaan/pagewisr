"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { EASE } from "@/components/analyze/kit";
import { cn } from "@/lib/utils";

export type NavItem = {
  key: string;
  label: string;
  /** Shown as a number on the right. Null means this section is not scored. */
  score?: number | null;
  count?: number;
};

export type NavGroup = {
  key: string;
  label: string;
  items: NavItem[];
};

/**
 * A vertical, grouped index. Every destination is visible at once, which a
 * horizontal tab bar could not do once the report grew past a handful of
 * sections. On phones it collapses to a single button that opens the same
 * list, so nothing is ever reached by sideways scrolling.
 */
export function ReportNav({
  groups,
  active,
  onSelect,
}: {
  groups: NavGroup[];
  active: string;
  onSelect: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);

  /**
   * The index stays put and scrolls inside itself when a report has more
   * sections than the screen has room for. It only earns a scrollbar when it
   * actually needs one, so a short report shows no bar at all.
   */
  const box = useRef<HTMLElement>(null);
  const [overflows, setOverflows] = useState(false);

  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    setOverflows(el.scrollHeight > el.clientHeight + 1);
  }, []);

  /* The list length changes between reports and the window can be resized
     under it, so watch both rather than measuring once. */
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
  }, [measure, groups]);

  const flat = groups.flatMap((g) => g.items);
  const current = flat.find((i) => i.key === active);
  const currentGroup = groups.find((g) =>
    g.items.some((i) => i.key === active),
  );

  /* Escape should close the mobile sheet, like every other overlay. */
  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const list = (
    <div className="space-y-6">
      {groups.map((g) => (
        <div key={g.key}>
          <p className="t-label flex items-center gap-2.5 px-3 pb-2.5 text-ash">
            <span className="inline-block h-px w-4 bg-ink/20" />
            {g.label}
          </p>
          <ul>
            {g.items.map((item) => {
              const on = item.key === active;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      /* Picking a section also dismisses the phone sheet. */
                      setOpen(false);
                      onSelect(item.key);
                    }}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-left transition-colors duration-200",
                      on ? "text-white" : "text-graphite hover:bg-ink/[0.04] hover:text-ink",
                    )}
                  >
                    {/* one solid marker that slides, so the current section is
                        unmistakable rather than a faint tint */}
                    {on && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-[8px] bg-ink"
                        transition={{ type: "spring", stiffness: 460, damping: 38 }}
                      />
                    )}
                    <span
                      className={cn(
                        "relative flex-1 truncate text-[13px] tracking-[-0.01em]",
                        on && "font-medium",
                      )}
                    >
                      {item.label}
                    </span>

                    {item.score != null && (
                      <span
                        className={cn(
                          "display relative text-[14px] leading-none tracking-[-0.03em] tabular-nums",
                          on
                            ? "text-white"
                            : item.score < 55
                              ? "text-orange"
                              : "text-ash",
                        )}
                      >
                        {item.score}
                      </span>
                    )}
                    {item.score == null && item.count != null && item.count > 0 && (
                      <span
                        className={cn(
                          "t-label relative rounded-[4px] px-1.5 py-0.5",
                          on ? "bg-white/15 text-white" : "bg-ink/[0.06] text-ash",
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {/* ---------- phones: one button, one sheet ---------- */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full items-center gap-3 rounded-[11px] border border-ink/10 bg-white px-4 py-3 text-left shadow-[0_1px_2px_rgba(8,8,8,0.04)]"
        >
          <span className="min-w-0 flex-1">
            <span className="t-label block text-ash">
              {currentGroup?.label ?? "Section"}
            </span>
            <span className="mt-0.5 block truncate text-[14px] font-medium tracking-[-0.01em] text-ink">
              {current?.label ?? "Choose a section"}
            </span>
          </span>
          {current?.score != null && (
            <span className="display text-[18px] leading-none text-ink tabular-nums">
              {current.score}
            </span>
          )}
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-ash transition-transform duration-300",
              open && "rotate-180",
            )}
            strokeWidth={2}
          />
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="overflow-hidden"
            >
              {/* Twenty-odd sections is taller than a phone, so the sheet
                  scrolls inside itself rather than off the screen. */}
              <div className="no-bar mt-2 max-h-[65vh] overflow-y-auto overscroll-contain rounded-[11px] border border-ink/10 bg-white p-2.5 shadow-[0_10px_40px_-16px_rgba(8,8,8,0.28)]">
                {list}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ---------- desktop: a permanent index on its own surface ----------

          Pinned in place and scrolling inside itself only when the list is
          taller than the room it has. Both the offset and the height come
          from --report-nav-top, because the analyze page sits under a sticky
          status band and the saved-report page does not — and if the two
          numbers disagree the panel gets sliced off by the viewport.

          The scrollbar is hidden; overscroll-contain stops reaching the end
          of the list from dragging the page with it. */}
      <nav
        ref={box}
        aria-label="Report sections"
        className={cn(
          "hair hidden rounded-[14px] bg-white/60 p-2.5 lg:sticky lg:block",
          overflows
            ? "no-bar overscroll-contain overflow-y-auto"
            : "overflow-hidden",
        )}
        style={{
          top: "var(--report-nav-top)",
          maxHeight: "calc(100vh - var(--report-nav-top) - var(--edge) - 16px)",
        }}
      >
        {list}
      </nav>
    </>
  );
}

/** Moves to the next or previous section without a trip back to the index. */
export function SectionPager({
  prev,
  next,
  onSelect,
}: {
  prev?: NavItem;
  next?: NavItem;
  onSelect: (key: string) => void;
}) {
  if (!prev && !next) return null;

  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {prev ? (
        <button
          type="button"
          onClick={() => onSelect(prev.key)}
          className="group rounded-[12px] border border-ink/10 bg-white p-4 text-left transition-colors hover:border-ink/25"
        >
          <span className="t-label text-ash">Previous</span>
          <span className="mt-1 block truncate text-[14px] font-medium text-ink">
            {prev.label}
          </span>
        </button>
      ) : (
        <span />
      )}

      {next && (
        <button
          type="button"
          onClick={() => onSelect(next.key)}
          className="group rounded-[12px] border border-ink/10 bg-white p-4 text-right transition-colors hover:border-ink/25 sm:col-start-2"
        >
          <span className="t-label text-ash">Next</span>
          <span className="mt-1 block truncate text-[14px] font-medium text-ink">
            {next.label}
          </span>
        </button>
      )}
    </div>
  );
}

/** Marks a section already read, so a long index shows progress. */
export function SeenDot({ seen }: { seen: boolean }) {
  return seen ? (
    <Check className="size-3 shrink-0 text-ash" strokeWidth={2.5} />
  ) : null;
}
