import type { PageBlock, PageEvidence } from "./types";
import { capturePage, type OnProgress } from "./capture";
import { findOpportunities, formatChecks, healthScores, runChecks } from "./audit";
import { analyzeSeo } from "./seo";
import { detectSiteType } from "./site-type";

const UA =
  "Mozilla/5.0 (compatible; PageWisrBot/1.0; +https://pagewisr.com/bot)";

const strip = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ");

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–");

const tidy = (s: string) => decode(s).replace(/\s+/g, " ").trim();

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i"));
  return m ? decode(m[1]) : "";
};

const metaContent = (html: string, key: string, kind: "name" | "property") => {
  const re = new RegExp(
    `<meta[^>]*${kind}\\s*=\\s*["']${key}["'][^>]*>`,
    "i",
  );
  const tag = html.match(re)?.[0];
  return tag ? tidy(attr(tag, "content")) : "";
};

/**
 * Pulls the observable facts off a page. Deliberately conservative:
 * the evaluator can only judge what is extracted here.
 */
async function fetchOnce(url: string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    return await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,*/*" },
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function extractEvidence(
  rawUrl: string,
  /** Rendered HTML to parse instead of fetching, when the fetch already failed. */
  prefetched?: { html: string; finalUrl: string },
): Promise<PageEvidence> {
  const url = normalizeUrl(rawUrl);

  let html: string;
  let status = 200;
  let responseUrl = prefetched?.finalUrl ?? url;
  let responseHeaders: Record<string, string> = {};

  if (prefetched) {
    html = prefetched.html;
  } else {
    /* One retry: a single dropped connection should not lose the whole run. */
    let res: Response;
    try {
      res = await fetchOnce(url);
    } catch {
      await new Promise((r) => setTimeout(r, 800));
      res = await fetchOnce(url);
    }
    html = await res.text();
    status = res.status;
    responseUrl = res.url || url;
    responseHeaders = Object.fromEntries(res.headers.entries());
  }

  /* ---- head ---- */
  const title = tidy(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const metaDescription = metaContent(html, "description", "name");
  const robotsMeta = metaContent(html, "robots", "name");
  const viewportMeta = metaContent(html, "viewport", "name");
  const canonical = (() => {
    const tag = html.match(/<link[^>]*rel\s*=\s*["']canonical["'][^>]*>/i)?.[0];
    return tag ? attr(tag, "href") : "";
  })();
  const lang = tidy(html.match(/<html[^>]*lang\s*=\s*["']([^"']*)["']/i)?.[1] ?? "");

  const openGraph: Record<string, string> = {};
  for (const tag of html.match(/<meta[^>]*property\s*=\s*["']og:[^"']*["'][^>]*>/gi) ?? []) {
    const key = attr(tag, "property").replace("og:", "");
    const content = tidy(attr(tag, "content"));
    if (key && content) openGraph[key] = content;
  }

  /* ---- structure ---- */
  const headings: { level: number; text: string }[] = [];
  for (const m of html.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const text = tidy(strip(m[2]));
    if (text) headings.push({ level: Number(m[1]), text });
  }

  const links: { text: string; href: string }[] = [];
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const text = tidy(strip(m[2]));
    const href = attr(`<a ${m[1]}>`, "href");
    if (text) links.push({ text, href });
  }

  const ctas = new Set<string>();
  for (const m of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)) {
    const text = tidy(strip(m[1]));
    if (text) ctas.add(text);
  }
  for (const m of html.matchAll(
    /<a\b[^>]*class\s*=\s*["'][^"']*(btn|button|cta)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    const text = tidy(strip(m[2]));
    if (text) ctas.add(text);
  }
  for (const m of html.matchAll(
    /<input\b[^>]*type\s*=\s*["'](submit|button)["'][^>]*>/gi,
  )) {
    const value = attr(m[0], "value");
    if (value) ctas.add(tidy(value));
  }

  const images: { alt: string; src: string }[] = [];
  let imagesMissingAlt = 0;
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const alt = attr(m[0], "alt");
    const src = attr(m[0], "src") || attr(m[0], "data-src");
    /* alt="" is the correct, intentional markup for a decorative image: it
       tells a screen reader to skip it. Only a missing alt attribute is a
       fault. Counting alt="" as missing meant the check punished the exact
       thing its own fix text tells you to do. */
    const hasAltAttribute = /\balt\s*=/i.test(m[0]);
    if (!hasAltAttribute) imagesMissingAlt += 1;
    images.push({ alt, src });
  }

  const scripts = [
    ...new Set(
      Array.from(html.matchAll(/<script\b[^>]*src\s*=\s*["']([^"']+)["']/gi))
        .map((m) => m[1])
        .filter(Boolean),
    ),
  ];

  const structuredDataTypes = [
    ...new Set(
      Array.from(
        html.matchAll(
          /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
        ),
      )
        .flatMap((m) => Array.from(m[1].matchAll(/"@type"\s*:\s*"([^"]+)"/g)))
        .map((m) => m[1]),
    ),
  ];

  const hreflang: { lang: string; href: string }[] = [];
  for (const tag of html.match(/<link[^>]*rel\s*=\s*["']alternate["'][^>]*>/gi) ?? []) {
    const lang = attr(tag, "hreflang");
    const href = attr(tag, "href");
    if (lang && href) hreflang.push({ lang, href });
  }

  const twitterCard: Record<string, string> = {};
  for (const tag of html.match(/<meta[^>]*name\s*=\s*["']twitter:[^"']*["'][^>]*>/gi) ?? []) {
    const key = attr(tag, "name").replace("twitter:", "");
    const content = tidy(attr(tag, "content"));
    if (key && content) twitterCard[key] = content;
  }

  const faviconHref = (() => {
    const tag = html.match(
      /<link[^>]*rel\s*=\s*["'][^"']*icon[^"']*["'][^>]*>/i,
    )?.[0];
    return tag ? attr(tag, "href") : "";
  })();

  const text = tidy(strip(html));
  const blocks = collectBlocks(html);

  return {
    blocks,
    screenshot: null,
    page: null,
    metrics: null,
    network: null,
    mobile: null,
    sections: [],
    linkAudit: null,
    checks: [],
    opportunities: [],
    health: null,
    seo: null,
    siteType: null,
    captureError: null,
    hreflang,
    twitterCard,
    faviconHref,
    headResponse: { status, headers: responseHeaders },
    url: rawUrl,
    finalUrl: responseUrl,
    status,
    title,
    metaDescription,
    canonical,
    lang,
    openGraph,
    headings: headings.slice(0, 80),
    links: links.slice(0, 120),
    ctas: [...ctas].slice(0, 40),
    images: images.slice(0, 60),
    imageCount: images.length,
    imagesMissingAlt,
    scripts: scripts.slice(0, 40),
    wordCount: text ? text.split(" ").length : 0,
    text: text.slice(0, 24_000),
    robotsMeta,
    viewportMeta,
    hasStructuredData: structuredDataTypes.length > 0,
    structuredDataTypes,
  };
}

/**
 * Walks the markup once and records the addressable elements in document
 * order. The report pins every finding to one of these, so a reader can see
 * *where* on their page the problem sits — not just that it exists.
 */
function collectBlocks(html: string): PageBlock[] {
  const found: { at: number; type: PageBlock["type"]; text: string }[] = [];

  const push = (at: number, type: PageBlock["type"], raw: string) => {
    const text = tidy(strip(raw));
    if (!text) return;
    found.push({ at, type, text: text.slice(0, 220) });
  };

  for (const m of html.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    push(m.index ?? 0, `h${m[1]}` as PageBlock["type"], m[2]);
  }

  for (const m of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = tidy(strip(m[1]));
    if (text.length >= 25) push(m.index ?? 0, "p", m[1]);
  }

  for (const m of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)) {
    push(m.index ?? 0, "cta", m[1]);
  }

  for (const m of html.matchAll(
    /<a\b[^>]*class\s*=\s*["'][^"']*(?:btn|button|cta)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    push(m.index ?? 0, "cta", m[1]);
  }

  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const alt = attr(m[0], "alt");
    const src = attr(m[0], "src") || attr(m[0], "data-src");
    const name = alt.trim() || src.split("/").pop()?.split("?")[0] || "image";
    found.push({
      at: m.index ?? 0,
      type: "img",
      text: (alt.trim() ? alt : `${name} (no alt text)`).slice(0, 160),
    });
  }

  const seen = new Set<string>();

  return found
    .sort((a, b) => a.at - b.at)
    .filter((b) => {
      const key = `${b.type}:${b.text.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 70)
    .map((b, i) => ({ id: i + 1, type: b.type, text: b.text }));
}

export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const url = new URL(withProtocol);

  if (!/^https?:$/.test(url.protocol)) {
    throw new Error("Only http and https URLs can be analyzed.");
  }

  const host = url.hostname.toLowerCase();
  const blocked =
    host === "localhost" ||
    host.endsWith(".local") ||
    /^(127\.|10\.|192\.168\.|169\.254\.)/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "0.0.0.0" ||
    host === "[::1]";

  if (blocked) {
    throw new Error("Private and local addresses cannot be analyzed.");
  }

  return url.toString();
}

/**
 * Full evidence gathering: the raw HTML pass plus a rendered pass in a real
 * browser. The rendered pass wins for block data because it knows what is
 * actually visible and where it sits on screen.
 */
export async function gatherEvidence(
  rawUrl: string,
  onProgress?: OnProgress,
): Promise<PageEvidence> {
  const url = normalizeUrl(rawUrl);

  /* Both passes run together, and neither is allowed to sink the other: a
     blocked plain fetch still leaves us the fully rendered page, and a failed
     browser render still leaves us the raw HTML. */
  const [extracted, captured] = await Promise.allSettled([
    extractEvidence(url),
    capturePage(url, onProgress),
  ]);

  const capture =
    captured.status === "fulfilled"
      ? captured.value
      : {
          screenshot: null,
          html: null,
          page: null,
          blocks: [],
          sections: [],
          linkAudit: null,
          metrics: null,
          network: null,
          mobile: null,
          finalUrl: null,
          error:
            captured.reason instanceof Error
              ? captured.reason.message
              : "Browser render failed.",
        };

  let evidence: PageEvidence;
  if (extracted.status === "fulfilled") {
    evidence = extracted.value;

    /**
     * A resolved fetch is not the same as a useful one. A client-rendered app
     * returns an empty shell, and a WAF returns a challenge page — both with
     * a 200. Trusting either meant title, H1, meta, alt text, word count,
     * viewport and internal links were all read from a page the visitor never
     * sees, so a perfectly good site failed every content check at once.
     *
     * When the browser got a materially richer page, that is the real one.
     */
    if (capture.html) {
      const rendered = await extractEvidence(url, {
        html: capture.html,
        finalUrl: capture.finalUrl ?? url,
      }).catch(() => null);

      const h1sIn = (v: PageEvidence) =>
        v.headings.filter((h) => h.level === 1).length;

      const thin = evidence.wordCount < 50 || h1sIn(evidence) === 0;
      const betterRendered =
        rendered != null &&
        (rendered.wordCount > evidence.wordCount * 1.5 ||
          (h1sIn(rendered) > 0 && h1sIn(evidence) === 0));

      if (thin && betterRendered) evidence = rendered;
    }
  } else if (capture.html) {
    /* The fetch failed but the browser got there. Read the rendered HTML. */
    evidence = await extractEvidence(url, {
      html: capture.html,
      finalUrl: capture.finalUrl ?? url,
    });
  } else {
    throw extracted.reason instanceof Error
      ? extracted.reason
      : new Error("Could not reach the page.");
  }

  const merged: PageEvidence = {
    ...evidence,
    blocks: capture.blocks.length ? capture.blocks : evidence.blocks,
    screenshot: capture.screenshot,
    page: capture.page,
    metrics: capture.metrics,
    network: capture.network,
    mobile: capture.mobile,
    sections: capture.sections,
    linkAudit: capture.linkAudit,
    captureError: capture.error,
    finalUrl: capture.finalUrl || evidence.finalUrl,
  };

  /* The search analysis needs the finished evidence, and the checks need the
     search analysis, so it goes in between. */
  onProgress?.({ kind: "stage", stage: "Reading robots.txt and your sitemap" });
  merged.siteType = detectSiteType(merged);
  merged.seo = await analyzeSeo(merged, capture.html).catch(() => null);

  onProgress?.({ kind: "stage", stage: "Running the checks" });
  merged.checks = await runChecks(merged, merged.metrics);
  merged.opportunities = findOpportunities(merged);
  merged.health = healthScores(merged.checks);
  return merged;
}

/** Compact, token-efficient evidence dossier handed to the model. */
export function formatEvidence(e: PageEvidence): string {
  const lines: string[] = [];

  /**
   * Say up front what could not be measured. Without this the model receives
   * a wall of "MISSING" and "none found" with no way to tell an absent thing
   * from an unmeasured one, and reports the difference as fault.
   */
  const gaps: string[] = [];
  if (e.captureError) gaps.push(`the browser render failed (${e.captureError})`);
  if (!e.screenshot) gaps.push("no screenshot was taken");
  if (!e.metrics) gaps.push("no performance timings were collected");
  if (!e.mobile) gaps.push("the phone render did not complete");
  if (!e.linkAudit) gaps.push("links were not followed");

  if (gaps.length) {
    lines.push(
      "=== WHAT COULD NOT BE MEASURED ===",
      `On this run, ${gaps.join(", ")}.`,
      "Anything that depends on the above is UNKNOWN, not absent and not broken. Do not report a fault, a missing element or a score based on something in this list. Say plainly that it could not be checked on this run.",
      "",
    );
  }

  if (e.network?.openedPopup) {
    lines.push(
      "=== A POPUP OPENED DURING CAPTURE ===",
      "The page opened a popup window while loading, which almost always means a sign-in or checkout provider. That is the flow working. Do not report it as an error, a blocker or a broken window.",
      "",
    );
  }

  if (e.siteType) {
    lines.push(
      "=== WHAT KIND OF SITE THIS IS (detected from evidence) ===",
      `Type: ${e.siteType.label} (${e.siteType.confidence})`,
      e.siteType.signals.length
        ? `Why: ${e.siteType.signals.join("; ")}`
        : "Why: no strong signals, treated as a landing page",
      `WHAT GOOD LOOKS LIKE FOR THIS KIND OF SITE: ${e.siteType.standard}`,
      "Judge the page against that standard. Do not mark it down for missing things this kind of site does not need.",
      "",
    );
  }

  lines.push(`URL: ${e.finalUrl}`);
  lines.push(`HTTP status: ${e.status}`);
  lines.push(`Language: ${e.lang || "not declared"}`);
  lines.push(`Title: ${e.title || "MISSING"}`);
  lines.push(`Meta description: ${e.metaDescription || "MISSING"}`);
  lines.push(`Canonical: ${e.canonical || "MISSING"}`);
  lines.push(`Robots meta: ${e.robotsMeta || "not set"}`);
  lines.push(`Viewport meta: ${e.viewportMeta || "MISSING"}`);
  lines.push(
    `Open Graph: ${
      Object.keys(e.openGraph).length
        ? Object.entries(e.openGraph)
            .map(([k, v]) => `${k}="${v}"`)
            .join(", ")
        : "MISSING"
    }`,
  );
  lines.push(
    `Structured data: ${
      e.hasStructuredData ? e.structuredDataTypes.join(", ") : "none detected"
    }`,
  );
  lines.push(
    `Images: ${e.imageCount} total, ${e.imagesMissingAlt} without alt text`,
  );
  lines.push(`Word count: ${e.wordCount}`);

  if (e.page) {
    lines.push(
      `Rendered page: ${e.page.width}x${e.page.height} CSS pixels (desktop)`,
    );
  }
  if (e.mobile?.page) {
    lines.push(`Rendered on a phone: 390x${e.mobile.page.height} CSS pixels`);
  }

  lines.push(
    "",
    e.screenshot
      ? "PAGE BLOCKS — what a visitor actually sees, top to bottom, as rendered in a real browser. Reference these ids in `anchorBlock`:"
      : "PAGE BLOCKS (document order — reference these ids in `anchorBlock`):",
  );
  lines.push(
    e.blocks.length
      ? e.blocks
          .map(
            (b) =>
              `  [${b.id}] ${b.type.toUpperCase()}: ${b.text}${
                b.broken ? "  <-- this image slot is empty, it failed to load" : ""
              }`,
          )
          .join("\n")
      : "  none extracted",
  );

  if (e.sections.length) {
    lines.push(
      "",
      "PAGE SECTIONS (the bands a visitor scrolls through, in order — reference these ids in `sectionId`):",
    );
    for (const s of e.sections) {
      lines.push(
        `  [${s.id}] ${s.kind.toUpperCase()} "${s.label}" — ${s.wordCount} words, ${s.images} image${
          s.images === 1 ? "" : "s"
        }${
          s.media
            ? `, ${s.media} media element${s.media === 1 ? "" : "s"} (${s.mediaNotes.join("; ")})`
            : ""
        }${s.ctas.length ? `, buttons: ${s.ctas.map((c) => `"${c}"`).join(", ")}` : ", no buttons"}`,
      );
    }
    lines.push(
      "  Every one of these sections must appear in userJourney. Do not skip any.",
    );
    lines.push(
      "  A section is only empty if it has no words, no images, no media and no buttons. A section holding a video player, an embed or a map is NOT empty and must never be described as blank or told to be deleted.",
    );
  }

  if (e.linkAudit) {
    const l = e.linkAudit;
    lines.push("", "LINKS ON THE PAGE:");
    lines.push(
      `  ${l.total} links total — ${l.internal} to this site, ${l.external} to other sites`,
    );
    lines.push(
      `  Navigation: ${l.navLinks.length ? l.navLinks.map((t) => `"${t}"`).join(", ") : "none found"}`,
    );
    lines.push(
      `  Footer: ${l.footerLinks.length ? l.footerLinks.map((t) => `"${t}"`).join(", ") : "none found"}`,
    );
    if (l.menuLinks.length) {
      lines.push(
        `  Inside a menu that opens on hover or tap (THESE EXIST AND WORK — the navigation is not missing or broken, it is collapsed until the visitor opens it): ${l.menuLinks
          .map((t) => `"${t}"`)
          .join(", ")}`,
      );
    }
    if (l.broken.length) {
      lines.push(
        `  BROKEN (opened in a browser and confirmed to show a "not found" page): ${l.broken
          .map((b) => `"${b.text}" -> ${b.href} (${b.status})`)
          .join("; ")}`,
      );
    }
    if (l.gated.length) {
      lines.push(
        `  BEHIND SIGN-IN (these WORK — a signed-out visitor is shown a sign-in screen, so do NOT call them broken or 404): ${l.gated
          .map((g) => `"${g.text}" -> ${g.href}`)
          .join("; ")}`,
      );
    }
    lines.push(
      "  Any link not listed above as BROKEN is working. Never describe a link as dead, broken or a 404 unless it is in that list.",
    );
    if (l.deadEnds) lines.push(`  Links that go nowhere (href="#"): ${l.deadEnds}`);
    if (l.emptyText) lines.push(`  Links with no text at all: ${l.emptyText}`);
    if (l.missingPages.length) {
      lines.push(
        `  NOT LINKED ANYWHERE ON THIS PAGE: ${l.missingPages.join(", ")}`,
      );
    }
  }

  lines.push("", "HEADINGS (in document order):");
  lines.push(
    e.headings.length
      ? e.headings.map((h) => `  H${h.level}: ${h.text}`).join("\n")
      : "  none found",
  );

  lines.push("", "BUTTONS / CTA ELEMENTS:");
  lines.push(e.ctas.length ? e.ctas.map((c) => `  - ${c}`).join("\n") : "  none found");

  lines.push("", "NAVIGATION AND LINK LABELS:");
  lines.push(
    e.links.length
      ? [...new Set(e.links.map((l) => l.text))].slice(0, 30).map((t) => `  - ${t}`).join("\n")
      : "  none found",
  );

  lines.push("", "IMAGE ALT TEXT (sample):");
  lines.push(
    e.images.length
      ? e.images
          .slice(0, 20)
          .map((i) => `  - ${i.alt || "(empty alt)"}`)
          .join("\n")
      : "  none found",
  );

  lines.push("", "THIRD-PARTY SCRIPTS (sample):");
  lines.push(
    e.scripts.length ? e.scripts.slice(0, 15).map((s) => `  - ${s}`).join("\n") : "  none found",
  );

  if (e.seo) {
    const s = e.seo;
    lines.push("", "HOW THIS PAGE LOOKS IN GOOGLE:");
    lines.push(`  Title shown: "${s.serp.titleShown}"${s.serp.titleTruncated ? "  <-- cut off" : ""}`);
    lines.push(
      `  Description shown: "${s.serp.descriptionShown}"${s.serp.descriptionTruncated ? "  <-- cut off" : ""}`,
    );
    lines.push(`  URL shown: ${s.serp.displayUrl}`);

    lines.push("", "CRAWLING AND INDEXING (measured, treat as fact):");
    lines.push(
      `  Google allowed to crawl this URL: ${s.indexing.robotsTxt.allowed ? "yes" : `NO — blocked by ${s.indexing.robotsTxt.decidedBy}`}`,
    );
    lines.push(`  Indexable overall: ${s.indexing.indexable ? "yes" : "NO"}`);
    lines.push(
      `  Sitemap: ${
        s.indexing.sitemap.found
          ? `${s.indexing.sitemap.urlCount} URLs, this page ${s.indexing.sitemap.containsThisPage ? "is listed" : "is NOT listed"}`
          : "none found"
      }`,
    );
    lines.push(
      `  Canonical: ${
        s.indexing.canonical.value
          ? s.indexing.canonical.selfReferencing
            ? "points at this page (correct)"
            : `points at ${s.indexing.canonical.pointsTo} (WRONG)`
          : "not set"
      }`,
    );
    if (s.indexing.xRobotsTag) {
      lines.push(`  X-Robots-Tag header: ${s.indexing.xRobotsTag}`);
    }
    if (s.indexing.hostVariant?.duplicate) {
      lines.push(`  Duplicate address that also loads: ${s.indexing.hostVariant.url}`);
    }
    if (s.indexing.httpsRedirect === false) {
      lines.push("  The http:// version does NOT redirect to https://");
    }

    lines.push("", "WHAT THE PAGE IS ABOUT (word use, measured):");
    lines.push(
      s.keywords.length
        ? s.keywords
            .slice(0, 12)
            .map(
              (k) =>
                `  "${k.term}" x${k.count} (${k.density}%) — placement ${k.strength}/100${
                  k.inTitle ? ", in title" : ", NOT in title"
                }${k.inH1 ? ", in H1" : ""}${k.inHeadings ? ", in headings" : ""}`,
            )
            .join("\n")
        : "  not enough text to tell",
    );
    if (s.phrases.length) {
      lines.push(
        `  Repeated phrases: ${s.phrases.slice(0, 8).map((p) => `"${p.term}" x${p.count}`).join(", ")}`,
      );
    }
    lines.push(
      `  Title and H1 are about the same thing: ${s.topicMatch.titleMatchesH1 ? "yes" : "NO"}`,
    );
    if (s.topicMatch.missingFromBody.length) {
      lines.push(
        `  Words in the title that never appear in the body: ${s.topicMatch.missingFromBody.join(", ")}`,
      );
    }
    if (s.topicMatch.strongInBodyMissingFromTitle.length) {
      lines.push(
        `  Words used often in the body but missing from the title: ${s.topicMatch.strongInBodyMissingFromTitle.join(", ")}`,
      );
    }

    lines.push(
      "",
      `READING EASE: ${s.readability.score}/100 (${s.readability.grade}). Average sentence ${s.readability.avgSentenceLength} words, ${s.readability.longSentences} sentences over 25 words. Text is ${s.contentStats.textToHtml}% of the HTML, ${s.contentStats.uniqueWords} unique words.`,
    );

    const outlineIssues = s.outline.filter((h) => h.issue);
    if (outlineIssues.length) {
      lines.push(
        "",
        `HEADING PROBLEMS: ${outlineIssues.map((h) => `H${h.level} "${h.text.slice(0, 40)}" — ${h.issue}`).join("; ")}`,
      );
    }
  }

  lines.push("", formatChecks(e.checks, e.metrics));

  if (e.mobile) {
    lines.push("", "MEASURED ON A PHONE (390px wide):");
    lines.push(
      `  Sideways scrolling: ${
        e.mobile.horizontalOverflow > 0
          ? `${e.mobile.horizontalOverflow}px of content spills off the screen`
          : "none"
      }`,
    );
    lines.push(
      `  Tap targets under 24px: ${e.mobile.smallTapTargets.length}${
        e.mobile.smallTapTargets.length
          ? ` (${e.mobile.smallTapTargets
              .slice(0, 5)
              .map((t) => `"${t.text}" ${t.size}`)
              .join(", ")})`
          : ""
      }`,
    );
    lines.push(`  Text under 12px: ${e.mobile.smallText} elements`);
  }

  if (e.opportunities.length) {
    lines.push("", "MEASURED SAVINGS AVAILABLE (do not invent numbers):");
    for (const o of e.opportunities) {
      const savings = [
        o.savingsBytes ? `${Math.round(o.savingsBytes / 1024)} KB` : null,
        o.savingsMs ? `${Math.round(o.savingsMs)} ms` : null,
      ]
        .filter(Boolean)
        .join(" / ");
      lines.push(`  - ${o.title}${savings ? ` — saves ${savings}` : ""}: ${o.detail}`);
    }
  }

  /* The blocks, headings and sections above already carry the page's wording.
     A second full copy of the text only burns quota. */
  lines.push("", "VISIBLE PAGE TEXT (opening section):");
  lines.push(e.text ? e.text.slice(0, 4000) : "  no text extracted");

  return lines.join("\n");
}
