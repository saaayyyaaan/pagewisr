/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

import { SHOW_PRICING } from "@/lib/flags";

type NavLink = {
  label: string;
  href: string;
  /** Only worth showing to someone who has an account to open. */
  authed?: boolean;
  /** Part of the product rather than the pitch — hidden behind the waitlist. */
  gated?: boolean;
};

/* ------------------------------------------------------------------ */
/* The site itself                                                     */
/* ------------------------------------------------------------------ */

/**
 * One place for the details that appear on half a dozen pages.
 *
 * The email, the two X accounts and the date the policies were last touched
 * are quoted in the footer, the about page, the contact page and both legal
 * pages. Written once so they cannot disagree with each other.
 */
export const site = {
  email: "sayan@pagewisr.com",
  x: "https://x.com/pagewisrdotcom",
  xHandle: "@pagewisrdotcom",
  founder: {
    name: "Sayan",
    role: "Founder and developer",
    x: "https://x.com/saaayyyaaan",
    handle: "@saaayyyaaan",
    /* Sits in /public. */
    avatar: "/sayan.jpg",
  },
  /* Shown at the top of the privacy and refund pages. */
  updated: "17 August 2026",
};

/**
 * The promise, in one line.
 *
 * The hero says it as a headline and the footer says it again at the bottom
 * of every page. Same words both times, on purpose: a tagline that changes
 * shape between the first screen and the last is not a tagline.
 */
export const tagline = "Know what your website is costing you.";

export const taglineSub =
  "People decide in seconds and leave without telling you why. PageWisr tells you — brutally honestly — and tells you what to fix first.";

/* Written out in full and filtered once, so the pricing entry keeps its place
   in the order for whenever it comes back. */
const allNavLinks: NavLink[] = [
  { label: "Analyze", href: "/analyze", gated: true },
  /* Signed out it goes straight to the sign-in page, so it is a dead end
     dressed as a destination. Signed-out visitors get "Sign in" instead. */
  { label: "Dashboard", href: "/dashboard", authed: true, gated: true },
  { label: "How it works", href: "/#audit" },
  /* The real ranking, not the teaser section on the landing page. */
  { label: "Community", href: "/community" },
  /* Gated with the rest: the section it scrolls to is not rendered while the
     waitlist is up, so the link would land on nothing. */
  { label: "Pricing", href: "/#pricing", gated: true },
];

export const navLinks: NavLink[] = allNavLinks.filter(
  (l) => SHOW_PRICING || l.href !== "/#pricing",
);

/**
 * The nav as this visitor should see it.
 *
 * Behind the waitlist the product links come out entirely rather than being
 * turned into prompts. A bar offering Analyze and Dashboard to somebody who
 * has neither is a menu of things they cannot have; what is left — how it
 * works, and the ranking — is the case for waiting.
 */
export const navLinksFor = (signedIn: boolean, waitlist = false): NavLink[] =>
  navLinks.filter((l) => (waitlist ? !l.gated : signedIn || !l.authed));

export const heroChecks = [
  "Free to run",
  "Sign in with Google",
  "Report in about a minute",
];

/* ------------------------------------------------------------------ */
/* Analysis categories                                                 */
/* ------------------------------------------------------------------ */

export const analysisCategories = [
  {
    n: "01",
    title: "Design",
    question:
      "Is the interface actually helping the user understand the product?",
    details: ["Typography", "Spacing", "Hierarchy", "Visual consistency"],
  },
  {
    n: "02",
    title: "UX",
    question: "Can a first-time visitor figure out what to do?",
    details: ["Navigation", "Information architecture", "Friction", "User journey"],
  },
  {
    n: "03",
    title: "SEO",
    question: "Can search engines actually understand and surface the page?",
    details: ["Metadata", "Content", "Technical signals", "Structure"],
  },
  {
    n: "04",
    title: "Conversion",
    question: "What's stopping visitors from taking action?",
    details: ["CTA", "Trust", "Value proposition", "Friction"],
  },
];

/* ------------------------------------------------------------------ */
/* Score section                                                       */
/* ------------------------------------------------------------------ */




/* ------------------------------------------------------------------ */
/* Community showcase                                                  */
/* ------------------------------------------------------------------ */




/* ------------------------------------------------------------------ */
/* Audit preview                                                       */
/* ------------------------------------------------------------------ */

export const auditScore = 82;

export const auditCategories = [
  { label: "Design", value: 91 },
  { label: "UX", value: 86 },
  { label: "Copy", value: 79 },
  { label: "Branding", value: 84 },
  { label: "Product clarity", value: 88 },
  { label: "Positioning", value: 84 },
  { label: "Trust", value: 74 },
  { label: "Conversion", value: 76 },
  { label: "Product idea", value: 81 },
];

export const auditFindings = [
  {
    n: "01",
    title: "Your value proposition is unclear.",
    priority: "HIGH" as const,
    evidence: "OBSERVED" as const,
    where: "Hero headline, first line",
    body: "The headline names a category, not an outcome. Five seconds in, a first-time visitor still cannot say what the product does, so the decision gets pushed to the second scroll — where most people never arrive.",
    fix: "State the result the visitor gets, in the words they would use themselves.",
  },
  {
    n: "02",
    title: "Your CTA doesn't communicate an outcome.",
    priority: "HIGH" as const,
    evidence: "OBSERVED" as const,
    where: "Primary button, above the fold",
    body: "“Get Started” describes the click, not the result. Visitors weighing effort against reward have nothing to weigh, so the cheapest action becomes leaving.",
    fix: "Name what happens next: what they get, and how long it takes.",
  },
  {
    n: "03",
    title: "The page looks polished but doesn't feel distinctive.",
    priority: "MEDIUM" as const,
    evidence: "INFERRED" as const,
    where: "Layout, type and imagery",
    body: "Every layout decision matches the category default: centred hero, three feature cards, logo strip. Nothing is wrong, and nothing is memorable. Interchangeable pages lose to the one the visitor already knows.",
    fix: "Pick one section to make unmistakably yours — usually the hero visual or the proof.",
  },
];

/* ------------------------------------------------------------------ */
/* Implementation guide                                                */
/* ------------------------------------------------------------------ */

export const implementationDo = [
  "Make the CTA communicate the immediate value.",
  "Keep the existing visual hierarchy.",
  "Preserve button dimensions.",
  "Keep the surrounding layout unchanged.",
];

export const implementationDont = [
  "Add another primary CTA.",
  "Change the entire hero.",
  "Introduce unnecessary animations.",
  "Add unsupported claims.",
];

export const agentPrompt = `Context: landing page hero, primary call to action.
Issue: the CTA label describes the click, not the outcome.

Task: rewrite the primary CTA so it names the immediate value the visitor receives.

Constraints:
- Keep the existing button dimensions and visual style.
- Maximum 4 words.
- Do not add a second primary CTA.
- Preserve the existing href and analytics attributes.

Acceptance criteria:
- A first-time visitor can state what happens after the click.
- Layout shift is zero at 1440px, 768px and 390px.`;

/* ------------------------------------------------------------------ */
/* Before / after                                                      */
/* ------------------------------------------------------------------ */

export const beforeAfter = {
  before: 64,
  after: 82,
  delta: 18,
  deltas: [
    { label: "Design", value: 12 },
    { label: "UX", value: 9 },
    { label: "Conversion", value: 17 },
    { label: "SEO", value: 6 },
  ],
};


/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export const reviews = [
  {
    name: "Sarah Whitcomb",
    role: "Founder, Loopwork",
    site: "orbit.dev",
    category: "Design",
    stars: 5,
    quote:
      "The hierarchy is strong, but the hero takes too long to explain the actual product.",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop",
  },
  {
    name: "Marcus Vale",
    role: "Design Lead, Frame",
    site: "halden.io",
    category: "Copy",
    stars: 4,
    quote:
      "Every sentence is grammatically fine and completely forgettable. Say the specific thing.",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop",
  },
  {
    name: "Elena Marsh",
    role: "Engineer, Relay",
    site: "verdo.store",
    category: "UX",
    stars: 5,
    quote:
      "Checkout is three clicks shorter than the category average. That is the whole pitch — show it.",
    image:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80&auto=format&fit=crop",
  },
  {
    name: "David Okonjo",
    role: "Product, Kite",
    site: "studiomeridian.com",
    category: "Positioning",
    stars: 3,
    quote:
      "Beautiful work, invisible audience. I cannot tell who this is for or what it costs.",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80&auto=format&fit=crop",
  },
  {
    name: "Ana Ferreira",
    role: "Growth, Panea",
    site: "arbo.market",
    category: "Conversion",
    stars: 4,
    quote:
      "Two competing CTAs above the fold. Pick the one you actually want people to press.",
    image:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80&auto=format&fit=crop",
  },
];

/* ------------------------------------------------------------------ */
/* Comparison                                                          */
/* ------------------------------------------------------------------ */



/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */


/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

export type Billing = "monthly" | "yearly";

export type Plan = {
  name: string;
  tagline: string;
  /* Keyed by billing period rather than one string, so the toggle swaps the
     number, the suffix and the small print together and they cannot drift. */
  price: Record<Billing, string>;
  period: Record<Billing, string>;
  footnote: Record<Billing, string>;
  features: string[];
  /* The one thing this plan does not do. Stated on the card rather than left
     for someone to discover after they have signed up. */
  limit?: string;
  cta: string;
  href: string;
  featured: boolean;
};

/**
 * Two plans, because there are only two questions: is it free, and what does
 * the paid one unlock. The free tier is a real product — one site, one full
 * report — not a teaser with the findings blurred out.
 */
export const pricing: Plan[] = [
  {
    name: "Free",
    tagline: "Find out what is holding one page back.",
    price: { monthly: "$0", yearly: "$0" },
    period: { monthly: "forever", yearly: "forever" },
    footnote: {
      monthly: "No card. Sign in with Google and run it.",
      yearly: "No card. Sign in with Google and run it.",
    },
    features: [
      "One website",
      "One full scan",
      "The complete report — design, UX, copy, SEO, conversion",
      "Implementation guides and agent prompts",
      "Your public PageWisr profile",
    ],
    limit: "One scan means one snapshot — no re-runs, no comparison.",
    cta: "Scan a site free",
    href: "/analyze",
    featured: false,
  },
  {
    name: "Pro",
    tagline: "Scan, ship, scan again — and see what moved.",
    price: { monthly: "$9.99", yearly: "$99.99" },
    period: { monthly: "/month", yearly: "/year" },
    footnote: {
      monthly: "Billed monthly. Cancel anytime.",
      yearly: "$8.33 a month, billed once a year.",
    },
    features: [
      "Everything in Free",
      "Unlimited websites",
      "Unlimited scans, as often as you ship",
      "Every run kept, side by side — before against after",
      "Score history across the whole timeline",
    ],
    cta: "Get Pro",
    href: "/analyze",
    featured: true,
  },
];

/* ------------------------------------------------------------------ */
/* FAQ                                                                 */
/* ------------------------------------------------------------------ */

export const faqs = [
  {
    q: "How does PageWisr analyze my website?",
    a: "PageWisr reads your page the way six different people would — a first-time visitor, a potential customer, a senior product designer, a UX designer, a founder and a growth lead — then reports only what is observable on the page. Every claim is labelled OBSERVED, INFERRED or UNKNOWN. Nothing is invented to fill a section.",
  },
  {
    q: "Is the feedback harsh?",
    a: "Yes. PageWisr is not built to make you feel good about your website — it is built to tell you why people leave it, and that means naming the section you spent the longest on if that section is the problem. What it will not do is be vague, or rude for the sake of it: every criticism points at something on the page and arrives with the fix already written.",
  },
  {
    q: "Is PageWisr free?",
    a: "Free is the whole report, not a preview of one — every category scored, every issue named, the fixes written out, and the implementation prompts that go with them. One website, one scan, no card. What Pro adds is the second scan and the hundredth: unlimited websites, re-run it whenever you ship, and every run kept side by side. $9.99 a month or $99.99 a year.",
  },
  {
    q: "Can I re-analyze after making changes?",
    a: "Yes, and it is the point — it is also what Pro is for. Re-submitting produces a score delta per category, including regressions: if a change made something worse, PageWisr says so. The free plan is a single scan, so it gives you the snapshot to work from rather than the loop.",
  },
  {
    q: "Can I compare two versions?",
    a: "Version comparison puts two runs of the same site side by side, shows the movement per category, and lists which specific changes account for the difference. It takes two runs to compare, so it comes with Pro — the free plan stops after the first.",
  },
  {
    q: "Can my audit stay private?",
    a: "Every audit is private by default. Publishing to the community is a deliberate action, and you choose what appears: name, category, scores, strengths, weaknesses and tags.",
  },
  {
    q: "How is the score calculated?",
    a: "Nine categories are scored 0–100 against a fixed professional standard: design, UX, copy, branding, product clarity, positioning, trust, conversion potential and product idea. The overall score is a standardized composite. AI scores and community scores are never averaged together.",
  },
  {
    q: "Can I use the implementation prompts with Claude or Cursor?",
    a: "Yes. Each recommendation exports as a self-contained prompt with context, task, constraints and acceptance criteria already written — ready to paste into any coding agent.",
  },
  {
    q: "How does the community ranking work?",
    a: "Public submissions enter the rankings on the same standardized score, become eligible for Most Improved, and can receive human reviews that are displayed alongside — never blended into — the AI evaluation.",
  },
];

/* ------------------------------------------------------------------ */
/* Insights                                                            */
/* ------------------------------------------------------------------ */


/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

/**
 * Every link here goes somewhere real.
 *
 * The anchors point at sections that exist on the landing page, the routes
 * point at pages that exist, and anything leaving the site is marked so the
 * footer can open it in a new tab. There is no `#` placeholder: a link that
 * does nothing costs more trust than a column with fewer entries.
 */
type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
  /** Part of the product rather than the pitch — hidden behind the waitlist. */
  gated?: boolean;
};

export const footerColumns: {
  title: string;
  links: FooterLink[];
}[] = [
  {
    title: "Product",
    links: [
      { label: "Analyze", href: "/analyze", gated: true },
      { label: "How it works", href: "/#audit" },
      { label: "Community", href: "/community" },
      { label: "Dashboard", href: "/dashboard", gated: true },
      ...(SHOW_PRICING
        ? [{ label: "Pricing", href: "/#pricing", gated: true }]
        : []),
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Methodology", href: "/#audit" },
      { label: "Guides", href: "/#implementation" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Refunds", href: "/refunds" },
    ],
  },
  {
    title: "Social",
    links: [
      { label: "X", href: site.x, external: true },
      { label: "Email", href: `mailto:${site.email}`, external: true },
    ],
  },
];

/**
 * The footer as this visitor should see it.
 *
 * A column that loses every one of its links loses itself too — an empty
 * "Product" heading is worse than no heading.
 */
export const footerColumnsFor = (waitlist: boolean) =>
  waitlist
    ? footerColumns
        .map((c) => ({ ...c, links: c.links.filter((l) => !l.gated) }))
        .filter((c) => c.links.length > 0)
    : footerColumns;
