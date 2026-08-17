import { Label } from "@/components/ui/marks";
import { Button } from "@/components/ui/button";
import { Reveal, RevealLines } from "@/components/ui/reveal";
import { TopRanked } from "@/components/sections/top-ranked";

export function Community() {
  return (
    <section
      id="community"
      className="dark-zone grain panel relative bg-void text-white"
    >
      {/* introduction */}
      <div className="shell pt-20 pb-16 md:pt-28 md:pb-24">
        <div className="grid gap-y-12 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-3">
            <Reveal>
              <Label invert>The community</Label>
            </Reveal>
          </div>

          <div className="lg:col-span-9">
            <h2 className="display t-medium text-white">
              <RevealLines
                lines={[
                  <span key="1" className="text-white/40">
                    Don&apos;t just get reviewed.
                  </span>,
                  <span key="2">See where you stand.</span>,
                ]}
              />
            </h2>

            <div className="mt-8 flex flex-col gap-8 md:mt-12 md:flex-row md:items-end md:justify-between">
              <Reveal delay={0.15}>
                <p className="measure text-[15px] leading-[1.55] text-white/55">
                  Every public PageWisr review becomes part of a growing
                  community of websites that can be discovered, compared,
                  discussed, and improved.
                </p>
              </Reveal>
              <Reveal delay={0.25}>
                {/* Points at the product, not at an anchor further down the
                    same page. You cannot rank without a score — and the
                    ranking itself is one click away for anyone who would
                    rather look before they scan. */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button href="/analyze" variant="orange">
                    Get your score
                  </Button>
                  <Button href="/community" variant="outline-light">
                    Browse the community
                  </Button>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </div>

      {/* The board itself, directly under the claim that there is one. A row
          of captures of other companies' pages sat here and was cut: they were
          stand-ins rather than anything a visitor had done, and the ranking
          below says the same thing with real scores. Removes itself while
          nothing is listed. */}
      <TopRanked />

      {/* The manifesto block that sat here — "Your website doesn't need
          another compliment" — argued the same point as the Problem section
          near the top, in a full extra screen of scrolling. */}
      <div className="pb-20 md:pb-28" />
    </section>
  );
}
