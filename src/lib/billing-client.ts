"use client";

import { useCallback, useEffect, useState } from "react";
import type { PlanKey, SubscriptionView } from "@/lib/billing/plans";

/**
 * The browser half of billing: read the state, ask the server to change it.
 *
 * Every function here is a request to a route that re-checks the session and
 * looks the subscription up by user id. Nothing in this file is trusted by
 * the server, and nothing it returns decides access — it only decides what
 * the dashboard draws.
 */

type State = {
  subscription: SubscriptionView | null;
  loading: boolean;
  signedOut: boolean;
  error: string | null;
};

export function useSubscription() {
  const [state, setState] = useState<State>({
    subscription: null,
    loading: true,
    signedOut: false,
    error: null,
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/billing/subscription", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (res.status === 401) {
          setState({
            subscription: null,
            loading: false,
            signedOut: true,
            error: null,
          });
          return;
        }
        if (!res.ok) throw new Error("Could not load your subscription.");

        const data = await res.json();
        if (controller.signal.aborted) return;
        setState({
          subscription: data.subscription ?? null,
          loading: false,
          signedOut: false,
          error: null,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setState({
          subscription: null,
          loading: false,
          signedOut: false,
          error: err instanceof Error ? err.message : "Something went wrong.",
        });
      }
    })();

    return () => controller.abort();
  }, [nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  /* Actions answer with the new state, so the card updates without a second
     round trip. */
  const apply = useCallback(
    (subscription: SubscriptionView) =>
      setState((s) => ({ ...s, subscription, error: null })),
    [],
  );

  return { ...state, reload, apply };
}

export type ActionResult =
  | {
      ok: true;
      subscription?: SubscriptionView;
      url?: string;
      scheduled?: boolean;
    }
  | { ok: false; error: string; code?: string };

async function post(path: string, body?: unknown): Promise<ActionResult> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        error: data.error ?? "That did not work. Try again.",
        code: data.code,
      };
    }
    return { ok: true, ...data };
  } catch {
    return { ok: false, error: "The connection dropped. Try again." };
  }
}

/**
 * `next` is where to land once the payment goes through — the analyze page
 * passes the scan that was refused, so paying carries on where it stopped.
 * The server only honours a path on this site.
 */
export const beginCheckout = (plan: PlanKey, next?: string) =>
  post("/api/billing/checkout", next ? { plan, next } : { plan });

export const changePlan = (plan: PlanKey) =>
  post("/api/billing/change-plan", { plan });

export const cancelSubscription = () => post("/api/billing/cancel");

export const resumeSubscription = () => post("/api/billing/resume");

export const openBillingPortal = () => post("/api/billing/portal");

/**
 * Waits for a just-paid subscription to become real.
 *
 * Coming back from checkout, the payment has gone through but the webhook
 * that records it may not have landed yet — so an immediate scan would be
 * refused for the plan the customer has this second bought. Poll briefly and
 * answer honestly if it never arrives; the caller decides what to do then.
 */
export async function waitForPro(timeoutMs = 15000, stepMs = 1500) {
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    try {
      const res = await fetch("/api/billing/subscription", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.subscription?.pro) return true;
      }
    } catch {
      /* Offline for a moment. The deadline still applies. */
    }

    if (Date.now() >= deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, stepMs));
  }
}

/** "14 March 2026", or nothing if the date is missing. */
export const longDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
