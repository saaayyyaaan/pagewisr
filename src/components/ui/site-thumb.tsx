import { cn } from "@/lib/utils";

export type ThumbLayout =
  | "editorial"
  | "grid"
  | "split"
  | "dashboard"
  | "shop"
  | "docs";

/**
 * Fictional website thumbnail, drawn in CSS.
 * Real screenshots would be noise at this scale — and these stay on-palette.
 */
export function SiteThumb({
  layout = "editorial",
  dark = false,
  accent = "#1649a5",
  wordmark,
  className,
}: {
  layout?: ThumbLayout;
  dark?: boolean;
  accent?: string;
  wordmark: string;
  className?: string;
}) {
  const surface = dark ? "bg-[#0f1114]" : "bg-[#f7f7f4]";
  const bar = dark ? "bg-white/[0.16]" : "bg-black/[0.13]";
  const soft = dark ? "bg-white/[0.08]" : "bg-black/[0.07]";
  const block = dark ? "bg-white/[0.05]" : "bg-black/[0.04]";
  const ink = dark ? "text-white" : "text-[#111]";

  return (
    <div
      className={cn(
        "relative aspect-[4/3] w-full overflow-hidden select-none",
        surface,
        className,
      )}
    >
      {/* top bar */}
      <div className="flex items-center justify-between px-[6%] pt-[5.5%]">
        <span
          className={cn(
            "text-[clamp(8px,1.4cqw,12px)] font-medium tracking-[-0.03em]",
            ink,
          )}
        >
          {wordmark}
        </span>
        <div className="flex items-center gap-[5px]">
          <span className={cn("h-[3px] w-[16px] rounded-full", soft)} />
          <span className={cn("h-[3px] w-[11px] rounded-full", soft)} />
          <span
            className="h-[8px] w-[20px] rounded-[3px]"
            style={{ background: accent }}
          />
        </div>
      </div>

      {layout === "editorial" && (
        <div className="px-[6%] pt-[8%]">
          <div className={cn("h-[10%] w-[82%] rounded-[3px]", bar)} />
          <div className={cn("mt-[3.5%] h-[10%] w-[54%] rounded-[3px]", bar)} />
          <div className={cn("mt-[6%] h-[3%] w-[64%] rounded-full", soft)} />
          <div className={cn("mt-[2.5%] h-[3%] w-[46%] rounded-full", soft)} />
          <div
            className="mt-[7%] h-[8%] w-[30%] rounded-[4px]"
            style={{ background: accent }}
          />
          <div className={cn("mt-[8%] h-[24%] w-full rounded-[4px]", block)} />
        </div>
      )}

      {layout === "grid" && (
        <div className="px-[6%] pt-[8%]">
          <div className={cn("h-[9%] w-[62%] rounded-[3px]", bar)} />
          <div className="mt-[7%] grid grid-cols-3 gap-[3.5%]">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={cn("aspect-[4/3] rounded-[4px]", block)}
                style={i === 1 ? { background: accent, opacity: 0.85 } : undefined}
              />
            ))}
          </div>
        </div>
      )}

      {layout === "split" && (
        <div className="grid h-[76%] grid-cols-2 gap-[5%] px-[6%] pt-[8%]">
          <div>
            <div className={cn("h-[14%] w-[92%] rounded-[3px]", bar)} />
            <div className={cn("mt-[6%] h-[14%] w-[64%] rounded-[3px]", bar)} />
            <div className={cn("mt-[10%] h-[5%] w-[86%] rounded-full", soft)} />
            <div className={cn("mt-[4%] h-[5%] w-[70%] rounded-full", soft)} />
            <div
              className="mt-[11%] h-[12%] w-[58%] rounded-[4px]"
              style={{ background: accent }}
            />
          </div>
          <div
            className="h-full rounded-[6px]"
            style={{
              background: `linear-gradient(150deg, ${accent}38, ${accent}0a)`,
            }}
          />
        </div>
      )}

      {layout === "dashboard" && (
        <div className="px-[6%] pt-[7%]">
          <div className="flex gap-[3.5%]">
            <div className={cn("h-[44px] flex-1 rounded-[4px]", block)} />
            <div
              className="h-[44px] flex-1 rounded-[4px]"
              style={{ background: accent, opacity: 0.8 }}
            />
            <div className={cn("h-[44px] flex-1 rounded-[4px]", block)} />
          </div>
          <div className={cn("mt-[6%] h-[36%] w-full rounded-[4px]", block)} />
          <div className="mt-[6%] space-y-[7px]">
            <div className={cn("h-[4px] w-[82%] rounded-full", soft)} />
            <div className={cn("h-[4px] w-[66%] rounded-full", soft)} />
            <div className={cn("h-[4px] w-[74%] rounded-full", soft)} />
          </div>
        </div>
      )}

      {layout === "shop" && (
        <div className="px-[6%] pt-[6.5%]">
          <div className={cn("h-[28%] w-full rounded-[4px]", block)} />
          <div className="mt-[6%] grid grid-cols-4 gap-[3.5%]">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <div className={cn("aspect-square rounded-[4px]", block)} />
                <div className={cn("mt-[9px] h-[3px] w-[82%] rounded-full", soft)} />
                <div
                  className="mt-[6px] h-[3px] w-[48%] rounded-full"
                  style={{ background: accent, opacity: 0.75 }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {layout === "docs" && (
        <div className="flex h-[78%] gap-[5%] px-[6%] pt-[7%]">
          <div className="w-[26%] space-y-[9px]">
            {[80, 64, 72, 56, 68].map((w, i) => (
              <div
                key={i}
                className={cn("h-[4px] rounded-full", i === 1 ? "" : soft)}
                style={
                  i === 1
                    ? { width: `${w}%`, background: accent }
                    : { width: `${w}%` }
                }
              />
            ))}
          </div>
          <div className="flex-1">
            <div className={cn("h-[11%] w-[72%] rounded-[3px]", bar)} />
            <div className={cn("mt-[7%] h-[4%] w-[92%] rounded-full", soft)} />
            <div className={cn("mt-[3%] h-[4%] w-[84%] rounded-full", soft)} />
            <div className={cn("mt-[7%] h-[34%] w-full rounded-[4px]", block)} />
          </div>
        </div>
      )}

    </div>
  );
}
