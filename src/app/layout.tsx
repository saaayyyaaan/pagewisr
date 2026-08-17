import type { Metadata, Viewport } from "next";
import { Inter_Tight, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/components/auth/auth-dialog";
import { WaitlistProvider } from "@/components/waitlist/waitlist";
import { waitlistActive } from "@/lib/waitlist/gate";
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
  metadataBase: new URL("https://pagewisr.com"),
  title: {
    default: "PageWisr — Know what your website really needs.",
    template: "%s — PageWisr",
  },
  description:
    "PageWisr analyzes your website, finds what is holding it back, and gives you a clear plan to improve it — without the generic AI fluff.",
  openGraph: {
    title: "PageWisr — Know what your website really needs.",
    description:
      "Honest, evidence-based website evaluation across design, UX, copy, SEO, positioning and conversion.",
    type: "website",
    siteName: "PageWisr",
  },
  twitter: {
    card: "summary_large_image",
    title: "PageWisr",
    description: "Understand. Improve. Compare.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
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
