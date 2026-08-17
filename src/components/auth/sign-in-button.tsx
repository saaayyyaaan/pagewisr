"use client";

import { useAuthDialog } from "@/components/auth/auth-dialog";
import { cn } from "@/lib/utils";

/**
 * The way in, wherever it appears.
 *
 * It opens the dialog rather than navigating: signing in should not cost you
 * the page you were on. Where it lands afterwards is decided at the moment it
 * is pressed — the current page, unless a caller says otherwise.
 */
export function SignInButton({
  label = "Sign in",
  intent = "signin",
  next,
  reason,
  className,
  onDone,
}: {
  label?: string;
  intent?: "signin" | "signup";
  next?: string;
  reason?: string;
  className?: string;
  /** Lets a menu close itself as the dialog opens. */
  onDone?: () => void;
}) {
  const auth = useAuthDialog();

  return (
    <button
      type="button"
      onClick={() => {
        onDone?.();
        auth.open({ intent, next, reason });
      }}
      /* No display utility of its own: `cn` is a plain concatenator with no
         tailwind-merge, so a caller that needs `hidden sm:inline-flex` cannot
         override an `inline-flex` baked in here. Callers say how it shows. */
      className={cn(
        "h-[32px] shrink-0 items-center rounded-[7px] bg-white px-3.5 text-[11.5px] font-medium tracking-[-0.01em] whitespace-nowrap text-ink transition-colors duration-300 hover:bg-paper",
        className,
      )}
    >
      {label}
    </button>
  );
}
