"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuthDialog } from "@/components/auth/auth-dialog";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Check,
  Loader2,
  Plus,
  RotateCcw,
} from "lucide-react";
import { Label, Tick } from "@/components/ui/marks";
import { Reveal, RevealLines, Stagger, StaggerItem } from "@/components/ui/reveal";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Report } from "@/components/analyze/report";
import { UpgradeCards } from "@/components/analyze/upgrade-cards";
import { ShareBar } from "@/components/share/share-bar";
import {
  CaptureVisual,
  DesignVisual,
  DeviceVisual,
  LinkVisual,
  MeterVisual,
  PageVisual,
  ScanVisual,
  TypeVisual,
} from "@/components/analyze/card-visuals";
import type { Evaluation, PageEvidence } from "@/lib/engine/types";
import { waitForPro } from "@/lib/billing-client";
import { cn } from "@/lib/utils";

type Phase = "idle" | "fetching" | "thinking" | "writing" | "done" | "error";

const EASE = [0.22, 1, 0.36, 1] as const;



/**
 * Streams newline-delimited JSON over XMLHttpRequest rather than fetch.
 *
 * Several popular extensions replace window.fetch with a wrapper that awaits
 * the entire response before handing it back. For an ordinary request that is
 * invisible; for a streamed one it is fatal — every progress event arrives at
 * once, at the very end, so the capture looks like it never happened and the
 * report appears from nowhere. XHR exposes the same partial data through
 * onprogress and is left alone by those wrappers.
 */
/** An error the server explained, carrying the code it explained it with. */
class RequestError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
    this.name = "RequestError";
  }
}

function streamNdjson(
  url: string,
  body: string,
  signal: AbortSignal,
  onLine: (line: string) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.setRequestHeader("content-type", "application/json");

    let offset = 0;
    const drain = () => {
      const text = xhr.responseText;
      for (; ;) {
        const nl = text.indexOf("\n", offset);
        if (nl < 0) break;
        const line = text.slice(offset, nl);
        offset = nl + 1;
        if (line.trim()) onLine(line);
      }
    };

    xhr.onprogress = drain;
    xhr.onload = () => {
      drain();
      if (xhr.status >= 200 && xhr.status < 300) return resolve();

      /* A refusal is JSON, not a stream: the gate answers with a reason and a
         code, and both are worth showing rather than "Request failed (402)". */
      let message = `Request failed (${xhr.status}).`;
      let code: string | undefined;
      try {
        const body = JSON.parse(xhr.responseText);
        if (typeof body?.error === "string") message = body.error;
        if (typeof body?.code === "string") code = body.code;
      } catch {
        /* not JSON — keep the status line */
      }
      reject(new RequestError(message, code));
    };
    xhr.onerror = () => reject(new Error("The connection dropped."));
    xhr.onabort = () => {
      const err = new Error("Aborted");
      err.name = "AbortError";
      reject(err);
    };

    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}

/**
 * The stages the capture actually emits, in the order it emits them. The
 * four phases above are too coarse to show progress: everything from opening
 * the page to running the checks is one phase, so the strip sat still for
 * thirty seconds and then jumped to a finished report.
 */
const CAPTURE_STAGES = [
  "Starting a browser",
  "Opening your page",
  "Scrolling the whole page so everything loads",
  "Reading every element and measuring performance",
  "Photographing the page, section by section",
  "Rendering it again on a phone",
  "Following your links to see which ones work",
  "Reading robots.txt and your sitemap",
  "Running the checks",
];

const EXAMPLES = ["linear.app", "stripe.com", "notion.com"];

/** One section of the page, as it was photographed. */
type Shot = { y: number; total: number; width: number; data: string };

/* The six things that actually happen, in the order they happen. Each card
   shows its own step, so nothing has to be said twice in smaller type. */
const PROMISES = [
  {
    n: "01",
    title: "We open your page",
    headline: "In a real browser, scrolled end to end.",
    visual: <CaptureVisual />,
  },
  {
    n: "02",
    title: "Desktop and phone",
    headline: "Both renders, because most of your traffic is a thumb.",
    visual: <DeviceVisual />,
  },
  {
    n: "03",
    title: "Every issue pinned",
    headline: "Drawn on the element it was found on, with a close-up.",
    visual: <PageVisual />,
  },
  {
    n: "04",
    title: "Measured, not guessed",
    headline: "Core Web Vitals and 50+ checks from the live page.",
    visual: <MeterVisual />,
  },
  {
    n: "05",
    title: "Read like Google",
    headline: "robots.txt and your sitemap parsed, keywords weighed.",
    visual: <ScanVisual />,
  },
  {
    n: "06",
    title: "Every link followed",
    headline: "We open them to see which ones actually work.",
    visual: <LinkVisual />,
  },
  {
    n: "07",
    title: "Design, UX and copy",
    headline: "Hierarchy, spacing and wording, reviewed line by line.",
    visual: <DesignVisual />,
  },
  {
    n: "08",
    title: "Judged as what it is",
    headline: "A directory is not marked down for not being a landing page.",
    visual: <TypeVisual />,
  },
];

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: EASE },
});

export function AnalyzeClient({
  initialUrl = "",
  initialPublish = true,
  signedIn = false,
  justPaid = false,
}: {
  initialUrl?: string;
  /** The listing choice, carried back across a sign-in. */
  initialPublish?: boolean;
  /**
   * Back from a checkout that succeeded. The entitlement is written by a
   * webhook, which can arrive after the customer does, so the scan waits for
   * it rather than being refused for a plan that has just been paid for.
   */
  justPaid?: boolean;
  /**
   * Whether there is an account behind this page.
   *
   * The server refuses an anonymous scan outright — a scan costs a browser, a
   * capture and a model call, and there is nothing to count a free allowance
   * against without an account. This flag only means the page can say so
   * before the work starts instead of after it is refused.
   */
  signedIn?: boolean;
}) {
  const auth = useAuthDialog();
  const [url, setUrl] = useState(initialUrl);
  const [goal, setGoal] = useState("");
  const [audience, setAudience] = useState("");
  const [context, setContext] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [chars, setChars] = useState(0);
  const [evidence, setEvidence] = useState<PageEvidence | null>(null);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [error, setError] = useState<string | null>(null);
  /* `signin_required` or `upgrade_required` when the gate turned the run down,
     which asks for a different button than "Try again". */
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [target, setTarget] = useState("");
  const [stage, setStage] = useState("");
  const [shots, setShots] = useState<Shot[]>([]);
  const [pageHeight, setPageHeight] = useState(0);
  /* The first paint of the page, shown while the full capture is stitched. */
  const [preview, setPreview] = useState<string | null>(null);
  /* When the last stream event landed, used to spot a stalled connection. */
  const [lastEvent, setLastEvent] = useState<number | null>(null);
  /* Set once the server has stored this run, so we can link to it. */
  const [savedId, setSavedId] = useState<string | null>(null);
  /**
   * Whether this scan joins the public ranking, asked before it runs rather
   * than assumed afterwards. On by default because a listing is free exposure
   * and costs the owner nothing — but it is one click to turn off, and the
   * server only lists what this flag says.
   */
  const [publish, setPublish] = useState(initialPublish);
  /* The gap between paying and the webhook arriving, said out loud. */
  const [settling, setSettling] = useState(false);
  const [listed, setListed] = useState(false);
  /* The site's own icon, resolved by the server before the analysis began. */
  const [favicon, setFavicon] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const started = useRef(false);
  const liveView = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  /* Auto-scroll smoothly to the live analysis process panel as soon as analysis starts. */
  useEffect(() => {
    if (phase === "fetching") {
      const timer = setTimeout(() => {
        statusRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  const busy = phase === "fetching" || phase === "thinking" || phase === "writing";
  const idle = phase === "idle";
  /* The report is on screen, so the layout may take the full width. */
  const showReport = Boolean(evaluation || (evidence && phase === "error"));

  /* A silent stall is indistinguishable from slow work, and the difference
     matters: one is worth waiting for, the other is worth reporting. The
     clock is read in the effect, not during render, so the component stays
     pure. */
  const [sinceEvent, setSinceEvent] = useState(0);
  useEffect(() => {
    if (!busy || !lastEvent) return;
    const id = setInterval(
      () => setSinceEvent(Math.round((Date.now() - lastEvent) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, [busy, lastEvent]);



  const run = useCallback(
    async (value: string, opts?: { goal?: string; audience?: string }) => {
      const trimmed = value.trim();
      if (!trimmed) return;

      /**
       * No account, no scan — and the page says so here rather than spending a
       * minute of somebody's time to end on "sign in to scan".
       *
       * The address and the listing choice travel with them, so signing in
       * lands back on this page with the scan already starting. This is a
       * courtesy, not the gate: the gate is on the server, which refuses an
       * anonymous request whatever the browser believes about itself.
       */
      if (!signedIn) {
        auth.open({
          next: `/analyze?url=${encodeURIComponent(trimmed)}${
            publish ? "" : "&publish=0"
          }`,
          reason:
            "A scan opens your page in a real browser and runs a full review, so it needs an account to belong to. The first one is free.",
        });
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setTarget(trimmed.replace(/^https?:\/\//, "").replace(/\/$/, ""));
      setPhase("fetching");
      setChars(0);
      setEvidence(null);
      setEvaluation(null);
      setError(null);
      setErrorCode(null);
      setStage("Starting a browser");
      setShots([]);
      setPageHeight(0);
      setPreview(null);
      setLastEvent(Date.now());
      setSinceEvent(0);
      setSavedId(null);
      setListed(false);
      setFavicon(null);

      try {
        let received = 0;
        /* The evidence for this run, held here rather than read back out of
           React state when the result lands. */
        let captured: PageEvidence | null = null;

        await streamNdjson(
          "/api/analyze",
          JSON.stringify({
            url: trimmed,
            goal: opts?.goal || undefined,
            audience: opts?.audience || undefined,
            /* The consent given above the button, sent with the request that
               acts on it. */
            publish,
          }),
          controller.signal,
          (line) => {
            const event = JSON.parse(line);
            setLastEvent(Date.now());
            setSinceEvent(0);
            /* Padding and heartbeats exist only to keep the stream flowing. */
            if (event.type === "open" || event.type === "ping") return;

            if (event.type === "favicon") {
              setFavicon((event.favicon as string | null) ?? null);
              return;
            }

            if (event.type === "progress") {
              const p = event.progress;
              if (p.kind === "stage") setStage(p.stage);
              else if (p.kind === "preview") setPreview(p.data);
              else if (p.kind === "shot") {
                /* Match on the kind explicitly and check the numbers before
                   trusting them. A catch-all branch here meant any event the
                   client did not recognise became a screenshot with no width,
                   which made the frame container collapse to zero height and
                   hid every real screenshot behind it. */
                const ok =
                  Number.isFinite(p.y) &&
                  Number.isFinite(p.total) &&
                  Number.isFinite(p.width) &&
                  p.total > 0 &&
                  p.width > 0 &&
                  typeof p.data === "string";
                if (!ok) return;

                setPageHeight(p.total);
                setShots((prev) =>
                  prev.some((s) => s.y === p.y)
                    ? prev
                    : [...prev, { y: p.y, total: p.total, width: p.width, data: p.data }],
                );
              }
            } else if (event.type === "evidence") {
              captured = event.evidence as PageEvidence;
              setEvidence(captured);
              setPhase("thinking");
              setStage("Reading everything we collected");
            } else if (event.type === "delta") {
              received += event.text.length;
              setChars(received);
              if (received > 400) {
                setPhase("writing");
                setStage("Writing the report from the evidence");
              }
            } else if (event.type === "result") {
              setEvaluation(event.evaluation as Evaluation);
              setPhase("done");
            } else if (event.type === "saved") {
              /* The server stored this run against the signed-in account and
                 says where it lives, so the report can be reopened later. */
              setSavedId(event.id as string);
              setListed(event.listed === true);
            } else if (event.type === "error") {
              setError(event.message);
              setPhase("error");
            }
          },
        );
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setErrorCode(err instanceof RequestError ? (err.code ?? null) : null);
        setPhase("error");
      }
    },
    [publish, signedIn, auth],
  );

  /* Follow the capture down the page as each new screen arrives. */
  useEffect(() => {
    const box = liveView.current;
    if (!box || !shots.length || !pageHeight) return;
    const newest = shots[shots.length - 1];
    const scale = box.scrollWidth / newest.width;
    box.scrollTo({
      top: Math.max(0, newest.y * scale - box.clientHeight * 0.35),
      behavior: "smooth",
    });
  }, [shots, pageHeight]);

  /* A URL handed over from the landing page — or carried through a sign-in or
     a checkout — runs straight away. Nobody should have to type it twice.

     The one thing worth waiting for is a payment: Pro is switched on by a
     webhook from Dodo, and starting the scan before it lands would refuse the
     customer for the plan they have just bought. */
  useEffect(() => {
    if (!initialUrl.trim() || started.current) return;
    started.current = true;

    if (!justPaid) {
      void run(initialUrl);
      return;
    }

    setSettling(true);
    void waitForPro().finally(() => {
      setSettling(false);
      void run(initialUrl);
    });
  }, [initialUrl, justPaid, run]);

  const reset = () => {
    abortRef.current?.abort();
    setPhase("idle");
    setEvaluation(null);
    setEvidence(null);
    setError(null);
    setErrorCode(null);
    setChars(0);
    setSavedId(null);
    setListed(false);
    setFavicon(null);
  };

  /**
   * Capture is one phase but nine stages and most of the wall-clock time, so
   * a flat value here left the bar frozen for half a minute. Walk the real
   * stage list instead: capture fills up to 30%, reading and writing the rest.
   */
  const progress = (() => {
    if (phase === "done") return 100;
    if (phase === "writing") return Math.min(92, 34 + (chars / 14000) * 58);
    if (phase === "thinking") return 32;
    if (phase !== "fetching") return 0;

    const at = CAPTURE_STAGES.indexOf(stage);
    if (at < 0) return 4;
    return 4 + (at / (CAPTURE_STAGES.length - 1)) * 26;
  })();

  return (
    <>
      {/* The hero never leaves.
 
          Analysing used to swap the entire page out for a dedicated view, so
          the thing you had just asked for appeared somewhere else and the
          page you were on vanished. Now the hero stays put and only the
          section beneath it changes: the promise cards while idle, the live
          capture while it runs, the report when it lands. */}
      <div className="dark-zone relative isolate -mx-[var(--edge)] overflow-hidden bg-[#000208] text-white">
        <ShaderBackdrop />

        <div className="shell relative flex min-h-[560px] flex-col items-center justify-center py-20 text-center md:min-h-[620px] md:py-24">
          {/* Same promise as the landing page, worded and set the same way —
              including the italic grey second line. Someone arriving here from
              the hero should not have to check they are still on the same
              site. */}
          <motion.h1
            {...rise(0.12)}
            className="display mt-2 text-[clamp(2.1rem,5.4vw,3.7rem)] text-white"
          >
            Know what your website
            <br />
            <span className="text-white/75 italic">is costing you.</span>
          </motion.h1>

          <motion.p
            {...rise(0.2)}
            className="mt-6 max-w-[500px] text-[15.5px] leading-[1.55] text-white/55"
          >
            PageWisr opens your page in a real browser, scores its design, copy,
            conversion and trust, then hands you every fix worth making — in
            about a minute.
          </motion.p>

          <motion.form
            {...rise(0.28)}
            onSubmit={(e) => {
              e.preventDefault();
              void run(url, { goal, audience });
            }}
            className="mt-9 w-full max-w-[440px]"
          >
            {/* The same glass field and white button as the landing
                      hero, rather than a white card with an orange icon. */}
            <div className="flex items-center gap-2 rounded-[12px] border border-white/12 bg-white/[0.05] p-1.5 backdrop-blur-md">
              <input
                id="analyze-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="yourwebsite.com"
                inputMode="url"
                autoComplete="url"
                aria-label="Your website address"
                autoFocus
                /* The global focus ring is unlayered, so it beats a
                   utility class. The field shows focus on its border. */
                style={{ outline: "none" }}
                className="min-w-0 flex-1 bg-transparent px-3 text-[15px] tracking-[-0.02em] text-white placeholder:text-white/25"
              />
              <button
                type="submit"
                disabled={!url.trim()}
                className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-[9px] bg-orange px-4 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-warm disabled:bg-white/20 disabled:text-white/40"
              >
                {/* Says what pressing it does. A button labelled "Analyze
                    free" that opens a sign-in page is a small lie. */}
                {signedIn ? "Analyze free" : "Sign in to analyze"}
                <ArrowUp
                  className="size-3.5 rotate-45 transition-transform duration-300 group-enabled:group-hover:translate-x-0.5 group-enabled:group-hover:-translate-y-0.5"
                  strokeWidth={2.2}
                />
              </button>
            </div>

            {/* Payment lands before the webhook that records it does. Rather
                than an idle-looking page, say what is being waited for. */}
            {settling && (
              <p className="mt-3 flex items-center gap-2 text-[12.5px] text-white/60">
                <Loader2 className="size-3.5 animate-spin" strokeWidth={2} />
                Payment received — switching your account to Pro, then this scan
                starts on its own.
              </p>
            )}

            {/* Asked before the scan runs, not after it finishes.
                A listing is free exposure — the site's icon, address and
                scores on the public ranking — and that is the whole of it.
                The written review is a separate switch on the report itself,
                so ticking this never publishes what the review says. It is
                the owner's call either way, and the server lists nothing this
                box does not say yes to. */}
            <button
              type="button"
              role="switch"
              aria-checked={publish}
              onClick={() => setPublish((v) => !v)}
              className="group mt-4 flex w-full items-start gap-3 rounded-[10px] border border-white/12 bg-white/[0.04] p-3 text-left transition-colors duration-300 hover:border-white/25 hover:bg-white/[0.07]"
            >
              <span
                className={cn(
                  "mt-[1px] grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors duration-300",
                  publish
                    ? "border-orange bg-orange text-white"
                    : "border-white/25 text-transparent",
                )}
              >
                <Check className="size-3" strokeWidth={3} />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium tracking-[-0.01em] text-white">
                  List my score in the community
                </span>
                <span className="block text-[11.5px] leading-[1.45] text-white/45">
                  Free exposure: your site appears in the public ranking with
                  its score, icon and link. Scores only — the written report
                  stays private. You can remove it at any time.
                </span>
              </span>
            </button>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
              <span className="t-label text-white/35">Try</span>
              {EXAMPLES.map((site) => (
                <button
                  key={site}
                  type="button"
                  onClick={() => {
                    setUrl(site);
                    void run(site);
                  }}
                  className="hair-light rounded-[7px] px-2.5 py-1 text-[12px] text-white/70 transition-colors duration-200 hover:border-white/35 hover:text-white"
                >
                  {site}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setContext((v) => !v)}
                aria-expanded={context}
                className="ml-1 flex items-center gap-1.5 text-[12px] text-white/45 transition-colors hover:text-white"
              >
                <Plus
                  className={cn(
                    "size-3.5 transition-transform duration-300",
                    context && "rotate-45",
                  )}
                  strokeWidth={2}
                />
                Add context
              </button>
            </div>

            <AnimatePresence initial={false}>
              {context && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="overflow-hidden"
                >
                  <div className="grid gap-2.5 pt-4 sm:grid-cols-2">
                    <Field
                      value={goal}
                      onChange={setGoal}
                      placeholder="What should this page make people do?"
                    />
                    <Field
                      value={audience}
                      onChange={setAudience}
                      placeholder="Who is it for?"
                    />
                  </div>
                  <p className="mt-3 flex items-center justify-center gap-2 text-[11.5px] text-white/45">
                    <Tick />
                    Treated as a claim to verify, never as fact.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.form>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {!idle && (
          <motion.div
            key="status"
            ref={statusRef}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            /* While the analysis runs this sits inline, directly under the
               hero, because the hero is still on screen. Once the report is
               up it becomes the page header again — sticky, opaque from the
               very top so nothing shows through the gap under the nav. */
            className={cn(
              "shell-wide",
              showReport
                ? "sticky top-0 z-40 border-b border-ink/8 bg-offwhite pt-[82px] pb-3 md:pt-[98px]"
                : "mt-6 pb-1",
            )}
          >
            {/* A quiet near-black band. The multi-colour gradient fought with
                the white panels underneath, so the only colour here is the
                orange that marks progress.

                While capturing, it narrows to the width of the browser window
                below it. A full-width header over a centred preview left the
                two misaligned, which read as a layout fault. Once the report
                arrives it widens again to match the report's own columns. */}
            <div
              className={cn(
                "dark-zone panel relative isolate overflow-hidden bg-[#000208] text-white transition-[max-width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                showReport ? "max-w-none" : "mx-auto max-w-[1400px]",
              )}
            >
              {/* Solid black, deliberately. The hero directly above already
                    carries the gradient, and two lit surfaces stacked on top
                    of each other fought rather than reading as one page. */}


              <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 md:px-5">
                <span className="flex min-w-0 items-center gap-2.5">
                  {/* Fetched before the analysis started, so the site is
                      recognisable from the first second of the wait. */}
                  {favicon && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={favicon}
                      alt=""
                      aria-hidden
                      width={16}
                      height={16}
                      decoding="async"
                      className="size-4 shrink-0 rounded-[4px] object-contain"
                    />
                  )}
                  {busy ? (
                    <Loader2
                      className="size-3.5 shrink-0 animate-spin text-orange"
                      strokeWidth={2.2}
                    />
                  ) : phase === "error" ? (
                    <span className="size-2 shrink-0 rounded-full bg-orange" />
                  ) : (
                    <span className="size-2 shrink-0 rounded-full bg-white/70" />
                  )}
                  <span className="truncate text-[14px] font-medium tracking-[-0.01em] text-white">
                    {target}
                  </span>
                </span>

                {/* Only the coarse state here. The stage-by-stage detail is
                    in the panel, and repeating it made the header read as
                    three copies of the same sentence. */}
                <span className="t-meta hidden text-white/40 sm:inline">
                  {phase === "error"
                    ? "analysis failed"
                    : phase === "done"
                      ? "report ready"
                      : "analysing"}
                </span>

                {evaluation && (
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "display text-[19px] leading-none",
                        evaluation.overallScore >= 70
                          ? "text-white"
                          : "text-orange",
                      )}
                    >
                      {evaluation.overallScore}
                    </span>
                    <span className="t-label text-white/40">/ 100</span>
                  </span>
                )}

                {/* Stored against the account, so it can be reopened later. */}
                {savedId && (
                  <Link
                    href="/dashboard"
                    className="t-meta hidden text-white/45 transition-colors hover:text-white sm:inline"
                  >
                    saved to dashboard
                  </Link>
                )}

                <button
                  type="button"
                  onClick={reset}
                  className="ml-auto inline-flex h-8 shrink-0 items-center gap-2 rounded-[7px] border border-white/20 px-3 text-[12px] font-medium text-white transition-colors duration-300 hover:border-white/45 hover:bg-white/[0.06]"
                >
                  <RotateCcw className="size-3" strokeWidth={2} />
                  {busy ? "Cancel" : "New analysis"}
                </button>
              </div>

              {/* The only progress indicator left in the header. The step
                  list, the live stage and the counters all live in the panel
                  beside the browser window, so nothing is said twice. */}
              <div className="relative h-px w-full bg-white/12">
                <motion.div
                  className="h-px bg-orange"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.6, ease: EASE }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The capture finishes long before the writing does, so show the page
          as soon as we have it rather than an empty screen. */}
      {busy && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="shell-wide"
        >
          {/* The browser window and a panel of live facts, side by side, in
              the same width as the status band above them. */}
          <div className="mx-auto grid max-w-[1400px] gap-3 lg:grid-cols-[1fr_296px]">
            <div className="hair overflow-hidden rounded-[14px] bg-white shadow-[0_10px_30px_-24px_rgba(0,0,0,0.35)]">
              <div className="flex items-center gap-2 border-b border-ink/8 bg-offwhite/50 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
                <span className="hidden gap-1.5 sm:flex">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-[7px] rounded-full bg-hairline" />
                  ))}
                </span>
                <span className="hair min-w-0 flex-1 truncate rounded-[6px] px-2.5 py-1 text-[11px] text-ash">
                  {evidence?.finalUrl ?? target}
                </span>
                <span className="t-label shrink-0 text-ash">
                  {evidence?.screenshot
                    ? "Captured"
                    : shots.length
                      ? `Section ${shots.length}`
                      : "Capturing"}
                </span>
              </div>

              {/* what is happening, on one line instead of a whole panel */}
              <div className="flex items-center gap-2.5 border-b border-ink/8 px-4 py-2.5">
                <motion.span
                  className="size-1.5 shrink-0 rounded-full bg-orange"
                  animate={{ scale: [1, 1.5, 1], opacity: [1, 0.4, 1] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                />
                {/* The counts moved to the panel beside this window, so they
                    are not said twice. */}
                <span className="truncate text-[12.5px] text-graphite">
                  {stage || "Getting started"}
                </span>
              </div>

              {/* The page assembles itself here, one screen at a time, exactly
                  as the browser photographs it. */}
              <div
                ref={liveView}
                /* Same window as the report preview, so the page does not
                   change shape when the capture finishes — 16:9 once the
                   column is wide, a fixed height on a phone where 16:9 is
                   barely taller than the chrome bar. */
                className="no-bar relative h-[380px] overflow-y-auto bg-paper sm:aspect-video sm:h-auto"
              >
                {evidence?.screenshot ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={evidence.screenshot}
                    alt={`Screenshot of ${target}`}
                    loading="lazy"
                    decoding="async"
                    className="block w-full select-none"
                    draggable={false}
                  />
                ) : shots.length && pageHeight && shots[0].width > 0 ? (
                  <div
                    className="relative w-full"
                    style={{ aspectRatio: `${shots[0].width} / ${pageHeight}` }}
                  >
                    {shots.map((s) => (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={s.y}
                        src={s.data}
                        alt=""
                        aria-hidden
                        draggable={false}
                        decoding="async"
                        className="absolute left-0 w-full select-none"
                        style={{ top: `${(s.y / pageHeight) * 100}%` }}
                      />
                    ))}
                  </div>
                ) : preview ? (
                  /* The real page, seconds after it loads, while the full
                     capture is still being stitched behind it. */
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt={`${target} as it first loaded`}
                      decoding="async"
                      className="block w-full select-none"
                      draggable={false}
                    />
                    {/* A 25% offwhite wash used to sit here to mark the frame
                        as provisional. On a dark site it turned the picture
                        into a flat grey panel that read as a page that had
                        failed to load — the opposite of what it was for. */}
                  </div>
                ) : (
                  /* A page being drawn, so the wait shows something happening
                     instead of an empty grey rectangle. */
                  <div className="relative h-full overflow-hidden p-6">
                    <div className="space-y-3">
                      <Skel w="42%" h={22} d={0} />
                      <Skel w="68%" h={12} d={0.1} />
                      <Skel w="54%" h={12} d={0.16} />
                      <div className="grid grid-cols-3 gap-3 pt-4">
                        {[0, 1, 2].map((i) => (
                          <Skel key={i} w="100%" h={86} d={0.24 + i * 0.07} />
                        ))}
                      </div>
                      <div className="pt-4" />
                      <Skel w="34%" h={16} d={0.5} />
                      <Skel w="76%" h={12} d={0.56} />
                      <Skel w="61%" h={12} d={0.62} />
                    </div>

                    <motion.span
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 h-24 bg-[linear-gradient(180deg,transparent,rgba(255,90,37,0.10),transparent)]"
                      animate={{ top: ["-15%", "100%"] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
                    />
                  </div>
                )}

                {/* a sweep over whatever has been captured so far */}
                {!evidence?.screenshot && (shots.length > 0 || preview) && (
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 h-16 bg-[linear-gradient(180deg,transparent,rgba(255,90,37,0.14),transparent)]"
                    animate={{ top: ["0%", "100%"] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
                  />
                )}
              </div>
            </div>

            <LivePanel
              stage={stage}
              shots={shots.length}
              evidence={evidence}
              chars={chars}
              sinceEvent={sinceEvent}
            />
          </div>

        </motion.div>
      )}

      {error && (
        <div className="shell-wide mt-3">
          <div
            className={cn(
              "hair mx-auto max-w-[1080px] rounded-[12px] p-5",
              evidence ? "bg-orange/[0.05]" : "bg-white",
            )}
          >
            <p className="t-label text-orange">
              {errorCode === "signin_required"
                ? "Sign in to scan"
                : errorCode === "upgrade_required"
                  ? "Your free plan has run out"
                  : evidence
                    ? "The written report could not be generated"
                    : "Analysis failed"}
            </p>
            <p className="mt-2 max-w-2xl text-[13.5px] leading-[1.6] text-ink">
              {error}
            </p>
            {evidence && (
              <p className="mt-2 max-w-2xl text-[13px] leading-[1.6] text-graphite">
                Everything below was measured on your page directly and does not
                depend on the AI, so it is all still here.
              </p>
            )}
            {errorCode === "signin_required" ? (
              /* The dialog, over this page, so the address they typed is still
                 sitting in the field when they come back to it. */
              <button
                type="button"
                onClick={() =>
                  auth.open({
                    next: `/analyze?url=${encodeURIComponent(url.trim() || target)}`,
                  })
                }
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-[7px] bg-ink px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-void"
              >
                Sign in
                <ArrowRight className="size-3.5" strokeWidth={2} />
              </button>
            ) : errorCode === "upgrade_required" ? (
              /* The plans are here rather than a page away: they typed an
                 address a second ago, and the answer to "why can't I" is the
                 price. Paying returns to this scan, already filled in. */
              <>
                <UpgradeCards
                  returnTo={`/analyze?url=${encodeURIComponent(url.trim() || target)}${publish ? "" : "&publish=0"}`}
                />
                <Link
                  href="/dashboard"
                  className="link-underline mt-4 inline-flex items-center gap-1.5 text-[12.5px] text-graphite transition-colors hover:text-ink"
                >
                  Or open the report you already have
                  <ArrowRight className="size-3.5" strokeWidth={2} />
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void run(url || target)}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-[7px] bg-ink px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-void"
              >
                <RotateCcw className="size-3.5" strokeWidth={2} />
                Try again
              </button>
            )}
          </div>
        </div>
      )}

      {/* The measured half of the report needs no model, so show it either way. */}
      {(evaluation || (evidence && phase === "error")) && (
        <div className="shell-wide">
          {/* Only a stored run can be shared — there is nothing to link to
              until the server has written it down. */}
          {savedId && evaluation && (
            <ShareBar
              id={savedId}
              host={target}
              score={evaluation.overallScore ?? 0}
              /* A run is always stored private, whatever was ticked before it
                 started: the box on the form lists the score, and publishing
                 the report is a decision made here, on the report. */
              shared={false}
              listed={listed}
              owner
              className="mb-3"
            />
          )}
          <Report evaluation={evaluation} evidence={evidence} />
        </div>
      )}

      {/* The promise cards stay on the page while a scan runs, so the
          section does not vanish the moment you press analyze. They step
          aside only once the report itself is on screen. */}
      {!showReport && (
        <div className="shell-wide mt-16 md:mt-20">
          <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-10">
            <div className="lg:col-span-2">
              <Reveal>
                <Label>What you get</Label>
              </Reveal>
            </div>
            <div className="lg:col-span-7">
              <h2 className="display t-medium text-left">
                <RevealLines
                  lines={[
                    <span key="1" className="text-ash">
                      Not a checklist.
                    </span>,
                    <span key="2" className="text-ink">
                      Evidence you can act on.
                    </span>,
                  ]}
                />
              </h2>
            </div>
          </div>

          <Stagger className="mt-12 grid gap-3 md:mt-14 md:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map((p) => (
              <StaggerItem key={p.n}>
                <article className="hair group flex h-full flex-col rounded-[12px] bg-white/60 p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-ink/20 hover:bg-white md:p-6">
                  <div className="flex items-start justify-between">
                    <span className="t-label text-ink">{p.title}</span>
                    <span className="t-meta text-ash">{p.n}</span>
                  </div>

                  {/* shows the step rather than describing it twice */}
                  <div className="mt-5 h-[104px]">{p.visual}</div>

                  <p className="display mt-auto pt-6 text-[clamp(1rem,1.35vw,1.3rem)] text-ink">
                    {p.headline}
                  </p>
                </article>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      )}
    </>
  );
}

/**
 * What is happening, beside the window it is happening to. The browser view
 * only shows pixels; this shows the work — which stage we are on, and what has
 * been collected so far — so the wait is legible rather than just long.
 */
function LivePanel({
  stage,
  shots,
  evidence,
  chars,
  sinceEvent,
}: {
  stage: string;
  shots: number;
  evidence: PageEvidence | null;
  chars: number;
  /** Seconds since the last message from the server. */
  sinceEvent: number;
}) {
  const at = CAPTURE_STAGES.indexOf(stage);
  const capturedAll = Boolean(evidence);

  /* "Sections" is the number photographed, which ticks up live. The old
     "Screens" label meant the same thing in different words, and sitting
     next to a second "Sections" read as two competing numbers. */
  const facts: { label: string; value: string }[] = [
    { label: "Sections", value: shots ? String(shots) : "—" },
    { label: "Elements", value: evidence ? String(evidence.blocks?.length ?? 0) : "—" },
    { label: "Checks", value: evidence ? String(evidence.checks?.length ?? 0) : "—" },
    {
      label: "Links",
      value: evidence ? String(evidence.linkAudit?.total ?? 0) : "—",
    },
  ];

  return (
    <aside className="hair flex flex-col gap-5 rounded-[14px] bg-white/60 p-5">
      <div>
        <p className="t-label text-ash">Collected so far</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
          {facts.map((f) => (
            <div key={f.label} className="rule-t pt-3">
              <dt className="t-label text-ash">{f.label}</dt>
              <dd className="display mt-1.5 text-[22px] leading-none text-ink">
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="rule-t pt-4">
        <p className="t-label text-ash">Steps</p>
        <ul className="mt-3.5 space-y-2.5">
          {CAPTURE_STAGES.map((s, i) => {
            const done = capturedAll || (at >= 0 && i < at);
            const active = !capturedAll && i === at;
            return (
              <li key={s} className="flex items-start gap-2.5">
                <span
                  className={cn(
                    "mt-[5px] size-[6px] shrink-0 rounded-full transition-colors duration-300",
                    active
                      ? "animate-pulse bg-orange"
                      : done
                        ? "bg-ink/35"
                        : "bg-ink/12",
                  )}
                />
                <span
                  className={cn(
                    "text-[12px] leading-[1.4] transition-colors duration-300",
                    active
                      ? "font-medium text-ink"
                      : done
                        ? "text-graphite"
                        : "text-ash",
                  )}
                >
                  {s}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {chars > 0 && (
        <div className="rule-t pt-4">
          <p className="t-label text-ash">Report</p>
          <p className="display mt-2 text-[22px] leading-none text-ink">
            {chars.toLocaleString()}
            <span className="t-meta ml-1.5 text-ash">chars</span>
          </p>
        </div>
      )}

      {/* Nothing has come back for a while. Saying so is better than leaving
          a frozen screen to be read as a finished one. */}
      {sinceEvent >= 15 && (
        <p className="t-meta rule-t pt-4 text-orange">
          No update for {sinceEvent}s — still connected, waiting on the server.
        </p>
      )}
    </aside>
  );
}

function Field({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  /* Lives on the dark panel, so it needs light text of its own. */
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ outline: "none" }}
      className="hair-light h-10 rounded-[8px] bg-white/[0.04] px-3 text-[13px] text-white transition-colors placeholder:text-white/40 focus:border-white/35 focus:bg-white/[0.07]"
    />
  );
}

/** A shimmering placeholder block, sized like real page content. */
function Skel({ w, h, d }: { w: string; h: number; d: number }) {
  return (
    <motion.span
      className="block rounded-[4px] bg-ink/[0.06]"
      style={{ width: w, height: h }}
      animate={{ opacity: [0.45, 1, 0.45] }}
      transition={{ duration: 1.8, delay: d, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
