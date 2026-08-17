import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  /* Playwright resolves its driver and browsers from disk at runtime.
     Bundling it breaks that, and the failure only shows up as a missing
     screenshot, so keep it external. */
  serverExternalPackages: ["playwright-core"],

  /* Nothing reads it and it is one more header on every response. */
  poweredByHeader: false,

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
    /* Optimised images are content-hashed by URL, so a long browser TTL costs
       nothing and saves a round trip on every repeat view. */
    minimumCacheTTL: 31536000,
  },

  experimental: {
    /* framer-motion re-exports its whole surface from one barrel file, so a
       page that imports `motion` pulls the layout engine, the drag handlers
       and the scroll observers with it. This rewrites each import to the file
       it actually came from. lucide-react is on Next's default list already. */
    optimizePackageImports: ["framer-motion"],

    /* One Tailwind stylesheet, and it is render-blocking: the browser cannot
       paint until it arrives. Inlining it into the <head> removes that round
       trip entirely on a first visit.

       The trade-off is real — a returning visitor would otherwise have had
       that file in cache, and now carries it in every HTML response instead.
       For a site whose traffic is mostly first-time visitors arriving from a
       link, the first paint is worth more than the repeat one. */
    inlineCss: true,

    /* How long a prefetched route stays reusable in the client cache. The
       default for dynamic routes is 0, which means going back to a page you
       were on two seconds ago refetches the whole thing.

       Every page here is dynamic — the nav reads the session — so this is the
       difference between instant back-navigation and a spinner. 30s is short
       enough that a dashboard cannot show yesterday's data, and the data
       inside it is fetched client-side on mount anyway. */
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
};

export default nextConfig;
