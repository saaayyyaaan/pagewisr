"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  CategoryScores,
  Evaluation,
  HealthScores,
  PageEvidence,
} from "@/lib/engine/types";

/** A scan as the API returns it: dates are strings over JSON. */
export type ScanSummary = {
  id: string;
  host: string;
  url: string;
  at: string;
  overallScore: number;
  scores: CategoryScores;
  health: HealthScores | null;
  name: string;
  category: string;
  biggestProblem: string;
  summary: string;
  findings: number;
  fixes: number;
  screenshotKey: string | null;
  mobileScreenshotKey: string | null;
  /** The site's icon, resolved before the analysis ran. */
  favicon?: string | null;
  /** The link at /r/<id> works. */
  shared?: boolean;
  /** The site is in the public community ranking. */
  listed?: boolean;
};

export type SiteGroup = {
  host: string;
  latest: ScanSummary;
  first: ScanSummary;
  count: number;
  delta: number;
};

export type FullScan = ScanSummary & {
  evaluation: Evaluation;
  evidence: PageEvidence;
};

type State = {
  scans: ScanSummary[];
  sites: SiteGroup[];
  loading: boolean;
  /** True when the request came back 401 — not an error, just signed out. */
  signedOut: boolean;
  error: string | null;
};

/** Everything the dashboard needs, read from the server. */
export function useScans(): State & { reload: () => void } {
  const [state, setState] = useState<State>({
    scans: [],
    sites: [],
    loading: true,
    signedOut: false,
    error: null,
  });

  /* Bumped to refetch. The request itself lives inside the effect so no
     state is ever set synchronously in the effect body. */
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/scans", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (res.status === 401) {
          setState({
            scans: [],
            sites: [],
            loading: false,
            signedOut: true,
            error: null,
          });
          return;
        }
        if (!res.ok) throw new Error("Could not load your scans.");

        const data = await res.json();
        if (controller.signal.aborted) return;
        setState({
          scans: data.scans ?? [],
          sites: data.sites ?? [],
          loading: false,
          signedOut: false,
          error: null,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setState({
          scans: [],
          sites: [],
          loading: false,
          signedOut: false,
          error: err instanceof Error ? err.message : "Something went wrong.",
        });
      }
    })();

    return () => controller.abort();
  }, [nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return { ...state, reload };
}

/** One full scan, with the payload needed to rebuild its report. */
export function useScan(id: string) {
  const [scan, setScan] = useState<FullScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch(`/api/scans/${id}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (res.status === 401) {
          setSignedOut(true);
          setLoading(false);
          return;
        }
        const data = res.ok ? await res.json() : null;
        if (controller.signal.aborted) return;
        setScan(data?.scan ?? null);
        setLoading(false);
      } catch {
        if (controller.signal.aborted) return;
        setScan(null);
        setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [id]);

  return { scan, loading, signedOut };
}

export async function removeScan(id: string) {
  await fetch(`/api/scans/${id}`, { method: "DELETE" });
}

/** Average of the numbers that exist, ignoring unmeasured areas. */
export const avg = (values: (number | null | undefined)[]) => {
  const real = values.filter((v): v is number => typeof v === "number");
  if (!real.length) return null;
  return Math.round(real.reduce((a, b) => a + b, 0) / real.length);
};

export const shotUrl = (key: string | null | undefined) =>
  key ? `/api/shot/${key}` : null;
