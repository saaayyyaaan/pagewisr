"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { ElementCrop } from "@/components/analyze/element-crop";
import type { PageSection, SectionNote } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const VERDICT_TONE: Record<SectionNote["verdict"], string> = {
  KEEP: "bg-ink/[0.06] text-graphite",
  MOVE: "bg-ink/10 text-ink",
  SIMPLIFY: "bg-ink/10 text-ink",
  REMOVE: "bg-orange text-white",
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim();

/**
 * Pairs each band of the page with what the review said about it. The model
 * gives a sectionId; when it does not, fall back to matching on the heading so
 * a section still gets its notes.
 */
function pair(sections: PageSection[], notes: SectionNote[]) {
  const used = new Set<SectionNote>();

  const find = (section: PageSection) => {
    const byId = notes.find((n) => n.sectionId === section.id && !used.has(n));
    if (byId) {
      used.add(byId);
      return byId;
    }
    const target = norm(section.heading || section.label);
    if (!target) return null;
    const byText = notes.find((n) => {
      if (used.has(n)) return false;
      const candidate = norm(n.section);
      return (
        candidate === target ||
        candidate.includes(target) ||
        target.includes(candidate)
      );
    });
    if (byText) used.add(byText);
    return byText ?? null;
  };

  const paired = sections.map((section) => ({ section, note: find(section) }));
  const orphans = notes.filter((n) => !used.has(n));
  return { paired, orphans };
}

/** Every band of the page, reviewed, whether or not it had a problem. */
export function SectionTour({
  sections,
  notes,
  screenshot,
  page,
}: {
  sections: PageSection[];
  notes: SectionNote[];
  screenshot: string | null;
  page: { width: number; height: number } | null;
}) {
  const { paired, orphans } = pair(sections, notes);

  return (
    <div>
      <ul className="space-y-2">
        {paired.map(({ section, note }, i) => (
          <Row
            key={section.id}
            index={i}
            section={section}
            note={note}
            screenshot={screenshot}
            page={page}
          />
        ))}
      </ul>

      {orphans.length > 0 && (
        <div className="mt-6">
          <p className="t-label text-ash">Also mentioned</p>
          <ul className="mt-3 space-y-2.5">
            {orphans.map((n, i) => (
              <li key={i} className="text-[13px] leading-[1.55] text-graphite">
                <span className="font-medium text-ink">{n.section}</span> —{" "}
                {n.questionUnanswered}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Row({
  index,
  section,
  note,
  screenshot,
  page,
}: {
  index: number;
  section: PageSection;
  note: SectionNote | null;
  screenshot: string | null;
  page: { width: number; height: number } | null;
}) {
  const [open, setOpen] = useState(index < 2);
  const showCrop = screenshot && page && section.rect.h > 0;

  return (
    <li className="hair overflow-hidden rounded-[10px] bg-offwhite">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <span className="t-meta w-6 shrink-0 text-ash">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium tracking-[-0.01em] text-ink">
            {section.label}
          </span>
          <span className="t-meta mt-1 block text-ash">
            {section.kind} · {section.wordCount} words ·{" "}
            {section.images} image{section.images === 1 ? "" : "s"}
            {section.media > 0 && (
              <>
                {" "}
                · {section.media} video/embed
                {section.media === 1 ? "" : "s"}
              </>
            )}{" "}
            · {section.ctas.length} button
            {section.ctas.length === 1 ? "" : "s"}
          </span>
        </span>

        {note && (
          <span
            className={cn(
              "t-label shrink-0 rounded-[4px] px-1.5 py-1",
              VERDICT_TONE[note.verdict],
            )}
          >
            {note.verdict}
          </span>
        )}

        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-ash transition-transform duration-300",
            open && "rotate-180",
          )}
          strokeWidth={1.8}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="grid gap-5 border-t border-ink/8 p-4 md:grid-cols-2">
              {showCrop ? (
                <ElementCrop
                  screenshot={screenshot}
                  page={page}
                  rect={section.rect}
                  variant="band"
                  outline={false}
                />
              ) : null}

              <div className={cn("space-y-4", !showCrop && "md:col-span-2")}>
                {note ? (
                  <>
                    <Line label="Answers" value={note.questionAnswered} />
                    <Line
                      label="Leaves open"
                      value={note.questionUnanswered}
                      accent
                    />
                    {note.change && (
                      <Line label="Do this" value={note.change} accent />
                    )}
                  </>
                ) : (
                  <p className="text-[13px] leading-[1.6] text-ash">
                    The review did not flag anything in this section.
                  </p>
                )}

                {section.mediaNotes.length > 0 && (
                  <div>
                    <p className="t-label text-ash">Media here</p>
                    <ul className="mt-1.5 space-y-1">
                      {section.mediaNotes.map((m, i) => (
                        <li key={i} className="text-[12.5px] text-graphite">
                          {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {section.ctas.length > 0 && (
                  <div>
                    <p className="t-label text-ash">Buttons here</p>
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      {section.ctas.map((c, i) => (
                        <span
                          key={i}
                          className="rounded-[5px] bg-ink/[0.06] px-2 py-1 text-[11.5px] text-graphite"
                        >
                          {c}
                        </span>
                      ))}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Line({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className={cn("t-label", accent ? "text-orange" : "text-ash")}>
        {label}
      </p>
      <p className="mt-1.5 text-[13px] leading-[1.6] text-ink">{value}</p>
    </div>
  );
}
