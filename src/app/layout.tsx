import type { Metadata, Viewport } from "next";
import { Inter_Tight, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/components/auth/auth-dialog";
import { WaitlistProvider } from "@/components/waitlist/waitlist";
import { JsonLd } from "@/components/seo/json-ld";
import { waitlistActive } from "@/lib/waitlist/gate";
import { site, tagline } from "@/lib/data";
import {
  KEYWORDS,
  SITE_DESCRIPTION,
  SITE_URL,
  graph,
  organizationLd,
  webSiteLd,
} from "@/lib/seo";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  /* The real italic, not a synthesised slant. The headings set a line in
     italic, and a browser left to fake it just shears the roman — the letters
     keep their upright shapes and the curves go wrong at display size. */
  style: ["normal", "italic"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

/* The typefaces for the mock sites in the before/after demo used to be
   declared here too. They now live in `src/lib/demo-fonts.ts` and are applied
   by the one section that renders them: next/font preloads a face on the
   routes where it is called, and calling it here counted as every route. */

export const metadata: Metadata = {
  /* Every relative URL below — canonicals, OG images, the manifest — is
     resolved against this. Without it Next emits relative OG tags, which the
     platforms that unfurl links cannot follow. */
  metadataBase: new URL(SITE_URL),
  title: {
    default: `PageWisr — ${tagline}`,
    template: "%s — PageWisr",
  },
  description: SITE_DESCRIPTION,
  applicationName: "PageWisr",
  keywords: KEYWORDS,
  authors: [{ name: site.founder.name, url: site.founder.x }],
  creator: site.founder.name,
  publisher: "PageWisr",
  category: "technology",
  openGraph: {
    title: `PageWisr — ${tagline}`,
    description: SITE_DESCRIPTION,
    type: "website",
    siteName: "PageWisr",
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `PageWisr — ${tagline}`,
    description: SITE_DESCRIPTION,
    site: site.xHandle,
    creator: site.founder.handle,
  },
  /**
   * The default for anything that does not override it.
   *
   * `max-image-preview: large` is the one that earns its place: without it
   * Google shows a thumbnail beside a result instead of a full-width image,
   * and it is required for a page to appear in Discover at all. The other two
   * lift arbitrary caps on snippet length and video previews.
   */
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  /* Proof to Google that this domain is ours. Left empty until Search Console
     hands over a string; an empty value emits no tag. */
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : {},
  },
  /* Safari turns anything shaped like a phone number into a blue link, which
     on a page full of scores means "92/100" becomes tappable. */
  formatDetection: { telephone: false, address: false, email: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#080808",
  colorScheme: "light",
};

/**
 * Resolved once, here, for every page.
 *
 * It has to be the root layout: the waitlist changes what a button does on the
 * landing page, in the nav, in the footer and on the pricing section, and a
 * flag read separately in each of those is a flag that will eventually
 * disagree with itself. It costs one cookie read and — at most once every ten
 * seconds across the whole process — one small query.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const waitlist = await waitlistActive();

  return (
    <html
      lang="en"
      /* `html { scroll-behavior: smooth }` in globals.css applies to route
         transitions too, so a link to another page animates the scroll back to
         the top instead of just being at the top. This tells Next the smooth
         scroll is deliberate and to suppress it during navigation. */
      data-scroll-behavior="smooth"
      className={`${interTight.variable} ${geistMono.variable}`}
    >
      <body>
        {/* Who we are and what this site is, once, for every page. Both nodes
            carry a stable @id that the per-page graphs point back at, so a
            crawler reading /about and /s/example.com understands them as two
            pages belonging to one organisation rather than two organisations
            that happen to share a domain. */}
        <JsonLd data={graph(organizationLd(), webSiteLd())} />

        {/* Signing in is a dialog, not a destination, so the thing that opens
            it has to sit above every page rather than inside one. */}
        <AuthProvider>
          {/* Inside AuthProvider so a CTA can fall back to signing in the
              moment the waitlist comes down, without anything remounting. */}
          <WaitlistProvider active={waitlist}>
            <div className="page">{children}</div>
          </WaitlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
