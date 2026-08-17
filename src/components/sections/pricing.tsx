"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, Minus } from "lucide-react";
import { Label } from "@/components/ui/marks";
import { Button } from "@/components/ui/button";
import { Reveal, RevealLines, Stagger, StaggerItem, part } from "@/components/ui/reveal";
import { useAuthDialog } from "@/components/auth/auth-dialog";
import { useWaitlist } from "@/components/waitlist/waitlist";
import { beginCheckout } from "@/lib/billing-client";
import { pricing, type Billing } from "@/lib/data";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** $9.99 × 12 = $119.88 against $99.99 — a shade under 17%. */
const YEARLY_SAVING = "Save 17%";

/** Answered here rather than in the FAQ, because it decides the purchase. */
const NOTES = [
  "A scan is one full run of the agent over one page.",
  "Upgrade whenever the free report runs out of road.",
  "Cancel from the dashboard. The reports stay yours.",
];

/**
 * Straight into Dodo's hosted checkout.
 *
 * The plan is sent as a name, never as a price or a product id — the server
 * decides what that name costs. A visitor who is not signed in is sent to sign
 * in first, and one who already pays is sent to the page where they can change
 * their plan instead of buying a second subscription.
 */
function CheckoutButton({ billing, label }: { billing: Billing; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const auth = useAuthDialog();
  const waitlist = useWaitlist();

  const go = async () => {
    /* Nobody is buying a subscription to something they cannot open yet. The
       server refuses the checkout anyway — see the guard in
       /api/billing/checkout — so this is only about asking for the right thing
       instead of showing them a 403. */
    if (waitlist.active) {
      waitlist.open("pricing");
      return;
    }

    setBusy(true);
    setError(null);

    const res = await beginCheckout(billing);
    if (res.ok && res.url) {
      window.location.href = res.url;
      return;
    }
    if (!res.ok && res.code === "signin_required") {
      /* Not a detour — the dialog opens over the pricing table, and signing in
         lands on the subscription page ready to buy. */
      setBusy(false);
      auth.open({
        next: "/dashboard/subscription",
        reason: "A subscription belongs to an account, so this needs you signed in before the checkout opens.",
      });
      return;
    }
    if (!res.ok && res.code === "already_on_plan") {
      window.location.href = "/dashboard/subscription";
      return;
    }

    setBusy(false);
    setError(res.ok ? "Checkout could not be opened." : res.error);
  };

  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="group inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-[7px] bg-orange px-5.5 text-[13px] font-medium tracking-[-0.01em] text-white transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-warm hover:scale-[1.015] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100"
      >
        {busy && <Loader2 className="size-3.5 animate-spin" strokeWidth={2} />}
        {waitlist.active
          ? "Join the waitlist"
          : busy
            ? "Opening checkout…"
            : label}
      </button>
      {error && (
        <p className="mt-3 text-[12.5px] leading-[1.45] text-orange">{error}</p>
      )}
    </div>
  );
}

export function Pricing() {
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <section id="pricing" className="bg-white section-y">
      <div className="shell">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-2">
            <Reveal>
              <Label>Pricing</Label>
            </Reveal>
          </div>
          <div className="lg:col-span-7">
            <h2 className="display t-medium">
              <RevealLines
                lines={[
                  <span key="1">Free to find out.</span>,
                  <span key="2" className="text-ash italic">
                    $9.99 to keep improving.
                  </span>,
                ]}
              />
            </h2>
          </div>
          <div className="flex items-end lg:col-span-3">
            <Reveal delay={0.15}>
              <p className="measure-sm text-[13.5px] leading-[1.55] text-graphite">
                One site, one full report, no card — that is the free plan, and
                it is the whole report. Pro is for when you start shipping the
                fixes and want to watch the score move.
              </p>
            </Reveal>
          </div>
        </div>

        {/* monthly / yearly.

            The pill is a layout animation rather than two background swaps, so
            the selection slides between the two words instead of blinking from
            one to the other. */}
        <Reveal className="mt-12 md:mt-16">
          <div className="flex flex-wrap items-center gap-3">
            <div className="hair inline-flex items-center gap-1 rounded-[10px] bg-offwhite p-1">
              {(["monthly", "yearly"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBilling(b)}
                  aria-pressed={billing === b}
                  className={cn(
                    "relative rounded-[7px] px-3.5 py-2 text-[12.5px] tracking-[-0.01em] capitalize transition-colors duration-300",
                    billing === b ? "text-ink" : "text-ash hover:text-ink",
                  )}
                >
                  {billing === b && (
                    <motion.span
                      layoutId="billing-pill"
                      className="absolute inset-0 rounded-[7px] bg-white shadow-[0_2px_10px_-6px_rgba(0,0,0,0.5)]"
                      transition={{ duration: 0.4, ease: EASE }}
                    />
                  )}
                  <span className="relative">{b}</span>
                </button>
              ))}
            </div>

            <span
              className={cn(
                "t-label rounded-[5px] px-2 py-1.5 transition-colors duration-300",
                billing === "yearly"
                  ? "bg-orange text-white"
                  : "bg-ink/[0.06] text-ash",
              )}
            >
              {YEARLY_SAVING}
            </span>
          </div>
        </Reveal>

        <Stagger className="mt-4 grid gap-3 lg:grid-cols-2">
          {pricing.map((plan) => (
            <StaggerItem key={plan.name}>
              <article
                className={cn(
                  "group flex h-full flex-col rounded-[14px] p-6 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 md:p-8",
                  plan.featured
                    ? "dark-zone grain bg-ink text-white hover:shadow-[0_28px_60px_-40px_rgba(0,0,0,0.9)]"
                    : "hair bg-white text-ink hover:shadow-[0_20px_50px_-40px_rgba(0,0,0,0.6)]",
                )}
              >
                <motion.div
                  variants={part}
                  className="flex items-center justify-between gap-4"
                >
                  <h3
                    className={cn(
                      "t-label",
                      plan.featured ? "text-white/50" : "text-ash",
                    )}
                  >
                    {plan.name}
                  </h3>
                  {plan.featured && (
                    <span className="t-label rounded-[5px] bg-orange px-2 py-1 text-white">
                      Unlimited everything
                    </span>
                  )}
                </motion.div>

                <motion.p
                  variants={part}
                  className={cn(
                    "mt-4 max-w-[26ch] text-[15px] leading-[1.45] tracking-[-0.015em]",
                    plan.featured ? "text-white/70" : "text-graphite",
                  )}
                >
                  {plan.tagline}
                </motion.p>

                {/* The number is keyed on the billing period, so switching the
                    toggle replaces it rather than editing it in place. */}
                <motion.div variants={part} className="mt-10 flex items-end gap-2">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`${plan.name}-${billing}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="display text-[clamp(2.4rem,4.6vw,3.4rem)]"
                    >
                      {plan.price[billing]}
                    </motion.span>
                  </AnimatePresence>
                  <span
                    className={cn(
                      "t-meta pb-2.5",
                      plan.featured ? "text-white/45" : "text-ash",
                    )}
                  >
                    {plan.period[billing]}
                  </span>
                </motion.div>

                <motion.p
                  variants={part}
                  className={cn(
                    "mt-2 text-[12.5px] leading-[1.45]",
                    plan.featured ? "text-white/45" : "text-ash",
                  )}
                >
                  {plan.footnote[billing]}
                </motion.p>

                <ul
                  className={cn(
                    "mt-8 flex-1 space-y-3.5 border-t pt-8",
                    plan.featured ? "border-white/12" : "border-ink/8",
                  )}
                >
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-3">
                      <Check
                        className={cn(
                          "mt-[3px] size-3.5 shrink-0",
                          plan.featured ? "text-orange" : "text-ink/40",
                        )}
                        strokeWidth={2.2}
                      />
                      <span
                        className={cn(
                          "text-[13.5px] leading-[1.5]",
                          plan.featured ? "text-white/75" : "text-graphite",
                        )}
                      >
                        {f}
                      </span>
                    </li>
                  ))}

                  {/* Said out loud on the free card, with a different mark, so
                      nobody reads it as another feature. */}
                  {plan.limit && (
                    <li className="flex items-start gap-3 pt-1">
                      <Minus
                        className="mt-[3px] size-3.5 shrink-0 text-ink/25"
                        strokeWidth={2.2}
                      />
                      <span className="text-[13.5px] leading-[1.5] text-ash">
                        {plan.limit}
                      </span>
                    </li>
                  )}
                </ul>

                {plan.featured ? (
                  <CheckoutButton billing={billing} label={plan.cta} />
                ) : (
                  <Button
                    href={plan.href}
                    variant="ink"
                    icon="none"
                    size="lg"
                    className="mt-8 w-full"
                  >
                    {plan.cta}
                  </Button>
                )}
              </article>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.1} className="mt-3">
          <ul className="hair grid gap-y-3 rounded-[12px] bg-offwhite px-6 py-5 sm:grid-cols-3 sm:gap-x-8">
            {NOTES.map((n) => (
              <li
                key={n}
                className="flex items-start gap-2.5 text-[12.5px] leading-[1.45] text-graphite"
              >
                <span className="mt-[6px] inline-block size-[5px] shrink-0 bg-orange" />
                {n}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
