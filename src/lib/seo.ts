import { site, tagline, taglineSub, pricing, faqs } from "@/lib/data";

/**
 * The canonical origin, and the structured data every page hangs off.
 *
 * One origin, written once. A canonical tag that points at the wrong host is
 * worse than no canonical tag at all — it tells Google the real page is
 * somewhere else — and the two ways that happens are a hard-coded domain that
 * outlives a rename, and a `VERCEL_URL` that changes on every deployment. So
 * this reads one variable and falls back to the production domain.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://pagewisr.com"
).replace(/\/+$/, "");

/** A path turned into the absolute URL search engines should store. */
export const absolute = (path = "/") =>
  new URL(path, `${SITE_URL}/`).toString();

/** The site's own description, used by metadata and by schema.org alike. */
export const SITE_DESCRIPTION = `${tagline} ${taglineSub}`;

/**
 * Words a person would actually type. Google has ignored the keywords meta
 * tag since 2009 — this exists for the schema.org `keywords` field and for
 * the LLM crawlers that do read it.
 */
export const KEYWORDS = [
  "website analysis",
  "website audit",
  "landing page review",
  "conversion rate optimization",
  "UX audit",
  "website feedback",
  "AI website review",
  "SEO audit",
  "website score",
  "homepage critique",
];

/* ------------------------------------------------------------------ */
/* schema.org                                                          */
/* ------------------------------------------------------------------ */

/**
 * Every node is given a stable `@id` and referenced by it elsewhere, so the
 * whole site describes one organisation rather than a new one per page. This
 * is the difference between Google merging the pages into a single entity and
 * treating each as an unrelated document.
 */
const ID = {
  organization: absolute("/#organization"),
  website: absolute("/#website"),
  software: absolute("/#software"),
  founder: absolute("/about#sayan"),
};

export function organizationLd() {
  return {
    "@type": "Organization",
    "@id": ID.organization,
    name: "PageWisr",
    url: absolute("/"),
    description: SITE_DESCRIPTION,
    email: site.email,
    logo: {
      "@type": "ImageObject",
      url: absolute("/icon.png"),
      width: 512,
      height: 512,
    },
    /* The accounts Google uses to confirm this is the same entity it has seen
       elsewhere. Only profiles that genuinely belong to us. */
    sameAs: [site.x],
    founder: {
      "@type": "Person",
      "@id": ID.founder,
      name: site.founder.name,
      jobTitle: site.founder.role,
      url: absolute("/about"),
      sameAs: [site.founder.x],
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: site.email,
      url: absolute("/contact"),
      availableLanguage: ["en"],
    },
  };
}

export function webSiteLd() {
  return {
    "@type": "WebSite",
    "@id": ID.website,
    url: absolute("/"),
    name: "PageWisr",
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    publisher: { "@id": ID.organization },
  };
}

/**
 * What the product is and what it costs.
 *
 * `waitlist` drops the offers rather than the whole node: a price in
 * structured data is a claim that somebody can pay it today, and while the
 * door is shut nobody can. The application still describes itself, which is
 * what an AI crawler is reading it for.
 */
export function softwareLd({ waitlist = false }: { waitlist?: boolean } = {}) {
  const offers = pricing.flatMap((plan) =>
    plan.name === "Free"
      ? [
          {
            "@type": "Offer",
            name: "Free",
            price: "0",
            priceCurrency: "USD",
            description: plan.tagline,
            url: absolute("/#pricing"),
          },
        ]
      : [
          {
            "@type": "Offer",
            name: "Pro, monthly",
            price: plan.price.monthly.replace("$", ""),
            priceCurrency: "USD",
            description: plan.tagline,
            url: absolute("/#pricing"),
          },
          {
            "@type": "Offer",
            name: "Pro, yearly",
            price: plan.price.yearly.replace("$", ""),
            priceCurrency: "USD",
            description: plan.tagline,
            url: absolute("/#pricing"),
          },
        ],
  );

  return {
    "@type": "SoftwareApplication",
    "@id": ID.software,
    name: "PageWisr",
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Website analysis",
    operatingSystem: "Web browser",
    url: absolute("/"),
    description: SITE_DESCRIPTION,
    keywords: KEYWORDS.join(", "),
    publisher: { "@id": ID.organization },
    featureList: [
      "Nine-category scoring of any live web page",
      "Findings pinned to the element on the page that caused them",
      "Rewritten copy and implementation prompts for coding agents",
      "Re-scan after shipping and compare against the previous run",
      "Public ranking against every other listed site",
    ],
    ...(waitlist ? {} : { offers }),
  };
}

/**
 * The FAQ, as questions.
 *
 * Worth being clear about what this does: Google narrowed FAQ rich results to
 * government and health sites in 2023, so this is very unlikely to draw the
 * expandable answers under a listing. It is still read by the AI crawlers and
 * it is still how a machine learns what the product does, which is the reason
 * to keep it.
 */
export function faqLd() {
  return {
    "@type": "FAQPage",
    "@id": absolute("/#faq"),
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/**
 * A public scorecard, as a review of somebody else's website.
 *
 * Not expected to draw star ratings: Google's review snippets only apply to a
 * fixed list of types, and `WebSite` is not one of them. It is here because it
 * states plainly, in a form a machine already understands, what this page is —
 * a rating out of 100, given by PageWisr, to a named site — which is what
 * decides whether an assistant summarising the page gets it right.
 */
export function scorecardLd(entry: {
  host: string;
  name?: string | null;
  category?: string | null;
  overallScore: number;
  at: string;
  firstAt: string;
}) {
  const url = absolute(`/s/${entry.host}`);

  return {
    "@type": "Review",
    "@id": `${url}#review`,
    url,
    name: `${entry.host} scores ${entry.overallScore}/100 on PageWisr`,
    datePublished: entry.firstAt,
    dateModified: entry.at,
    author: { "@id": ID.organization },
    publisher: { "@id": ID.organization },
    itemReviewed: {
      "@type": "WebSite",
      name: entry.name || entry.host,
      url: `https://${entry.host}`,
      ...(entry.category ? { genre: entry.category } : {}),
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: entry.overallScore,
      bestRating: 100,
      worstRating: 0,
    },
  };
}

/**
 * The ranking, as a list a crawler can read without running JavaScript.
 *
 * The community page fetches its rows on the client, so the HTML a crawler is
 * served is an empty shell — the ranking exists, and nothing that reads the
 * page can see it. Rather than rebuild the page server-side and risk changing
 * how it looks or behaves, the same information is stated here, where it is
 * machine-readable by definition and invisible by definition. The rendered
 * page is untouched.
 */
export function rankingLd(entries: { host: string; overallScore: number }[]) {
  return {
    "@type": "ItemList",
    "@id": absolute("/community#ranking"),
    name: "The PageWisr community ranking",
    description:
      "Every website whose owner chose to be listed, scored on the same standard.",
    numberOfItems: entries.length,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: entries.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absolute(`/s/${e.host}`),
      name: `${e.host} — ${e.overallScore}/100`,
    })),
  };
}

/** The trail Google prints under a result instead of the raw URL. */
export function breadcrumbLd(trail: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map(
      (crumb, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: crumb.name,
        item: absolute(crumb.path),
      }),
    ),
  };
}

/** One `<script>` per page holding every node, joined by their ids. */
export const graph = (...nodes: unknown[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes.flat().filter(Boolean),
});
