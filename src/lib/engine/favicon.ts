import "server-only";

/**
 * Finding a site's favicon, before anything else runs.
 *
 * The community list is a wall of small marks: a row without one reads as
 * broken, so this never gives up empty. It tries what the page declares, then
 * the conventional path, and finally a service that always answers — in that
 * order, because a site's own icon is the honest one and the fallback is only
 * there so the list never has a hole in it.
 */

const TIMEOUT_MS = 6000;

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/125.0 Safari/537.36 PageWisr/1.0";

/** Never let a slow host hold up a scan. */
async function get(url: string, method: "GET" | "HEAD" = "GET") {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      method,
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": UA, accept: "*/*" },
      cache: "no-store",
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Google's icon service. Always answers, even for a site that has none. */
export const fallbackFavicon = (host: string) =>
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;

/** Every `<link rel="…icon…">` in the head, in document order. */
function iconHrefs(html: string): string[] {
  const out: string[] = [];
  for (const tag of html.match(/<link[^>]+>/gi) ?? []) {
    if (!/rel\s*=\s*["'][^"']*icon[^"']*["']/i.test(tag)) continue;
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
    if (href) out.push(href.trim());
  }
  /* An apple-touch-icon is usually the largest and cleanest of them. */
  return out.sort((a, b) => Number(b.includes("apple")) - Number(a.includes("apple")));
}

/** True when the URL answers with something that is actually an image. */
async function usable(url: string): Promise<boolean> {
  const res = (await get(url, "HEAD")) ?? (await get(url));
  if (!res?.ok) return false;

  const type = res.headers.get("content-type") ?? "";
  /* Plenty of servers mislabel .ico, so an empty type is not a rejection —
     an HTML error page dressed as an icon is. */
  return !type.startsWith("text/") && !type.includes("json");
}

/**
 * The favicon for a page, resolved before the analysis starts.
 *
 * Returns an absolute URL that can be dropped straight into an `<img src>`.
 */
export async function resolveFavicon(pageUrl: string): Promise<string> {
  let base: URL;
  try {
    base = new URL(pageUrl);
  } catch {
    return fallbackFavicon(pageUrl);
  }

  const host = base.hostname;

  /* 1. What the page declares. */
  const res = await get(base.href);
  if (res?.ok) {
    const html = (await res.text().catch(() => "")).slice(0, 200_000);
    for (const href of iconHrefs(html).slice(0, 4)) {
      if (href.startsWith("data:")) return href;
      try {
        const absolute = new URL(href, res.url || base.href).href;
        if (await usable(absolute)) return absolute;
      } catch {
        /* a malformed href is not worth a failed scan */
      }
    }
  }

  /* 2. The conventional path, which most sites still serve. */
  const conventional = new URL("/favicon.ico", base.origin).href;
  if (await usable(conventional)) return conventional;

  /* 3. Something is always better than a blank square. */
  return fallbackFavicon(host);
}
