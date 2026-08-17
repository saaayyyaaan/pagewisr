import type { PageEvidence, SiteType, SiteKind } from "./types";

/**
 * What kind of website is this? A directory judged as a landing page gets told
 * off for having no hero story, when a directory's job is to help someone find
 * a listing fast. Every judgement downstream depends on getting this right, so
 * it is decided from evidence rather than guessed by the model.
 */

type Rule = {
  kind: SiteKind;
  label: string;
  /** What "good" means for this kind of site. Handed to the model verbatim. */
  standard: string;
  score: (e: PageEvidence, ctx: Ctx) => { points: number; signals: string[] };
};

type Ctx = {
  schema: string[];
  paths: string[];
  linkText: string;
  bodyText: string;
  headings: string;
  cardish: number;
};

const has = (list: string[], ...needles: string[]) =>
  needles.some((n) => list.some((v) => v.includes(n)));

const countPaths = (paths: string[], re: RegExp) =>
  paths.filter((p) => re.test(p)).length;

const RULES: Rule[] = [
  {
    kind: "ecommerce",
    label: "Online shop",
    standard:
      "Product photography, price and availability visible without a click, obvious add-to-cart, delivery and returns answered, trust signals near the buy button, and a search or category path into the catalogue. Judge the path to purchase, not the storytelling.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "product", "offer", "aggregateoffer")) {
        points += 4;
        signals.push("Product/Offer schema");
      }
      if (/\b(add to (cart|bag|basket)|buy now|checkout)\b/i.test(c.bodyText + c.linkText)) {
        points += 4;
        signals.push("Add to cart / checkout wording");
      }
      if (countPaths(c.paths, /\/(product|shop|store|cart|checkout|collections?)\b/i) >= 2) {
        points += 3;
        signals.push("Shop and cart URLs");
      }
      if (/[$£€¥]\s?\d|(\d+[.,]\d{2}\s?(usd|eur|gbp))/i.test(c.bodyText)) {
        points += 2;
        signals.push("Prices in the copy");
      }
      return { points, signals };
    },
  },
  {
    kind: "directory",
    label: "Directory or marketplace",
    standard:
      "The value is the catalogue, not the pitch. Judge how fast someone can find a listing: search, filters, categories, how many entries are visible, how scannable each card is, whether listings show the one fact that matters (price, rating, location, category), and whether a listing detail page is one click away. A thin hero is fine here. An unsearchable list is not.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "itemlist", "breadcrumblist")) {
        points += 3;
        signals.push("ItemList schema");
      }
      if (c.cardish >= 12) {
        points += 4;
        signals.push(`${c.cardish} repeated listing cards`);
      }
      if (countPaths(c.paths, /\/(listing|directory|browse|category|categories|tag|tools?|companies|profiles?)\b/i) >= 3) {
        points += 4;
        signals.push("Category and listing URLs");
      }
      if (/\b(browse|filter|categories|submit (a )?(listing|tool|site)|explore \d|all \d+)\b/i.test(c.linkText + c.bodyText)) {
        points += 3;
        signals.push("Browse, filter or submit wording");
      }
      if (/\b\d{2,}\+?\s+(tools|listings|products|companies|resources|items|places)\b/i.test(c.bodyText)) {
        points += 3;
        signals.push("Counts a catalogue in the copy");
      }
      return { points, signals };
    },
  },
  {
    kind: "news",
    label: "News publication",
    standard:
      "Judge the front page as an editor would: how many stories are visible, whether headlines are informative rather than clickbait, whether datelines and bylines are present, how clear the section navigation is, and how quickly the page loads on a phone. Do not ask a news homepage for a value proposition or a call to action.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "newsarticle", "liveblogposting")) {
        points += 5;
        signals.push("NewsArticle schema");
      }
      if (countPaths(c.paths, /\/(news|world|politics|sport|business|opinion|latest)\b/i) >= 3) {
        points += 4;
        signals.push("News section URLs");
      }
      if (c.cardish >= 15 && /\b(ago|today|yesterday|\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/i.test(c.bodyText)) {
        points += 3;
        signals.push("Many dated headlines");
      }
      return { points, signals };
    },
  },
  {
    kind: "blog",
    label: "Blog or publication",
    standard:
      "Judge it as a reader: is the writing findable and readable, are posts dated and attributed, is there a clear topic, is the reading experience clean, and is there a reason to subscribe. Do not judge it on conversion funnels.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "blogposting", "article", "blog")) {
        points += 4;
        signals.push("Article/BlogPosting schema");
      }
      if (countPaths(c.paths, /\/(blog|posts?|articles?|writing|journal)\b/i) >= 2) {
        points += 4;
        signals.push("Blog URLs");
      }
      if (/\b(read more|min read|posted|written by|by [A-Z])\b/.test(c.bodyText)) {
        points += 2;
        signals.push("Reading and byline wording");
      }
      return { points, signals };
    },
  },
  {
    kind: "video",
    label: "Video platform",
    standard:
      "The player and the catalogue are the product. Judge whether video loads fast, whether thumbnails and durations help someone choose, whether playback controls and captions exist, and whether the page still makes sense before anything plays.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "videoobject")) {
        points += 4;
        signals.push("VideoObject schema");
      }
      const media = e.blocks.filter((b) => b.type === "media").length;
      if (media >= 3) {
        points += 4;
        signals.push(`${media} video players on the page`);
      }
      if (countPaths(c.paths, /\/(watch|video|episodes?|channel|stream)\b/i) >= 2) {
        points += 4;
        signals.push("Watch and channel URLs");
      }
      return { points, signals };
    },
  },
  {
    kind: "docs",
    label: "Documentation",
    standard:
      "Judge it as someone stuck at 2am: is there search, is the sidebar navigable, are code samples copyable, is the page scannable, and is the answer reachable in two clicks. Marketing polish is irrelevant here.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (countPaths(c.paths, /\/(docs?|documentation|reference|api|guides?)\b/i) >= 3) {
        points += 5;
        signals.push("Documentation URLs");
      }
      if (/\b(getting started|installation|api reference|npm install|quickstart)\b/i.test(c.bodyText)) {
        points += 4;
        signals.push("Documentation wording");
      }
      return { points, signals };
    },
  },
  {
    kind: "saas",
    label: "Software product",
    standard:
      "Judge whether a buyer understands what the software does, who it is for, what it costs, and how to try it. Product screenshots, a clear plan comparison and proof from real customers matter more than decoration.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "softwareapplication", "webapplication")) {
        points += 4;
        signals.push("SoftwareApplication schema");
      }
      if (
        /\b(sign up|start free|free trial|book a demo|dashboard|integrations?)\b/i.test(
          c.linkText + c.bodyText,
        )
      ) {
        points += 3;
        signals.push("Trial and demo wording");
      }
      if (countPaths(c.paths, /\/(pricing|plans|signup|sign-up|login|dashboard|app)\b/i) >= 2) {
        points += 3;
        signals.push("Pricing and app URLs");
      }
      return { points, signals };
    },
  },
  {
    kind: "education",
    label: "Courses or training",
    standard:
      "Judge whether someone can tell what they will learn, who teaches it, how long it takes, what it costs, and what they can do afterwards. Student outcomes and curriculum clarity matter more than hero polish.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "course")) {
        points += 5;
        signals.push("Course schema");
      }
      if (countPaths(c.paths, /\/(courses?|lessons?|curriculum|academy|training|workshops?)\b/i) >= 2) {
        points += 4;
        signals.push("Course URLs");
      }
      if (/\b(enroll|curriculum|lessons?|students?|instructor|cohort|syllabus)\b/i.test(c.bodyText)) {
        points += 3;
        signals.push("Teaching wording");
      }
      return { points, signals };
    },
  },
  {
    kind: "local",
    label: "Local business",
    standard:
      "Judge whether someone nearby can act: address, opening hours, phone number, a map, what you actually do, and how to book. National-scale positioning is not the point.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (has(c.schema, "localbusiness", "restaurant", "store", "dentist")) {
        points += 5;
        signals.push("LocalBusiness schema");
      }
      if (/\b(opening hours|mon\s*[-–]\s*fri|book a table|directions|call us|our address)\b/i.test(c.bodyText)) {
        points += 4;
        signals.push("Hours and booking wording");
      }
      return { points, signals };
    },
  },
  {
    kind: "portfolio",
    label: "Portfolio",
    standard:
      "The work is the argument. Judge whether the pieces are shown well, whether it is clear what this person does and can be hired for, and whether contact is easy. Long copy is not expected.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (countPaths(c.paths, /\/(work|projects?|portfolio|case-stud)/i) >= 2) {
        points += 4;
        signals.push("Work and project URLs");
      }
      if (e.imageCount >= 8 && e.wordCount < 400) {
        points += 3;
        signals.push("Image-led with little copy");
      }
      if (/\b(selected work|available for|hire me|get in touch|freelance)\b/i.test(c.bodyText)) {
        points += 3;
        signals.push("Availability wording");
      }
      return { points, signals };
    },
  },
  {
    kind: "community",
    label: "Community",
    standard:
      "Judge whether someone can see the activity, understand who belongs here, and find the way in. Member counts, recent posts and a clear join step matter more than a polished pitch.",
    score: (e, c) => {
      const signals: string[] = [];
      let points = 0;
      if (countPaths(c.paths, /\/(community|forum|discord|members?|topics?|threads?)\b/i) >= 2) {
        points += 4;
        signals.push("Community URLs");
      }
      if (/\b(join the community|members|discussions?|threads?|replies)\b/i.test(c.bodyText)) {
        points += 3;
        signals.push("Community wording");
      }
      return { points, signals };
    },
  },
];

const LANDING: SiteType = {
  kind: "landing",
  label: "Landing page",
  confidence: "INFERRED",
  signals: [],
  standard:
    "A single page whose job is to make one thing clear and prompt one action. Judge the headline, the proof, the objections it answers, and the single call to action.",
};

/** Roughly how many repeated, card-shaped items sit on the page. */
function countCards(e: PageEvidence) {
  const buckets = new Map<string, number>();
  for (const b of e.blocks) {
    if (!b.rect) continue;
    const key = `${b.type}:${Math.round(b.rect.w / 24)}x${Math.round(b.rect.h / 24)}`;
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return Math.max(0, ...buckets.values());
}

export function detectSiteType(e: PageEvidence): SiteType {
  const ctx: Ctx = {
    schema: e.structuredDataTypes.map((t) => t.toLowerCase()),
    paths: e.links
      .map((l) => {
        try {
          return new URL(l.href, e.finalUrl || e.url).pathname.toLowerCase();
        } catch {
          return l.href.toLowerCase();
        }
      })
      .filter(Boolean),
    linkText: e.links.map((l) => l.text).join(" "),
    bodyText: e.text.slice(0, 12_000),
    headings: e.headings.map((h) => h.text).join(" "),
    cardish: countCards(e),
  };

  const ranked = RULES.map((rule) => ({ rule, ...rule.score(e, ctx) })).sort(
    (a, b) => b.points - a.points,
  );

  const best = ranked[0];
  if (!best || best.points < 5) return LANDING;

  const runnerUp = ranked[1]?.points ?? 0;

  return {
    kind: best.rule.kind,
    label: best.rule.label,
    /* Only claim it as observed when the winner is clearly ahead. */
    confidence: best.points >= 8 && best.points - runnerUp >= 3 ? "OBSERVED" : "INFERRED",
    signals: best.signals,
    standard: best.rule.standard,
  };
}
