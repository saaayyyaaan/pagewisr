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
import { Loader2, X } from "lucide-react";
import { signIn } from "next-auth/react";
import { LogoPlate } from "@/components/ui/marks";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Where signing in leads when the caller has nowhere particular in mind. */
const AFTER_SIGN_IN = "/dashboard";

type OpenOptions = {
  /**
   * Where to land once Google hands them back.
   *
   * Left out, it is the dashboard. Somebody who has just signed in almost
   * always wants their own workspace, and the marketing page they happened to
   * be reading when they pressed the button is the least useful place to put
   * them. Callers that were in the middle of something — a typed address on
   * /analyze, a checkout — pass the way back explicitly.
   */
  next?: string;
  /** Only changes the wording — Google is the only door either way. */
  intent?: "signin" | "signup";
  /** One line saying why they are being asked, when there is a reason. */
  reason?: string;
};

type AuthDialogApi = {
  open: (options?: OpenOptions) => void;
  close: () => void;
};

/* The fallback matters: a subtree rendered outside the provider should still
   be able to sign somebody in, rather than have a dead button. */
const AuthDialogContext = createContext<AuthDialogApi>({
  open: (options) => {
    if (typeof window === "undefined") return;
    const next = options?.next ?? AFTER_SIGN_IN;
    window.location.assign(`/signin?next=${encodeURIComponent(next)}`);
  },
  close: () => {},
});

/** Opens the sign-in dialog from anywhere on the page. */
export const useAuthDialog = () => useContext(AuthDialogContext);

/**
 * Signing in, without leaving the page you are on.
 *
 * It used to be a route of its own, which meant every sign-in threw away
 * whatever the visitor was in the middle of — a typed address, a scroll
 * position, a report they were reading — and then had to find its way back.
 * A dialog keeps the page underneath intact, so cancelling costs nothing and
 * finishing returns to exactly where it started.
 *
 * `/signin` still exists: it is what next-auth redirects to on an error, and
 * it is the way in for a browser with no JavaScript.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<OpenOptions | null>(null);

  const open = useCallback((next?: OpenOptions) => setOptions(next ?? {}), []);
  const close = useCallback(() => setOptions(null), []);

  const api = useMemo(() => ({ open, close }), [open, close]);

  return (
    <AuthDialogContext.Provider value={api}>
      {children}
      <AuthDialog options={options} onClose={close} />
    </AuthDialogContext.Provider>
  );
}

function AuthDialog({
  options,
  onClose,
}: {
  options: OpenOptions | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => setMounted(true), []);

  const open = Boolean(options);
  const signup = options?.intent === "signup";

  /* Escape closes it, and the page underneath stops scrolling while it is up. */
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

  /* A dialog that was closed mid-redirect must not reopen still spinning. */
  useEffect(() => {
    if (!open) setBusy(false);
  }, [open]);

  if (!mounted) return null;

  const go = () => {
    setBusy(true);
    void signIn("google", {
      redirectTo: options?.next ?? AFTER_SIGN_IN,
    }).catch(() => setBusy(false));
  };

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
            aria-label={signup ? "Create your account" : "Sign in to PageWisr"}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="dark-zone grain panel relative w-full max-w-[420px] overflow-hidden rounded-t-[16px] bg-void text-white sm:rounded-[16px]"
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
                {signup ? "Create your account." : "Welcome back."}
                <br />
                <span className="text-white/40 italic">
                  {signup ? "It takes one click." : "Pick up where you left off."}
                </span>
              </h2>

              <p className="mt-4 text-[13.5px] leading-[1.6] text-white/55">
                {options?.reason ??
                  "An account keeps every report, remembers what each site scored, and shows you what your changes were worth."}
              </p>

              {/* Google is the only way in, so there is nothing to choose
                  between and no form to fill in. */}
              <button
                type="button"
                onClick={go}
                disabled={busy}
                className="mt-7 inline-flex h-11 w-full items-center justify-center gap-3 rounded-[9px] bg-white px-5 text-[13.5px] font-medium text-ink transition-colors duration-300 hover:bg-paper disabled:opacity-70"
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" strokeWidth={2.2} />
                ) : (
                  <GoogleMark />
                )}
                {busy ? "Opening Google…" : "Continue with Google"}
              </button>

              <p className="mt-4 text-[11.5px] leading-[1.5] text-white/35">
                We only ever read your name, email and profile picture.
              </p>

              {/* The terms somebody is agreeing to, one click away rather than
                  named and left unreachable. */}
              <p className="mt-6 border-t border-white/10 pt-5 text-[11.5px] leading-[1.6] text-white/40">
                By continuing you agree to our{" "}
                <Link
                  href="/terms"
                  onClick={onClose}
                  className="link-underline text-white/70 transition-colors hover:text-white"
                >
                  Terms of Service
                </Link>
                ,{" "}
                <Link
                  href="/privacy"
                  onClick={onClose}
                  className="link-underline text-white/70 transition-colors hover:text-white"
                >
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link
                  href="/refunds"
                  onClick={onClose}
                  className="link-underline text-white/70 transition-colors hover:text-white"
                >
                  Refund Policy
                </Link>
                .
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.95-2.91l-3.88-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.28a12 12 0 0 0 0 10.76l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.62l3.99 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}
