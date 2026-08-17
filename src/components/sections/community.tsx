import Image from "next/image";
import { Label } from "@/components/ui/marks";
import { Button } from "@/components/ui/button";
import { Reveal, RevealLines, Stagger, StaggerItem } from "@/components/ui/reveal";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { DEMOS } from "@/lib/demos";

/**
 * Four pages this product has actually opened and photographed. The lines
 * underneath are counts and quotations taken from those captures — the kind
 * of thing a report states as fact — rather than scores or opinions about
 * somebody else's business.
 */
const GALLERY = [
  {
    host: "vercel.com",
    src: DEMOS.vercel.src,
    kind: "Developer tool",
    note: "H1 of two words · 7 logos above the fold",
  },
  {
    host: "stripe.com",
    src: DEMOS.stripe.src,
    kind: "Payments",
    note: "Headline runs four lines · CTA asks for an invite",
  },
  {
    host: "linear.app",
    src: DEMOS.linear.src,
    kind: "Project tracking",
    note: "Single primary action above the fold",
  },
  {
    host: "framer.com",
    src: DEMOS.framer.src,
    kind: "Website builder",
    note: "Product shown before it is described",
  },
];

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

      {/* Real pages, captured by this product's own browser. The notes are
          observations of what is on each page, not verdicts on the company. */}
      <div className="shell">
        <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GALLERY.map((g) => (
            <StaggerItem key={g.host}>
              <SpotlightCard invert radius={200}>
                <div className="relative aspect-[1100/739] overflow-hidden bg-[#0f1114]">
                  <Image
                    src={g.src}
                    alt={`${g.host} captured by PageWisr`}
                    fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 22vw"
                    className="object-cover object-top transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                  {/* The capture sits behind a veil until you look at it. Four
                      bright screenshots at once compete with the type; lifting
                      the veil one card at a time is what makes the row
                      browsable rather than busy. */}
                  <span className="pointer-events-none absolute inset-0 bg-void/40 transition-colors duration-500 group-hover:bg-void/10" />

                  {/* The capture's own scan line, on hover only */}
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-16 -translate-y-full bg-[linear-gradient(180deg,transparent,rgba(255,90,37,0.22),transparent)] transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-[420%]" />

                  <span className="t-label pointer-events-none absolute top-2.5 left-2.5 translate-y-1 rounded-[5px] bg-void/70 px-1.5 py-1 text-white/70 opacity-0 backdrop-blur-sm transition-all duration-[400ms] group-hover:translate-y-0 group-hover:opacity-100">
                    Real capture
                  </span>
                </div>

                <div className="p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13px] font-medium tracking-[-0.01em] text-white">
                      {g.host}
                    </span>
                    <span className="t-meta shrink-0 text-white/35 transition-colors duration-300 group-hover:text-white/60">
                      {g.kind}
                    </span>
                  </div>

                  <span className="mt-3 block h-px w-full bg-white/10">
                    <span className="block h-px w-full origin-left scale-x-0 bg-orange/50 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
                  </span>

                  <p className="mt-3 text-[11.5px] leading-[1.45] text-white/45 transition-colors duration-300 group-hover:text-white/70">
                    {g.note}
                  </p>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      {/* The manifesto block that sat here — "Your website doesn't need
          another compliment" — argued the same point as the Problem section
          near the top, in a full extra screen of scrolling. */}
      <div className="pb-20 md:pb-28" />
    </section>
  );
}
