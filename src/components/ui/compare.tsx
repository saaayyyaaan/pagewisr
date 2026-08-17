"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const clamp = (n: number) => Math.min(98, Math.max(2, n));

/**
 * Before and after in one frame, split by a handle you drag.
 *
 * Two things make this honest rather than a trick. The two panes are laid on
 * top of each other at identical size, so nothing is being cropped or scaled to
 * flatter one side; and the handle is a real slider — focusable, arrow-key
 * driven, with a value — so the comparison is available to someone who is not
 * holding a mouse.
 *
 * The position lives in state because the labels and the handle both read it.
 * That is one re-render per pointer move of a component with two children, not
 * a background gradient being repainted, so it stays cheap.
 */
export function Compare({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  className,
  /** Where the handle rests before anyone touches it. */
  initial = 52,
}: {
  before: ReactNode;
  after: ReactNode;
  beforeLabel?: ReactNode;
  afterLabel?: ReactNode;
  className?: string;
  initial?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [x, setX] = useState(initial);
  const [grabbed, setGrabbed] = useState(false);

  const set = useCallback((clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setX(clamp(((clientX - r.left) / r.width) * 100));
  }, []);

  /* Listeners go on the window, not the element: a fast drag outruns the
     pointer and the handle would otherwise stick the moment the cursor left
     the frame. */
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!dragging.current) return;
      e.preventDefault();
      set(e.clientX);
    };
    const up = () => {
      dragging.current = false;
      setGrabbed(false);
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [set]);

  const key = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 3;
    if (e.key === "ArrowLeft") setX((v) => clamp(v - step));
    else if (e.key === "ArrowRight") setX((v) => clamp(v + step));
    else if (e.key === "Home") setX(2);
    else if (e.key === "End") setX(98);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={ref}
      onPointerDown={(e) => {
        dragging.current = true;
        setGrabbed(true);
        set(e.clientX);
      }}
      className={cn(
        "relative touch-pan-y overflow-hidden rounded-[12px] select-none",
        className,
      )}
    >
      {/* after, full width underneath */}
      <div className="[&_*]:pointer-events-none">{after}</div>

      {/* before, clipped to the left of the handle */}
      <div
        className="absolute inset-0 [&_*]:pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}
      >
        {before}
      </div>

      {/* the labels sit on their own side of the split and fade as it passes */}
      <span
        className="t-label pointer-events-none absolute top-3 left-3 z-10 rounded-[5px] bg-void/75 px-2 py-1 text-white/70 backdrop-blur-sm transition-opacity duration-200"
        style={{ opacity: x < 20 ? 0 : 1 }}
      >
        {beforeLabel}
      </span>
      <span
        className="t-label pointer-events-none absolute top-3 right-3 z-10 rounded-[5px] bg-void/75 px-2 py-1 text-white/70 backdrop-blur-sm transition-opacity duration-200"
        style={{ opacity: x > 80 ? 0 : 1 }}
      >
        {afterLabel}
      </span>

      {/* the seam */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 z-10 w-px bg-white/70 mix-blend-difference"
        style={{ left: `${x}%` }}
      />

      {/* the handle */}
      <button
        type="button"
        role="slider"
        aria-label="Drag to compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(x)}
        aria-valuetext={`${Math.round(x)}% before`}
        onKeyDown={key}
        onPointerDown={(e) => {
          e.stopPropagation();
          dragging.current = true;
          setGrabbed(true);
        }}
        className={cn(
          "absolute top-1/2 z-20 grid size-9 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full border bg-void/80 text-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.8)] backdrop-blur-sm transition-[transform,background-color,border-color] duration-200 hover:scale-110 focus-visible:scale-110",
          grabbed ? "scale-110 border-orange bg-orange" : "border-white/70",
        )}
        style={{ left: `${x}%` }}
      >
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
          <path
            d="M9.5 7 5.5 12l4 5M14.5 7l4 5-4 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
