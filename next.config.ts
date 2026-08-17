import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  /* Playwright resolves its driver and browsers from disk at runtime.
     Bundling it breaks that, and the failure only shows up as a missing
     screenshot, so keep it external. */
  serverExternalPackages: ["playwright-core"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
