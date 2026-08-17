"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { useAuthDialog } from "@/components/auth/auth-dialog";
import { beginCheckout } from "@/lib/billing-client";
import { PLANS, type PlanKey } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** What the money buys. Short, because this is read mid-task, not browsed. */
const FEATURES = [
  "Unlimited websites",
  "Unlimited scans, as often as you ship",
  "Every run kept — before against after",
  "Score history across the whole timeline",
];

/** $9.99 × 12 = $119.88 against $99.99. */
const SAVING = "Save 17%";

type Props = {
  /**
   * Where checkout should land once it is paid — the refused scan, so the
   * upgrade finishes the job it interrupted rather than parking on the
   * billing screen. The server only honours a path on this site.
   */
  returnTo?: string;
};

/**
 * The two paid plans, offered at the moment the free one runs out.
 *
 * Deliberately here rather than a link to the pricing page: somebody who has
 * just typed an address and been turned away is one click from paying, and
 * sending them to another page to read the same two numbers loses most of
 * them. The buttons go straight to Dodo's hosted checkout — the price and the
 * product are chosen by the server from the plan name, never sent from here.
 */
export function UpgradeCards({ returnTo }: Props) {
  const [busy, setBusy] = useState<PlanKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const auth = useAuthDialog();

  const go = async (plan: PlanKey) => {
    setBusy(plan);
    setError(null);

    const res = await beginCheckout(plan, returnTo);
    if (res.ok && res.url) {
      window.location.href = res.url;
      return;
    }

    setBusy(null);

    if (!res.ok && res.code === "signin_required") {
      auth.open({
        next: returnTo,
        reason: "A subscription belongs to an account, so this needs you signed in before the checkout opens.",
      });
      return;
    }
    if (!res.ok && res.code === "already_on_plan") {
      window.location.href = "/dashboard/subscription";
      return;
    }

    setError(res.ok ? "Checkout could not be opened." : res.error);
  };

  return (
    <div className="mt-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {(["monthly", "yearly"] as const).map((key, i) => (
          <PlanCard
            key={key}
            plan={key}
            index={i}
            busy={busy === key}
            disabled={busy !== null}
            onPick={() => void go(key)}
          />
        ))}
      </div>

      {error && (
        <p className="mt-3 text-[12.5px] leading-[1.45] text-orange">{error}</p>
      )}

      <p className="mt-3 text-[12px] leading-[1.5] text-ash">
        Secure checkout by Dodo Payments. Cancel from your dashboard at any
        time — the reports you have already run stay yours either way.
      </p>
    </div>
  );
}

function PlanCard({
  plan,
  index,
  busy,
  disabled,
  onPick,
}: {
  plan: PlanKey;
  index: number;
  busy: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  const meta = PLANS[plan];
  /* The yearly card carries the weight: it is the better deal, and the dark
     surface is how the rest of the app says "this one". */
  const featured = plan === "yearly";

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE, delay: 0.06 + index * 0.07 }}
      className={cn(
        "flex flex-col rounded-[12px] p-5",
        featured
          ? "dark-zone grain bg-ink text-white"
          : "hair bg-white text-ink",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className={cn("t-label", featured ? "text-white/50" : "text-ash")}>
          {meta.label}
        </h3>
        {featured && (
          <span className="t-label rounded-[5px] bg-orange px-2 py-1 text-white">
            {SAVING}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-end gap-1.5">
        <span className="display text-[clamp(1.9rem,4vw,2.5rem)]">
          {meta.price}
        </span>
        <span
          className={cn("t-meta pb-2", featured ? "text-white/45" : "text-ash")}
        >
          {meta.period}
        </span>
      </div>

      <p
        className={cn(
          "mt-1 text-[12px] leading-[1.45]",
          featured ? "text-white/45" : "text-ash",
        )}
      >
        {meta.note}
      </p>

      <ul
        className={cn(
          "mt-5 flex-1 space-y-2.5 border-t pt-5",
          featured ? "border-white/12" : "border-ink/8",
        )}
      >
        {FEATURES.map((f) => (
          <li key={f} className="flex items-start gap-2.5">
            <Check
              className={cn(
                "mt-[3px] size-3 shrink-0",
                featured ? "text-orange" : "text-ink/40",
              )}
              strokeWidth={2.2}
            />
            <span
              className={cn(
                "text-[12.5px] leading-[1.5]",
                featured ? "text-white/75" : "text-graphite",
              )}
            >
              {f}
            </span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onPick}
        disabled={disabled}
        className={cn(
          "group mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] text-[12.5px] font-medium tracking-[-0.01em] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-60",
          featured
            ? "bg-orange text-white hover:bg-warm"
            : "bg-ink text-white hover:bg-void",
        )}
      >
        {busy ? (
          <>
            <Loader2 className="size-3.5 animate-spin" strokeWidth={2} />
            Opening checkout…
          </>
        ) : (
          <>
            Continue with {plan}
            <ArrowRight
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
              strokeWidth={2}
            />
          </>
        )}
      </button>
    </motion.article>
  );
}
