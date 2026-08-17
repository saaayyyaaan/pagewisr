import { ImageResponse } from "next/og";
import { tagline } from "@/lib/data";

export const runtime = "nodejs";
export const alt = "PageWisr — know what your website is costing you.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The card every link to the site unfurls into, on X, LinkedIn, Slack,
 * WhatsApp and iMessage.
 *
 * Without one of these the platforms fall back to whatever image they can
 * scrape, which for this site is a favicon on a white sheet — the single
 * cheapest thing to fix about how a link looks. Reports draw their own card
 * with the score on it (see r/[id]/opengraph-image.tsx); this is the default
 * for everything else.
 *
 * Drawn rather than exported as a PNG so it cannot drift from the tagline the
 * page actually shows.
 */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#08090b",
          padding: 76,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 5,
              background: "#ff5a25",
            }}
          />
          <div
            style={{
              fontSize: 24,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.45)",
            }}
          >
            PageWisr
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 82,
              lineHeight: 1.08,
              letterSpacing: -2.5,
              color: "#ffffff",
              maxWidth: 900,
            }}
          >
            {tagline}
          </div>
          <div
            style={{
              marginTop: 30,
              fontSize: 29,
              lineHeight: 1.4,
              color: "rgba(255,255,255,0.5)",
              maxWidth: 820,
            }}
          >
            An honest, evidence-based review of your page — design, UX, copy,
            SEO, trust and conversion — with the fixes already written.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 22,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.35)",
          }}
        >
          pagewisr.com
        </div>
      </div>
    ),
    size,
  );
}
