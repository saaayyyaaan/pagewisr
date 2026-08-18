import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";

import { Hero } from "@/components/sections/hero";
import { Problem } from "@/components/sections/problem";
import { Audit } from "@/components/sections/audit";
import { HowItWorks } from "@/components/sections/how-it-works";
import { Implementation } from "@/components/sections/implementation";
import { BeforeAfter } from "@/components/sections/before-after";
import { Community } from "@/components/sections/community";
import { Reviews } from "@/components/sections/reviews";
import { Pricing } from "@/components/sections/pricing";
import { Faq } from "@/components/sections/faq";
import { Cta } from "@/components/sections/cta";
import { SHOW_BEFORE_AFTER, SHOW_PRICING, SHOW_REVIEWS } from "@/lib/flags";
import { waitlistActive } from "@/lib/waitlist/gate";
import { JsonLd } from "@/components/seo/json-ld";
import { faqLd, graph, softwareLd } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = {
  /* The one page reachable at several addresses — bare domain, /index, with
     and without a trailing slash, and with whatever ?ref= a link carries.
     This names the version that counts, so the ranking is not split across
     four URLs that are the same page. */
  alternates: { canonical: "/" },
};

/**
 * The landing page, in the order someone actually decides in:
 *
 *   1 Hero          what this is, and the box to start
 *   2 Problem       why a good-looking site still needs it
 *   3 Audit         the report itself — the product, shown once
 *   4 Implementation the part competitors do not have
 *   5 BeforeAfter   proof the loop works — hidden behind SHOW_BEFORE_AFTER
 *   6 Pricing       what it costs, asked right after the fix is shown
 *   7 Community     where you stand against others
 *   8 Reviews       other people, not us, saying it — hidden behind SHOW_REVIEWS
 *   9 Faq           the last objections
 *  10 Cta           ask again, now that the case is made
 *
 * Nine sections were removed rather than rewritten. Score duplicated Audit,
 * Comparison duplicated BeforeAfter, Showcase and MostImproved were two more
 * carousels of the same invented companies, and Intelligence, Improvement,
 * People and Insights restated the value proposition without adding a claim.
 * Every one of them sat between a visitor and the input box.
 */
export default async function Home() {
  /* The price is shown while the waitlist is up, the same as it will be after.
     Somebody deciding whether to give you their email is deciding whether this
     is worth $9.99 a month, and hiding the number makes that impossible to
     answer. The section already knows about the waitlist: its buttons say
     "Join the waitlist" and open that dialog rather than a checkout.

     Only the structured data still drops the offers — a price in JSON-LD is a
     claim that somebody can pay it today, and until the door opens they
     cannot. See softwareLd. */
  const waitlist = await waitlistActive();

  return (
    <>
      {/* What the product is, what it costs, and the questions it answers.
          The offers come out while the waitlist is up — see softwareLd. */}
      <JsonLd data={graph(softwareLd({ waitlist }), faqLd())} />

      <SiteNav />
      <main>
        <Hero />
        <Problem />
        <Audit />
        <HowItWorks />
        <Implementation />
        {SHOW_BEFORE_AFTER && <BeforeAfter />}
        {SHOW_PRICING && <Pricing />}
        <Community />
        {SHOW_REVIEWS && <Reviews />}
        <Faq />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
