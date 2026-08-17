"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Check, X } from "lucide-react";
import { LogoPlate } from "@/components/ui/marks";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The destinations that do not exist for a visitor behind the waitlist.
 *
 * One list, consulted by everything that can link somewhere — `Button`,
 * `WaitlistLink`, the nav — because a dozen call sites each deciding for
 * themselves is a dozen chances to miss one. Everything else stays a real
 * link: the pricing anchor, the community ranking, the legal pages. The
 * product is still meant to be read, just not used.
 */
const GATED = ["/analyze", "/dashboard", "/signin"];

export const isGatedHref = (href: string) =>
  GATED.some(
    (g) => href === g || href.startsWith(`${g}/`) || href.startsWith(`${g}?`),
  );

/**
 * The waitlist, as the page experiences it.
 *
 * `active` is decided on the server — see `waitlistActive()` — and handed down
 * once from the root layout. Nothing here is a permission: the app's real
 * gates are server-side, and this only decides what a button does. A visitor
 * who edited this flag in their own browser would get a sign-in dialog that
 * leads to a dashboard that redirects them straight back out.
 */

type WaitlistApi = {
  /** Whether this visitor is being held at the door. */
  active: boolean;
  /** Opens the dialog. `source` records which button was pressed. */
  open: (source?: string) => void;
  close: () => void;
};

const WaitlistContext = createContext<WaitlistApi>({
  active: false,
  open: () => {},
  close: () => {},
});

export const useWaitlist = () => useContext(WaitlistContext);

export function WaitlistProvider({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const [source, setSource] = useState<string | null>(null);

  const open = useCallback(
    (from?: string) => setSource(from ?? "button"),
    [],
  );
  const close = useCallback(() => setSource(null), []);

  const api = useMemo(
    () => ({ active, open, close }),
    [active, open, close],
  );

  return (
    <WaitlistContext.Provider value={api}>
      {children}
      {active && <WaitlistDialog source={source} onClose={close} />}
    </WaitlistContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Submitting                                                          */
/* ------------------------------------------------------------------ */

type State = "idle" | "busy" | "joined" | "already" | "error";

/**
 * One submit, shared by the inline forms and the dialog, so the three places
 * somebody can join cannot end up disagreeing about what happened.
 */
function useJoin(source: string) {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  const join = useCallback(
    async (email: string) => {
      if (!email.trim()) return;
      setState("busy");

      try {
        const response = await fetch("/api/waitlist", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email,
            source,
            path:
              typeof window === "undefined" ? null : window.location.pathname,
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          ok?: boolean;
          already?: boolean;
          error?: string;
        };

        if (!response.ok || !data.ok) {
          setMessage(data.error ?? "Something went wrong. Try again.");
          setState("error");
          return;
        }

        setState(data.already ? "already" : "joined");
      } catch {
        setMessage("No connection. Try again in a moment.");
        setState("error");
      }
    },
    [source],
  );

  /* An error is a state you have to be able to leave, or the field is dead
     until the page reloads. */
  const reset = useCallback(() => {
    setState("idle");
    setMessage("");
  }, []);

  return { state, message, join, reset };
}

const DONE = {
  joined: "You are on the list. We will email you the moment it opens.",
  already: "You are already on the list — we have not forgotten you.",
} as const;

/* ------------------------------------------------------------------ */
/* The inline form                                                     */
/* ------------------------------------------------------------------ */

/**
 * The email field, sized and coloured to stand exactly where the CTA it
 * replaced used to stand.
 *
 * The hero and the closing section get this rather than a button that opens a
 * dialog: they are the two places where somebody has already decided, and
 * putting a modal between a decision and a text field loses people for no
 * reason. Every other CTA on the page opens the dialog, because those buttons
 * are scattered mid-section where a form would not fit.
 */
export function WaitlistForm({
  source,
  cta = "Join the waitlist",
  tone = "dark",
  className = "",
}: {
  source: string;
  cta?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const [email, setEmail] = useState("");
  const [focused, setFocused] = useState(false);
  const { state, message, join, reset } = useJoin(source);

  const done = state === "joined" || state === "already";
  const dark = tone === "dark";

  return (
    <div className={`relative w-full ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.p
            key="done"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: EASE }}
            className={`flex items-center justify-center gap-2.5 rounded-[12px] border px-4 py-3.5 text-[13.5px] leading-[1.5] ${
              dark
                ? "border-white/12 bg-white/[0.06] text-white/75 backdrop-blur-md"
                : "border-ink/10 bg-ink/[0.03] text-graphite"
            }`}
          >
            <span
              aria-hidden
              className="grid size-4 shrink-0 place-items-center rounded-full bg-orange text-white"
            >
              <Check className="size-2.5" strokeWidth={4} />
            </span>
            {DONE[state]}
          </motion.p>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            onSubmit={(e) => {
              e.preventDefault();
              void join(email);
            }}
            className="relative"
          >
            {/* the ring only lights when the field is live — same behaviour as
                the URL field this stands in for */}
            {dark && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute -inset-[3px] rounded-[15px] bg-white/20 blur-md"
                animate={{ opacity: focused ? 1 : 0 }}
                transition={{ duration: 0.35, ease: EASE }}
              />
            )}

            <div
              className={`relative flex items-center gap-2 rounded-[12px] border p-1.5 transition-colors duration-300 ${
                dark
                  ? `bg-white/[0.06] backdrop-blur-md ${
                      focused ? "border-white/30" : "border-white/12"
                    }`
                  : `bg-white ${focused ? "border-ink/30" : "border-ink/12"}`
              }`}
            >
              <label htmlFor={`wl-${source}`} className="sr-only">
                Your email address
              </label>
              <input
                id={`wl-${source}`}
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (state === "error") reset();
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="you@company.com"
                inputMode="email"
                autoComplete="email"
                className={`min-w-0 flex-1 bg-transparent px-3 text-[15px] tracking-[-0.02em] outline-none ${
                  dark
                    ? "text-white placeholder:text-white/25"
                    : "text-ink placeholder:text-ash/60"
                }`}
              />
              <button
                type="submit"
                disabled={state === "busy"}
                className="group relative inline-flex h-10 shrink-0 items-center gap-2 overflow-hidden rounded-[9px] bg-orange px-4 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-warm disabled:opacity-80"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {state === "busy" ? "Adding" : cta}
                  {state === "busy" ? (
                    <motion.span
                      className="block size-3.5 rounded-full border-[1.6px] border-white/30 border-t-white"
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 0.8,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    />
                  ) : (
                    <ArrowUp
                      className="size-3.5 rotate-45 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={2.2}
                    />
                  )}
                </span>
                <span className="pointer-events-none absolute inset-0 translate-x-[-120%] bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.35),transparent)] transition-transform duration-700 group-hover:translate-x-[120%]" />
              </button>
            </div>

            <AnimatePresence>
              {state === "error" && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`absolute top-full left-1 mt-2 text-[12px] ${
                    dark ? "text-orange" : "text-orange"
                  }`}
                >
                  {message}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The dialog                                                          */
/* ------------------------------------------------------------------ */

/**
 * What every other CTA on the page opens.
 *
 * Built on the same frame as the sign-in dialog it replaces — same panel, same
 * entrance, same close affordance — so a page that is running behind a
 * waitlist still feels like the same product rather than a holding page
 * somebody bolted on.
 */
function WaitlistDialog({
  source,
  onClose,
}: {
  source: string | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const open = source !== null;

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

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[130] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.button
            type="button"
            aria-label="Close"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="absolute inset-0 cursor-default bg-void/60 backdrop-blur-[3px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Join the PageWisr waitlist"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="dark-zone grain panel relative w-full max-w-[440px] overflow-hidden rounded-t-[16px] bg-void text-white sm:rounded-[16px]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 z-10 inline-flex size-8 items-center justify-center rounded-[8px] text-white/45 transition-colors duration-300 hover:bg-white/[0.08] hover:text-white"
            >
              <X className="size-4" strokeWidth={1.8} />
            </button>

            <div className="relative p-7 sm:p-8">
              <LogoPlate />

              <h2 className="display mt-6 text-[clamp(1.5rem,4.6vw,1.95rem)] leading-[1.1]">
                Not open yet.
                <br />
                <span className="text-white/40 italic">Be first through.</span>
              </h2>

              <p className="mt-4 text-[13.5px] leading-[1.6] text-white/55">
                PageWisr is in private build. Leave your email and we will let
                you in as soon as there is room — no queue jumping, no spam,
                one message when it opens.
              </p>

              <div className="mt-7">
                <WaitlistForm
                  source={source ?? "dialog"}
                  cta="Join"
                  tone="dark"
                />
              </div>

              <p className="mt-4 text-[11.5px] leading-[1.5] text-white/35">
                One email, when it opens. Nothing else, ever.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/**
 * A link that becomes an ask when there is nothing on the other end.
 *
 * The landing page's CTAs mostly go through `Button`, which handles this
 * itself. This is for the ones that do not: hand-styled anchors on the
 * community cards, the shared report page and the about page, each with its
 * own classes and its own icon. They keep all of it — only the destination
 * changes, from a page that would redirect them home to a dialog that asks
 * for an address.
 *
 * A plain `Link` for anything ungated, so it is safe to use everywhere and
 * there is no second rule to remember.
 */
export function WaitlistLink({
  href,
  source,
  className = "",
  children,
  waitlistLabel,
}: {
  href: string;
  source: string;
  className?: string;
  children: React.ReactNode;
  /** Stands in for the whole contents while the door is shut, icon included —
      "Scan my site free →" has no honest short form once there is nothing to
      scan with. */
  waitlistLabel?: React.ReactNode;
}) {
  const { active, open } = useWaitlist();

  if (active && isGatedHref(href)) {
    return (
      <button type="button" onClick={() => open(source)} className={className}>
        {waitlistLabel ?? children}
      </button>
    );
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
