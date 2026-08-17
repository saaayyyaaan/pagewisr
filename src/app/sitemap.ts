import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { listEntries } from "@/lib/db/community";

/**
 * Served at /sitemap.xml.
 *
 * Two kinds of URL live here. The handful of pages that always exist, and one
 * per listed site — which is the part that actually grows: every public
 * scorecard is a page about a real domain, and there is no other way for a
 * crawler to find them because the ranking is fetched client-side.
 *
 * Only pages that return 200 to a stranger are listed. A sitemap is a set of
 * claims about what is worth indexing, and putting a redirect or a sign-in
 * wall in it spends crawl budget teaching Google to distrust the file.
 */

/* Rebuilt hourly. The listing changes when somebody publishes a scan, which
   is not often enough to justify a database read on every crawler visit. */
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/**
 * `priority` and `changeFrequency` are hints Google has said for years it
 * largely ignores; `lastModified` it does use. They are set anyway because
 * Bing and the AI crawlers still read them and they cost nothing.
 */
const PAGES: { path: string; priority: number; freq: Entry["changeFrequency"] }[] =
  [
    { path: "/", priority: 1, freq: "weekly" },
    { path: "/community", priority: 0.9, freq: "daily" },
    { path: "/about", priority: 0.6, freq: "monthly" },
    { path: "/contact", priority: 0.5, freq: "yearly" },
    { path: "/privacy", priority: 0.3, freq: "yearly" },
    { path: "/terms", priority: 0.3, freq: "yearly" },
    { path: "/refunds", priority: 0.3, freq: "yearly" },
  ];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = PAGES.map((p) => ({
    url: absolute(p.path),
    lastModified: now,
    changeFrequency: p.freq,
    priority: p.priority,
  }));

  /* A database that is briefly unreachable should cost us the listings, not
     the entire sitemap: an empty or 500-ing sitemap.xml is worse than one
     that is temporarily short. */
  let listings: MetadataRoute.Sitemap = [];
  try {
    const entries = await listEntries({ sort: "new", limit: 500 });
    listings = entries.map((e) => ({
      url: absolute(`/s/${e.host}`),
      lastModified: new Date(e.at),
      changeFrequency: "weekly" as const,
      /* A high-scoring site is the page most worth crawling: it is the one
         with the most on it and the one people link to. */
      priority: e.overallScore >= 75 ? 0.8 : 0.6,
    }));
  } catch (error) {
    console.error("[sitemap] community listings unavailable", error);
  }

  return [...staticPages, ...listings];
}
