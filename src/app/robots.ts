import type { MetadataRoute } from "next";
import { SITE_URL, absolute } from "@/lib/seo";

/**
 * Served at /robots.txt.
 *
 * The distinction that matters here, and that most robots.txt files get
 * wrong: **disallow is not noindex**. A blocked URL can still be listed in
 * search results from links alone, and blocking it guarantees the crawler
 * never reads the `noindex` that would have removed it. So the two are used
 * for different jobs.
 *
 *   Disallowed  — private or worthless to crawl, and we do not care whether a
 *                 bare URL ever surfaces: the API, the dashboard, the admin
 *                 page, the embeddable badge.
 *   Crawlable, but `noindex` in the page metadata — pages we actively want
 *                 kept out of the index: /analyze, /signin, /r/*. The crawler
 *                 has to be allowed in to be told to leave.
 */
export default function robots(): MetadataRoute.Robots {
  const disallow = [
    "/api/",
    "/dashboard",
    "/admin",
    /* The badge is an iframe of a page that already exists elsewhere. */
    "/embed/",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow,
      },
      /* Named explicitly rather than left to the wildcard. The point of this
         product is to be understood and quoted by assistants, so the answer to
         "may I read this" should not depend on a bot correctly interpreting a
         `*` group. The same paths stay shut. */
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "ClaudeBot",
          "Claude-User",
          "Claude-SearchBot",
          "PerplexityBot",
          "Perplexity-User",
          "Google-Extended",
          "Applebot-Extended",
          "cohere-ai",
        ],
        allow: "/",
        disallow,
      },
    ],
    sitemap: absolute("/sitemap.xml"),
    host: SITE_URL,
  };
}
