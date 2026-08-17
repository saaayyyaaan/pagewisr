"use client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/marks";
import { Reveal, RevealLines } from "@/components/ui/reveal";
import { SHOW_PRICING } from "@/lib/flags";
import { useWaitlist, WaitlistForm } from "@/components/waitlist/waitlist";

/* A client component now only because it asks the waitlist what it should be.
   Everything it renders — Reveal, RevealLines, Button — was already client
   code, so nothing new crosses the boundary. */
export function Cta() {
  const { active: waitlist } = useWaitlist();

  return (
    <section
      id="cta"
      /* Solid black, deliberately without the gradient. This is the last ask
         of the page, and a plain field puts every bit of contrast on the two
         buttons rather than on the background behind them. Full bleed, and
         flush against the footer, so no page background separates them. */
      className="dark-zone grain relative isolate -mx-[var(--edge)] bg-[#000208] text-white"
    >
      <div className="shell relative py-24 text-center md:py-36">
        <Reveal>
          <Label invert className="justify-center">
            Start here
          </Label>
        </Reveal>

        <h2 className="display t-medium mt-6 text-white">
          <RevealLines
            lines={[
              <span key="1">Find out what your</span>,
              <span key="2">website could become.</span>,
            ]}
          />
        </h2>

        <Reveal delay={0.15}>
          <p className="mx-auto mt-5 max-w-[440px] text-[14px] leading-[1.55] text-white/55">
            {waitlist
              ? "One brutally honest read of your page, the fixes that actually matter, and where you stand against everyone else — as soon as we let you in."
              : "One brutally honest read of your page, the fixes that actually matter, and where you stand against everyone else."}
          </p>
        </Reveal>

        <Reveal delay={0.25}>
          {/* The last ask on the page. Somebody who has read this far has
              already decided, so it is a field rather than a button that opens
              a dialog containing a field. */}
          {waitlist ? (
            <div className="mx-auto mt-8 w-full max-w-[440px]">
              <WaitlistForm source="closing-cta" cta="Get early access" />
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <Button href="/analyze" variant="orange" size="md">
                Analyze My Website
              </Button>
              {/* With pricing hidden there is nowhere for a second button to go
                  that is not backwards, so the ask is left on its own. */}
              {SHOW_PRICING ? (
                <Button href="/#pricing" variant="outline-light" size="md">
                  See pricing
                </Button>
              ) : (
                <Button href="/#audit" variant="outline-light" size="md">
                  See a report
                </Button>
              )}
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
