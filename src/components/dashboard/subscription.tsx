"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CreditCard,
  Loader2,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";
import { EASE } from "@/components/analyze/kit";
import { useAuthDialog } from "@/components/auth/auth-dialog";
import { DashboardShell } from "@/components/dashboard/shell";
import { SubscriptionSkeleton } from "@/components/ui/skeleton";
import {
  beginCheckout,
  cancelSubscription,
  changePlan,
  longDate,
  openBillingPortal,
  resumeSubscription,
  useSubscription,
} from "@/lib/billing-client";
import { PLANS, STATUS_LABEL, type PlanKey } from "@/lib/billing/plans";
import { useScans } from "@/lib/scans-client";
import { cn } from "@/lib/utils";

/** What each plan gets you, in the order it matters on this page. */
const PRO_FEATURES = [
  "Unlimited websites",
  "Unlimited scans, as often as you ship",
  "Every run kept, side by side — before against after",
  "Score history across the whole timeline",
];

const FREE_FEATURES = [
  "One website",
  "One full scan",
  "The complete report and its implementation guides",
];

type Notice = { tone: "ok" | "bad"; text: string } | null;

export function SubscriptionManager() {
  const { sites } = useScans();
  const { subscription, loading, signedOut, error, reload, apply } =
    useSubscription();
  const auth = useAuthDialog();

  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirming, setConfirming] = useState(false);

  /**
   * Coming back from checkout, the subscription is real before the webhook
   * that tells us about it has landed. Poll for a few seconds rather than
   * showing someone who has just paid a page that says "Free".
   */
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    /* Read from the URL directly: `useSearchParams` would drag a Suspense
       boundary onto the page for one query string. */
    if (new URLSearchParams(window.location.search).get("checkout") !== "done") {
      return;
    }
    setWaiting(true);
    window.history.replaceState(null, "", "/dashboard/subscription");
  }, []);

  useEffect(() => {
    if (!waiting) return;
    if (subscription?.pro) {
      setWaiting(false);
      setNotice({ tone: "ok", text: "You are on Pro. Scan away." });
      return;
    }
    const timer = setTimeout(reload, 2500);
    return () => clearTimeout(timer);
  }, [waiting, subscription, reload]);

  /* Ten seconds is long enough for the webhook; after that, say so plainly
     rather than spinning forever. */
  useEffect(() => {
    if (!waiting) return;
    const stop = setTimeout(() => setWaiting(false), 20_000);
    return () => clearTimeout(stop);
  }, [waiting]);

  const run = useCallback(
    async (key: string, action: () => Promise<void>) => {
      setBusy(key);
      setNotice(null);
      try {
        await action();
      } finally {
        setBusy(null);
      }
    },
    [],
  );

  const upgrade = (plan: PlanKey) =>
    run(`upgrade:${plan}`, async () => {
      const res = await beginCheckout(plan);
      if (res.ok && res.url) {
        window.location.href = res.url;
        return;
      }
      setNotice({
        tone: "bad",
        text: res.ok ? "Checkout could not be opened." : res.error,
      });
    });

  const switchTo = (plan: PlanKey) =>
    run(`switch:${plan}`, async () => {
      const res = await changePlan(plan);
      if (!res.ok) {
        setNotice({ tone: "bad", text: res.error });
        return;
      }
      if (res.subscription) apply(res.subscription);
      setNotice({
        tone: "ok",
        text: res.scheduled
          ? `You will move to the ${PLANS[plan].label.toLowerCase()} plan at the end of the period you have already paid for.`
          : `You are on the ${PLANS[plan].label.toLowerCase()} plan. The unused part of the last month was credited.`,
      });
    });

  const cancel = () =>
    run("cancel", async () => {
      const res = await cancelSubscription();
      setConfirming(false);
      if (!res.ok) {
        setNotice({ tone: "bad", text: res.error });
        return;
      }
      if (res.subscription) apply(res.subscription);
      setNotice({
        tone: "ok",
        text: "Cancelled. Pro stays on until the end of the period you have paid for.",
      });
    });

  const resume = () =>
    run("resume", async () => {
      const res = await resumeSubscription();
      if (!res.ok) {
        setNotice({ tone: "bad", text: res.error });
        return;
      }
      if (res.subscription) apply(res.subscription);
      setNotice({ tone: "ok", text: "Your subscription will renew as normal." });
    });

  const portal = () =>
    run("portal", async () => {
      const res = await openBillingPortal();
      if (res.ok && res.url) {
        window.location.href = res.url;
        return;
      }
      setNotice({
        tone: "bad",
        text: res.ok ? "The billing portal is unavailable." : res.error,
      });
    });

  if (loading) {
    return (
      <DashboardShell sites={sites} title="Subscription">
        <SubscriptionSkeleton />
      </DashboardShell>
    );
  }

  if (signedOut) {
    return (
      <DashboardShell sites={sites} title="Subscription">
        <Panel>
          <p className="display text-[22px] text-ink">Your session has ended</p>
          <p className="mt-3 text-[13.5px] leading-[1.6] text-graphite">
            Sign in again to manage your plan.
          </p>
          {/* Over the page, not away from it — this comes straight back to the
              plan someone was in the middle of managing. */}
          <button
            type="button"
            onClick={() =>
              auth.open({
                next: "/dashboard/subscription",
                reason: "Your plan is tied to your account, so this page needs you signed in to show it.",
              })
            }
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-[8px] bg-ink px-5 text-[12.5px] font-medium text-white transition-colors hover:bg-void"
          >
            Sign in
          </button>
        </Panel>
      </DashboardShell>
    );
  }

  const s = subscription;
  const pro = Boolean(s?.pro);
  const plan = s?.plan ?? null;
  const other: PlanKey = plan === "yearly" ? "monthly" : "yearly";
  const ends = longDate(s?.currentPeriodEnd ?? null);

  return (
    <DashboardShell
      sites={sites}
      title="Subscription"
      hint={pro ? "Pro" : "Free plan"}
    >
      {error && (
        <p className="hair mb-3 rounded-[10px] bg-white px-4 py-3 text-[13px] text-orange">
          {error}
        </p>
      )}

      {notice && (
        <motion.p
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className={cn(
            "hair mb-3 flex items-start gap-2.5 rounded-[10px] px-4 py-3 text-[13px] leading-[1.5]",
            notice.tone === "ok" ? "bg-white text-ink" : "bg-white text-orange",
          )}
        >
          {notice.tone === "ok" ? (
            <Check className="mt-[3px] size-3.5 shrink-0 text-orange" strokeWidth={2.4} />
          ) : (
            <X className="mt-[3px] size-3.5 shrink-0" strokeWidth={2.4} />
          )}
          {notice.text}
        </motion.p>
      )}

      {waiting && (
        <p className="hair mb-3 flex items-center gap-2.5 rounded-[10px] bg-white px-4 py-3 text-[13px] text-graphite">
          <Loader2 className="size-3.5 animate-spin text-orange" strokeWidth={2} />
          Confirming your payment with Dodo Payments…
        </p>
      )}

      {/* Said before the card rather than inside it: somebody whose payment
          failed should not have to work out why the plan looks different. */}
      {s?.paymentIssue && (
        <motion.p
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="hair mb-3 flex items-start gap-2.5 rounded-[10px] bg-white px-4 py-3 text-[13px] leading-[1.55] text-ink"
        >
          <TriangleAlert
            className="mt-[3px] size-3.5 shrink-0 text-orange"
            strokeWidth={2.2}
          />
          <span>
            That payment did not go through, so the plan change did not
            complete. Nothing has been taken away — you keep the{" "}
            {plan ? PLANS[plan].label.toLowerCase() : "plan"} you already paid
            for until {ends ?? "it runs out"}. Update your card to carry on
            after that.
          </span>
        </motion.p>
      )}

      {s && !s.billingReady && (
        <p className="hair mb-3 rounded-[10px] bg-white px-4 py-3 text-[13px] leading-[1.5] text-graphite">
          Payments are not configured on this deployment, so upgrading is
          unavailable. Set <code className="t-meta">DODO_PAYMENTS_API_KEY</code>{" "}
          and the two product ids to switch it on.
        </p>
      )}

      {/* ---- the plan you are on ---- */}
      <Panel dark={pro}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <span
              className={cn("t-label", pro ? "text-white/50" : "text-ash")}
            >
              Current plan
            </span>
            <p
              className={cn(
                "display mt-3 text-[clamp(1.6rem,3vw,2.2rem)]",
                pro ? "text-white" : "text-ink",
              )}
            >
              {pro && plan ? PLANS[plan].label : "Free"}
            </p>

            <p
              className={cn(
                "mt-3 max-w-[46ch] text-[13.5px] leading-[1.55]",
                pro ? "text-white/60" : "text-graphite",
              )}
            >
              {pro
                ? s?.paymentIssue
                  ? `The period you have paid for runs to ${ends ?? "the end of the month"}. It will not renew until the payment is sorted out.`
                  : s?.cancelAtPeriodEnd
                    ? `Cancelled. Pro stays on until ${ends ?? "the end of the period"}, then this account returns to the free plan.`
                    : ends
                      ? `Renews on ${ends}.`
                      : "Active."
                : "One website and one scan, free forever. Pro re-scans as often as you ship and keeps every run to compare."}
            </p>
          </div>

          <div className="flex flex-col items-end gap-3">
            {pro && plan && (
              <span className="display text-[26px] text-white">
                {PLANS[plan].price}
                <span className="t-meta ml-1 text-white/45">
                  {PLANS[plan].period}
                </span>
              </span>
            )}
            {s?.status && (
              <span
                className={cn(
                  "t-label rounded-[5px] px-2 py-1.5",
                  pro
                    ? s.cancelAtPeriodEnd
                      ? "bg-white/12 text-white/70"
                      : "bg-orange text-white"
                    : "bg-ink/[0.06] text-ash",
                )}
              >
                {STATUS_LABEL[s.status]}
              </span>
            )}
          </div>
        </div>

        <ul
          className={cn(
            "mt-8 grid gap-3 border-t pt-7 sm:grid-cols-2",
            pro ? "border-white/12" : "border-ink/8",
          )}
        >
          {(pro ? PRO_FEATURES : FREE_FEATURES).map((f, i) => (
            <motion.li
              key={f}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE, delay: 0.2 + i * 0.06 }}
              className="flex items-start gap-3"
            >
              <Check
                className={cn(
                  "mt-[3px] size-3.5 shrink-0",
                  pro ? "text-orange" : "text-ink/40",
                )}
                strokeWidth={2.2}
              />
              <span
                className={cn(
                  "text-[13.5px] leading-[1.5]",
                  pro ? "text-white/75" : "text-graphite",
                )}
              >
                {f}
              </span>
            </motion.li>
          ))}
        </ul>

        {/* ---- what you can do about it ---- */}
        {pro && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: 0.45 }}
            className="mt-8 flex flex-wrap items-center gap-2 border-t border-white/12 pt-7"
          >
            {s?.paymentIssue ? (
              /* There is no live subscription behind this — only paid time.
                 Switching plans and cancelling both need one and would come
                 back as an error, so neither is offered. Fixing the card and
                 subscribing again are the two things that actually work. */
              <>
                <Action
                  onClick={portal}
                  busy={busy === "portal"}
                  disabled={Boolean(busy)}
                  tone="light"
                  icon={<CreditCard className="size-3.5" strokeWidth={1.8} />}
                >
                  Update payment method
                </Action>
                {plan && (
                  <Action
                    onClick={() => upgrade(plan)}
                    busy={busy === `upgrade:${plan}`}
                    disabled={Boolean(busy)}
                    tone="ghost-light"
                    icon={<RotateCcw className="size-3.5" strokeWidth={2} />}
                  >
                    Start {PLANS[plan].label.toLowerCase()} again
                  </Action>
                )}
              </>
            ) : (
              <>
                <Action
                  onClick={() => switchTo(other)}
                  busy={busy === `switch:${other}`}
                  disabled={Boolean(busy)}
                  tone="light"
                  icon={<ArrowUpRight className="size-3.5" strokeWidth={2} />}
                >
                  {other === "yearly"
                    ? "Switch to yearly — $99.99"
                    : "Switch to monthly — $9.99"}
                </Action>

                <Action
                  onClick={portal}
                  busy={busy === "portal"}
                  disabled={Boolean(busy)}
                  tone="ghost-light"
                  icon={<CreditCard className="size-3.5" strokeWidth={1.8} />}
                >
                  Invoices & payment method
                </Action>

                {s?.cancelAtPeriodEnd ? (
                  <Action
                    onClick={resume}
                    busy={busy === "resume"}
                    disabled={Boolean(busy)}
                    tone="ghost-light"
                    icon={<RotateCcw className="size-3.5" strokeWidth={2} />}
                  >
                    Keep my subscription
                  </Action>
                ) : confirming ? (
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] text-white/55">
                      Cancel at the end of the period?
                    </span>
                    <Action
                      onClick={cancel}
                      busy={busy === "cancel"}
                      disabled={Boolean(busy)}
                      tone="orange"
                    >
                      Yes, cancel
                    </Action>
                    <Action
                      onClick={() => setConfirming(false)}
                      tone="ghost-light"
                      disabled={Boolean(busy)}
                    >
                      Keep it
                    </Action>
                  </span>
                ) : (
                  <Action
                    onClick={() => setConfirming(true)}
                    tone="ghost-light"
                    disabled={Boolean(busy)}
                  >
                    Cancel subscription
                  </Action>
                )}
              </>
            )}
          </motion.div>
        )}
      </Panel>

      {/* ---- the free allowance, spelled out ---- */}
      {!pro && s && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Panel small delay={0.1}>
            <span className="t-label text-ash">Scans used</span>
            <p className="display mt-3 text-[28px] text-ink">
              {s.freeScansUsed}
              <span className="text-ash">/{s.freeScansLimit}</span>
            </p>
            <p className="mt-2 text-[12.5px] leading-[1.5] text-graphite">
              {s.freeScansUsed >= s.freeScansLimit
                ? "Your free scan has been used."
                : "Your free scan is still available."}
            </p>
          </Panel>
          <Panel small delay={0.17}>
            <span className="t-label text-ash">Website</span>
            <p className="display mt-3 truncate text-[22px] text-ink">
              {s.freeSite ?? "—"}
            </p>
            <p className="mt-2 text-[12.5px] leading-[1.5] text-graphite">
              {s.freeSite
                ? "The free plan covers this one site."
                : "The first site you scan becomes the one this plan covers."}
            </p>
          </Panel>
        </div>
      )}

      {/* ---- upgrading ---- */}
      {!pro && (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {(["monthly", "yearly"] as const).map((key, i) => (
            <Panel key={key} small delay={0.24 + i * 0.07}>
              <div className="flex items-center justify-between gap-4">
                <span className="t-label text-ash">{PLANS[key].label}</span>
                {key === "yearly" && (
                  <span className="t-label rounded-[5px] bg-orange px-2 py-1 text-white">
                    Save 17%
                  </span>
                )}
              </div>

              <p className="display mt-6 text-[clamp(1.9rem,3vw,2.4rem)] text-ink">
                {PLANS[key].price}
                <span className="t-meta ml-1 text-ash">
                  {PLANS[key].period}
                </span>
              </p>
              <p className="mt-2 text-[12.5px] text-ash">{PLANS[key].note}</p>

              <Action
                onClick={() => upgrade(key)}
                busy={busy === `upgrade:${key}`}
                disabled={Boolean(busy) || !s?.billingReady}
                tone={key === "yearly" ? "orange" : "ink"}
                className="mt-7 w-full"
                icon={<ArrowRight className="size-3.5" strokeWidth={2} />}
              >
                Upgrade to {key}
              </Action>
            </Panel>
          ))}
        </div>
      )}

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.42 }}
        className="mt-4 flex items-start gap-2.5 px-1 text-[12px] leading-[1.5] text-ash"
      >
        <ShieldCheck className="mt-[2px] size-3.5 shrink-0" strokeWidth={1.8} />
        Payments, invoices and cards are handled by Dodo Payments. PageWisr
        never sees your card details.
      </motion.p>
    </DashboardShell>
  );
}

/* ---------------------------------------------------------------------- */

function Panel({
  children,
  dark = false,
  small = false,
  delay = 0,
}: {
  children: React.ReactNode;
  dark?: boolean;
  small?: boolean;
  /** Panels on this page arrive in reading order rather than all at once. */
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE, delay }}
      className={cn(
        "rounded-[14px]",
        small ? "p-5 md:p-6" : "p-6 md:p-8",
        dark ? "dark-zone grain bg-ink text-white" : "hair bg-white text-ink",
      )}
    >
      {children}
    </motion.div>
  );
}

/** One button, in the four tones this page needs. */
function Action({
  children,
  onClick,
  busy = false,
  disabled = false,
  tone = "ink",
  icon,
  className,
}: {
  children: React.ReactNode;
  onClick: () => void;
  busy?: boolean;
  disabled?: boolean;
  tone?: "ink" | "orange" | "light" | "ghost-light";
  icon?: React.ReactNode;
  className?: string;
}) {
  const tones = {
    ink: "bg-ink text-white hover:bg-void",
    orange: "bg-orange text-white hover:bg-warm",
    light: "bg-white text-ink hover:bg-paper",
    "ghost-light":
      "border border-white/20 text-white/80 hover:border-white/45 hover:text-white",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-[8px] px-4 text-[12.5px] font-medium tracking-[-0.01em] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-55",
        tones[tone],
        className,
      )}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} /> : icon}
      {children}
    </button>
  );
}
