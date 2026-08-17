import { Nav } from "@/components/layout/nav";
import { Account } from "@/components/layout/account";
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
export default function Home() {
  return (
    <>
      <Nav account={<Account />} />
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
