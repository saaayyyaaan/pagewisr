import { ImageResponse } from "next/og";
import { getSharedScan } from "@/lib/db/scans";

export const runtime = "nodejs";
export const alt = "PageWisr report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The card X, LinkedIn, Slack and the rest unfurl when the link is pasted.
 *
 * Drawn rather than screenshotted: the score is the thing worth showing at
 * thumbnail size, and a shrunk-down page capture reads as a grey smear.
 */

/* Satori rasterises PNG and JPEG. A .svg or .ico favicon would fail the whole
   image, so anything else is simply left out — the card works without it. */
const drawable = (url: string | null | undefined) =>
  Boolean(url && /^https?:\/\//.test(url) && !/\.(svg|ico)(\?|$)/i.test(url));

const toneOf = (score: number) =>
  score >= 75 ? "#ffffff" : score >= 55 ? "#8fb6ff" : "#ff5a25";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scan = await getSharedScan(id).catch(() => null);

  const host = scan?.host ?? "pagewisr.com";
  const score = scan?.overallScore ?? 0;
  const category = scan?.category ?? "Website review";
  const line =
    scan?.summary || "An honest, evidence-based review of a live web page.";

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
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        {/* the mark, and what this is */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              background: "#ff5a25",
            }}
          />
          <div
            style={{
              fontSize: 22,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: "rgba(255,255,255,0.45)",
            }}
          >
            PageWisr report
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              {drawable(scan?.favicon) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={scan!.favicon as string}
                  alt=""
                  width={56}
                  height={56}
                  style={{ borderRadius: 12 }}
                />
              )}
              <div style={{ fontSize: 56, color: "#ffffff", letterSpacing: -1 }}>
                {host}
              </div>
            </div>

            <div
              style={{
                marginTop: 22,
                fontSize: 26,
                lineHeight: 1.4,
                color: "rgba(255,255,255,0.55)",
                /* Two lines at most: the rest is unreadable at thumbnail size. */
                maxWidth: 660,
              }}
            >
              {String(line).slice(0, 150)}
            </div>

            <div
              style={{
                marginTop: 26,
                fontSize: 20,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.35)",
              }}
            >
              {category}
            </div>
          </div>

          {/* the number, which is the whole point of the card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
            }}
          >
            <div
              style={{
                fontSize: 190,
                lineHeight: 1,
                color: toneOf(score),
                letterSpacing: -6,
              }}
            >
              {score}
            </div>
            <div
              style={{
                fontSize: 24,
                letterSpacing: 3,
                color: "rgba(255,255,255,0.35)",
              }}
            >
              / 100
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
