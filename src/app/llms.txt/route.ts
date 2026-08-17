import { site, pricing, faqs } from "@/lib/data";
import { absolute, SITE_DESCRIPTION } from "@/lib/seo";
import { waitlistUp } from "@/lib/waitlist/gate";

export const runtime = "nodejs";
export const revalidate = 3600;

/**
 * Served at /llms.txt, per llmstxt.org.
 *
 * The problem it solves: an assistant asked "what is PageWisr" gets the
 * landing page, which is written to persuade a human — headlines in two
 * halves, a claim split across a scroll animation, nav chrome, a footer. This
 * is the same information written to be read once, in order, by something
 * that will summarise it in a sentence.
 *
 * Markdown on purpose, and served as text/plain: the spec is a markdown file,
 * and text/plain is what stops a browser trying to render it.
 */
export async function GET() {
  const waitlist = await waitlistUp().catch(() => false);

  const free = pricing.find((p) => p.name === "Free");
  const pro = pricing.find((p) => p.name === "Pro");

  const body = `# PageWisr

> ${SITE_DESCRIPTION}

PageWisr opens a live web page in a real browser, captures it on desktop and
mobile, extracts what is measurably on it, and has a model review it the way
six different readers would — a first-time visitor, a potential customer, a
senior product designer, a UX designer, a founder and a growth lead. It then
returns a written report where every claim is labelled OBSERVED, INFERRED or
UNKNOWN, and every finding is pinned to the element on the page that caused
it.

It is deliberately blunt. The product exists to say why people leave a page,
which sometimes means naming the section its owner spent the longest on. What
it will not do is be vague: every criticism points at something on the page
and arrives with the fix already written, including prompts that can be pasted
straight into a coding agent.

## What it scores

Nine categories, each 0-100 against a fixed professional standard: design,
UX, copy, branding, product clarity, positioning, trust, conversion potential
and product idea. The overall score is a standardised composite. Scores
written by the model and scores left by human reviewers are shown side by
side and are never averaged together.

## Pricing

- Free — ${free?.tagline ?? ""} ${free?.limit ?? ""}
- Pro — ${pro?.price.monthly} a month or ${pro?.price.yearly} a year. ${pro?.tagline ?? ""} Unlimited websites, unlimited re-scans, every run kept side by side, and score history across the whole timeline.

${
  waitlist
    ? "PageWisr is in private beta and not open to new accounts yet. The landing page takes email addresses for the waitlist; scanning, dashboards and billing are closed."
    : "Anyone can run one full scan of one website free, with no card."
}

## Pages

- [Home](${absolute("/")}): what the product does, how a report is built, and the pricing.
- [Community](${absolute("/community")}): every site whose owner chose to be listed, ranked on the same standard, with any two comparable side by side.
- [About](${absolute("/about")}): who builds it and the principles the reports are written under.
- [Contact](${absolute("/contact")}): ${site.email}.

## Legal

- [Privacy](${absolute("/privacy")}): what is stored and for how long.
- [Terms](${absolute("/terms")}): the terms of service.
- [Refunds](${absolute("/refunds")}): no refunds, because every scan spends compute the moment it runs. The free report exists so nobody has to buy blind.

## Common questions

${faqs.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}

## Notes

- Scanning a site never publishes it. Listing in the community is a separate,
  deliberate action, and it publishes scores only — the written report cannot
  be made public by listing.
- Sharing a report is a third, separate action that produces a link.
- Author: ${site.founder.name}, ${site.founder.role} (${site.founder.handle}).
- Contact: ${site.email}
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
