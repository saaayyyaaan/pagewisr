import { Playfair_Display, Space_Grotesk, Sora } from "next/font/google";

/**
 * Typefaces for the mock sites in the before/after demo.
 *
 * Three faces because three brands. The whole point of that section is that
 * the pages inside the frame belong to somebody else — a pottery shop, a
 * newsletter, a running app — and nothing breaks that illusion faster than
 * three different companies all set in the same typeface as the page around
 * them. All three are variable, so it is one woff2 each.
 *
 * They live here rather than in the root layout on purpose. next/font
 * preloads a face on the routes where it is used, and a face called in the
 * root layout counts as used on every route — so these were being fetched on
 * the privacy policy, the dashboard and the report, for a section that
 * appears on none of them. Worse, the section itself is behind
 * SHOW_BEFORE_AFTER, which is off: the whole site was downloading four fonts
 * for markup nobody could see.
 *
 * Import from the section that renders the demo and nowhere else, and the
 * cost follows the pixels.
 *
 * `preload: false` on all three for the same reason one step further in. The
 * landing page imports the demo section statically — it has to, because a
 * Server Component that dynamically imports a Client Component does not get
 * code-split — so next/font still counts these three as "used on /" even
 * though SHOW_BEFORE_AFTER keeps them off the screen. That emitted a
 * `<link rel="preload">` per face at the top of the landing page's <head>,
 * which is what the console was complaining about: "the resource was
 * preloaded but not used within a few seconds from the window's load event".
 * Those preloads competed with the hero's own fonts and the shader chunk for
 * the first few connections.
 *
 * Turning preload off keeps the @font-face rules exactly as they are, so the
 * moment the section is switched on the faces still load and still swap in —
 * they are just fetched when the text that needs them is laid out, rather
 * than at the highest priority the browser has, ahead of everything.
 */

export const demoShop = Playfair_Display({
  variable: "--font-demo-shop",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

export const demoEditorial = Space_Grotesk({
  variable: "--font-demo-editorial",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const demoApp = Sora({
  variable: "--font-demo-app",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

/** Spread onto the wrapper of anything that renders a mock site. */
export const demoFontVars = `${demoShop.variable} ${demoEditorial.variable} ${demoApp.variable}`;
