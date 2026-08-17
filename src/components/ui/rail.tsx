"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Horizontal rail: pointer drag, touch swipe, arrow steps, snap points.
 * Cards bleed past the right edge so the row reads as continuing.
 */
export function Rail({
  children,
  className,
  trackClassName,
  invert = false,
  label,
  controls = true,
}: {
  children: ReactNode;
  className?: string;
  trackClassName?: string;
  invert?: boolean;
  label?: string;
  controls?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: 0 });
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 4,
    });
  }, []);

  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const step = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.min(el.clientWidth * 0.7, 640),
      behavior: "smooth",
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    drag.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
      moved: 0,
    };
    el.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    drag.current.moved = Math.abs(dx);
    el.scrollLeft = drag.current.startScroll - dx;
  };

  const endDrag = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !drag.current.active) return;
    drag.current.active = false;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved > 8) {
      e.preventDefault();
      e.stopPropagation();
    }
    drag.current.moved = 0;
  };

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        role="region"
        aria-label={label}
        onScroll={measure}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        className={cn(
          "no-bar drag-surface flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain",
          "scroll-px-[var(--pad)] px-[var(--pad)]",
          trackClassName,
        )}
      >
        {children}
        <div className="w-[var(--pad)] shrink-0" aria-hidden="true" />
      </div>

      {controls && (
        <div className="shell mt-10 flex items-center gap-3">
          <RailButton
            onClick={() => step(-1)}
            disabled={edges.start}
            invert={invert}
            aria-label="Previous"
          >
            <ArrowLeft className="size-4" strokeWidth={1.6} />
          </RailButton>
          <RailButton
            onClick={() => step(1)}
            disabled={edges.end}
            invert={invert}
            aria-label="Next"
          >
            <ArrowRight className="size-4" strokeWidth={1.6} />
          </RailButton>
          <span
            className={cn("t-label ml-2", invert ? "text-white/35" : "text-ash")}
          >
            Drag to explore
          </span>
        </div>
      )}
    </div>
  );
}

function RailButton({
  children,
  onClick,
  disabled,
  invert,
  ...rest
}: {
  children: ReactNode;
  onClick: () => void;
  disabled: boolean;
  invert?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "grid size-11 place-items-center rounded-[10px] border transition-all duration-300",
        invert
          ? "border-white/15 text-white hover:border-white/40 hover:bg-white/[0.06]"
          : "border-ink/12 text-ink hover:border-ink/35 hover:bg-ink/[0.03]",
        disabled && "pointer-events-none opacity-25",
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
