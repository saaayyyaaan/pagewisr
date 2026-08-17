"use client";

import { useState } from "react";
import { ArrowUpRight, Check, X } from "lucide-react";
import { Card, ScoreHeader, Zone } from "@/components/analyze/kit";
import type { Evaluation, LinkAudit } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

const short = (href: string) => {
  try {
    const u = new URL(href);
    return `${u.pathname}${u.search}`.replace(/\/$/, "") || "/";
  } catch {
    return href;
  }
};

/** Where the page sends people, and where it fails to. */
export function LinkMap({
  audit,
  review,
}: {
  audit: LinkAudit;
  review?: Evaluation["linkReview"];
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? audit.destinations : audit.destinations.slice(0, 10);

  return (
    <div className="space-y-8">
      {/* Same panel shape as every other section, so Links does not look like
          it came from a different report. */}
      <Card panel hover={false}>
        {/* Links are not scored out of 100, so the header carries the count
            instead — same shape and rhythm as every other section. */}
        <ScoreHeader
          label="Links"
          headline={
            audit.broken.length > 0
              ? `${audit.broken.length} ${audit.broken.length === 1 ? "link is" : "links are"} broken`
              : "Every link we followed works"
          }
          sub={`${audit.internal} to your own pages · ${audit.external} to other sites`}
          stat={{
            value: String(audit.total),
            caption: "links found",
            alarm: audit.broken.length > 0,
          }}
        />

        <Zone last={!audit.broken.length}>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
            {(
              [
                ["Links", audit.total, false],
                ["To your site", audit.internal, false],
                ["To other sites", audit.external, false],
                ["Broken", audit.broken.length, audit.broken.length > 0],
              ] as const
            ).map(([label, value, alarm]) => (
              <div key={label} className="rule-t pt-4">
                <dt className="t-label text-ash">{label}</dt>
                <dd
                  className={cn(
                    "display mt-2.5 text-[clamp(1.4rem,2.4vw,1.9rem)] leading-none",
                    alarm ? "text-orange" : "text-ink",
                  )}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </Zone>

        {audit.broken.length > 0 && (
          <Zone last>
            <p className="t-label text-orange">Broken links</p>
            <ul className="mt-4">
            {audit.broken.map((b, i) => (
              <li
                key={i}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-ink/8 py-2.5 last:border-b-0"
              >
                <X className="size-3.5 shrink-0 text-orange" strokeWidth={2.4} />
                <span className="text-[13px] font-medium text-ink">
                  {b.text}
                </span>
                <span className="t-meta text-ash">{short(b.href)}</span>
                <span className="t-label ml-auto rounded-[5px] bg-orange px-2 py-1 text-white">
                  {b.status ?? "no reply"}
                </span>
              </li>
            ))}
            </ul>
          </Zone>
        )}
      </Card>

      <div className="grid gap-8 md:grid-cols-2">
        <Group label="In your navigation" items={audit.navLinks} />
        <Group label="In your footer" items={audit.footerLinks} />
      </div>

      {audit.missingPages.length > 0 && (
        <div>
          <p className="t-label text-orange">Not linked from this page</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {audit.missingPages.map((p) => (
              <li
                key={p}
                className="rounded-[5px] bg-orange/10 px-2 py-1 text-[12px] text-orange"
              >
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-2xl text-[12.5px] leading-[1.6] text-graphite">
            People look for these before they buy, and search engines read them
            as a sign the site is real. The footer is enough for most of them.
          </p>
        </div>
      )}

      {review && (
        <div className="grid gap-8 border-t border-ink/8 pt-7 md:grid-cols-3">
          <Notes label="What works" items={review.whatWorks} />
          <Notes label="What is missing" items={review.whatIsMissing} accent />
          <Notes label="What to add" items={review.whatToAdd} accent />
        </div>
      )}

      {audit.destinations.length > 0 && (
        <div>
          <p className="t-label text-ash">Every page you link to</p>
          <ul className="mt-3">
            {visible.map((d, i) => (
              <li
                key={i}
                className="flex items-baseline gap-3 border-b border-ink/8 py-2.5 last:border-b-0"
              >
                <span
                  className={cn(
                    "t-label w-14 shrink-0 rounded-[4px] px-1.5 py-1 text-center",
                    d.area === "nav"
                      ? "bg-ink text-white"
                      : d.area === "footer"
                        ? "bg-ink/10 text-graphite"
                        : "bg-ink/[0.06] text-ash",
                  )}
                >
                  {d.area}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] text-ink">
                  {d.text}
                </span>
                <span className="t-meta hidden shrink-0 text-ash sm:block">
                  {short(d.href)}
                </span>
                {d.status != null && (
                  <span
                    className={cn(
                      "t-meta w-8 shrink-0 text-right",
                      d.status >= 400 ? "text-orange" : "text-ash",
                    )}
                  >
                    {d.status}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {audit.destinations.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="t-label mt-3 text-ash transition-colors hover:text-ink"
            >
              {showAll
                ? "Show fewer"
                : `Show all ${audit.destinations.length} destinations`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}


function Group({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <p className="t-label text-ash">{label}</p>
      {items.length ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {items.map((t, i) => (
            <li
              key={i}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-ink/[0.06] px-2 py-1 text-[12px] text-graphite"
            >
              <ArrowUpRight className="size-3 text-ash" strokeWidth={2} />
              {t}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[13px] text-ash">Nothing here.</p>
      )}
    </div>
  );
}

function Notes({
  label,
  items,
  accent = false,
}: {
  label: string;
  items?: string[];
  accent?: boolean;
}) {
  return (
    <div>
      <p className={cn("t-label", accent ? "text-orange" : "text-ash")}>
        {label}
      </p>
      <ul className="mt-3 space-y-2.5">
        {items?.length ? (
          items.map((item, i) => (
            <li
              key={i}
              className="flex gap-2.5 text-[13px] leading-[1.55] text-ink"
            >
              <Check
                className={cn(
                  "mt-[3px] size-3 shrink-0",
                  accent ? "text-orange" : "text-ash",
                )}
                strokeWidth={2.4}
              />
              {item}
            </li>
          ))
        ) : (
          <li className="text-[13px] text-ash">Nothing recorded.</li>
        )}
      </ul>
    </div>
  );
}
