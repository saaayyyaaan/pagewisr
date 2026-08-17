"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Copy, Loader2 } from "lucide-react";
import type { WaitlistEntry } from "@/lib/db/waitlist";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The switch, and everybody it has collected.
 *
 * The only interactive part of the admin page, so it is the only part that is
 * client code. Whether the person looking at it is allowed to be here was
 * decided on the server — twice: once by the page that renders this, and again
 * by the route the toggle posts to, because a page guarding a button does not
 * guard the endpoint behind it.
 */
export function WaitlistAdmin({
  enabled,
  entries,
  count,
}: {
  enabled: boolean;
  entries: WaitlistEntry[];
  count: number;
}) {
  const router = useRouter();
  const [on, setOn] = useState(enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const flip = async () => {
    const next = !on;
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(data.error ?? "Could not save that.");
        return;
      }

      setOn(next);
      /* The nav, the hero and every CTA on the site read this on the server,
         so the page they are on has to be asked for again to change. */
      router.refresh();
    } catch {
      setError("No connection. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(
        entries.map((e) => e.email).join("\n"),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("The browser would not let us copy.");
    }
  };

  return (
    <>
      {/* ---------------- the switch ---------------- */}
      <div className="panel hair bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            <p className="t-label text-ash">The door</p>
            <h2 className="display mt-3 text-[clamp(1.3rem,3.4vw,1.7rem)] text-ink">
              {on ? "Waitlist is up." : "Site is open."}
            </h2>
            <p className="mt-2 max-w-[440px] text-[13.5px] leading-[1.6] text-graphite">
              {on
                ? "Everyone but you sees the landing page with email capture in place of every call to action. Analyze, the dashboard and billing all refuse."
                : "Everyone can sign in, scan and pay. The waitlist form is gone from the page and the signup route stays open."}
            </p>
          </div>

          <button
            type="button"
            onClick={flip}
            disabled={busy}
            role="switch"
            aria-checked={on}
            aria-label="Waitlist"
            className={`relative inline-flex h-[34px] w-[62px] shrink-0 items-center rounded-full transition-colors duration-300 disabled:opacity-60 ${
              on ? "bg-orange" : "bg-ink/15"
            }`}
          >
            <motion.span
              layout
              transition={{ duration: 0.3, ease: EASE }}
              className={`grid size-[26px] place-items-center rounded-full bg-white shadow-[0_2px_8px_-2px_rgba(0,0,0,0.4)] ${
                on ? "ml-[32px]" : "ml-[4px]"
              }`}
            >
              {busy && (
                <Loader2 className="size-3 animate-spin text-ash" strokeWidth={2.4} />
              )}
            </motion.span>
          </button>
        </div>

        {error && <p className="mt-4 text-[12.5px] text-orange">{error}</p>}
      </div>

      {/* ---------------- who is waiting ---------------- */}
      <div className="panel hair mt-3 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline p-6 md:p-8">
          <div>
            <p className="t-label text-ash">Signed up</p>
            <p className="display mt-2 text-[clamp(1.6rem,4vw,2.2rem)] text-ink tabular-nums">
              {count}
            </p>
          </div>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={copyAll}
              className="inline-flex h-[38px] items-center gap-2 rounded-[7px] border border-ink/15 px-4 text-[12.5px] font-medium text-ink transition-colors duration-300 hover:border-ink/40 hover:bg-ink/[0.03]"
            >
              {copied ? (
                <Check className="size-3.5" strokeWidth={2} />
              ) : (
                <Copy className="size-3.5" strokeWidth={1.8} />
              )}
              {copied ? "Copied" : "Copy all addresses"}
            </button>
          )}
        </div>

        {entries.length === 0 ? (
          <p className="p-6 text-[13.5px] text-graphite md:p-8">
            Nobody yet. The form is on the landing page — hero, closing section
            and every button in between.
          </p>
        ) : (
          <ul>
            {entries.map((e) => (
              <li
                key={e.email}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-hairline px-6 py-3.5 last:border-0 md:px-8"
              >
                <span className="text-[13.5px] tracking-[-0.01em] text-ink">
                  {e.email}
                </span>
                <span className="t-meta flex items-center gap-3 text-ash">
                  <span className="rounded-[4px] bg-ink/[0.05] px-1.5 py-[2px] text-[10px] tracking-[0.04em] uppercase">
                    {e.source}
                  </span>
                  <time dateTime={e.at} className="tabular-nums">
                    {new Date(e.at).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
