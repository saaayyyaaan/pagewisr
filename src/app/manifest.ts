import type { MetadataRoute } from "next";
import { tagline } from "@/lib/data";
import { SITE_DESCRIPTION } from "@/lib/seo";

/**
 * Served at /manifest.webmanifest.
 *
 * Not an SEO signal in itself — Google does not rank on it. It is what makes
 * "Add to Home Screen" produce a real icon and name instead of a screenshot
 * and a URL, and Lighthouse checks for it, which is the practical reason it
 * is here.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `PageWisr — ${tagline}`,
    short_name: "PageWisr",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#080808",
    theme_color: "#080808",
    categories: ["business", "productivity", "utilities"],
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
