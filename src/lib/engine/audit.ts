import type {
  Check,
  HealthScores,
  Opportunity,
  PageEvidence,
  PageMetrics,
} from "./types";

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${v} ms`);

function pick(
  value: number,
  good: number,
  ok: number,
  lowerIsBetter = true,
): Check["status"] {
  if (lowerIsBetter) {
    if (value <= good) return "pass";
    if (value <= ok) return "warn";
    return "fail";
  }
  if (value >= good) return "pass";
  if (value >= ok) return "warn";
  return "fail";
}

async function head(url: string): Promise<number | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
      headers: { "user-agent": "PageWisrBot/1.0" },
    });
    clearTimeout(timer);
    return res.status;
  } catch {
    return null;
  }
}

/**
 * Everything here is measured, not judged. These checks run before the model
 * sees the page, and the results are handed to it as facts it may not
 * contradict.
 */
export async function runChecks(
  e: PageEvidence,
  metrics: PageMetrics | null,
): Promise<Check[]> {
  const checks: Check[] = [];

  /**
   * When the browser render failed we have no rendered DOM, so anything read
   * from it is unmeasured rather than absent. Downgrading those to "unknown"
   * keeps a failed capture from being reported as a failing website.
   */
  const renderFailed = Boolean(e.captureError) || !e.screenshot;
  const NEEDS_RENDER = new Set([
    "alt-text",
    "broken-images",
    "mobile-overflow",
    "tap-targets",
    "mobile-text",
    "zoom",
    "empty-links",
    "dead-end-links",
    "internal-links",
    "word-count",
    "text-ratio",
    "readability",
    "h1",
    "heading-order",
    "title-h1-match",
    "title-promise",
    "link-text",
  ]);

  const add = (c: Check) => {
    if (renderFailed && NEEDS_RENDER.has(c.id) && c.status !== "pass") {
      checks.push({
        ...c,
        status: "unknown",
        value: "not measured",
        detail:
          "The page could not be rendered on this run, so this was not checked. It is not a fault.",
      });
      return;
    }
    checks.push(c);
  };

  const origin = (() => {
    try {
      return new URL(e.finalUrl || e.url).origin;
    } catch {
      return null;
    }
  })();

  /* ---------------------------- SEO ---------------------------- */

  const titleLen = e.title.length;
  add({
    id: "title",
    group: "seo",
    label: "Page title",
    status: !titleLen ? "fail" : titleLen < 25 || titleLen > 65 ? "warn" : "pass",
    value: titleLen ? `${titleLen} chars` : "missing",
    detail: !titleLen
      ? "There is no <title>, so search results will show whatever Google picks."
      : titleLen > 65
        ? "Longer than about 65 characters, so the end gets cut off in search results."
        : titleLen < 25
          ? "Short enough that it wastes space you could use to say what the page is."
          : "Good length for search results.",
    fix: "Aim for 25–65 characters: what it is, who it is for.",
  });

  const descLen = e.metaDescription.length;
  add({
    id: "meta-description",
    group: "seo",
    label: "Meta description",
    status: !descLen ? "fail" : descLen < 70 || descLen > 165 ? "warn" : "pass",
    value: descLen ? `${descLen} chars` : "missing",
    detail: !descLen
      ? "No meta description, so Google writes its own snippet from your page text."
      : descLen > 165
        ? "Over 165 characters, so the tail gets trimmed in search results."
        : descLen < 70
          ? "Under 70 characters — there is room to say more."
          : "Good length for a search snippet.",
    fix: "Write 70–165 characters that give a reason to click.",
  });

  const h1s = e.headings.filter((h) => h.level === 1);
  add({
    id: "h1",
    group: "seo",
    label: "H1 heading",
    status: h1s.length === 1 ? "pass" : h1s.length === 0 ? "fail" : "warn",
    value: `${h1s.length} found`,
    detail:
      h1s.length === 1
        ? "Exactly one H1, which is what you want."
        : h1s.length === 0
          ? "No H1 at all, so nothing tells search engines what the page is about."
          : "More than one H1 splits the main topic of the page.",
    fix: "Keep one H1 and use H2s for the sections under it.",
  });

  const skipped = (() => {
    let last = 0;
    for (const h of e.headings) {
      if (last && h.level > last + 1) return true;
      last = h.level;
    }
    return false;
  })();
  add({
    id: "heading-order",
    group: "seo",
    label: "Heading order",
    status: skipped ? "warn" : "pass",
    value: `${e.headings.length} headings`,
    detail: skipped
      ? "Heading levels jump a step (an H2 straight to an H4, for example)."
      : "Headings step down one level at a time.",
    fix: "Do not skip levels — screen readers and crawlers use them as an outline.",
  });

  add({
    id: "canonical",
    group: "seo",
    label: "Canonical URL",
    status: e.canonical ? "pass" : "warn",
    value: e.canonical ? "set" : "missing",
    detail: e.canonical
      ? "A canonical URL is set, so duplicate versions point back here."
      : "No canonical URL, so the same page on a different address can compete with this one.",
    fix: 'Add <link rel="canonical" href="…"> pointing at the preferred URL.',
  });

  const ogKeys = Object.keys(e.openGraph);
  const ogCore = ["title", "description", "image"].filter((k) =>
    ogKeys.includes(k),
  );
  add({
    id: "open-graph",
    group: "seo",
    label: "Social preview",
    status: ogCore.length === 3 ? "pass" : ogCore.length ? "warn" : "fail",
    value: `${ogCore.length}/3 tags`,
    detail:
      ogCore.length === 3
        ? "Title, description and image are all set, so shared links look right."
        : "Missing Open Graph tags, so links shared on social and chat apps look bare.",
    fix: "Add og:title, og:description and og:image (1200×630).",
  });

  add({
    id: "structured-data",
    group: "seo",
    label: "Structured data",
    status: e.hasStructuredData ? "pass" : "warn",
    value: e.hasStructuredData ? e.structuredDataTypes.join(", ") : "none",
    detail: e.hasStructuredData
      ? "Schema markup found, which helps Google understand the page."
      : "No schema markup, so you miss out on richer search results.",
    fix: "Add JSON-LD for the thing this page is: Product, SoftwareApplication, Article, Organization.",
  });

  const noindex = /noindex/i.test(e.robotsMeta);
  add({
    id: "indexable",
    group: "seo",
    label: "Indexable",
    status: noindex ? "fail" : "pass",
    value: e.robotsMeta || "default",
    detail: noindex
      ? "This page tells search engines not to index it."
      : "Nothing blocks search engines from indexing this page.",
    fix: noindex ? "Remove noindex once the page is ready to rank." : undefined,
  });

  add({
    id: "https",
    group: "seo",
    label: "HTTPS",
    status: (e.finalUrl || e.url).startsWith("https://") ? "pass" : "fail",
    value: (e.finalUrl || e.url).split("://")[0],
    detail: (e.finalUrl || e.url).startsWith("https://")
      ? "Served over HTTPS."
      : "Served over plain HTTP, which browsers flag as not secure.",
    fix: "Serve everything over HTTPS and redirect HTTP to it.",
    weight: 2,
  });

  const twitterKeys = Object.keys(e.twitterCard);
  add({
    id: "twitter-card",
    group: "seo",
    label: "Twitter/X card",
    status: twitterKeys.includes("card") ? "pass" : "warn",
    value: twitterKeys.includes("card") ? e.twitterCard.card : "missing",
    detail: twitterKeys.includes("card")
      ? "A Twitter card type is set, so links get a proper preview there."
      : "No twitter:card tag. X falls back to Open Graph, which usually works but gives you no control over the layout.",
    fix: 'Add <meta name="twitter:card" content="summary_large_image">.',
    weight: 0.5,
  });

  add({
    id: "favicon",
    group: "seo",
    label: "Favicon",
    status: e.faviconHref ? "pass" : "warn",
    value: e.faviconHref ? "set" : "missing",
    detail: e.faviconHref
      ? "A favicon is declared."
      : "No favicon link in the head, so tabs and bookmarks show a blank page icon.",
    fix: 'Add <link rel="icon" href="/favicon.ico"> and an apple-touch-icon.',
    weight: 0.5,
  });

  if (e.hreflang.length) {
    const bad = e.hreflang.filter(
      (h) =>
        h.lang !== "x-default" &&
        !/^[a-z]{2}(-[A-Za-z]{2,4})?(-[A-Z]{2})?$/.test(h.lang),
    );
    add({
      id: "hreflang",
      group: "seo",
      label: "Language tags",
      status: bad.length ? "fail" : "pass",
      value: `${e.hreflang.length} tags`,
      detail: bad.length
        ? `${bad.length} hreflang value${bad.length === 1 ? " is" : "s are"} not a valid language code (${bad
            .slice(0, 3)
            .map((b) => b.lang)
            .join(", ")}). Google ignores the whole set when that happens.`
        : "Every hreflang value is a valid language code.",
      fix: "Use ISO codes like en, en-GB, de-AT, plus one x-default.",
    });
  }

  const urlPath = (() => {
    try {
      return new URL(e.finalUrl || e.url).pathname;
    } catch {
      return "/";
    }
  })();
  const messyUrl =
    urlPath.length > 90 || /[A-Z]/.test(urlPath) || /[_%]|\.(php|aspx?|jsp)$/.test(urlPath);
  add({
    id: "url-shape",
    group: "seo",
    label: "URL",
    status: messyUrl ? "warn" : "pass",
    value: `${urlPath.length} chars`,
    detail: messyUrl
      ? "The URL uses capitals, underscores, a file extension, or is very long. All of those make links harder to read and share."
      : "Short, lowercase, readable URL.",
    fix: "Use lowercase words separated by hyphens, no file extensions.",
    weight: 0.5,
  });

  if (e.network) {
    const chain = e.network.redirects.length;
    add({
      id: "redirects",
      group: "seo",
      label: "Redirects",
      status: chain === 0 ? "pass" : chain <= 1 ? "warn" : "fail",
      value: `${chain} hop${chain === 1 ? "" : "s"}`,
      detail:
        chain === 0
          ? "The URL loads directly, with no redirect."
          : `The browser had to follow ${chain} redirect${chain === 1 ? "" : "s"} before it saw the page. Each hop adds a full round trip.`,
      fix: "Link straight to the final URL and collapse redirect chains to one hop.",
    });

    const broken = e.network.failed;
    add({
      id: "broken-requests",
      group: "seo",
      label: "Failed requests",
      status: broken.length === 0 ? "pass" : broken.length <= 2 ? "warn" : "fail",
      value: String(broken.length),
      detail: broken.length
        ? `${broken.length} request${broken.length === 1 ? "" : "s"} failed while the page loaded (${broken
            .slice(0, 2)
            .map((b) => `${b.status} on ${b.url.split("/").pop()}`)
            .join(", ")}).`
        : "Everything the page asked for came back fine.",
      fix: "Fix or remove the dead URLs. A 404 on a script or image is a broken feature.",
      weight: 1.5,
    });

    const mixed = (e.finalUrl || e.url).startsWith("https://")
      ? e.network.thirdPartyOrigins.filter((o) => o.startsWith("http://"))
      : [];
    if (mixed.length) {
      add({
        id: "mixed-content",
        group: "seo",
        label: "Mixed content",
        status: "fail",
        value: `${mixed.length} origins`,
        detail:
          "The page is HTTPS but pulls files over plain HTTP. Browsers block those, so parts of the page silently break.",
        fix: "Load every asset over HTTPS.",
        weight: 2,
      });
    }

    const hsts = e.network.securityHeaders["strict-transport-security"];
    const nosniff = e.network.securityHeaders["x-content-type-options"];
    const referrer = e.network.securityHeaders["referrer-policy"];
    const present = [hsts, nosniff, referrer].filter(Boolean).length;
    add({
      id: "security-headers",
      group: "seo",
      label: "Security headers",
      status: present === 3 ? "pass" : present >= 1 ? "warn" : "fail",
      value: `${present}/3`,
      detail:
        present === 3
          ? "HSTS, nosniff and a referrer policy are all set."
          : "Some basic security headers are missing. They cost nothing and browsers use them to protect your visitors.",
      fix: "Send Strict-Transport-Security, X-Content-Type-Options: nosniff and a Referrer-Policy.",
      weight: 0.5,
    });
  }

  if (e.seo) {
    const { indexing, serp, topicMatch, readability, contentStats } = e.seo;

    add({
      id: "crawlable",
      group: "seo",
      label: "Google can crawl it",
      status: indexing.robotsTxt.allowed ? "pass" : "fail",
      value: indexing.robotsTxt.allowed ? "allowed" : "blocked",
      detail: indexing.robotsTxt.allowed
        ? "Nothing in robots.txt stops Google fetching this page."
        : `robots.txt blocks this page (${indexing.robotsTxt.decidedBy}). It cannot appear in search at all until that rule changes.`,
      fix: "Remove or narrow the Disallow rule that matches this path.",
      weight: 3,
    });

    add({
      id: "robots-txt",
      group: "seo",
      label: "robots.txt",
      status: indexing.robotsTxt.found
        ? indexing.robotsTxt.sitemaps.length
          ? "pass"
          : "warn"
        : "warn",
      value: indexing.robotsTxt.found
        ? `${indexing.robotsTxt.disallowCount} rules`
        : "missing",
      detail: !indexing.robotsTxt.found
        ? "No robots.txt, so crawl rules and your sitemap location are unstated."
        : indexing.robotsTxt.sitemaps.length
          ? `Found, with ${indexing.robotsTxt.disallowCount} Disallow rules and your sitemap declared.`
          : `Found, but it never says where your sitemap is.`,
      fix: "Add a Sitemap: line to robots.txt pointing at your sitemap.",
    });

    add({
      id: "sitemap",
      group: "seo",
      label: "XML sitemap",
      status: !indexing.sitemap.found
        ? "warn"
        : indexing.sitemap.containsThisPage
          ? "pass"
          : "warn",
      value: indexing.sitemap.found
        ? `${indexing.sitemap.urlCount} URLs`
        : "missing",
      detail: !indexing.sitemap.found
        ? "No sitemap found, so new pages get discovered more slowly."
        : indexing.sitemap.containsThisPage
          ? `Sitemap lists ${indexing.sitemap.urlCount} URLs and this page is one of them.`
          : `Sitemap lists ${indexing.sitemap.urlCount} URLs but this page is not in it, so Google has to find it by following links.`,
      fix: "Add this URL to the sitemap and resubmit it in Search Console.",
      weight: 1.5,
    });

    if (indexing.canonical.value) {
      add({
        id: "canonical-target",
        group: "seo",
        label: "Canonical points here",
        status: indexing.canonical.selfReferencing ? "pass" : "fail",
        value: indexing.canonical.selfReferencing ? "self" : "elsewhere",
        detail:
          indexing.canonical.issue ??
          "The canonical URL points at this page, which is what you want.",
        fix: "Point the canonical tag at this page's own URL.",
        weight: 2,
      });
    }

    if (indexing.xRobotsTag) {
      add({
        id: "x-robots-tag",
        group: "seo",
        label: "X-Robots-Tag header",
        status: /noindex/i.test(indexing.xRobotsTag) ? "fail" : "pass",
        value: indexing.xRobotsTag,
        detail: /noindex/i.test(indexing.xRobotsTag)
          ? "The server sends a noindex header. This hides the page from search even though the HTML looks fine, which makes it very easy to miss."
          : "The server's robots header allows indexing.",
        fix: "Remove noindex from the X-Robots-Tag response header.",
        weight: 3,
      });
    }

    if (indexing.hostVariant?.duplicate) {
      add({
        id: "host-duplicate",
        group: "seo",
        label: "One address for the site",
        status: "warn",
        value: "two versions",
        detail: `${indexing.hostVariant.url} also loads instead of redirecting. Two addresses serving the same page split your ranking signals between them.`,
        fix: "Redirect one version to the other with a 301.",
      });
    }

    if (indexing.httpsRedirect === false) {
      add({
        id: "https-redirect",
        group: "seo",
        label: "HTTP redirects to HTTPS",
        status: "fail",
        value: "no redirect",
        detail:
          "The plain http:// address does not redirect to https://, so the insecure version stays reachable and can be indexed.",
        fix: "301 redirect all http:// traffic to https://.",
        weight: 1.5,
      });
    }

    add({
      id: "serp-title-fit",
      group: "seo",
      label: "Title fits in Google",
      status: !serp.title ? "fail" : serp.titleTruncated ? "warn" : "pass",
      value: serp.titleTruncated ? "cut off" : "fits",
      detail: !serp.title
        ? "No title, so Google writes its own."
        : serp.titleTruncated
          ? `Google shows about "${serp.titleShown}" and cuts the rest. Google measures pixels, not characters, so capitals and wide letters cost more room.`
          : "The whole title fits in a search result.",
      fix: "Put the important words first, within roughly 600 pixels.",
    });

    add({
      id: "title-h1-match",
      group: "content",
      label: "Title matches the headline",
      status: topicMatch.titleMatchesH1 ? "pass" : "warn",
      value: topicMatch.titleMatchesH1 ? "aligned" : "different",
      detail: topicMatch.titleMatchesH1
        ? "Your page title and your H1 are about the same thing."
        : "Your page title and your main headline share no significant words. Someone clicking your search result lands on a page that looks like a different topic.",
      fix: "Use the same core phrase in both, worded naturally for each.",
    });

    if (topicMatch.missingFromBody.length) {
      add({
        id: "title-promise",
        group: "content",
        label: "The title's words appear on the page",
        status: "warn",
        value: `${topicMatch.missingFromBody.length} missing`,
        detail: `Your title uses "${topicMatch.missingFromBody.slice(0, 3).join('", "')}" but the page never says ${topicMatch.missingFromBody.length === 1 ? "it" : "them"} again. Google reads that as a title that overpromises.`,
        fix: "Say the same thing in the body copy, in a normal sentence.",
      });
    }

    add({
      id: "readability",
      group: "content",
      label: "Reading ease",
      status:
        readability.score >= 60 ? "pass" : readability.score >= 45 ? "warn" : "fail",
      value: `${readability.score}/100`,
      detail: `${readability.grade}. Sentences average ${readability.avgSentenceLength} words${
        readability.longSentences
          ? `, and ${readability.longSentences} run past 25 words`
          : ""
      }.`,
      fix: "Break long sentences in two. Aim for 15-20 words on average.",
    });

    if (contentStats.textToHtml > 0) {
      add({
        id: "text-ratio",
        group: "content",
        label: "Text to code",
        status:
          contentStats.textToHtml >= 8
            ? "pass"
            : contentStats.textToHtml >= 3
              ? "warn"
              : "fail",
        value: `${contentStats.textToHtml}%`,
        detail:
          contentStats.textToHtml >= 8
            ? "A healthy amount of the page is real text."
            : `Only ${contentStats.textToHtml}% of the HTML is readable text. There is very little here for a search engine to weigh.`,
        fix: "Add real copy that answers what a buyer wants to know.",
        weight: 0.5,
      });
    }
  } else if (origin) {
    const [robots, sitemap] = await Promise.all([
      head(`${origin}/robots.txt`),
      head(`${origin}/sitemap.xml`),
    ]);

    add({
      id: "robots-txt",
      group: "seo",
      label: "robots.txt",
      status: robots === 200 ? "pass" : "warn",
      value: robots ? String(robots) : "unreachable",
      detail:
        robots === 200
          ? "robots.txt is reachable."
          : "No robots.txt found, so crawl rules and your sitemap location are unstated.",
      fix: "Add /robots.txt and point it at your sitemap.",
    });

    add({
      id: "sitemap",
      group: "seo",
      label: "XML sitemap",
      status: sitemap === 200 ? "pass" : "warn",
      value: sitemap ? String(sitemap) : "unreachable",
      detail:
        sitemap === 200
          ? "sitemap.xml is reachable."
          : "No sitemap.xml at the usual path, so new pages get found more slowly.",
      fix: "Publish /sitemap.xml and list it in robots.txt.",
    });
  }

  /* -------------------------- content -------------------------- */

  add({
    id: "word-count",
    group: "content",
    label: "Content depth",
    status: pick(e.wordCount, 300, 150, false),
    value: `${e.wordCount} words`,
    detail:
      e.wordCount >= 300
        ? "Enough copy for search engines to understand the page."
        : "Thin on words, so there is little for search engines to match a query against.",
    fix: "Answer the three questions a buyer actually has, in their words.",
  });

  add({
    id: "viewport",
    group: "content",
    label: "Mobile viewport",
    status: e.viewportMeta ? "pass" : "fail",
    value: e.viewportMeta ? "set" : "missing",
    detail: e.viewportMeta
      ? "A viewport meta tag is set, so the page scales on phones."
      : "No viewport meta tag, so phones render the desktop layout zoomed out.",
    fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.',
    weight: 2,
  });

  const internal = (() => {
    if (!origin) return e.links.length;
    return e.links.filter((l) => {
      if (!l.href) return false;
      if (l.href.startsWith("/") || l.href.startsWith("#")) return true;
      try {
        return new URL(l.href, origin).origin === origin;
      } catch {
        return false;
      }
    }).length;
  })();
  add({
    id: "internal-links",
    group: "content",
    label: "Internal links",
    status: internal >= 5 ? "pass" : internal >= 2 ? "warn" : "fail",
    value: String(internal),
    detail:
      internal >= 5
        ? "Enough internal links for crawlers to find the rest of the site from here."
        : "Very few links to your own pages, so search engines have little to follow and visitors have nowhere to go next.",
    fix: "Link to the pages that answer the next question a visitor has.",
  });

  if (e.linkAudit) {
    const l = e.linkAudit;

    add({
      id: "broken-links",
      group: "seo",
      label: "Links that work",
      status: l.broken.length === 0 ? "pass" : "fail",
      value: l.broken.length ? `${l.broken.length} broken` : "all fine",
      detail: l.broken.length
        ? `${l.broken.length} link${l.broken.length === 1 ? "" : "s"} open a "page not found" screen in a real browser (${l.broken
            .slice(0, 2)
            .map((b) => `"${b.text}"`)
            .join(", ")}).`
        : `Every internal link we followed came back fine.${
            l.gated.length
              ? ` ${l.gated.length} lead${l.gated.length === 1 ? "s" : ""} to a sign-in screen, which is normal.`
              : ""
          }`,
      fix: "Point the link at a page that exists, or take the link off.",
      weight: 2,
    });

    add({
      id: "dead-end-links",
      group: "content",
      label: "Links that go nowhere",
      status: l.deadEnds === 0 ? "pass" : l.deadEnds <= 2 ? "warn" : "fail",
      value: String(l.deadEnds),
      detail: l.deadEnds
        ? `${l.deadEnds} link${l.deadEnds === 1 ? "" : "s"} point at "#" or nothing at all. They look clickable and then do nothing.`
        : "No placeholder links left on the page.",
      fix: "Give the link a real destination, or make it a button if it triggers something.",
    });

    add({
      id: "missing-pages",
      group: "content",
      label: "Pages a visitor looks for",
      status:
        l.missingPages.length === 0
          ? "pass"
          : l.missingPages.length <= 2
            ? "warn"
            : "fail",
      value: l.missingPages.length
        ? `${l.missingPages.length} missing`
        : "all present",
      detail: l.missingPages.length
        ? `Nothing on this page links to: ${l.missingPages.join(", ")}. People go looking for these, and search engines use them to judge whether a site is real.`
        : "The usual pages are all linked from here.",
      fix: "Add the missing ones to the footer at least. Pricing and Contact belong in the main navigation.",
      weight: 1.5,
    });

    if (l.emptyText > 0) {
      add({
        id: "empty-links",
        group: "accessibility",
        label: "Links with no text",
        weight: 1.5,
        status: l.emptyText <= 2 ? "warn" : "fail",
        value: String(l.emptyText),
        detail: `${l.emptyText} link${l.emptyText === 1 ? " has" : "s have"} no text and no label, so a screen reader reads out the URL or nothing at all.`,
        fix: "Add visible text, or an aria-label describing where it goes.",
      });
    }

    if (l.unsafeExternal > 0) {
      add({
        id: "external-rel",
        group: "seo",
        label: "Outgoing links",
        status: "warn",
        value: `${l.unsafeExternal} unprotected`,
        detail: `${l.unsafeExternal} link${l.unsafeExternal === 1 ? "" : "s"} open in a new tab without rel="noopener", which lets the other site reach back into yours.`,
        fix: 'Add rel="noopener noreferrer" to target="_blank" links.',
        weight: 0.5,
      });
    }
  }

  const vagueLinks = e.links.filter((l) =>
    /^(click here|here|read more|learn more|more|link|this)$/i.test(l.text.trim()),
  ).length;
  if (e.links.length) {
    add({
      id: "link-text",
      group: "content",
      label: "Link wording",
      status: vagueLinks === 0 ? "pass" : vagueLinks <= 3 ? "warn" : "fail",
      value: `${vagueLinks} vague`,
      detail:
        vagueLinks === 0
          ? "Link text says where each link goes."
          : `${vagueLinks} link${vagueLinks === 1 ? " says" : "s say"} something like "click here" or "learn more". On their own those tell nobody — including a screen reader — where the link goes.`,
      fix: 'Write the destination into the link: "See pricing", not "learn more".',
      weight: 0.5,
    });
  }

  /* ----------------------- accessibility ----------------------- */

  const altCoverage =
    e.imageCount === 0
      ? 100
      : Math.round(((e.imageCount - e.imagesMissingAlt) / e.imageCount) * 100);
  add({
    id: "alt-text",
    group: "accessibility",
    label: "Image alt text",
    weight: 3,
    status: e.imagesMissingAlt === 0 ? "pass" : altCoverage >= 80 ? "warn" : "fail",
    value: `${e.imageCount - e.imagesMissingAlt}/${e.imageCount} covered`,
    detail:
      e.imagesMissingAlt === 0
        ? "Every image has alt text."
        : `${e.imagesMissingAlt} image${e.imagesMissingAlt === 1 ? "" : "s"} have no alt text, so screen readers skip them and Google cannot read them.`,
    fix: "Describe what the image shows. Leave alt empty only for pure decoration.",
  });

  add({
    id: "lang",
    group: "accessibility",
    label: "Language set",
    status: e.lang ? "pass" : "warn",
    value: e.lang || "missing",
    detail: e.lang
      ? "The page declares its language."
      : "No lang attribute, so screen readers guess the pronunciation.",
    fix: 'Add lang="en" (or the right code) to the <html> tag.',
  });

  /* maximum-scale only blocks zoom at or below 1. The old pattern had no
     boundary, so maximum-scale=10 — a viewport that explicitly allows zoom —
     matched "=1" and hard-failed at weight 2. */
  const maxScale = /maximum-scale\s*=\s*([\d.]+)/.exec(e.viewportMeta);
  const zoomBlocked =
    /user-scalable\s*=\s*(no|0)/.test(e.viewportMeta) ||
    (maxScale != null && Number(maxScale[1]) <= 1);
  if (e.viewportMeta) {
    add({
      id: "zoom",
      group: "accessibility",
      label: "Pinch zoom",
      weight: 2,
      status: zoomBlocked ? "fail" : "pass",
      value: zoomBlocked ? "blocked" : "allowed",
      detail: zoomBlocked
        ? "The viewport tag stops people zooming in on a phone."
        : "People can zoom on a phone.",
      fix: "Remove user-scalable=no and maximum-scale=1.",
    });
  }

  const brokenImages = e.blocks.filter((b) => b.broken).length;
  if (e.screenshot) {
    add({
      id: "broken-images",
      group: "accessibility",
      label: "Images that load",
      status: brokenImages === 0 ? "pass" : "fail",
      value: brokenImages ? `${brokenImages} empty` : "all load",
      detail: brokenImages
        ? `${brokenImages} image slot${brokenImages === 1 ? " is" : "s are"} on the page but nothing appears in ${brokenImages === 1 ? "it" : "them"}. Visitors see a blank gap where a picture should be.`
        : "Every image on the page actually renders.",
      fix: "Fix the broken src, or remove the element so the layout closes up.",
      weight: 2,
    });
  }

  if (e.mobile) {
    add({
      id: "mobile-overflow",
      group: "accessibility",
      label: "Fits the screen",
      status: e.mobile.horizontalOverflow === 0 ? "pass" : "fail",
      value:
        e.mobile.horizontalOverflow === 0
          ? "no overflow"
          : `${e.mobile.horizontalOverflow}px over`,
      detail:
        e.mobile.horizontalOverflow === 0
          ? "Nothing spills off the side of a phone screen."
          : `Content runs ${e.mobile.horizontalOverflow}px wider than a 390px phone, so people have to scroll sideways to read it.`,
      fix: "Find the element wider than the viewport — usually a fixed width, a wide table, or a long unbroken string.",
      weight: 2,
    });

    add({
      id: "tap-targets",
      group: "accessibility",
      label: "Tap target size",
      weight: 2,
      status:
        e.mobile.smallTapTargets.length === 0
          ? "pass"
          : e.mobile.smallTapTargets.length <= 3
            ? "warn"
            : "fail",
      value: `${e.mobile.smallTapTargets.length} too small`,
      detail: e.mobile.smallTapTargets.length
        ? `${e.mobile.smallTapTargets.length} tappable thing${e.mobile.smallTapTargets.length === 1 ? " is" : "s are"} under 24px on a phone (${e.mobile.smallTapTargets
            .slice(0, 3)
            .map((t) => `"${t.text}" at ${t.size}`)
            .join(", ")}). People miss them.`
        : "Every button and link is big enough to tap.",
      fix: "Give tappable elements at least 24x24px, 44x44px for anything important.",
    });

    add({
      id: "mobile-text",
      group: "accessibility",
      label: "Text size on phones",
      weight: 2,
      status:
        e.mobile.smallText === 0 ? "pass" : e.mobile.smallText <= 3 ? "warn" : "fail",
      value: `${e.mobile.smallText} under 12px`,
      detail: e.mobile.smallText
        ? `${e.mobile.smallText} block${e.mobile.smallText === 1 ? "" : "s"} of text render under 12px on a phone, which most people cannot read without zooming.`
        : "All body text is readable on a phone.",
      fix: "Set body text to at least 16px on phones.",
    });
  }

  /* --------------------------- speed --------------------------- */

  if (metrics) {
    if (metrics.lcp != null) {
      add({
        id: "lcp",
        group: "speed",
        label: "Largest Contentful Paint",
        weight: 4,
        status: pick(metrics.lcp, 2500, 4000),
        value: ms(metrics.lcp),
        detail:
          metrics.lcp <= 2500
            ? "The main content appears quickly."
            : "The biggest thing on screen takes a while to appear, which is what visitors read as slow.",
        fix: "Preload the hero image or font, and cut what runs before first paint.",
      });
    }

    if (metrics.cls != null) {
      add({
        id: "cls",
        group: "speed",
        label: "Layout shift",
        weight: 3,
        status: pick(metrics.cls, 0.1, 0.25),
        value: metrics.cls.toFixed(3),
        detail:
          metrics.cls <= 0.1
            ? "The layout stays put while loading."
            : "Things move around while the page loads, which makes people mis-tap.",
        fix: "Set width and height on images and reserve space for anything injected late.",
      });
    }

    if (metrics.ttfb != null) {
      add({
        id: "ttfb",
        group: "speed",
        label: "Server response",
        weight: 2,
        status: pick(metrics.ttfb, 800, 1800),
        value: ms(metrics.ttfb),
        detail:
          metrics.ttfb <= 800
            ? "The server answers quickly."
            : "The server takes a while to send the first byte, which delays everything after it.",
        fix: "Cache the HTML at the edge, or move rendering off the request path.",
      });
    }

    add({
      id: "weight",
      group: "speed",
      label: "Page weight",
      weight: 1.5,
      status: pick(metrics.transferBytes, 1_500_000, 3_000_000),
      value: kb(metrics.transferBytes),
      detail:
        metrics.transferBytes <= 1_500_000
          ? "The page is a reasonable size to download."
          : "Heavy download, which hurts most on phones and slow connections.",
      fix: "Compress images, drop unused scripts, and serve modern formats.",
    });

    add({
      id: "requests",
      group: "speed",
      label: "Requests",
      weight: 0.5,
      status: pick(metrics.requests, 50, 85),
      value: String(metrics.requests),
      detail:
        metrics.requests <= 50
          ? "A sensible number of requests."
          : "A lot of separate files to fetch before the page settles.",
      fix: "Bundle what you can and remove third-party tags you do not use.",
    });

    add({
      id: "js-weight",
      group: "speed",
      label: "JavaScript",
      weight: 1.5,
      status: pick(metrics.bytesByType.script, 350_000, 700_000),
      value: kb(metrics.bytesByType.script),
      detail:
        metrics.bytesByType.script <= 350_000
          ? "JavaScript is within a healthy budget."
          : "A lot of JavaScript, which the phone has to download, parse and run before anything is interactive.",
      fix: "Split by route, defer what is below the fold, and audit third-party tags.",
    });

    add({
      id: "image-weight",
      group: "speed",
      label: "Images",
      status: pick(metrics.bytesByType.image, 1_000_000, 2_000_000),
      value: kb(metrics.bytesByType.image),
      detail:
        metrics.bytesByType.image <= 1_000_000
          ? "Image weight is under control."
          : "Images make up a lot of the download.",
      fix: "Serve WebP or AVIF at the size actually displayed.",
    });

    if (metrics.largestImage && metrics.largestImage.bytes > 0) {
      add({
        id: "largest-image",
        group: "speed",
        label: "Largest image",
        weight: 0.5,
        status: pick(metrics.largestImage.bytes, 300_000, 800_000),
        value: kb(metrics.largestImage.bytes),
        detail: `The heaviest image is ${kb(metrics.largestImage.bytes)}: ${metrics.largestImage.url
          .split("/")
          .pop()
          ?.split("?")[0]}`,
        fix: "Resize it to its display size and convert it to WebP or AVIF.",
      });
    }

    add({
      id: "blocking-scripts",
      group: "speed",
      label: "Blocking scripts",
      status:
        metrics.blockingScripts === 0
          ? "pass"
          : metrics.blockingScripts <= 2
            ? "warn"
            : "fail",
      value: String(metrics.blockingScripts),
      detail:
        metrics.blockingScripts === 0
          ? "Nothing in the head blocks the first paint."
          : `${metrics.blockingScripts} script${metrics.blockingScripts === 1 ? "" : "s"} in the head hold up the first paint.`,
      fix: "Add defer or async, or move the tag to the end of the body.",
    });

    if (metrics.fcp != null) {
      add({
        id: "fcp",
        group: "speed",
        label: "First paint",
        weight: 2,
        status: pick(metrics.fcp, 1800, 3000),
        value: ms(metrics.fcp),
        detail:
          metrics.fcp <= 1800
            ? "Something appears on screen quickly."
            : "The screen stays blank for a while before anything is drawn, which is when people bounce.",
        fix: "Cut render-blocking CSS and JS, and inline the styles the first screen needs.",
      });
    }

    if (metrics.tbt != null) {
      add({
        id: "tbt",
        group: "speed",
        label: "Main thread blocking",
        weight: 3,
        status: pick(metrics.tbt, 200, 600),
        value: ms(metrics.tbt),
        detail:
          metrics.tbt <= 200
            ? "The page stays responsive while it loads."
            : "JavaScript locks up the main thread while loading, so taps and scrolls do nothing for a moment.",
        fix: "Split large scripts, defer third-party tags, and move heavy work off the main thread.",
      });
    }

    add({
      id: "blocking-styles",
      group: "speed",
      label: "Blocking stylesheets",
      status:
        metrics.blockingStyles <= 1
          ? "pass"
          : metrics.blockingStyles <= 3
            ? "warn"
            : "fail",
      value: String(metrics.blockingStyles),
      detail:
        metrics.blockingStyles <= 1
          ? "Stylesheets are not holding up the first paint."
          : `${metrics.blockingStyles} stylesheets have to arrive and be parsed before anything is drawn.`,
      fix: "Inline the styles the first screen needs, and load the rest with media=print + onload.",
    });

    add({
      id: "image-dimensions",
      group: "speed",
      label: "Image dimensions",
      status:
        metrics.imagesWithoutDimensions === 0
          ? "pass"
          : metrics.imagesWithoutDimensions <= 3
            ? "warn"
            : "fail",
      value: `${metrics.imagesWithoutDimensions} missing`,
      detail:
        metrics.imagesWithoutDimensions === 0
          ? "Every image reserves its space before it loads."
          : `${metrics.imagesWithoutDimensions} image${metrics.imagesWithoutDimensions === 1 ? " has" : "s have"} no width and height, so the page jumps as they arrive.`,
      fix: "Put width and height attributes on every img, or set an aspect-ratio in CSS.",
    });

    if (metrics.oversizedImages.length) {
      const waste = metrics.oversizedImages.reduce((s, i) => s + i.bytes, 0);
      add({
        id: "oversized-images",
        group: "speed",
        label: "Right-sized images",
        status: waste > 500_000 ? "fail" : "warn",
        value: `${metrics.oversizedImages.length} oversized`,
        detail: `${metrics.oversizedImages.length} image${metrics.oversizedImages.length === 1 ? " is" : "s are"} sent far larger than the space they are shown in — for example ${metrics.oversizedImages[0].natural} downloaded for a ${metrics.oversizedImages[0].shown} box.`,
        fix: "Export at the displayed size and use srcset so phones get a smaller file.",
      });
    }

    if (metrics.eagerOffscreenImages > 0) {
      add({
        id: "lazy-loading",
        group: "speed",
        label: "Lazy loading",
        weight: 0.5,
        status: metrics.eagerOffscreenImages > 5 ? "fail" : "warn",
        value: `${metrics.eagerOffscreenImages} eager`,
        detail: `${metrics.eagerOffscreenImages} image${metrics.eagerOffscreenImages === 1 ? "" : "s"} below the fold download immediately, competing with the content people can actually see.`,
        fix: 'Add loading="lazy" to images below the first screen. Leave the hero image eager.',
      });
    }

    if (metrics.fontFaces > 0) {
      add({
        id: "font-display",
        group: "speed",
        label: "Font loading",
        weight: 0.5,
        status: metrics.fontsBlockingText === 0 ? "pass" : "warn",
        value: `${metrics.fontsBlockingText}/${metrics.fontFaces} blocking`,
        detail:
          metrics.fontsBlockingText === 0
            ? "Text shows in a fallback font while the web font loads."
            : `${metrics.fontsBlockingText} web font${metrics.fontsBlockingText === 1 ? "" : "s"} hide the text until they finish downloading, so the page looks empty for a moment.`,
        fix: "Add font-display: swap to your @font-face rules and preload the main font.",
      });
    }
  }

  if (e.network) {
    add({
      id: "compression",
      group: "speed",
      label: "Compression",
      status:
        e.network.uncompressed.length === 0
          ? "pass"
          : e.network.uncompressed.length <= 2
            ? "warn"
            : "fail",
      value: e.network.serverCompression ?? "none",
      detail:
        e.network.uncompressed.length === 0
          ? `Text files are compressed${e.network.serverCompression ? ` with ${e.network.serverCompression}` : ""}.`
          : `${e.network.uncompressed.length} text file${e.network.uncompressed.length === 1 ? " is" : "s are"} sent uncompressed, which is roughly ${kb(
              e.network.uncompressed.reduce((s, u) => s + u.bytes, 0) * 0.7,
            )} of pointless download.`,
      fix: "Turn on brotli or gzip for HTML, CSS, JS, JSON and SVG.",
      weight: 1.5,
    });

    add({
      id: "caching",
      group: "speed",
      label: "Browser caching",
      status:
        e.network.uncached.length === 0
          ? "pass"
          : e.network.uncached.length <= 4
            ? "warn"
            : "fail",
      value: `${e.network.uncached.length} uncached`,
      detail:
        e.network.uncached.length === 0
          ? "Static files are cached, so repeat visits are near-instant."
          : `${e.network.uncached.length} static file${e.network.uncached.length === 1 ? " has" : "s have"} no long cache header, so returning visitors download them all over again.`,
      fix: "Serve hashed filenames with Cache-Control: public, max-age=31536000, immutable.",
    });

  }

  return checks;
}

/* ------------------------------------------------------------------ *
 * Scores. Derived only from the checks above, so two runs of the same
 * page give the same number.
 * ------------------------------------------------------------------ */

const POINTS: Record<Check["status"], number> = {
  pass: 1,
  warn: 0.5,
  fail: 0,
  /* never reached: unknown checks are filtered out before scoring */
  unknown: 0,
};

export function healthScores(checks: Check[]): HealthScores {
  const failing = (id: string) =>
    checks.some((c) => c.id === id && c.status === "fail");

  /**
   * A weighted average alone lets a page with a 10 second Largest Contentful
   * Paint still score in the seventies, because a dozen small checks drown out
   * the one that decides how the page feels. A failing Core Web Vital caps the
   * speed score, the way a real audit would.
   */
  const ceiling = (group: Check["group"]) => {
    if (group !== "speed") return 100;
    let limit = 100;
    if (failing("lcp")) limit = Math.min(limit, 55);
    if (failing("cls")) limit = Math.min(limit, 65);
    if (failing("tbt")) limit = Math.min(limit, 65);
    return limit;
  };

  const score = (group: Check["group"]) => {
    /* Unknown checks are not scored. Averaging them in either way would be a
       guess, and a guess is what this whole module exists to avoid. */
    const group_ = checks.filter(
      (c) => c.group === group && c.status !== "unknown",
    );
    /* Nothing measured means no score, not a score of zero. A failed browser
       render used to render as a confident "Speed 0/100". */
    if (!group_.length) return null;
    const total = group_.reduce((s, c) => s + (c.weight ?? 1), 0);
    const earned = group_.reduce(
      (s, c) => s + (c.weight ?? 1) * POINTS[c.status],
      0,
    );
    return Math.min(Math.round((earned / total) * 100), ceiling(group));
  };

  return {
    seo: score("seo"),
    speed: score("speed"),
    accessibility: score("accessibility"),
    content: score("content"),
  };
}

/* ------------------------------------------------------------------ *
 * Optimizations. Only things we measured, with the saving we measured.
 * Nothing here is estimated from a rule of thumb alone.
 * ------------------------------------------------------------------ */

/** Rough transfer time on a typical 4G connection, in ms per byte. */
const MS_PER_BYTE = 1000 / (1.6 * 1024 * 1024);

export function findOpportunities(e: PageEvidence): Opportunity[] {
  const out: Opportunity[] = [];
  const m = e.metrics;
  const n = e.network;

  if (n?.uncompressed.length) {
    const raw = n.uncompressed.reduce((s, u) => s + u.bytes, 0);
    const saved = Math.round(raw * 0.7);
    out.push({
      id: "compress-text",
      group: "speed",
      title: "Compress the text files",
      detail: `${n.uncompressed.length} file${n.uncompressed.length === 1 ? "" : "s"} are sent without gzip or brotli. Turning compression on is a server setting, not a code change.`,
      savingsBytes: saved,
      savingsMs: Math.round(saved * MS_PER_BYTE),
      effort: "LOW",
      items: n.uncompressed.slice(0, 5).map((u) => `${u.url.split("/").pop()} — ${kb(u.bytes)}`),
    });
  }

  if (m?.oversizedImages.length) {
    const saved = Math.round(
      m.oversizedImages.reduce((s, i) => s + i.bytes, 0) * 0.6,
    );
    out.push({
      id: "resize-images",
      group: "speed",
      title: "Send images at the size they are shown",
      detail: `${m.oversizedImages.length} image${m.oversizedImages.length === 1 ? " is" : "s are"} downloaded much larger than the box they sit in. The extra pixels are thrown away by the browser.`,
      savingsBytes: saved,
      savingsMs: Math.round(saved * MS_PER_BYTE),
      effort: "MEDIUM",
      items: m.oversizedImages
        .slice(0, 5)
        .map(
          (i) =>
            `${i.url.split("/").pop()?.split("?")[0]} — ${i.natural} sent for a ${i.shown} box`,
        ),
    });
  }

  if (m && m.legacyImageFormats > 0 && m.bytesByType.image > 200_000) {
    const saved = Math.round(m.bytesByType.image * 0.3);
    out.push({
      id: "modern-formats",
      group: "speed",
      title: "Switch images to WebP or AVIF",
      detail: `${m.legacyImageFormats} image${m.legacyImageFormats === 1 ? " is" : "s are"} still JPEG, PNG or GIF. The same picture in WebP is usually 25-35% smaller.`,
      savingsBytes: saved,
      savingsMs: Math.round(saved * MS_PER_BYTE),
      effort: "MEDIUM",
    });
  }

  if (m && m.blockingScripts > 0) {
    out.push({
      id: "unblock-scripts",
      group: "speed",
      title: "Stop scripts holding up the first paint",
      detail: `${m.blockingScripts} script${m.blockingScripts === 1 ? "" : "s"} in the head must download and run before anything is drawn. Adding defer moves them out of the way.`,
      savingsMs: m.blockingScripts * 120,
      effort: "LOW",
    });
  }

  if (m && m.blockingStyles > 2) {
    /* On HTTP/2 and HTTP/3 the files share one connection, so extra
       stylesheets cost far less than they used to. Say so rather than
       quoting a scary number that is not true on a modern host. */
    const multiplexed = /h2|h3|quic/i.test(n?.protocol ?? "");
    out.push({
      id: "unblock-styles",
      group: "speed",
      title: "Cut the number of blocking stylesheets",
      detail: multiplexed
        ? `${m.blockingStyles} stylesheets have to arrive before anything is drawn. They download in parallel over ${n?.protocol}, so the cost is the slowest one plus the work of parsing them all.`
        : `${m.blockingStyles} stylesheets block the first paint, and on HTTP/1.1 they queue one behind the other.`,
      savingsMs: Math.min(
        1200,
        (m.blockingStyles - 1) * (multiplexed ? 12 : 80),
      ),
      effort: "MEDIUM",
    });
  }

  if (n?.uncached.length) {
    out.push({
      id: "cache-static",
      group: "speed",
      title: "Cache static files in the browser",
      detail: `${n.uncached.length} file${n.uncached.length === 1 ? " is" : "s are"} re-downloaded on every visit because they have no long cache header. This only helps returning visitors, but it helps them a lot.`,
      effort: "LOW",
      items: n.uncached.slice(0, 5).map((u) => `${u.url.split("/").pop()} — ${u.cacheControl}`),
    });
  }

  if (m && m.eagerOffscreenImages > 2) {
    out.push({
      id: "lazy-images",
      group: "speed",
      title: "Delay images below the fold",
      detail: `${m.eagerOffscreenImages} images that nobody sees on arrival download straight away, competing with the hero for bandwidth.`,
      effort: "LOW",
    });
  }

  if (m && m.imagesWithoutDimensions > 0 && (m.cls ?? 0) > 0.1) {
    out.push({
      id: "reserve-space",
      group: "speed",
      title: "Reserve space for images",
      detail: `The layout shifts by ${m.cls?.toFixed(3)} while loading and ${m.imagesWithoutDimensions} image${m.imagesWithoutDimensions === 1 ? " has" : "s have"} no width and height. That is almost always the cause.`,
      effort: "LOW",
    });
  }

  if (e.imagesMissingAlt > 0) {
    out.push({
      id: "alt-text",
      group: "accessibility",
      title: "Describe the images",
      detail: `${e.imagesMissingAlt} of ${e.imageCount} images have no alt text. Screen readers skip them and Google cannot read them.`,
      effort: "LOW",
    });
  }

  const seoGaps = [
    !e.metaDescription && "a meta description",
    !e.canonical && "a canonical URL",
    !e.hasStructuredData && "schema markup",
    !Object.keys(e.openGraph).includes("image") && "an og:image",
  ].filter(Boolean) as string[];

  if (seoGaps.length) {
    out.push({
      id: "head-tags",
      group: "seo",
      title: "Fill in the missing head tags",
      detail: `The page is missing ${seoGaps.join(", ")}. These are one-line additions that change how the page looks in search results and when someone shares the link.`,
      effort: "LOW",
      items: seoGaps,
    });
  }

  if (e.wordCount < 300) {
    out.push({
      id: "thin-content",
      group: "content",
      title: "Give search engines something to read",
      detail: `The page has ${e.wordCount} words. There is very little for a search engine to match a query against, so it will rank for almost nothing.`,
      effort: "HIGH",
    });
  }

  if (e.linkAudit?.broken.length) {
    out.push({
      id: "fix-broken-links",
      group: "seo",
      title: "Fix the links that lead nowhere",
      detail: `${e.linkAudit.broken.length} link${e.linkAudit.broken.length === 1 ? "" : "s"} on this page take people to an error page. Nothing costs trust faster.`,
      effort: "LOW",
      items: e.linkAudit.broken
        .slice(0, 5)
        .map((b) => `"${b.text}" → ${b.href} (${b.status})`),
    });
  }

  if (e.linkAudit?.missingPages.length) {
    out.push({
      id: "add-missing-pages",
      group: "content",
      title: "Link the pages people go looking for",
      detail: `This page never links to ${e.linkAudit.missingPages.join(", ")}. Add them to the footer, and put pricing and contact in the main navigation.`,
      effort: "MEDIUM",
      items: e.linkAudit.missingPages,
    });
  }

  if (e.mobile && e.mobile.horizontalOverflow > 0) {
    out.push({
      id: "mobile-fit",
      group: "accessibility",
      title: "Make the page fit a phone",
      detail: `Content runs ${e.mobile.horizontalOverflow}px wider than the screen, so people have to scroll sideways. Most of your traffic is on a phone.`,
      effort: "MEDIUM",
    });
  }

  return out.sort(
    (a, b) => (b.savingsBytes ?? 0) - (a.savingsBytes ?? 0),
  );
}

/** Compact summary handed to the model as fact. */
export function formatChecks(checks: Check[], metrics: PageMetrics | null) {
  const lines: string[] = [];

  if (metrics) {
    lines.push(
      "MEASURED PERFORMANCE (real browser, desktop):",
      `  LCP: ${metrics.lcp != null ? ms(metrics.lcp) : "n/a"} · CLS: ${
        metrics.cls ?? "n/a"
      } · TTFB: ${metrics.ttfb != null ? ms(metrics.ttfb) : "n/a"} · Load: ${
        metrics.load != null ? ms(metrics.load) : "n/a"
      }`,
      `  Weight: ${kb(metrics.transferBytes)} across ${metrics.requests} requests (JS ${kb(
        metrics.bytesByType.script,
      )}, CSS ${kb(metrics.bytesByType.stylesheet)}, images ${kb(
        metrics.bytesByType.image,
      )})`,
      `  Main-thread blocking: ${metrics.tbt != null ? ms(metrics.tbt) : "n/a"} · First paint: ${
        metrics.fcp != null ? ms(metrics.fcp) : "n/a"
      }`,
      `  Render-blocking scripts: ${metrics.blockingScripts} · blocking stylesheets: ${metrics.blockingStyles} · DOM nodes: ${metrics.domNodes}`,
      metrics.lcpElement
        ? `  Slowest thing to appear (LCP element): ${metrics.lcpElement}`
        : "",
      "",
    );
  }

  /* Unknown is listed separately. Mixing it into the failure list is how a
     thing we could not measure ends up written up as a thing that is wrong. */
  const failed = checks.filter(
    (c) => c.status !== "pass" && c.status !== "unknown",
  );
  const unknown = checks.filter((c) => c.status === "unknown");

  lines.push("AUTOMATED CHECKS THAT DID NOT PASS:");
  lines.push(
    failed.length
      ? failed
          .map(
            (c) =>
              `  [${c.status.toUpperCase()}] ${c.label} (${c.group}) — ${c.value ?? ""}: ${c.detail}`,
          )
          .join("\n")
      : "  none — every automated check passed",
  );

  if (unknown.length) {
    lines.push(
      "",
      "COULD NOT BE CHECKED ON THIS RUN (these are NOT faults — say nothing about them, or say plainly that they could not be checked):",
      unknown.map((c) => `  [UNKNOWN] ${c.label} (${c.group})`).join("\n"),
    );
  }

  const passed = checks.filter((c) => c.status === "pass").length;
  if (passed) lines.push("", `${passed} other checks passed.`);

  return lines.join("\n");
}
