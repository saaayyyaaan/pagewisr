"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import type { Impact, PageBlock } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

export type Pin = {
  n: number;
  impact: Impact;
  title: string;
};

/**
 * A reconstruction of the analyzed page, built from the elements we actually
 * extracted, with every pinned finding marked on the element it belongs to.
 * Nothing here is invented: each row is a real element in document order.
 */
export function PageMap({
  url,
  blocks,
  pins,
  activeId,
  onSelect,
  note,
}: {
  url: string;
  blocks: PageBlock[];
  pins: Record<number, Pin>;
  activeId: number | null;
  onSelect: (id: number | null) => void;
  /** Why there is no screenshot, when we know. */
  note?: string | null;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<number, HTMLDivElement>());

  useEffect(() => {
    if (activeId == null) return;
    const el = refs.current.get(activeId);
    const box = scroller.current;
    if (!el || !box) return;

    const top = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    box.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [activeId]);

  return (
    <div className="hair overflow-hidden rounded-[12px] bg-white">
      {/* browser chrome */}
      <div className="flex items-center gap-2 border-b border-ink/8 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        <span className="hidden gap-1.5 sm:flex">
          {["#e5e3df", "#e5e3df", "#e5e3df"].map((c, i) => (
            <span
              key={i}
              className="size-[7px] rounded-full"
              style={{ background: c }}
            />
          ))}
        </span>
        {/* min-w-0 so a long URL truncates instead of stretching the bar. */}
        <span className="hair min-w-0 truncate rounded-[6px] px-2.5 py-1 text-[11px] text-ash">
          {url}
        </span>
        <span className="t-label ml-auto hidden shrink-0 text-ash sm:block">
          Page map
        </span>
      </div>

      <div
        ref={scroller}
        className="no-bar h-[380px] overflow-y-auto bg-offwhite/60 px-3 py-4 sm:aspect-video sm:h-auto sm:px-4 sm:py-5 md:px-6"
      >
        <div className="space-y-2.5">
          {blocks.map((b) => {
            const pin = pins[b.id];
            const active = activeId === b.id;

            return (
              <div
                key={b.id}
                ref={(el) => {
                  if (el) refs.current.set(b.id, el);
                }}
                onMouseEnter={() => pin && onSelect(b.id)}
                onMouseLeave={() => pin && onSelect(null)}
                onClick={() => pin && onSelect(active ? null : b.id)}
                className={cn(
                  "relative rounded-[8px] px-3 py-2 transition-all duration-300",
                  pin
                    ? "cursor-pointer bg-white ring-1 ring-orange/35"
                    : "opacity-55",
                  active && "bg-white opacity-100 ring-2 ring-orange",
                )}
              >
                {pin && (
                  <motion.span
                    animate={{ scale: active ? 1.12 : 1 }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      "absolute -top-2 -left-2 z-10 grid size-[19px] place-items-center rounded-full text-[10px] font-medium text-white",
                      pin.impact === "HIGH" ? "bg-orange" : "bg-ink",
                    )}
                  >
                    {pin.n}
                  </motion.span>
                )}

                <BlockBody block={b} dimmed={!pin} />
              </div>
            );
          })}
        </div>
      </div>

      <p className="border-t border-ink/8 px-4 py-2.5 text-[11px] text-ash">
        {note
          ? `We could not open your page in a browser, so this is rebuilt from the HTML. (${note})`
          : "Rebuilt from your HTML because the browser capture did not finish."}
      </p>
    </div>
  );
}

function BlockBody({ block, dimmed }: { block: PageBlock; dimmed: boolean }) {
  const muted = dimmed ? "text-ash" : "text-ink";

  switch (block.type) {
    case "h1":
      return (
        <p className={cn("display text-[17px] leading-tight", muted)}>
          {block.text}
        </p>
      );
    case "h2":
      return (
        <p className={cn("display text-[13.5px] leading-tight", muted)}>
          {block.text}
        </p>
      );
    case "h3":
      return (
        <p className={cn("text-[12px] font-medium tracking-[-0.02em]", muted)}>
          {block.text}
        </p>
      );
    case "cta":
      return (
        <span
          className={cn(
            "inline-flex items-center rounded-[6px] px-2.5 py-1.5 text-[11.5px] font-medium",
            dimmed ? "bg-ink/8 text-graphite" : "bg-ink text-white",
          )}
        >
          {block.text}
        </span>
      );
    case "img":
      return (
        <span className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-[5px] bg-ink/8">
            <span className="size-2.5 rounded-[2px] bg-ink/25" />
          </span>
          <span className="t-meta truncate text-ash">{block.text}</span>
        </span>
      );
    case "media":
      return (
        <span className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-[5px] bg-ink/8">
            <span className="ml-[2px] size-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-ink/35" />
          </span>
          <span className="t-meta truncate text-ash">{block.text}</span>
        </span>
      );
    default:
      return (
        <p className="line-clamp-2 text-[11.5px] leading-[1.5] text-ash">
          {block.text}
        </p>
      );
  }
}
