import { Star } from "./marks";
import { cn } from "@/lib/utils";

/**
 * Oversized heading repeated across the viewport, drifting sideways,
 * separated by a slowly rotating starburst.
 */
export function MarqueeHeading({
  text,
  className,
  duration = 48,
  invert = false,
  repeat = 4,
}: {
  text: string;
  className?: string;
  duration?: number;
  invert?: boolean;
  repeat?: number;
}) {
  const group = (
    <span className="flex shrink-0 items-center" aria-hidden="true">
      {Array.from({ length: repeat }).map((_, i) => (
        <span key={i} className="flex shrink-0 items-center">
          <span className="whitespace-nowrap">{text}</span>
          <Star
            className={cn(
              "mx-[0.26em] size-[0.38em]",
              invert ? "text-white/70" : "text-ink/60",
            )}
          />
        </span>
      ))}
    </span>
  );

  return (
    <div
      className={cn(
        "track-host relative w-full overflow-hidden",
        invert ? "text-white" : "text-ink",
        className,
      )}
      role="heading"
      aria-level={2}
      aria-label={text}
    >
      <div
        className="track display t-section flex w-max"
        style={{ ["--speed" as string]: `${duration}s` }}
      >
        {group}
        {group}
      </div>
    </div>
  );
}
