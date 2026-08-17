import { cn } from "@/lib/utils";

/** PageWisr symbol — folded ribbon "P" mark. */
export function Logo({
  className,
  variant = "white",
  alt = "PageWisr",
}: {
  className?: string;
  variant?: "white" | "black" | "dark-bg" | "light-bg";
  alt?: string;
}) {
  const src =
    variant === "black"
      ? "/logo-black-sq.png"
      : variant === "dark-bg"
      ? "/logo-dark-bg.png"
      : variant === "light-bg"
      ? "/logo-light-bg.png"
      : "/logo-white-sq.png";

  return (
    <img
      src={src}
      alt={alt}
      width={32}
      height={32}
      className={cn("inline-block shrink-0 object-contain", className)}
      loading="eager"
      decoding="async"
    />
  );
}

/** Logo inside a plate, as used in the navigation. */
export function LogoPlate({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-[28px] shrink-0 place-items-center overflow-hidden rounded-[7px] bg-white p-0.5",
        className,
      )}
    >
      <Logo variant="black" className="size-[20px]" />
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
