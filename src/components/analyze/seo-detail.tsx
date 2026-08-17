"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import type { SeoReport } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** The detailed search analysis: how it looks, whether it can be found, what it is about. */
export function SeoDetail({ seo }: { seo: SeoReport }) {
  return (
    <div className="space-y-10">
      <Serp seo={seo} />
      <Indexing seo={seo} />
      <Topic seo={seo} />
      <Outline seo={seo} />
      <Reading seo={seo} />
    </div>
  );
}

/* ------------------------------ SERP ------------------------------ */

function Serp({ seo }: { seo: SeoReport }) {
  const { serp } = seo;
  return (
    <section>
      <Head
        label="How it looks in Google"
        hint="Google cuts by pixel width, not letters, so capitals cost more room."
      />
      <div className="hair rounded-[10px] bg-white p-5">
        <p className="text-[12px] text-graphite">{serp.displayUrl}</p>
        <p className="mt-1 text-[19px] leading-[1.3] text-[#1a0dab]">
          {serp.titleShown || "Google will write its own title"}
        </p>
        <p className="mt-1 max-w-2xl text-[13px] leading-[1.58] text-[#4d5156]">
          {serp.descriptionShown ||
            "Google will pull a snippet from your page text."}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Flag
          ok={Boolean(serp.title) && !serp.titleTruncated}
          text={
            !serp.title
              ? "No title tag"
              : serp.titleTruncated
                ? "Title gets cut off"
                : "Title fits"
          }
        />
        <Flag
          ok={Boolean(serp.description) && !serp.descriptionTruncated}
          text={
            !serp.description
              ? "No meta description"
              : serp.descriptionTruncated
                ? "Description gets cut off"
                : "Description fits"
          }
        />
      </div>
    </section>
  );
}

/* ---------------------------- Indexing ---------------------------- */

function Indexing({ seo }: { seo: SeoReport }) {
  const i = seo.indexing;

  const rows: { label: string; ok: boolean; value: string; note?: string }[] = [
    {
      label: "Google may crawl this page",
      ok: i.robotsTxt.allowed,
      value: i.robotsTxt.allowed ? "Allowed" : "Blocked",
      note: i.robotsTxt.decidedBy
        ? `robots.txt rule: ${i.robotsTxt.decidedBy}`
        : "No matching robots.txt rule",
    },
    {
      label: "Page may be indexed",
      ok: i.indexable,
      value: i.indexable ? "Indexable" : "noindex",
      note: [i.metaRobots && `meta robots: ${i.metaRobots}`, i.xRobotsTag && `header: ${i.xRobotsTag}`]
        .filter(Boolean)
        .join(" · ") || undefined,
    },
    {
      label: "Listed in your sitemap",
      ok: i.sitemap.found && i.sitemap.containsThisPage,
      value: !i.sitemap.found
        ? "No sitemap"
        : i.sitemap.containsThisPage
          ? "Listed"
          : "Not listed",
      note: i.sitemap.found
        ? `${i.sitemap.urlCount} URLs${i.sitemap.isIndex ? " (sitemap index)" : ""}`
        : undefined,
    },
    {
      label: "Canonical points at this page",
      ok: i.canonical.value ? i.canonical.selfReferencing === true : false,
      value: !i.canonical.value
        ? "Not set"
        : i.canonical.selfReferencing
          ? "Self"
          : "Elsewhere",
      note: i.canonical.issue ?? i.canonical.pointsTo ?? undefined,
    },
    {
      label: "One address for the page",
      ok: !i.hostVariant?.duplicate,
      value: i.hostVariant?.duplicate ? "Two versions" : "Single",
      note: i.hostVariant
        ? `${i.hostVariant.url} → ${i.hostVariant.status ?? "no reply"}`
        : undefined,
    },
    {
      label: "http:// redirects to https://",
      ok: i.httpsRedirect !== false,
      value:
        i.httpsRedirect === null
          ? "Not checked"
          : i.httpsRedirect
            ? "Redirects"
            : "No redirect",
    },
  ];

  return (
    <section>
      <Head
        label="Can Google find and keep it"
        hint="Checked against the live robots.txt, sitemap and response headers."
      />
      <ul className="hair divide-y divide-ink/8 overflow-hidden rounded-[10px]">
        {rows.map((r, i2) => (
          <motion.li
            key={r.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: Math.min(i2, 6) * 0.04, ease: EASE }}
            className="flex flex-wrap items-baseline gap-x-4 gap-y-1 bg-white px-4 py-3"
          >
            <span
              className={cn(
                "mt-1 grid size-[15px] shrink-0 place-items-center rounded-full",
                r.ok ? "bg-ink/10" : "bg-orange",
              )}
            >
              {r.ok ? (
                <Check className="size-2.5 text-ink" strokeWidth={3} />
              ) : (
                <X className="size-2.5 text-white" strokeWidth={3} />
              )}
            </span>
            <span className="text-[13px] font-medium text-ink">{r.label}</span>
            <span
              className={cn(
                "t-label ml-auto shrink-0 rounded-[4px] px-1.5 py-1",
                r.ok ? "bg-ink/[0.06] text-graphite" : "bg-orange text-white",
              )}
            >
              {r.value}
            </span>
            {r.note && (
              <span className="t-meta w-full truncate pl-[31px] text-ash">
                {r.note}
              </span>
            )}
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------- What it is about ------------------------- */

function Topic({ seo }: { seo: SeoReport }) {
  const [all, setAll] = useState(false);
  const shown = all ? seo.keywords : seo.keywords.slice(0, 8);

  if (!seo.keywords.length) {
    return (
      <section>
        <Head label="What the page is about" />
        <p className="text-[13px] text-ash">
          Not enough text on the page to work out a topic.
        </p>
      </section>
    );
  }

  return (
    <section>
      <Head
        label="What the page is about"
        hint="Repetition is worth little. Where a word sits is worth a lot."
      />

      <ul className="hair divide-y divide-ink/8 overflow-hidden rounded-[10px]">
        {shown.map((k) => (
          <li
            key={k.term}
            className="grid gap-2 bg-white px-4 py-3 md:grid-cols-12 md:items-center"
          >
            <span className="truncate text-[13px] font-medium text-ink md:col-span-3">
              {k.term}
            </span>
            <span className="t-meta text-ash md:col-span-2">
              {k.count}× · {k.density}%
            </span>

            <span className="flex flex-wrap gap-1 md:col-span-5">
              <Where on={k.inTitle} label="title" />
              <Where on={k.inH1} label="H1" />
              <Where on={k.inHeadings} label="headings" />
              <Where on={k.inFirstParagraph} label="intro" />
              <Where on={k.inLinks} label="links" />
              <Where on={k.inAltText} label="alt" />
            </span>

            <span className="flex items-center gap-2 md:col-span-2">
              <span className="relative h-[3px] flex-1 rounded-full bg-ink/8">
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: k.strength / 100 }}
                  transition={{ duration: 0.8, ease: EASE }}
                  style={{ originX: 0 }}
                  className={cn(
                    "absolute inset-0 block h-[3px] rounded-full",
                    k.strength >= 50 ? "bg-ink" : "bg-orange",
                  )}
                />
              </span>
              <span className="t-meta w-6 text-right text-ash">{k.strength}</span>
            </span>
          </li>
        ))}
      </ul>

      {seo.keywords.length > 8 && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="t-label mt-3 text-ash transition-colors hover:text-ink"
        >
          {all ? "Show fewer" : `Show all ${seo.keywords.length} terms`}
        </button>
      )}

      {seo.phrases.length > 0 && (
        <div className="mt-6">
          <p className="t-label text-ash">Phrases you repeat</p>
          <p className="mt-2.5 flex flex-wrap gap-1.5">
            {seo.phrases.map((p) => (
              <span
                key={p.term}
                className="rounded-[5px] bg-ink/[0.06] px-2 py-1 text-[12px] text-graphite"
              >
                {p.term} <span className="text-ash">×{p.count}</span>
              </span>
            ))}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {!seo.topicMatch.titleMatchesH1 && (
          <Note
            label="Title and headline disagree"
            text="Your page title and your H1 share no significant words. Someone clicking your search result lands on what looks like a different page."
          />
        )}
        {seo.topicMatch.missingFromBody.length > 0 && (
          <Note
            label="The title promises words the page never says"
            text={`"${seo.topicMatch.missingFromBody.join('", "')}" appear in your title but nowhere in the body copy.`}
          />
        )}
        {seo.topicMatch.strongInBodyMissingFromTitle.length > 0 && (
          <Note
            label="Words you use a lot but never claim"
            text={`You keep saying "${seo.topicMatch.strongInBodyMissingFromTitle.join('", "')}" but none of it reaches your title, where it would actually count.`}
          />
        )}
      </div>
    </section>
  );
}

/* ----------------------------- Outline ----------------------------- */

function Outline({ seo }: { seo: SeoReport }) {
  if (!seo.outline.length) return null;
  const issues = seo.outline.filter((h) => h.issue).length;

  return (
    <section>
      <Head
        label="Heading structure"
        hint={
          issues
            ? `${issues} problem${issues === 1 ? "" : "s"} in the outline.`
            : "Clean outline, one level at a time."
        }
      />
      <ul className="hair max-h-[320px] space-y-0.5 overflow-y-auto rounded-[10px] bg-offwhite p-3">
        {seo.outline.map((h, i) => (
          <li
            key={i}
            style={{ paddingLeft: `${(h.level - 1) * 18}px` }}
            className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 py-1"
          >
            <span
              className={cn(
                "t-meta shrink-0",
                h.level === 1 ? "text-ink" : "text-ash",
              )}
            >
              H{h.level}
            </span>
            <span
              className={cn(
                "min-w-0 truncate text-[12.5px]",
                h.level <= 2 ? "text-ink" : "text-graphite",
              )}
            >
              {h.text || "(empty)"}
            </span>
            {h.issue && (
              <span className="t-label rounded-[4px] bg-orange/12 px-1.5 py-0.5 text-orange">
                {h.issue}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------------------- Readability ---------------------------- */

function Reading({ seo }: { seo: SeoReport }) {
  const r = seo.readability;
  const c = seo.contentStats;

  return (
    <section>
      <Head label="How easy it is to read" />
      <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <div>
          <p
            className={cn(
              "display text-[40px] leading-none",
              r.score >= 60 ? "text-ink" : r.score >= 45 ? "text-graphite" : "text-orange",
            )}
          >
            {r.score}
            <span className="text-[15px] text-ash">/100</span>
          </p>
          <p className="mt-2 max-w-[220px] text-[12.5px] leading-[1.5] text-graphite">
            {r.grade}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-ink/8 pt-5 sm:grid-cols-4 md:border-t-0 md:border-l md:border-ink/8 md:pt-0 md:pl-8">
          <Stat label="Words" value={c.words.toLocaleString()} />
          <Stat label="Unique words" value={c.uniqueWords.toLocaleString()} />
          <Stat label="Avg sentence" value={`${r.avgSentenceLength}w`} />
          <Stat
            label="Over 25 words"
            value={String(r.longSentences)}
            alarm={r.longSentences > 3}
          />
        </dl>
      </div>
    </section>
  );
}

/* ------------------------------ bits ------------------------------ */

function Head({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
      <p className="t-label text-ink">{label}</p>
      {hint && <p className="text-[12px] text-ash">{hint}</p>}
    </div>
  );
}

function Where({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      className={cn(
        "t-label rounded-[4px] px-1.5 py-0.5",
        on ? "bg-ink text-white" : "bg-ink/[0.06] text-ash/70",
      )}
    >
      {label}
    </span>
  );
}

function Flag({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span
      className={cn(
        "t-label inline-flex items-center gap-1.5 rounded-[5px] px-2 py-1",
        ok ? "bg-ink/[0.06] text-graphite" : "bg-orange/12 text-orange",
      )}
    >
      {ok ? (
        <Check className="size-3" strokeWidth={2.6} />
      ) : (
        <X className="size-3" strokeWidth={2.6} />
      )}
      {text}
    </span>
  );
}

function Note({ label, text }: { label: string; text: string }) {
  return (
    <div className="border-l-2 border-orange pl-4">
      <p className="t-label text-orange">{label}</p>
      <p className="mt-1.5 text-[13px] leading-[1.6] text-ink">{text}</p>
    </div>
  );
}

function Stat({
  label,
  value,
  alarm = false,
}: {
  label: string;
  value: string;
  alarm?: boolean;
}) {
  return (
    <div>
      <dt className="t-label text-ash">{label}</dt>
      <dd
        className={cn(
          "display mt-1.5 text-[19px]",
          alarm ? "text-orange" : "text-ink",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
