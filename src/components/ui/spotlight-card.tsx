"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A card that lights up under the pointer.
 *
 * The highlight is a radial gradient positioned by two CSS custom properties,
 * written straight onto the node. Nothing is put in React state: a pointer move
 * fires on every frame, and re-rendering four cards at 120Hz to move a
 * background is how a page starts dropping frames for decoration.
 *
 * The rect is measured once on enter rather than on every move — the card
 * cannot change size while the pointer is inside it without a resize or a
 * scroll, and scroll is handled by the fact that the coordinates are relative
 * to the card, not the page.
 */
export function SpotlightCard({
  children,
  className,
  /** For cards on dark surfaces: white light instead of orange. */
  invert = false,
  /** Radius of the highlight. Bigger cards want a bigger one. */
  radius = 260,
}: {
  children: ReactNode;
  className?: string;
  invert?: boolean;
  radius?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rect = useRef<DOMRect | null>(null);

  const enter = () => {
    rect.current = ref.current?.getBoundingClientRect() ?? null;
  };

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const r = rect.current;
    if (!el || !r) return;
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div
      ref={ref}
      onPointerEnter={enter}
      onPointerMove={move}
      className={cn(
        "group relative isolate h-full overflow-hidden rounded-[12px] transition-[transform,border-color,background-color,box-shadow] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        "hover:-translate-y-1",
        invert
          ? "hair bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05] hover:shadow-[0_24px_50px_-32px_rgba(0,0,0,0.9)]"
          : "hair bg-white/60 hover:border-ink/20 hover:bg-white hover:shadow-[0_22px_46px_-30px_rgba(0,0,0,0.35)]",
        className,
      )}
    >
      {/* the light itself — behind the content, above the card surface */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(${radius}px circle at var(--mx, 50%) var(--my, 0px), ${
            invert ? "rgba(120,150,255,0.16)" : "rgba(255,90,37,0.10)"
          }, transparent 72%)`,
        }}
      />
      {children}
    </div>
  );
}
