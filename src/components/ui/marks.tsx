import { cn } from "@/lib/utils";

/** PageWisr symbol — page lines knocked out of a solid plate. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("shrink-0", className)}
      fill="currentColor"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5 0h14a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5Zm.9 7.4A1.3 1.3 0 0 1 7.2 6.1h9.6a1.3 1.3 0 1 1 0 2.6H7.2A1.3 1.3 0 0 1 5.9 7.4Zm1.3 3.3a1.3 1.3 0 1 0 0 2.6h5.6a1.3 1.3 0 1 0 0-2.6H7.2Zm0 4.6a1.3 1.3 0 1 0 0 2.6h2a1.3 1.3 0 1 0 0-2.6h-2Z"
      />
    </svg>
  );
}

/** Logo inside a white plate, as used in the navigation. */
export function LogoPlate({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-[28px] shrink-0 place-items-center rounded-[7px] bg-white",
        className,
      )}
    >
      <Logo className="size-[15px] text-void" />
    </span>
  );
}

/** Eight-point starburst that rotates beside oversized headings. */
export function Star({
  className,
  spin = true,
}: {
  className?: string;
  spin?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={cn("shrink-0", spin && "spin-slow", className)}
      fill="currentColor"
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <path
          key={i}
          d="M50 5 C53 27 55 34 62 41 C55 48 53 55 50 77 C47 55 45 48 38 41 C45 34 47 27 50 5 Z"
          transform={`rotate(${i * 45} 50 50)`}
        />
      ))}
    </svg>
  );
}

/** Small uppercase section label with a leading rule. */
export function Label({
  children,
  className,
  invert = false,
}: {
  children: React.ReactNode;
  className?: string;
  invert?: boolean;
}) {
  return (
    <span
      className={cn(
        "t-label inline-flex items-center gap-2.5",
        invert ? "text-white/45" : "text-ash",
        className,
      )}
    >
      <span
        className={cn(
          "inline-block h-px w-5",
          invert ? "bg-white/25" : "bg-ink/20",
        )}
      />
      {children}
    </span>
  );
}

/** Tiny orange square used as a bullet/indicator. */
export function Tick({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-[6px] shrink-0 bg-orange", className)}
    />
  );
}

/**
 * Confidence chip. PageWisr never presents inference as fact,
 * so the label carries visual weight accordingly.
 */
export function Evidence({
  level,
  className,
  invert = false,
}: {
  level: "OBSERVED" | "INFERRED" | "UNKNOWN";
  className?: string;
  invert?: boolean;
}) {
  const styles = invert
    ? {
        OBSERVED: "bg-white/90 text-void",
        INFERRED: "bg-white/15 text-white/80",
        UNKNOWN: "border border-white/25 text-white/50",
      }
    : {
        OBSERVED: "bg-ink text-white",
        INFERRED: "bg-ink/10 text-graphite",
        UNKNOWN: "border border-ink/20 text-ash",
      };

  return (
    <span
      className={cn(
        "t-label inline-flex items-center rounded-[4px] px-1.5 py-1",
        styles[level],
        className,
      )}
    >
      {level}
    </span>
  );
}
