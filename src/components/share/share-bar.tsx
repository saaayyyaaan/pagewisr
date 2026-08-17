"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Code2, Link2, Loader2, Share2, X } from "lucide-react";
import {
  embedSnippet,
  setShare,
  shareTargets,
} from "@/lib/community-client";
import { BRAND_MARKS, type BrandKey } from "@/components/share/brand-icons";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Sharing a report.
 *
 * Two separate decisions, kept separate on purpose: a link you hand to a
 * colleague is not the same as a leaderboard entry. The public link publishes
 * this whole review; the listing publishes the scores and stops there. Neither
 * switch moves the other. The owner sees both; everybody else sees only the
 * button that opens the share dialog.
 *
 * Nothing here decides what is public — the server does, from the scan's own
 * flags. This only asks it to change them.
 */
export function ShareBar({
  id,
  host,
  score,
  shared: initialShared,
  listed: initialListed,
  owner = false,
  invert = false,
  className,
}: {
  id: string;
  host: string;
  score: number;
  shared?: boolean;
  listed?: boolean;
  /** Whether to show the switches, or only the share button. */
  owner?: boolean;
  /** Sitting on a dark panel. */
  invert?: boolean;
  className?: string;
}) {
  const [shared, setShared] = useState(Boolean(initialShared));
  const [listed, setListed] = useState(Boolean(initialListed));
  const [busy, setBusy] = useState<"shared" | "listed" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  /* window is not there on the server, and the origin is the one thing this
     component cannot be told at build time. */
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const url = `${origin}/r/${id}`;
  const embed = `${origin}/embed/${id}`;
  const text = `${host} scores ${score}/100 on PageWisr.`;

  const toggle = async (which: "shared" | "listed", next: boolean) => {
    setBusy(which);
    setNotice(null);

    const res = await setShare(
      id,
      which === "shared" ? { shared: next } : { listed: next },
    );
    setBusy(null);

    if (!res.ok) {
      setNotice(res.error ?? "That did not work.");
      return;
    }

    /* The stored flags, not the click: a listing can be refused because the
       host already belongs to another account, and only the server knows. The
       switch that was not touched comes back unchanged — they are independent
       and neither one drags the other along. */
    setShared(Boolean(res.shared));
    setListed(Boolean(res.listed));

    /* A report that just went private has nothing left to share. */
    if (!res.shared) setOpen(false);
  };

  /* Nobody but the owner can share what is not shared. */
  const live = owner ? shared : true;

  return (
    <div
      className={cn(
        "rounded-[12px] p-4",
        invert ? "border border-white/12 bg-white/[0.04]" : "hair bg-white",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className={cn("t-label", invert ? "text-white/45" : "text-ash")}>
          Share this report
        </p>

        {owner && (
          /* Two switches, two different things published. The hints say which
             is which, because "share" and "list" sound alike and only one of
             them hands over the whole review. */
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Switch
              label="Public link"
              hint="Publishes this whole report — every finding and rewrite — to anyone with the link."
              on={shared}
              busy={busy === "shared"}
              invert={invert}
              onChange={(v) => void toggle("shared", v)}
            />
            <Switch
              label="Listed in the community"
              hint="Publishes the scores only, in the public ranking. The report stays private."
              on={listed}
              busy={busy === "listed"}
              invert={invert}
              onChange={(v) => void toggle("listed", v)}
            />
          </div>
        )}

        {live && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "ml-auto inline-flex h-9 items-center gap-2 rounded-[8px] px-4 text-[12.5px] font-medium transition-colors duration-300",
              invert
                ? "bg-white text-ink hover:bg-paper"
                : "bg-ink text-white hover:bg-void",
            )}
          >
            <Share2 className="size-3.5" strokeWidth={2} />
            Share
          </button>
        )}
      </div>

      {owner && !shared && (
        <p
          className={cn(
            "pt-3 text-[12px] leading-[1.5]",
            invert ? "text-white/45" : "text-graphite",
          )}
        >
          This report is private. Turn on the public link to share it.
          {listed &&
            " Being listed puts your score on the ranking; it does not open the report."}
        </p>
      )}

      {notice && <p className="pt-3 text-[12px] text-orange">{notice}</p>}

      <ShareDialog
        open={open}
        onClose={() => setOpen(false)}
        host={host}
        score={score}
        url={url}
        embed={embed}
        text={text}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The dialog                                                          */
/* ------------------------------------------------------------------ */

/**
 * Every way out of this page, in one place.
 *
 * It renders into `document.body` rather than in place: the bar sits inside
 * the report, and a report is full of panels that create their own stacking
 * and clipping contexts — a dialog painted inside one of them would be
 * trimmed by it.
 */
function ShareDialog({
  open,
  onClose,
  host,
  score,
  url,
  embed,
  text,
}: {
  open: boolean;
  onClose: () => void;
  host: string;
  score: number;
  url: string;
  embed: string;
  text: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState<"link" | "embed" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [native, setNative] = useState(false);

  useEffect(() => {
    setMounted(true);
    setNative(typeof navigator !== "undefined" && "share" in navigator);
  }, []);

  /* Escape closes it, and the page underneath stops scrolling while it is
     up — otherwise the report slides around behind the panel. */
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  /* The tick is an answer, not a state — it goes away on its own. */
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  useEffect(() => {
    if (!open) {
      setCopied(null);
      setNotice(null);
    }
  }, [open]);

  const copy = useCallback(async (value: string, which: "link" | "embed") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setNotice(null);
    } catch {
      setNotice("Your browser would not let us copy. Select it by hand.");
    }
  }, []);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.button
            type="button"
            aria-label="Close"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="absolute inset-0 cursor-default bg-void/55 backdrop-blur-[3px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Share the PageWisr report for ${host}`}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EASE }}
            /* A short phone in landscape would otherwise push the copy
               controls off the bottom with no way to reach them. */
            className="hair no-bar relative max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-t-[16px] bg-white shadow-[0_24px_80px_-24px_rgba(10,10,12,0.45)] sm:rounded-[16px]"
          >
            {/* Who this is about, and what it says. */}
            <div className="flex items-start gap-4 p-5 pb-4 sm:p-6 sm:pb-5">
              <div className="min-w-0 flex-1">
                <p className="t-label text-ash">Share this report</p>
                <p className="mt-2 truncate text-[15px] font-medium tracking-[-0.015em] text-ink">
                  {host}
                </p>
                <p className="mt-1 text-[12.5px] text-graphite">
                  Scores{" "}
                  <span className="font-medium text-orange">{score}</span>
                  /100 on PageWisr
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-1 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-[8px] text-ash transition-colors duration-300 hover:bg-paper hover:text-ink"
              >
                <X className="size-4" strokeWidth={1.8} />
              </button>
            </div>

            <div className="rule-t" />

            {/* The platforms. */}
            <div className="p-5 pb-4 sm:p-6 sm:pb-5">
              <p className="t-label text-ash">Post it</p>

              <div className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2">
                {shareTargets(url, text).map((t) => {
                  const mark = BRAND_MARKS[t.key as BrandKey];
                  const Icon = mark.Icon;

                  return (
                    <a
                      key={t.key}
                      href={t.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onClose}
                      title={`Share on ${t.label}`}
                      className="group flex flex-col items-center gap-2"
                    >
                      <span
                        style={{ ["--tint" as string]: mark.tint }}
                        className="hair flex aspect-square w-full items-center justify-center rounded-[10px] bg-paper text-ink transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-transparent group-hover:bg-[var(--tint)] group-hover:text-white"
                      >
                        <Icon className="size-[18px] shrink-0" />
                      </span>
                      <span className="max-w-full truncate text-[10.5px] leading-none text-graphite transition-colors duration-300 group-hover:text-ink">
                        {t.label}
                      </span>
                    </a>
                  );
                })}
              </div>

              {native && (
                <button
                  type="button"
                  onClick={() =>
                    void navigator
                      .share({ title: `${host} on PageWisr`, text, url })
                      .catch(() => {
                        /* the sheet was dismissed */
                      })
                  }
                  className="mt-4 inline-flex h-8 items-center gap-2 text-[12px] font-medium text-graphite transition-colors duration-300 hover:text-ink"
                >
                  <Share2 className="size-3.5" strokeWidth={2} />
                  More apps on this device
                </button>
              )}
            </div>

            <div className="rule-t" />

            {/* The link itself, and the badge. */}
            <div className="p-5 pt-4 sm:p-6 sm:pt-5">
              <p className="t-label text-ash">Or copy it</p>

              <div className="hair mt-3 flex items-center gap-2 rounded-[10px] bg-paper py-1.5 pr-1.5 pl-3">
                <Link2 className="size-3.5 shrink-0 text-ash" strokeWidth={2} />
                <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-graphite">
                  {url}
                </span>
                <button
                  type="button"
                  onClick={() => void copy(url, "link")}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[7px] bg-ink px-3 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-void"
                >
                  {copied === "link" ? (
                    <Check className="size-3.5" strokeWidth={2.2} />
                  ) : null}
                  {copied === "link" ? "Copied" : "Copy"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => void copy(embedSnippet(embed, host), "embed")}
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[8px] border border-ink/15 text-[12.5px] font-medium text-ink transition-colors duration-300 hover:border-ink/40 hover:bg-ink/[0.03]"
              >
                {copied === "embed" ? (
                  <Check className="size-3.5" strokeWidth={2.2} />
                ) : (
                  <Code2 className="size-3.5" strokeWidth={2} />
                )}
                {copied === "embed"
                  ? "Snippet copied"
                  : "Copy the embed badge"}
              </button>

              <p className="mt-3 text-[11.5px] leading-[1.5] text-ash">
                The badge is a small live card of this score you can paste into
                your own site.
              </p>

              {notice && (
                <p className="mt-3 text-[12px] text-orange">{notice}</p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */

/** A switch that says what it does, not just that it is on. */
function Switch({
  label,
  hint,
  on,
  busy,
  invert,
  onChange,
}: {
  label: string;
  hint: string;
  on: boolean;
  busy: boolean;
  invert: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${label}. ${hint}`}
      disabled={busy}
      onClick={() => onChange(!on)}
      className="group flex items-center gap-2.5 disabled:opacity-60"
    >
      <span
        className={cn(
          "relative inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full transition-colors duration-300",
          on
            ? "bg-orange"
            : invert
              ? "bg-white/20"
              : "bg-ink/15",
        )}
      >
        <motion.span
          layout
          transition={{ duration: 0.25, ease: EASE }}
          className={cn(
            "absolute size-[14px] rounded-full bg-white shadow-sm",
            on ? "right-[2px]" : "left-[2px]",
          )}
        />
      </span>
      <span
        className={cn(
          "flex items-center gap-1.5 text-[12.5px] tracking-[-0.01em]",
          invert
            ? on
              ? "text-white"
              : "text-white/55 group-hover:text-white"
            : on
              ? "text-ink"
              : "text-graphite group-hover:text-ink",
        )}
      >
        {label}
        {busy && <Loader2 className="size-3 animate-spin text-orange" strokeWidth={2.2} />}
      </span>
    </button>
  );
}
