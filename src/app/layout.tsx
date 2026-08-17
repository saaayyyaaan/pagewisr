import type { Metadata, Viewport } from "next";
import {
  Inter_Tight,
  Geist_Mono,
  Plus_Jakarta_Sans,
  Playfair_Display,
  Space_Grotesk,
  Sora,
} from "next/font/google";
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

/* --------------------------------------------------------------------------
   Typefaces for the mock sites in the before/after demo.

   Four faces because four brands. The whole point of that section is that the
   pages inside the frame belong to somebody else — a dental practice, a pottery
   shop, a newsletter, a running app — and nothing breaks that illusion faster
   than four different companies all set in the same typeface as the page
   around them. All four are variable, so it is one woff2 each.
--------------------------------------------------------------------------- */

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-demo-clinic",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-demo-shop",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-demo-editorial",
  subsets: ["latin"],
  display: "swap",
});

const sora = Sora({
  variable: "--font-demo-app",
  subsets: ["latin"],
  display: "swap",
});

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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${geistMono.variable} ${jakarta.variable} ${playfair.variable} ${spaceGrotesk.variable} ${sora.variable}`}
    >
      <body>
        <div className="page">{children}</div>
      </body>
    </html>
  );
}
