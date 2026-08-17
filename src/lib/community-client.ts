"use client";

import { useCallback, useEffect, useState } from "react";
import type { CategoryScores } from "@/lib/engine/types";

/**
 * The browser half of the community.
 *
 * The type is restated here rather than imported from `@/lib/db/community`,
 * which is server-only: this file is bundled for the browser and a stray
 * runtime import of that module would take the build with it.
 *
 * It is scores and identity, and that is the whole list. No summary, no
 * biggest problem, nothing else the report says — being listed publishes a
 * number, not a review. It also carries no account id: the ranking is about
 * websites, not the people who scanned them.
 */
export type CommunityEntry = {
  host: string;
  url: string;
  name: string;
  category: string;
  favicon: string | null;
  overallScore: number;
  scores: CategoryScores;
  scanId: string;
  shotKey: string | null;
  /** Whether the owner separately made the written report public. */
  reportShared: boolean;
  at: string;
  firstAt: string;
  firstScore: number;
  runs: number;
  /** Points gained since the first public run. */
  delta: number;
};

export type CommunitySort = "top" | "new" | "improved" | "recent";

/** The tabs, in the order they are shown. */
export const COMMUNITY_TABS: {
  key: CommunitySort;
  label: string;
  blurb: string;
}[] = [
  { key: "top", label: "Top ranked", blurb: "Highest PageWisr score." },
  { key: "new", label: "Newly added", blurb: "The most recent sites to join." },
  {
    key: "improved",
    label: "Most improved",
    blurb: "Biggest gain since the first public scan.",
  },
  {
    key: "recent",
    label: "Recently rescanned",
    blurb: "Scored again in the last few runs.",
  },
];

/** The nine categories, in report order, with their display names. */
export const CATEGORY_LABELS: { key: keyof CategoryScores; label: string }[] = [
  { key: "design", label: "Design" },
  { key: "ux", label: "UX" },
  { key: "copy", label: "Copy" },
  { key: "branding", label: "Branding" },
  { key: "productClarity", label: "Product clarity" },
  { key: "positioning", label: "Positioning" },
  { key: "trust", label: "Trust" },
  { key: "conversionPotential", label: "Conversion" },
  { key: "productIdea", label: "Product idea" },
];

type State = {
  entries: CommunityEntry[];
  /** Every listed site, not just the ones matching the search. */
  count: number;
  loading: boolean;
  error: string | null;
};

/** The ranking, refetched whenever the tab or the search changes. */
export function useCommunity(sort: CommunitySort, q: string) {
  const [state, setState] = useState<State>({
    entries: [],
    count: 0,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    /* Typing a hostname should not fire a request per keystroke. */
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/community?sort=${sort}&q=${encodeURIComponent(q)}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        if (!res.ok) throw new Error("Could not load the community.");

        const data = await res.json();
        if (controller.signal.aborted) return;
        setState({
          entries: data.entries ?? [],
          count: data.count ?? 0,
          loading: false,
          error: null,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        setState({
          entries: [],
          count: 0,
          loading: false,
          error: err instanceof Error ? err.message : "Something went wrong.",
        });
      }
    }, q ? 250 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [sort, q]);

  return state;
}

export type ShareState = {
  ok: boolean;
  shared?: boolean;
  listed?: boolean;
  url?: string;
  embed?: string;
  error?: string;
  code?: string;
};

/** Turns the public link or the community listing on or off. */
export async function setShare(
  id: string,
  body: { shared?: boolean; listed?: boolean },
): Promise<ShareState> {
  try {
    const res = await fetch(`/api/scans/${id}/share`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        error: data.error ?? "That did not work. Try again.",
        code: data.code,
      };
    }

    return {
      ok: true,
      shared: data.scan?.shared,
      listed: data.scan?.listed,
      url: data.url,
      embed: data.embed,
    };
  } catch {
    return { ok: false, error: "The connection dropped. Try again." };
  }
}

/* ------------------------------------------------------------------ */
/* Sharing links                                                       */
/* ------------------------------------------------------------------ */

/**
 * Where a report can be posted.
 *
 * Each of these is the platform's own share intent — a plain URL that opens
 * a pre-filled composer. No SDK, no tracking script, and nothing that keeps
 * working after the user closes the tab.
 */
export const shareTargets = (url: string, text: string) => [
  {
    key: "x",
    label: "X",
    href: `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  },
  {
    key: "reddit",
    label: "Reddit",
    href: `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`,
  },
  {
    key: "facebook",
    label: "Facebook",
    href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
  },
];

/** The iframe snippet a site owner can paste into their own page. */
export const embedSnippet = (embedUrl: string, host: string) =>
  `<iframe src="${embedUrl}" title="PageWisr score for ${host}" width="420" height="176" style="border:0;border-radius:12px;overflow:hidden" loading="lazy"></iframe>`;

export const shotUrl = (key: string | null | undefined) =>
  key ? `/api/shot/${key}` : null;
