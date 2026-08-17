import type {
  HeadingNode,
  IndexingReport,
  KeywordUse,
  PageEvidence,
  SeoReport,
} from "./types";

/* ------------------------------------------------------------------ *
 * How a search result is actually rendered
 * ------------------------------------------------------------------ */

/**
 * Google cuts titles by pixel width, not character count, which is why a
 * 55-character title of capitals gets cut and a 62-character title of
 * lowercase does not. Approximates Arial well enough to be honest about it.
 */
const NARROW = new Set([..."ijltfrI.,:;'`|!()[]{}-"]);
const WIDE = new Set([..."mwMW@%"]);

function textWidth(text: string, fontSize: number) {
  let units = 0;
  for (const ch of text) {
    if (NARROW.has(ch)) units += 0.31;
    else if (WIDE.has(ch)) units += 0.87;
    else if (ch === " ") units += 0.28;
    else if (ch >= "A" && ch <= "Z") units += 0.68;
    else units += 0.53;
  }
  return units * fontSize;
}

/** Cuts a string to a pixel budget the way a search result does. */
function clipToWidth(text: string, fontSize: number, maxPx: number) {
  if (textWidth(text, fontSize) <= maxPx) {
    return { shown: text, truncated: false };
  }
  let out = "";
  for (const word of text.split(" ")) {
    const next = out ? `${out} ${word}` : word;
    if (textWidth(`${next}…`, fontSize) > maxPx) break;
    out = next;
  }
  return { shown: `${out}…`, truncated: true };
}

/* ------------------------------------------------------------------ *
 * What the page is about
 * ------------------------------------------------------------------ */

const STOPWORDS = new Set(
  `a an and are as at be been but by can could did do does for from get got had has have
   he her here hers him his how i if in into is it its just like me more most my no nor not
   of off on once only or other our out over own same she should so some such than that the
   their them then there these they this those through to too under up very was we were what
   when where which while who whom why will with would you your yours all any both each few
   own too s t don now also may might must shall about after again against because before
   below between during further having other some upon us use used using via new one two
   three make makes made way ways thing things really lot lots need needs`
    .split(/\s+/)
    .filter(Boolean),
);

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

/** Crude singularisation so "prices" and "price" are not counted twice. */
const stem = (word: string) => {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("es") && !word.endsWith("ses"))
    return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss"))
    return word.slice(0, -1);
  return word;
};

const meaningful = (text: string) =>
  words(text).filter((w) => w.length > 2 && !STOPWORDS.has(w));

function analyzeKeywords(e: PageEvidence): {
  keywords: KeywordUse[];
  phrases: { term: string; count: number }[];
} {
  const bodyWords = meaningful(e.text).map(stem);
  const total = bodyWords.length || 1;

  const counts = new Map<string, number>();
  const display = new Map<string, string>();
  for (const raw of meaningful(e.text)) {
    const key = stem(raw);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (!display.has(key)) display.set(key, raw);
  }

  const titleWords = new Set(meaningful(e.title).map(stem));
  const descWords = new Set(meaningful(e.metaDescription).map(stem));
  const h1Words = new Set(
    meaningful(e.headings.filter((h) => h.level === 1).map((h) => h.text).join(" ")).map(stem),
  );
  const headingWords = new Set(
    meaningful(e.headings.map((h) => h.text).join(" ")).map(stem),
  );
  const firstParagraph = new Set(meaningful(e.text.slice(0, 600)).map(stem));
  const altWords = new Set(
    meaningful(e.images.map((i) => i.alt).join(" ")).map(stem),
  );
  const linkWords = new Set(
    meaningful(e.links.map((l) => l.text).join(" ")).map(stem),
  );

  const keywords: KeywordUse[] = [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([term, count]) => {
      const inTitle = titleWords.has(term);
      const inH1 = h1Words.has(term);
      const inHeadings = headingWords.has(term);
      const inFirstParagraph = firstParagraph.has(term);
      const inDescription = descWords.has(term);
      const inAltText = altWords.has(term);
      const inLinks = linkWords.has(term);

      /* Placement is worth far more than raw repetition. */
      const strength = Math.min(
        100,
        (inTitle ? 30 : 0) +
          (inH1 ? 22 : 0) +
          (inDescription ? 14 : 0) +
          (inHeadings ? 12 : 0) +
          (inFirstParagraph ? 10 : 0) +
          (inLinks ? 7 : 0) +
          (inAltText ? 5 : 0),
      );

      return {
        term: display.get(term) ?? term,
        count,
        density: Math.round((count / total) * 1000) / 10,
        inTitle,
        inDescription,
        inH1,
        inHeadings,
        inFirstParagraph,
        inAltText,
        inLinks,
        strength,
      };
    });

  /* Two and three word phrases carry the actual topic far better than
     single words: "weekly planner" says more than "weekly" and "planner". */
  const raw = meaningful(e.text);
  const phraseCounts = new Map<string, number>();
  for (let size = 2; size <= 3; size += 1) {
    for (let i = 0; i + size <= raw.length; i += 1) {
      const phrase = raw.slice(i, i + size).join(" ");
      phraseCounts.set(phrase, (phraseCounts.get(phrase) ?? 0) + 1);
    }
  }

  const phrases = [...phraseCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 12)
    .map(([term, count]) => ({ term, count }));

  return { keywords, phrases };
}

/* ------------------------------------------------------------------ *
 * Structure and readability
 * ------------------------------------------------------------------ */

function buildOutline(e: PageEvidence): HeadingNode[] {
  const out: HeadingNode[] = [];
  let previous = 0;
  let h1Count = 0;

  for (const heading of e.headings.slice(0, 60)) {
    let issue: string | null = null;

    if (heading.level === 1) {
      h1Count += 1;
      if (h1Count > 1) issue = "Second H1 — only one main heading per page";
    }
    if (previous && heading.level > previous + 1) {
      issue = `Jumps from H${previous} to H${heading.level}`;
    }
    if (!heading.text.trim()) issue = "Empty heading";
    else if (heading.text.length > 90) issue = "Very long for a heading";

    out.push({ level: heading.level, text: heading.text, issue });
    previous = heading.level;
  }

  return out;
}

function readability(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  const sentences = clean.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 1);
  const allWords = words(clean);

  const syllables = allWords.reduce((sum, word) => {
    const groups = word.toLowerCase().replace(/[^a-z]/g, "").match(/[aeiouy]+/g);
    let count = groups ? groups.length : 1;
    if (word.endsWith("e") && count > 1) count -= 1;
    return sum + Math.max(1, count);
  }, 0);

  const sentenceCount = Math.max(1, sentences.length);
  const wordCount = Math.max(1, allWords.length);
  const avgSentenceLength = wordCount / sentenceCount;

  /* Flesch reading ease. Higher is easier. */
  const score = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        206.835 - 1.015 * avgSentenceLength - 84.6 * (syllables / wordCount),
      ),
    ),
  );

  const grade =
    score >= 70
      ? "Easy — most people read this without effort"
      : score >= 60
        ? "Plain English, about right for a website"
        : score >= 50
          ? "A bit heavy, needs shorter sentences"
          : score >= 30
            ? "Hard work to read"
            : "Very hard, reads like a legal document";

  const longSentences = sentences.filter((s) => words(s).length > 25).length;

  return {
    score,
    grade,
    sentences: sentenceCount,
    avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
    longSentences,
    avgWordLength:
      Math.round((allWords.join("").length / wordCount) * 10) / 10,
  };
}

/* ------------------------------------------------------------------ *
 * Crawling and indexing — the part that decides whether any of the
 * rest of it matters
 * ------------------------------------------------------------------ */

async function get(url: string, timeoutMs = 7000) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
      headers: { "user-agent": "PageWisrBot/1.0" },
    });
    clearTimeout(timer);
    const body = res.ok ? await res.text() : "";
    return { status: res.status, body, url: res.url };
  } catch {
    return null;
  }
}

/**
 * Reads robots.txt the way a crawler does: the group for our user agent wins,
 * and within it the longest matching rule decides. Getting this wrong is how
 * a page silently disappears from search.
 */
function isAllowedByRobots(body: string, path: string) {
  const lines = body.split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim());

  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let current: (typeof groups)[number] | null = null;
  let lastWasAgent = false;
  const sitemaps: string[] = [];

  for (const line of lines) {
    const [rawKey, ...rest] = line.split(":");
    if (!rest.length) continue;
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(":").trim();
    if (!value && key !== "disallow") continue;

    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      if (current) current.rules.push({ allow: key === "allow", path: value });
    } else if (key === "sitemap") {
      sitemaps.push(value);
    }
  }

  const group =
    groups.find((g) => g.agents.includes("googlebot")) ??
    groups.find((g) => g.agents.includes("*"));

  if (!group) {
    return { allowed: true, decidedBy: null, disallowCount: 0, sitemaps };
  }

  const disallowCount = group.rules.filter((r) => !r.allow && r.path).length;

  const matches = group.rules.filter((rule) => {
    if (!rule.path) return false;
    const pattern = rule.path
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*")
      .replace(/\$$/, "$");
    try {
      return new RegExp(`^${pattern}`).test(path);
    } catch {
      return path.startsWith(rule.path);
    }
  });

  if (!matches.length) {
    return { allowed: true, decidedBy: null, disallowCount, sitemaps };
  }

  /* Longest rule wins; Allow beats Disallow at equal length. */
  matches.sort(
    (a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow),
  );
  const winner = matches[0];

  return {
    allowed: winner.allow,
    decidedBy: `${winner.allow ? "Allow" : "Disallow"}: ${winner.path}`,
    disallowCount,
    sitemaps,
  };
}

async function readSitemap(candidates: string[], pageUrl: string) {
  const result = {
    found: false,
    url: null as string | null,
    urlCount: 0,
    containsThisPage: false,
    isIndex: false,
  };

  for (const candidate of candidates.slice(0, 3)) {
    const res = await get(candidate, 8000);
    if (!res || res.status !== 200 || !res.body.includes("<")) continue;

    result.found = true;
    result.url = candidate;
    result.isIndex = /<sitemapindex/i.test(res.body);

    const locs = [...res.body.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(
      (m) => m[1],
    );

    if (result.isIndex) {
      /* Follow the first child sitemap so the numbers mean something. */
      const child = locs[0];
      if (child) {
        const childRes = await get(child, 8000);
        if (childRes?.status === 200) {
          const childLocs = [
            ...childRes.body.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi),
          ].map((m) => m[1]);
          result.urlCount = childLocs.length;
          result.containsThisPage = childLocs.some(
            (u) => normalise(u) === normalise(pageUrl),
          );
        }
      }
      if (!result.containsThisPage) {
        result.containsThisPage = locs.some(
          (u) => normalise(u) === normalise(pageUrl),
        );
      }
    } else {
      result.urlCount = locs.length;
      result.containsThisPage = locs.some(
        (u) => normalise(u) === normalise(pageUrl),
      );
    }

    return result;
  }

  return result;
}

const normalise = (url: string) => {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`.toLowerCase();
  } catch {
    return url.toLowerCase();
  }
};

async function analyzeIndexing(e: PageEvidence): Promise<IndexingReport> {
  const pageUrl = e.finalUrl || e.url;
  let origin = "";
  let path = "/";
  let hostname = "";

  try {
    const u = new URL(pageUrl);
    origin = u.origin;
    path = u.pathname;
    hostname = u.hostname;
  } catch {
    /* keep defaults */
  }

  const headers = e.headResponse?.headers ?? {};
  const xRobotsTag = headers["x-robots-tag"] ?? "";

  const robotsRes = origin ? await get(`${origin}/robots.txt`) : null;
  const robotsBody = robotsRes?.status === 200 ? robotsRes.body : "";
  const robotsParsed = robotsBody
    ? isAllowedByRobots(robotsBody, path)
    : { allowed: true, decidedBy: null, disallowCount: 0, sitemaps: [] };

  const sitemapCandidates = [
    ...robotsParsed.sitemaps,
    origin ? `${origin}/sitemap.xml` : "",
    origin ? `${origin}/sitemap_index.xml` : "",
  ].filter(Boolean);

  const sitemap = await readSitemap(sitemapCandidates, pageUrl);

  /* Does the canonical actually point at this page? */
  const canonicalValue = e.canonical;
  let selfReferencing: boolean | null = null;
  let pointsTo: string | null = null;
  let canonicalIssue: string | null = null;

  if (canonicalValue) {
    try {
      const resolved = new URL(canonicalValue, pageUrl);
      pointsTo = resolved.href;
      selfReferencing = normalise(resolved.href) === normalise(pageUrl);
      if (!selfReferencing) {
        canonicalIssue = `Points at ${resolved.href}, not at this page. Search engines will rank that URL instead of this one.`;
      }
      if (resolved.protocol === "http:" && pageUrl.startsWith("https:")) {
        canonicalIssue = "Points at the insecure http:// version of the page.";
      }
    } catch {
      canonicalIssue = "Not a valid URL.";
      selfReferencing = false;
    }
  }

  /* Two versions of a homepage that both load is duplicate content. */
  let hostVariant: IndexingReport["hostVariant"] = null;
  if (hostname && origin) {
    const otherHost = hostname.startsWith("www.")
      ? hostname.slice(4)
      : `www.${hostname}`;
    const otherUrl = pageUrl.replace(hostname, otherHost);
    const res = await get(otherUrl, 6000);
    if (res) {
      hostVariant = {
        url: otherUrl,
        status: res.status,
        duplicate: res.status === 200 && normalise(res.url) !== normalise(pageUrl),
      };
    }
  }

  let httpsRedirect: boolean | null = null;
  if (pageUrl.startsWith("https://")) {
    const res = await get(pageUrl.replace("https://", "http://"), 6000);
    httpsRedirect = res ? res.url.startsWith("https://") : null;
  }

  const metaRobots = e.robotsMeta;
  const indexable =
    !/noindex/i.test(metaRobots) &&
    !/noindex/i.test(xRobotsTag) &&
    robotsParsed.allowed;

  return {
    robotsTxt: {
      found: Boolean(robotsBody),
      allowed: robotsParsed.allowed,
      decidedBy: robotsParsed.decidedBy,
      disallowCount: robotsParsed.disallowCount,
      sitemaps: robotsParsed.sitemaps,
    },
    sitemap,
    canonical: {
      value: canonicalValue,
      selfReferencing,
      pointsTo,
      issue: canonicalIssue,
    },
    metaRobots,
    xRobotsTag,
    indexable,
    httpsRedirect,
    hostVariant,
  };
}

/* ------------------------------------------------------------------ */

export async function analyzeSeo(
  e: PageEvidence,
  html: string | null,
): Promise<SeoReport> {
  const { keywords, phrases } = analyzeKeywords(e);
  const indexing = await analyzeIndexing(e);

  const titleClip = clipToWidth(e.title, 20, 600);
  const descClip = clipToWidth(e.metaDescription, 14, 920);

  const h1Text = e.headings.find((h) => h.level === 1)?.text ?? "";
  const titleTerms = [...new Set(meaningful(e.title).map(stem))];
  const bodyTerms = new Set(meaningful(e.text).map(stem));
  const strongBody = keywords
    .filter((k) => k.count >= 3 && !k.inTitle)
    .slice(0, 6)
    .map((k) => k.term);

  const displayUrl = (() => {
    try {
      const u = new URL(e.finalUrl || e.url);
      return `${u.hostname}${u.pathname === "/" ? "" : u.pathname.replace(/\//g, " › ")}`;
    } catch {
      return e.finalUrl || e.url;
    }
  })();

  const paragraphs = e.text.split(/(?<=[.!?])\s+/).filter((p) => p.length > 40).length;
  const textToHtml = html
    ? Math.round((e.text.length / Math.max(1, html.length)) * 1000) / 10
    : 0;

  return {
    serp: {
      title: e.title,
      titleShown: titleClip.shown,
      titleTruncated: titleClip.truncated,
      description: e.metaDescription,
      descriptionShown: descClip.shown,
      descriptionTruncated: descClip.truncated,
      displayUrl,
    },
    keywords,
    phrases,
    topicMatch: {
      titleTerms,
      missingFromBody: titleTerms.filter((t) => !bodyTerms.has(t)),
      strongInBodyMissingFromTitle: strongBody,
      titleMatchesH1:
        Boolean(h1Text) &&
        meaningful(e.title)
          .map(stem)
          .some((t) => meaningful(h1Text).map(stem).includes(t)),
    },
    outline: buildOutline(e),
    readability: readability(e.text),
    contentStats: {
      words: e.wordCount,
      uniqueWords: new Set(meaningful(e.text).map(stem)).size,
      paragraphs,
      textToHtml,
    },
    indexing,
    structuredDataTypes: e.structuredDataTypes,
  };
}
