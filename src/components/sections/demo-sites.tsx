"use client";

import React from "react";
import { Check, Lock, Star } from "lucide-react";
import { cn } from "@/lib/utils";

/* --------------------------------------------------------------------------
   THREE SITES, SIX PAGES

   Both sides of every comparison share one aesthetic: white paper, black text,
   hairline rules, nothing decorative. Notion, essentially. The difference is
   entirely craft.

   The before pages are that aesthetic done badly — a heading barely larger than
   the body under it, one grey for everything, flat placeholder boxes, uniform
   spacing that groups nothing, no colour anywhere, a default system font
   because no typographic decision was ever made.

   The after pages are the same page with the decisions made — a real type
   scale, air where meaning changes, one accent used once, a proper typeface,
   and a single thing to look at.

   Nothing else moves. Same content, same colour space, same restraint. That is
   what makes the drag read as design rather than as a costume change.
--------------------------------------------------------------------------- */

const MONO = "var(--font-geist-mono), ui-monospace, monospace";

/** The default-template ground. Minimal, characterless, uncoloured. */
const BASIC = {
  bg: "#ffffff",
  ink: "#4a4a48",
  head: "#2f2e2b",
  soft: "#8f8d88",
  line: "rgba(55,53,47,0.13)",
  box: "#eeeeec",
  button: "#5a5854",
} as const;

const SHOP = {
  font: "var(--font-demo-shop), Georgia, serif",
  basicFont: "Arial, Helvetica, sans-serif",
  bg: "#fdfcfa",
  ink: "#1e1a14",
  soft: "#8a7f70",
  line: "rgba(30,26,20,0.10)",
  accent: "#4c6350",
} as const;

const PAPER = {
  font: "var(--font-demo-editorial), system-ui, sans-serif",
  basicFont: "Georgia, 'Times New Roman', serif",
  bg: "#ffffff",
  ink: "#16152a",
  soft: "#7d7899",
  line: "rgba(22,21,42,0.10)",
  accent: "#6b5cf0",
} as const;

const APP = {
  font: "var(--font-demo-app), system-ui, sans-serif",
  basicFont: "-apple-system, 'Segoe UI', Roboto, sans-serif",
  bg: "#fbfbfa",
  ink: "#15201b",
  soft: "#7d8d86",
  line: "rgba(21,32,27,0.10)",
  accent: "#0f9d6e",
} as const;

/* --- chrome -------------------------------------------------------------- */

export function DemoBrowserFrame({
  path,
  bg,
  ink,
  font,
  children,
}: {
  path: string;
  bg: string;
  ink: string;
  font: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex h-full min-h-[500px] w-full flex-col overflow-hidden rounded-[12px] selection:bg-orange selection:text-white md:min-h-[540px]"
      style={{ background: bg, color: ink, fontFamily: font }}
    >
      <div
        className="flex shrink-0 items-center gap-3 px-4 py-2.5"
        style={{ background: "#f1f1ef", borderBottom: "1px solid #e3e3e0" }}
      >
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: "#d3d3cf" }} />
          <span className="size-2.5 rounded-full" style={{ background: "#d3d3cf" }} />
          <span className="size-2.5 rounded-full" style={{ background: "#d3d3cf" }} />
        </div>

        <div
          className="mx-auto flex max-w-[300px] flex-1 items-center justify-center gap-1.5 rounded-[6px] px-3 py-1 text-[11px] sm:max-w-[360px]"
          style={{
            fontFamily: MONO,
            background: "#ffffff",
            border: "1px solid #e3e3e0",
            color: "#8d8b86",
          }}
        >
          <Lock className="size-3 shrink-0" />
          <span className="truncate">{path}</span>
        </div>

        {/* balances the dots so the path pill sits centred */}
        <span className="w-[34px] shrink-0" />
      </div>

      <div className="relative flex flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}

/**
 * A fault, drawn on the element that has it.
 *
 * The number is the whole label — the sentence lives in the legend under the
 * frame. An earlier version floated the text beside each marker and it landed
 * on top of the very copy it was accusing, which is the one thing an annotation
 * must never do. `outline` rather than `border` so nothing shifts by a pixel.
 */
export function Flag({
  n,
  className,
  children,
}: {
  n: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative rounded-[3px] bg-orange/[0.05] outline outline-[1.5px] outline-orange/75",
        className,
      )}
    >
      <span className="absolute -top-2 -left-2 z-10 grid size-4 place-items-center rounded-full bg-orange font-mono text-[9px] leading-none font-medium text-white">
        {n}
      </span>
      {children}
    </div>
  );
}

/* --- pieces the rewritten pages share ------------------------------------ */

function Eyebrow({
  accent,
  soft,
  children,
}: {
  accent: string;
  soft: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className="inline-flex items-center gap-2.5 text-[10px] tracking-[0.24em] uppercase"
      style={{ color: soft }}
    >
      <span className="inline-block h-px w-6" style={{ background: accent }} />
      {children}
    </span>
  );
}

function Tick({
  accent,
  soft,
  children,
}: {
  accent: string;
  soft: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 text-[13px]" style={{ color: soft }}>
      <Check className="size-3.5 shrink-0" strokeWidth={2.5} style={{ color: accent }} />
      {children}
    </li>
  );
}

/** Product photography stand-in: pale ground, one thrown shape, soft shadow. */
function Pot({
  className,
  tone,
  shade,
  shape,
}: {
  className?: string;
  tone: string;
  shade: string;
  shape: string;
}) {
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{
        background:
          "radial-gradient(115% 90% at 50% 4%, #f6f2ea 0%, #ece5d9 58%, #ded4c3 100%)",
      }}
    >
      <span
        className={cn("absolute bottom-[20%] left-1/2 -translate-x-1/2", shape)}
        style={{
          background: `linear-gradient(158deg, ${shade}, ${tone})`,
          boxShadow: "0 14px 24px -14px rgba(60,45,30,0.6)",
        }}
      />
    </div>
  );
}

/* ==========================================================================
   1 · KILN & CO — product grid
========================================================================== */

export function CollectionBefore() {
  const b = BASIC;

  return (
    <DemoBrowserFrame
      path="kilnandco.com/collections/all"
      bg={b.bg}
      ink={b.ink}
      font={SHOP.basicFont}
    >
      <div className="flex flex-1 flex-col gap-3 px-5 sm:px-9 py-7">
        <div
          className="flex items-baseline justify-between pb-2.5"
          style={{ borderBottom: `1px solid ${b.line}` }}
        >
          <span className="text-[13px] font-bold" style={{ color: b.head }}>
            Kiln &amp; Co
          </span>
          <span className="flex gap-3 text-[12px]" style={{ color: b.soft }}>
            <span>Shop</span>
            <span>About</span>
            <span>Journal</span>
            <span>Cart (0)</span>
          </span>
        </div>

        <div className="flex items-baseline justify-between">
          <h1 className="text-[14px] font-bold" style={{ color: b.head }}>
            Shop All
          </h1>
          <Flag n={1} className="px-2 py-1">
            <span className="text-[12px]" style={{ color: b.soft }}>
              1,128 products · Sort by: Featured ▾
            </span>
          </Flag>
        </div>

        <div className="grid flex-1 grid-cols-4 gap-3">
          {[
            ["Stoneware Mug", "38"],
            ["Serving Bowl", "46"],
            ["Dinner Plate", "32"],
            ["Small Vase", "41"],
          ].map(([name, price], i) => (
            <div key={name} className="flex flex-col gap-1">
              <div className="flex-1" style={{ background: b.box }} />
              <span className="text-[12px]" style={{ color: b.head }}>
                {name}
              </span>
              {i === 0 ? (
                <Flag n={2} className="self-start px-1.5 py-[2px]">
                  <span className="text-[12px]" style={{ color: b.soft }}>
                    From ${price}.00
                  </span>
                </Flag>
              ) : (
                <span className="text-[12px]" style={{ color: b.soft }}>
                  From ${price}.00
                </span>
              )}
            </div>
          ))}
        </div>

        <Flag n={3} className="self-center px-2.5 py-1">
          <span className="text-[12px]" style={{ color: b.soft }}>
            1 &nbsp; 2 &nbsp; 3 &nbsp; … &nbsp; 47 &nbsp; Next »
          </span>
        </Flag>
      </div>
    </DemoBrowserFrame>
  );
}

export function CollectionAfter() {
  const t = SHOP;

  return (
    <DemoBrowserFrame
      path="kilnandco.com/ceramics"
      bg={t.bg}
      ink={t.ink}
      font={t.font}
    >
      <div
        className="flex items-center justify-between px-5 sm:px-10 py-5"
        style={{ borderBottom: `1px solid ${t.line}` }}
      >
        <span className="text-[14px] tracking-[0.26em]">KILN &amp; CO</span>
        <span
          className="text-[11px]"
          style={{ fontFamily: MONO, color: t.soft }}
        >
          Bag · 2
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 sm:px-10 pt-7 pb-5">
        <Eyebrow accent={t.accent} soft={t.soft}>
          Ceramics
        </Eyebrow>

        <h1 className="mt-4 max-w-[16ch] text-[36px] leading-[1.06] tracking-[-0.02em]">
          Everyday pieces,{" "}
          <span className="italic" style={{ color: t.accent }}>
            made to be used.
          </span>
        </h1>

        <div className="mt-5 flex flex-wrap gap-2">
          {["In stock", "Under $50", "Handmade"].map((chip, i) => (
            <span
              key={chip}
              className="rounded-full px-3 py-[5px] text-[10.5px]"
              style={
                i === 0
                  ? { fontFamily: MONO, background: t.accent, color: "#fdfcfa" }
                  : {
                      fontFamily: MONO,
                      border: `1px solid ${t.line}`,
                      color: t.soft,
                    }
              }
            >
              {chip}
            </span>
          ))}
        </div>

        <div className="mt-6 grid flex-1 grid-cols-3 gap-6">
          {[
            {
              name: "Ridge Mug",
              price: "$38",
              meta: "4.8 · 214 reviews",
              tone: "#8a6f57",
              shade: "#cbaf8d",
              shape: "h-[50%] w-[38%] rounded-[8px] rounded-b-[20px]",
            },
            {
              name: "Field Bowl",
              price: "$46",
              meta: "Ships in 48h",
              tone: "#6e7a75",
              shade: "#aebcb6",
              shape: "h-[34%] w-[56%] rounded-b-[999px] rounded-t-[5px]",
            },
            {
              name: "Stack Plate",
              price: "$32",
              meta: "Last 12 in stock",
              tone: "#8f7b62",
              shade: "#cfba98",
              shape: "h-[22%] w-[64%] rounded-[999px]",
            },
          ].map((p) => (
            <div key={p.name} className="flex flex-col">
              <Pot
                className="flex-1 rounded-[12px]"
                tone={p.tone}
                shade={p.shade}
                shape={p.shape}
              />
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-[15px]">{p.name}</span>
                <span className="text-[14px]" style={{ fontFamily: MONO }}>
                  {p.price}
                </span>
              </div>
              <span
                className="mt-1 flex items-center gap-1.5 text-[10.5px]"
                style={{ fontFamily: MONO, color: t.soft }}
              >
                {p.meta === "4.8 · 214 reviews" && (
                  <Star
                    className="size-2.5 fill-current"
                    style={{ color: t.accent }}
                  />
                )}
                {p.meta}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="flex items-center justify-between px-5 sm:px-10 py-3.5 text-[11px]"
        style={{ fontFamily: MONO, borderTop: `1px solid ${t.line}`, color: t.soft }}
      >
        <span>132 pieces, 6 shapes — every one thrown by hand</span>
        <span>Free returns for 30 days</span>
      </div>
    </DemoBrowserFrame>
  );
}

/* ==========================================================================
   2 · THE MARGIN — newsletter
========================================================================== */

export function NewsletterBefore() {
  const b = BASIC;

  return (
    <DemoBrowserFrame
      path="themargin.co/subscribe"
      bg={b.bg}
      ink={b.ink}
      font={PAPER.basicFont}
    >
      <div className="flex flex-1 flex-col gap-3.5 px-5 sm:px-9 py-7">
        <div
          className="flex items-baseline justify-between pb-2.5"
          style={{ borderBottom: `1px solid ${b.line}` }}
        >
          <span className="text-[13px] font-bold" style={{ color: b.head }}>
            The Margin
          </span>
          <span className="flex gap-3 text-[12px]" style={{ color: b.soft }}>
            <span>Home</span>
            <span>Archive</span>
            <span>About</span>
            <span>RSS</span>
          </span>
        </div>

        <Flag n={1} className="self-start px-2 py-1.5">
          <h1 className="text-[15px] font-bold" style={{ color: b.head }}>
            Subscribe to our newsletter
          </h1>
          <p className="mt-0.5 text-[12.5px]">
            Get the latest posts delivered right to your inbox.
          </p>
        </Flag>

        <div className="space-y-1.5">
          <div className="flex max-w-[360px] gap-2">
            <span
              className="flex-1 px-2.5 py-1.5 text-[12px]"
              style={{ border: `1px solid ${b.line}`, color: "#b3b1ac" }}
            >
              Your email address
            </span>
            <span
              className="px-3.5 py-1.5 text-[12px] text-white"
              style={{ background: b.button }}
            >
              Subscribe
            </span>
          </div>
          <Flag n={2} className="self-start px-1.5 py-[2px]">
            <span className="text-[11.5px]" style={{ color: b.soft }}>
              We respect your privacy. Unsubscribe at any time.
            </span>
          </Flag>
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <span className="text-[12.5px] font-bold" style={{ color: b.head }}>
            Latest posts
          </span>
          <Flag n={3} className="px-2.5 py-1.5">
            {[
              ["Redesigning our onboarding flow", "March 4, 2026"],
              ["We're hiring: senior designer", "February 11, 2026"],
              ["Notes from the conference", "January 22, 2026"],
              ["What we shipped in December", "January 6, 2026"],
            ].map(([title, date]) => (
              <div
                key={title}
                className="flex items-baseline justify-between py-[5px] text-[12.5px]"
              >
                <span className="underline">{title}</span>
                <span className="text-[11.5px]" style={{ color: b.soft }}>
                  {date}
                </span>
              </div>
            ))}
          </Flag>
        </div>
      </div>
    </DemoBrowserFrame>
  );
}

export function NewsletterAfter() {
  const t = PAPER;

  return (
    <DemoBrowserFrame path="themargin.co" bg={t.bg} ink={t.ink} font={t.font}>
      <div
        className="flex items-center justify-between px-5 sm:px-10 py-5"
        style={{ borderBottom: `1px solid ${t.line}` }}
      >
        <span className="flex items-center gap-2.5">
          <span
            className="size-7 rounded-full"
            style={{ background: `linear-gradient(150deg, ${t.accent}, #3d2fb0)` }}
          />
          <span className="text-[13px] font-bold tracking-[-0.02em]">
            Maya Cole
          </span>
        </span>
        <span className="text-[11px]" style={{ color: t.soft }}>
          Every Tuesday · 5 min read · issue 48
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-7 px-5 sm:px-10 py-8">
        <div className="space-y-5">
          <Eyebrow accent={t.accent} soft={t.soft}>
            The design brief
          </Eyebrow>

          <h1 className="max-w-[17ch] text-[42px] leading-[1.0] font-bold tracking-[-0.045em]">
            One page pulled apart.{" "}
            <span style={{ color: t.accent }}>Every Tuesday.</span>
          </h1>

          <ul className="space-y-2.5">
            <Tick accent={t.accent} soft={t.soft}>
              A real page, with the numbers that made it fail
            </Tick>
            <Tick accent={t.accent} soft={t.soft}>
              The rewrite, and the reasoning behind every call
            </Tick>
            <Tick accent={t.accent} soft={t.soft}>
              No sponsors, no round-ups, no &ldquo;5 tips&rdquo;
            </Tick>
          </ul>
        </div>

        <div className="max-w-[430px] space-y-2.5">
          <div className="flex items-center gap-2">
            <span
              className="flex-1 rounded-[10px] px-4 py-3 text-[13px]"
              style={{ border: `1px solid ${t.line}`, color: t.soft }}
            >
              you@studio.com
            </span>
            <button
              className="rounded-[10px] px-5 py-3 text-[13px] font-bold text-white"
              style={{
                background: t.accent,
                boxShadow: "0 16px 30px -18px rgba(107,92,240,0.9)",
              }}
            >
              Subscribe
            </button>
          </div>
          <p className="text-[11px]" style={{ color: t.soft }}>
            12,400 readers · one click to unsubscribe · no other email, ever
          </p>
        </div>
      </div>

      <div
        className="flex items-center justify-between px-5 sm:px-10 py-3.5 text-[11px]"
        style={{ borderTop: `1px solid ${t.line}`, color: t.soft }}
      >
        <span>Latest — #47, Why a pricing page needs a price</span>
        <span>Aug 12</span>
      </div>
    </DemoBrowserFrame>
  );
}

/* ==========================================================================
   3 · TRACKR — app landing
========================================================================== */

export function AppBefore() {
  const b = BASIC;

  return (
    <DemoBrowserFrame
      path="trackrapp.io"
      bg={b.bg}
      ink={b.ink}
      font={APP.basicFont}
    >
      <div className="flex flex-1 flex-col gap-3.5 px-5 sm:px-9 py-7">
        <div
          className="flex items-baseline justify-between pb-2.5"
          style={{ borderBottom: `1px solid ${b.line}` }}
        >
          <span className="text-[13px] font-bold" style={{ color: b.head }}>
            Trackr
          </span>
          <span className="flex gap-3 text-[12px]" style={{ color: b.soft }}>
            <span>Features</span>
            <span>Pricing</span>
            <span>Support</span>
            <span>Sign in</span>
          </span>
        </div>

        <div className="flex flex-1 gap-7">
          <div className="flex flex-1 flex-col gap-3.5">
            <Flag n={1} className="self-start px-2 py-1.5">
              <h1 className="text-[15px] font-bold" style={{ color: b.head }}>
                The all-in-one fitness tracking app
              </h1>
            </Flag>

            <p className="max-w-[48ch] text-[12.5px] leading-[1.6]">
              Track your workouts, monitor your progress and reach your goals.
              Available now on iOS and Android.
            </p>

            <div className="flex gap-2">
              {["App Store", "Google Play"].map((s) => (
                <span
                  key={s}
                  className="px-3 py-1.5 text-[12px]"
                  style={{ border: `1px solid ${b.line}`, color: b.head }}
                >
                  {s}
                </span>
              ))}
            </div>

            <Flag n={3} className="mt-auto self-start px-2.5 py-2">
              <ul className="space-y-1 text-[12.5px]">
                {["Activity tracking", "Cloud sync", "Data export"].map((f) => (
                  <li key={f}>• {f} — powerful and easy to use</li>
                ))}
              </ul>
            </Flag>
          </div>

          <Flag n={2} className="w-[120px] shrink-0 p-1.5 sm:w-[186px]">
            <div
              className="grid h-full w-full place-items-center text-[12px]"
              style={{ background: b.box, color: "#a6a49f" }}
            >
              screenshot.png
            </div>
          </Flag>
        </div>
      </div>
    </DemoBrowserFrame>
  );
}

export function AppAfter() {
  const t = APP;

  return (
    <DemoBrowserFrame path="trackr.run" bg={t.bg} ink={t.ink} font={t.font}>
      <div
        className="flex items-center justify-between px-5 sm:px-10 py-5"
        style={{ borderBottom: `1px solid ${t.line}` }}
      >
        <span className="flex items-center gap-2.5 text-[14px] font-semibold tracking-[-0.03em]">
          <span className="size-2 rounded-full" style={{ background: t.accent }} />
          Trackr
        </span>
        <span className="text-[11px]" style={{ fontFamily: MONO, color: t.soft }}>
          Free · iPhone &amp; Android
        </span>
      </div>

      <div className="grid flex-1 items-center gap-6 px-5 py-8 sm:grid-cols-[1fr_190px] sm:gap-10 sm:px-10">
        <div className="space-y-5">
          <Eyebrow accent={t.accent} soft={t.soft}>
            Version 3.2
          </Eyebrow>

          <h1 className="max-w-[13ch] text-[42px] leading-[0.98] font-semibold tracking-[-0.045em]">
            Track every run.{" "}
            <span style={{ color: t.accent }}>Even underground.</span>
          </h1>

          <p className="max-w-[38ch] text-[13.5px] leading-[1.7]" style={{ color: t.soft }}>
            Offline GPS that holds its lock in tunnels and stairwells, so the map
            matches the run you actually did.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              className="rounded-[11px] px-5 py-3 text-[13px] font-semibold text-white"
              style={{
                background: t.accent,
                boxShadow: "0 18px 32px -20px rgba(15,157,110,0.95)",
              }}
            >
              Download for iPhone
            </button>
            <span
              className="flex items-center gap-2 text-[11.5px]"
              style={{ fontFamily: MONO, color: t.soft }}
            >
              <span className="flex" style={{ color: t.accent }}>
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="size-3 fill-current" />
                ))}
              </span>
              4.8 · 12,400
            </span>
          </div>
        </div>

        {/* the thing the old page never showed: the app */}
        <div
          className="mx-auto w-full max-w-[190px] rounded-[24px] p-2.5"
          style={{
            background: "#ffffff",
            border: `1px solid ${t.line}`,
            boxShadow: "0 40px 60px -42px rgba(21,32,27,0.55)",
          }}
        >
          <div
            className="mx-auto mb-3 h-1 w-9 rounded-full"
            style={{ background: "rgba(21,32,27,0.10)" }}
          />
          <div className="space-y-3 px-1.5 pb-2">
            <div
              className="flex items-center justify-between text-[10px]"
              style={{ fontFamily: MONO, color: t.soft }}
            >
              <span>This week</span>
              <span style={{ color: t.accent }}>+12%</span>
            </div>
            <div className="text-[32px] leading-none font-semibold tracking-[-0.045em]">
              42.6
              <span
                className="ml-1.5 text-[11px] font-normal"
                style={{ fontFamily: MONO, color: t.soft }}
              >
                km
              </span>
            </div>
            <div className="flex h-[70px] items-end gap-1.5">
              {[38, 62, 25, 80, 54, 96, 44].map((h, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-[3px]"
                  style={{
                    height: `${h}%`,
                    background: i === 5 ? t.accent : "rgba(21,32,27,0.09)",
                  }}
                />
              ))}
            </div>
            <div
              className="flex items-center justify-between pt-2 text-[10px]"
              style={{
                fontFamily: MONO,
                borderTop: `1px solid ${t.line}`,
                color: t.soft,
              }}
            >
              <span>5:12 /km</span>
              <span>6 runs</span>
            </div>
          </div>
        </div>
      </div>

      <div
        className="flex items-center justify-between px-5 sm:px-10 py-3.5 text-[11px]"
        style={{ fontFamily: MONO, borderTop: `1px solid ${t.line}`, color: t.soft }}
      >
        <span>No account needed to start</span>
        <span>Works with Apple Watch, Garmin &amp; Strava</span>
      </div>
    </DemoBrowserFrame>
  );
}
