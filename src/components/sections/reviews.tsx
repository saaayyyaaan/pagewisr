import Image from "next/image";
import { Star as StarIcon } from "lucide-react";
import { Label } from "@/components/ui/marks";
import { Reveal, RevealLines } from "@/components/ui/reveal";
import { Rail } from "@/components/ui/rail";
import { reviews } from "@/lib/data";

export function Reviews() {
  return (
    <section className="bg-offwhite py-20 md:py-28">
      <div className="shell mb-10 grid gap-y-6 md:mb-14 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-2">
          <Reveal>
            <Label>Reviews</Label>
          </Reveal>
        </div>
        <div className="lg:col-span-7">
          <h2 className="display t-medium">
            <RevealLines
              lines={[<span key="1">What other people see.</span>]}
            />
          </h2>
        </div>
        <div className="flex items-end lg:col-span-3">
          <Reveal delay={0.15}>
            <p className="measure-sm text-[13.5px] leading-[1.55] text-graphite">
              Community reviews sit beside the AI score. Two signals, never
              averaged into one.
            </p>
          </Reveal>
        </div>
      </div>

      <Rail label="Community reviews" trackClassName="gap-4 md:gap-5">
        {/* Each card reveals on its own rather than as one block: the rail is
            wider than the screen, so a single container reveal would fire for
            cards nobody can see yet and they would already be in place by the
            time they were dragged into view. Delay is clamped at the fourth
            card, which is roughly where the viewport ends. */}
        {reviews.map((r, i) => (
          <Reveal
            key={r.name}
            delay={Math.min(i, 3) * 0.08}
            y={22}
            className="group w-[80vw] shrink-0 snap-start sm:w-[52vw] lg:w-[28vw] xl:w-[320px]"
          >
            <article className="hair flex h-full flex-col justify-between rounded-[12px] bg-paper p-5 transition-[background-color,transform,box-shadow] duration-300 group-hover:-translate-y-1 group-hover:bg-white group-hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.35)] md:p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="t-label text-ink">{r.category}</span>
                  <span className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <StarIcon
                        key={i}
                        className={
                          i < r.stars
                            ? "size-3 fill-ink text-ink"
                            : "size-3 text-ink/20"
                        }
                        strokeWidth={1}
                      />
                    ))}
                  </span>
                </div>

                <p className="display mt-6 text-[clamp(1rem,1.3vw,1.2rem)] leading-[1.3] text-ink">
                  &ldquo;{r.quote}&rdquo;
                </p>
              </div>

              <div className="rule-t mt-8 flex items-center gap-3 pt-4">
                <span className="relative size-9 shrink-0 overflow-hidden rounded-[7px]">
                  <Image
                    src={r.image}
                    alt={r.name}
                    fill
                    sizes="36px"
                    className="object-cover grayscale transition-[filter,transform] duration-500 group-hover:scale-105 group-hover:grayscale-0"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium tracking-[-0.01em] text-ink">
                    {r.name}
                  </span>
                  <span className="t-meta block truncate text-ash">
                    {r.role} · reviewed {r.site}
                  </span>
                </span>
              </div>
            </article>
          </Reveal>
        ))}
      </Rail>
    </section>
  );
}
