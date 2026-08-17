import { NextResponse } from "next/server";
import {
  streamEvaluation,
  parseEvaluation,
  resolveAnchors,
} from "@/lib/engine/gemini";
import { applyProgress } from "@/lib/engine/progress";
import { normalizeUrl } from "@/lib/engine/extract";
import type { Evaluation, PageBlock, PageEvidence } from "@/lib/engine/types";
import { currentUserId } from "@/auth";
import { hostOf, insertScan, previousRun } from "@/lib/db/scans";
import { putScreenshot } from "@/lib/r2";
import { hasPro } from "@/lib/billing/service";
import { releaseFreeScan, reserveFreeScan } from "@/lib/db/usage";
import { publishEntry } from "@/lib/db/community";
import { resolveFavicon } from "@/lib/engine/favicon";
import { waitlistRefusal } from "@/lib/waitlist/gate";

export const runtime = "nodejs";
export const maxDuration = 300;

type Body = {
  url?: string;
  goal?: string;
  audience?: string;
  /** The visitor's answer to "list this in the community?", asked up front. */
  publish?: boolean;
};

/**
 * Streams a PageWisr evaluation as newline-delimited JSON events:
 *   { type: "evidence", evidence }
 *   { type: "delta", text }
 *   { type: "result", evaluation }
 *   { type: "error", message }
 */
/**
 * Stores a finished run: screenshots to R2, everything else to Mongo.
 *
 * A signed-out visitor still gets their report — analysis does not require an
 * account — it simply is not kept. And a storage failure must never destroy a
 * report the user just waited a minute for, so everything here is best effort.
 */
async function persist(
  userId: string | null,
  evaluation: Evaluation,
  evidence: PageEvidence | null,
  options: { favicon: string | null; publish: boolean },
): Promise<string | null> {
  if (!userId || !evidence) return null;

  try {
    const url = evaluation.website?.url || evidence.finalUrl || evidence.url;
    if (!url) return null;

    const stamp = `${userId}/${Date.now().toString(36)}`;
    const [screenshotKey, mobileScreenshotKey] = await Promise.all([
      putScreenshot(evidence.screenshot, `${stamp}-desktop.webp`),
      putScreenshot(evidence.mobile?.screenshot, `${stamp}-mobile.webp`),
    ]);

    /* The images live in R2 now; keep the keys, drop the base64. */
    const stored: PageEvidence = {
      ...evidence,
      screenshot: null,
      mobile: evidence.mobile ? { ...evidence.mobile, screenshot: null } : null,
    };

    const host = hostOf(url);
    const at = new Date();

    const scanId = await insertScan({
      userId,
      host,
      url,
      at,
      favicon: options.favicon,
      /* Listing publishes the scores and nothing else. The written report
         starts private no matter what was ticked, and only the owner can
         open it — from the share bar on the report itself. */
      shared: false,
      listed: options.publish,
      sharedAt: null,
      overallScore: evaluation.overallScore ?? 0,
      scores: evaluation.scores,
      health: evidence.health ?? null,
      name: evaluation.website?.name || host,
      category: evaluation.website?.category || "—",
      biggestProblem: evaluation.verdict?.biggestProblem ?? "",
      summary: evaluation.verdict?.summary ?? "",
      findings: evaluation.findings?.length ?? 0,
      fixes: evaluation.recommendations?.length ?? 0,
      screenshotKey,
      mobileScreenshotKey,
      evaluation,
      evidence: stored,
    });

    /* The ranking is updated from the stored run, so the number the community
       shows is exactly the number this scan produced. Scores only: no
       verdict, no findings, nothing from the written report. A listing that
       cannot be written — somebody else already owns that host — never fails
       the scan; the report itself is unaffected. */
    if (options.publish) {
      try {
        await publishEntry({
          host,
          url,
          name: evaluation.website?.name || host,
          category: evaluation.website?.category || "—",
          favicon: options.favicon,
          userId,
          overallScore: evaluation.overallScore ?? 0,
          scores: evaluation.scores,
          scanId,
          shotKey: screenshotKey,
          /* A fresh report is private. The owner opens it if they want to. */
          reportShared: false,
          at,
        });
      } catch (error) {
        console.error("[analyze] could not list the site", error);
      }
    }

    return scanId;
  } catch (error) {
    console.error("[analyze] could not store the scan", error);
    return null;
  }
}

export async function POST(request: Request) {
  /* First, before the body is even read. A scan costs a browser, a capture and
     a model call, and while the waitlist is up nobody outside the owner is
     spending any of that — no matter what the page they came from looked
     like. */
  const refused = await waitlistRefusal();
  if (refused) return refused;

  let body: Body;

  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.url || typeof body.url !== "string") {
    return NextResponse.json(
      { error: "A `url` is required." },
      { status: 400 },
    );
  }

  let url: string;
  try {
    url = normalizeUrl(body.url);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid URL." },
      { status: 400 },
    );
  }

  /* Read once, outside the stream: the request context is gone by the time
     the generator finishes. */
  const userId = await currentUserId().catch(() => null);

  /**
   * The gate.
   *
   * A scan costs a browser, a capture and a model call, so it is not given
   * away to anonymous requests: without an account there is nothing to count
   * an allowance against, and the free plan would be unlimited to anyone who
   * cleared their cookies.
   */
  if (!userId) {
    return NextResponse.json(
      {
        error: "Sign in to run a scan. The first one is free.",
        code: "signin_required",
      },
      { status: 401 },
    );
  }

  /* Entitlement is read from our own database, which is only ever written
     from a verified Dodo webhook or a subscription this server re-read
     itself. Nothing the browser sent can influence it. */
  const pro = await hasPro(userId).catch(() => false);

  /* Reserved before any work starts, and atomically, so two requests sent at
     the same moment cannot both spend the same free scan. */
  let reserved = false;
  if (!pro) {
    /* If the allowance cannot be read, the scan does not run. Failing open
       would hand out unlimited free scans the moment the database blinked,
       and this is the only thing standing between the free plan and the
       paid one. Failing closed with a sentence beats the bare 500 this used
       to throw, which told the visitor nothing and looked like the analyzer
       itself was broken. */
    const claim = await reserveFreeScan(userId, hostOf(url)).catch((error) => {
      console.error("[analyze] could not read the free allowance", error);
      return null;
    });

    if (!claim) {
      return NextResponse.json(
        {
          error:
            "We could not check your plan just now. Give it a moment and try again.",
          code: "unavailable",
        },
        { status: 503 },
      );
    }

    if (!claim.ok) {
      return NextResponse.json(
        {
          error:
            claim.reason === "site"
              ? `The free plan covers one website, and this account has already used it on ${claim.host}. Pro scans unlimited sites.`
              : "Your free scan has been used. Pro re-scans as often as you ship, and keeps every run to compare.",
          code: "upgrade_required",
          reason: claim.reason,
        },
        { status: 402 },
      );
    }
    reserved = true;
  }

  /* Consent, not a default we assumed: the form asks before it runs. */
  const publish = body.publish === true;

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: unknown) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));

      /**
       * Browsers and proxies routinely hold a streamed response until enough
       * bytes have arrived to be worth delivering. Our progress events are
       * about sixty bytes each, which is easily small enough to sit in a
       * buffer for the whole capture and then arrive all at once with the
       * report — making a working analysis look like it skipped straight to
       * the end. A couple of kilobytes of padding up front pushes past every
       * common threshold and forces the stream to start flowing immediately.
       */
      send({ type: "open", pad: " ".repeat(2048) });

      /* Long gaps between stages invite the same buffering, so keep a slow
         heartbeat running underneath the work. */
      const beat = setInterval(() => {
        try {
          send({ type: "ping" });
        } catch {
          /* the stream is already closed */
        }
      }, 4000);

      /**
       * The site's icon, fetched before the analysis begins.
       *
       * Every list this scan can end up in — the community ranking, the share
       * card, the dashboard — is a row of small marks, so the icon is
       * resolved once, here, and stored with the run rather than guessed at
       * render time. It sits inside the stream, after the heartbeat has
       * started, so a slow icon host delays neither the first byte nor the
       * connection — and it never fails a run: the worst case is a generic
       * mark.
       */
      const favicon = await resolveFavicon(url).catch(() => null);
      send({ type: "favicon", favicon });

      /**
       * The run before this one, if this account has scanned this site
       * before. It makes the report a comparison: the model is shown every
       * item it raised last time and has to say what happened to each, and
       * work that actually got done has to show up in the score.
       *
       * Read here rather than in the browser, and keyed on the session's own
       * user id, so the baseline a score is measured against is ours and not
       * something a request could claim.
       */
      const previous = await previousRun(userId, hostOf(url)).catch(() => null);

      /* A reserved scan is only spent once a report actually exists. A
         capture that fell over gives the allowance back. */
      let delivered = false;

      try {
        let raw = "";
        let blocks: PageBlock[] = [];
        let evidence: PageEvidence | null = null;

        for await (const event of streamEvaluation(url, {
          goal: body.goal,
          audience: body.audience,
          previous: previous ?? undefined,
        })) {
          if (event.type === "evidence") {
            evidence = event.evidence;
            blocks = event.evidence.blocks;
            send({ type: "evidence", evidence: event.evidence });
          } else if (event.type === "progress") {
            send({ type: "progress", progress: event.progress });
          } else if (event.type === "delta") {
            send({ type: "delta", text: event.text });
          } else {
            raw = event.raw;
          }
        }

        const parsed = resolveAnchors(parseEvaluation(raw), blocks);

        /* On a re-scan the model's "what changed" block is reconciled against
           what we actually stored, and the score is raised where the page has
           genuinely earned it. Only ever upwards, and only when the model
           itself named what was fixed and cited the proof. */
        const evaluation = previous
          ? applyProgress(parsed, previous)
          : parsed;

        send({ type: "result", evaluation });
        delivered = true;

        /* Saved here rather than posted back by the browser: the evidence is
           already in this process, and shipping several megabytes of
           screenshots back up the wire to store them would be absurd. */
        const savedId = await persist(userId, evaluation, evidence, {
          favicon,
          publish,
        });
        if (savedId) send({ type: "saved", id: savedId, listed: publish });
      } catch (error) {
        send({
          type: "error",
          message:
            error instanceof Error
              ? error.message
              : "The analysis failed unexpectedly.",
        });
      } finally {
        clearInterval(beat);

        if (reserved && !delivered) {
          await releaseFreeScan(userId).catch((error) =>
            console.error("[analyze] could not release the free scan", error),
          );
        }

        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
