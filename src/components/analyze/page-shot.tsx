"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Monitor, Smartphone } from "lucide-react";
import type { PageBlock, Rect } from "@/lib/engine/types";
import type { Pin } from "@/components/analyze/page-map";
import { cn } from "@/lib/utils";

type Shot = { screenshot: string; size: { width: number; height: number } };

/**
 * The real page, captured in a browser, with each pinned finding drawn on the
 * element it was found on. Selecting one dims the rest of the page so the
 * problem is impossible to miss.
 */
export function PageShot({
  url,
  desktop,
  mobile,
  blocks,
  pins,
  activeId,
  onSelect,
  device,
  onDevice,
  mobileMarks = [],
}: {
  url: string;
  desktop: Shot;
  mobile?: Shot | null;
  blocks: PageBlock[];
  pins: Record<number, Pin>;
  activeId: number | null;
  onSelect: (id: number | null) => void;
  device: "desktop" | "mobile";
  onDevice: (device: "desktop" | "mobile") => void;
  /** Things measured on the phone render, drawn on the phone screenshot. */
  mobileMarks?: { n: number; rect: Rect; label: string }[];
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const marked = blocks.filter((b) => pins[b.id] && b.rect);
  const size = desktop.size;

  /* Pins are measured against the desktop render, so selecting an issue
     brings the desktop view back. */
  const shown = activeId != null ? "desktop" : device;

  useEffect(() => {
    if (activeId == null) return;
    const block = marked.find((b) => b.id === activeId);
    const box = scroller.current;
    const el = stage.current;
    if (!block?.rect || !box || !el) return;

    const scale = el.clientWidth / size.width;
    const top =
      block.rect.y * scale - box.clientHeight / 2 + (block.rect.h * scale) / 2;
    box.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [activeId, marked, size.width]);

  const showingMobile = shown === "mobile" && mobile;

  return (
    <div className="hair overflow-hidden rounded-[12px] bg-white">
      <div className="flex items-center gap-2 border-b border-ink/8 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        {/* Decoration only, and the first thing to go when the bar is tight. */}
        <span className="hidden gap-1.5 sm:flex">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-[7px] rounded-full bg-hairline" />
          ))}
        </span>
        <span className="hair min-w-0 flex-1 truncate rounded-[6px] px-2.5 py-1 text-[11px] text-ash">
          {url}
        </span>

        {mobile ? (
          <span className="flex shrink-0 gap-0.5 rounded-[7px] bg-ink/[0.06] p-0.5">
            <DeviceTab
              active={shown === "desktop"}
              onClick={() => onDevice("desktop")}
              icon={<Monitor className="size-3.5" strokeWidth={1.8} />}
              label="Desktop"
            />
            <DeviceTab
              active={shown === "mobile"}
              onClick={() => onDevice("mobile")}
              icon={<Smartphone className="size-3.5" strokeWidth={1.8} />}
              label="Phone"
            />
          </span>
        ) : (
          <span className="t-label ml-auto hidden shrink-0 text-ash sm:block">
            Live capture
          </span>
        )}
      </div>

      {/* 16:9 is right once the column is wide; on a phone it leaves a strip
          barely taller than the chrome bar, so give it a real height instead. */}
      <div
        ref={scroller}
        className="no-bar h-[380px] overflow-y-auto bg-paper sm:aspect-video sm:h-auto"
      >
        {showingMobile ? (
          <div className="flex justify-center bg-offwhite/70 px-2 py-4 sm:px-4 sm:py-5">
            {/* Never wider than the column it sits in — a fixed 300px frame
                overflows a phone and the overhang cannot be scrolled to. */}
            <div className="relative w-full max-w-[300px] overflow-hidden rounded-[14px] border border-ink/10 bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mobile.screenshot}
                alt={`${url} on a phone`}
                loading="lazy"
                decoding="async"
                className="block w-full select-none"
                draggable={false}
              />

              {mobileMarks.map((mark) => (
                <span
                  key={mark.n}
                  title={mark.label}
                  className="absolute rounded-[2px] outline-2 outline-orange"
                  style={{
                    left: `${((mark.rect.x - 3) / mobile.size.width) * 100}%`,
                    top: `${((mark.rect.y - 3) / mobile.size.height) * 100}%`,
                    width: `${((mark.rect.w + 6) / mobile.size.width) * 100}%`,
                    height: `${((mark.rect.h + 6) / mobile.size.height) * 100}%`,
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <div ref={stage} className="relative w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={desktop.screenshot}
              alt={`Screenshot of ${url}`}
              loading="lazy"
              decoding="async"
              className="block w-full select-none"
              draggable={false}
            />

            {marked.map((b) => {
              const pin = pins[b.id];
              const r = b.rect!;
              const active = activeId === b.id;
              const pad = 6;

              return (
                <motion.button
                  key={b.id}
                  type="button"
                  onMouseEnter={() => onSelect(b.id)}
                  onMouseLeave={() => onSelect(null)}
                  onFocus={() => onSelect(b.id)}
                  onBlur={() => onSelect(null)}
                  onClick={() => onSelect(active ? null : b.id)}
                  aria-label={pin.title}
                  animate={{
                    boxShadow: active
                      ? "0 0 0 9999px rgba(8,8,8,0.55)"
                      : "0 0 0 9999px rgba(8,8,8,0)",
                  }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    left: `${((r.x - pad) / size.width) * 100}%`,
                    top: `${((r.y - pad) / size.height) * 100}%`,
                    width: `${((r.w + pad * 2) / size.width) * 100}%`,
                    height: `${((r.h + pad * 2) / size.height) * 100}%`,
                  }}
                  /* outline, not ring: framer animates box-shadow for the
                     spotlight and Tailwind's ring is also a box-shadow. */
                  className={cn(
                    "absolute rounded-[3px] outline-2 transition-colors duration-300",
                    active
                      ? "z-20 bg-orange/[0.10] outline-orange"
                      : "z-10 outline-orange/55 hover:bg-orange/[0.08] hover:outline-orange",
                  )}
                >
                  <span
                    className={cn(
                      "absolute -top-2.5 -left-2.5 grid size-[20px] place-items-center rounded-full text-[10px] font-medium text-white transition-transform duration-300",
                      pin.impact === "HIGH" ? "bg-orange" : "bg-ink",
                      active && "scale-110",
                    )}
                  >
                    {pin.n}
                  </span>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      <p className="border-t border-ink/8 px-3 py-2.5 text-[11px] text-ash sm:px-4">
        {showingMobile
          ? `Your page on a 390px phone screen, ${mobile.size.height}px tall.`
          : `Your real page at ${size.width}px wide. Hover a box or an issue to focus it.`}
      </p>
    </div>
  );
}

function DeviceTab({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-1.5 rounded-[5px] px-2 py-1 text-[11.5px] font-medium transition-colors duration-200",
        active ? "bg-white text-ink shadow-sm" : "text-ash hover:text-graphite",
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
