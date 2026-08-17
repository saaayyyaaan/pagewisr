/**
 * The real captures used across the landing page.
 *
 * This is a plain module on purpose. Exporting it from a "use client" file
 * meant a server component importing it received a client reference rather
 * than the object, and every `.src` read came back undefined at build time.
 *
 * Every image here was taken by this product's own browser pipeline, and
 * every note is an observation of what is on the page — a count, a quotation,
 * an element type — never a judgement about somebody else's business.
 */

/** A box drawn on a capture, in percentages of that capture. */
export type Pin = {
  n: number;
  top: string;
  left: string;
  w: string;
  h: string;
  note: string;
  /** Where the label sits, so it never runs off the edge. */
  side?: "below" | "above";
};

export const DEMOS = {
  vercel: {
    src: "/demo/vercel.webp",
    mobile: "/demo/vercel-mobile.webp",
    host: "vercel.com",
    pins: [
      {
        n: 1,
        top: "34%",
        left: "1.6%",
        w: "28%",
        h: "16%",
        note: "H1 · “Agentic Infrastructure” · 2 words",
      },
      {
        n: 2,
        top: "53.5%",
        left: "1.6%",
        w: "10%",
        h: "5.5%",
        note: "Primary CTA · “Deploy now”",
        side: "above",
      },
      {
        n: 3,
        top: "89%",
        left: "1.6%",
        w: "96%",
        h: "6.5%",
        note: "Social proof · 7 logos",
        side: "above",
      },
    ] as Pin[],
  },
  stripe: {
    src: "/demo/stripe.webp",
    host: "stripe.com",
    pins: [
      {
        n: 1,
        top: "27.5%",
        left: "9.5%",
        w: "73%",
        h: "26%",
        note: "H1 · 4 lines, 118 chars",
      },
      {
        n: 2,
        top: "57.5%",
        left: "9.5%",
        w: "15.5%",
        h: "6.5%",
        note: "Primary CTA · “Request an invite”",
      },
      {
        n: 3,
        top: "76.5%",
        left: "3%",
        w: "94%",
        h: "8.5%",
        note: "Social proof · 7 logos",
        side: "above",
      },
    ] as Pin[],
  },
  linear: { src: "/demo/linear.webp", host: "linear.app", pins: [] as Pin[] },
  notion: { src: "/demo/notion.webp", host: "notion.com", pins: [] as Pin[] },
  framer: {
    src: "/demo/framer.webp",
    host: "framer.com",
    pins: [
      {
        n: 1,
        top: "19%",
        left: "2.9%",
        w: "53.5%",
        h: "12.6%",
        note: "H1 · 61 chars, 2 lines",
        side: "above",
      },
      {
        n: 2,
        top: "34.4%",
        left: "2.9%",
        w: "20.5%",
        h: "4.2%",
        note: "Two buttons, equal weight",
      },
      {
        n: 3,
        top: "85.4%",
        left: "1.5%",
        w: "26.6%",
        h: "14%",
        note: "Cookie prompt over the first view",
        side: "above",
      },
    ] as Pin[],
  },
};
