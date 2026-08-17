import { cn } from "@/lib/utils";

/**
 * Marks for the coding agents a PageWisr prompt is written for.
 *
 * These are drawn here rather than imported, and they are simplified: each one
 * is the recognisable geometry of the tool's symbol, not a copy of the official
 * asset. That is deliberate — shipping a competitor's trademarked SVG from your
 * own bundle is a licensing question, and a 16px glyph beside a name does the
 * job of recognition on its own. Swap in the real files if you get permission.
 *
 * All of them take `currentColor`, so a row of them inherits whatever the
 * surface is set in.
 */

type MarkProps = { className?: string };

const base = (className?: string) => cn("shrink-0", className);

/** Cursor — the isometric cube, three faces at different weights. */
export function CursorMark({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)}>
      <path d="M12 2 2.9 7.25v9.5L12 22l9.1-5.25v-9.5L12 2Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M12 12 2.9 7.25 12 2l9.1 5.25L12 12Z" fill="currentColor" opacity="0.28" />
      <path d="M12 12v10l9.1-5.25v-9.5L12 12Z" fill="currentColor" opacity="0.62" />
    </svg>
  );
}

/** Claude — the radial burst, twelve tapered rays. */
export function ClaudeMark({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)}>
      {Array.from({ length: 12 }).map((_, i) => (
        <rect
          key={i}
          x="11.25"
          y="1.6"
          width="1.5"
          height="8.2"
          rx="0.75"
          fill="currentColor"
          transform={`rotate(${i * 30} 12 12)`}
        />
      ))}
    </svg>
  );
}

/** Codex — the knotted hexagon, reduced to its two crossing loops. */
export function CodexMark({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)}>
      <path
        d="M12 2.6 20.1 7.3v9.4L12 21.4 3.9 16.7V7.3L12 2.6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.1v9.8M7.7 9.6l8.6 4.9M16.3 9.6l-8.6 4.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

/** Antigravity — the four-point spark, Google's AI motif. */
export function AntigravityMark({ className }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)}>
      <path
        d="M12 1.8c.6 5.3 2.4 8.2 8.2 9.2v1.9c-5.8 1-7.6 3.9-8.2 9.2h-1.9c-.6-5.3-2.4-8.2-8.2-9.2v-1.9c5.8-1 7.6-3.9 8.2-9.2h1.9Z"
        fill="currentColor"
      />
    </svg>
  );
}

export const AGENTS = [
  { name: "Cursor", Mark: CursorMark },
  { name: "Claude", Mark: ClaudeMark },
  { name: "Codex", Mark: CodexMark },
  { name: "Antigravity", Mark: AntigravityMark },
] as const;
