import "server-only";

import { chromium, type Browser, type Page } from "playwright-core";
import sharp from "sharp";
import type {
  LinkAudit,
  MobileEvidence,
  NetworkFacts,
  PageBlock,
  PageMetrics,
  PageSection,
} from "./types";

/** Live word from inside the browser while the capture is running. */
export type CaptureProgress =
  | { kind: "stage"; stage: string }
  | {
      kind: "shot";
      /** Document offset of this screen, in the page's own pixels. */
      y: number;
      /** Full page height, so the client can place the screen correctly. */
      total: number;
      width: number;
      index: number;
      data: string;
    }
  /**
   * The first look at the page, sent as soon as it paints. Stitching the
   * full page takes twenty seconds on a heavy site, and staring at a blank
   * skeleton that whole time reads as nothing happening.
   */
  | { kind: "preview"; data: string };

export type OnProgress = (event: CaptureProgress) => void;

/**
 * Roughly how much preview imagery is worth streaming before it is waste.
 *
 * Sized so that a page tall enough to fill the cap can still be shown all the
 * way to its footer. The old figure was set against full-resolution viewport
 * frames and ran out around two thirds of the way down a long page, which
 * looked from the outside like a capture that had stopped early — the exact
 * complaint this pass exists to answer. The frames are a fraction of that size
 * now, so the same budget stretches over the whole page and then some.
 */
const PREVIEW_BUDGET = 2_600_000;

/**
 * How long one screen may take to photograph.
 *
 * Playwright's default patience for a screenshot is 30 seconds, which a render
 * of a whole tall document quietly exceeded on a shared vCPU — and it failed
 * silently into a `null`, so the only symptom was a report with no picture in
 * it. One screen is a small fraction of that work, so this is generous rather
 * than hopeful.
 */
const BAND_TIMEOUT = 30_000;

/**
 * Hard stop on the band loop, so a runaway document cannot spin forever.
 *
 * A screen at a time, this has to be enough of them to reach MAX_PAGE_HEIGHT:
 * 32 screens covers 28,800px of desktop and 27,000px of phone. The loop also
 * stops on its own the moment the page runs out or refuses to scroll.
 */
const MAX_BANDS = 32;

/**
 * Width the live-view frames are shrunk to before being streamed.
 *
 * The window they appear in is a few hundred pixels wide and every one of them
 * is thrown away the moment the real screenshot arrives, so this is as much
 * detail as the picture can possibly use.
 */
const LIVE_SHOT_WIDTH = 640;

export type Capture = {
  screenshot: string | null;
  /** The rendered HTML, used as a fallback when the plain fetch fails. */
  html: string | null;
  page: { width: number; height: number } | null;
  blocks: PageBlock[];
  sections: PageSection[];
  linkAudit: LinkAudit | null;
  metrics: PageMetrics | null;
  network: NetworkFacts | null;
  mobile: MobileEvidence | null;
  finalUrl: string | null;
  error: string | null;
};

const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 390, height: 844 };
/**
 * Where a capture stops, in document pixels.
 *
 * This was 12,000 — about seven screens — which sounds like a lot and is not.
 * A modern one-page marketing site with a hero, three feature bands, a
 * comparison table, testimonials, pricing, an FAQ and a footer clears that
 * comfortably, and every one of them was being cut off mid-page with no sign
 * that anything had been left out. Twenty-four thousand covers effectively all
 * of them. A cap still exists because an infinite-scroll feed has no bottom to
 * reach, and photographing one is a promise that cannot be kept.
 */
const MAX_PAGE_HEIGHT = 24000;
const MAX_BLOCKS = 130;

const UA_DESKTOP =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 PageWisrBot/1.0";
const UA_MOBILE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1 PageWisrBot/1.0";

/**
 * Whether we are running somewhere with no browser on the machine and no way
 * to put one there.
 *
 * A serverless function is a read-only filesystem with a few hundred megabytes
 * of code and nothing else — no Chrome, no apt, nowhere to download to. On top
 * of that `playwright-core` ships deliberately without browsers, which is the
 * whole point of the "core" package. So the two launches below that work
 * perfectly on a laptop both fail there, and they fail late: the first sign is
 * a 500 from a route that has already spent twenty seconds pretending to work.
 *
 * Each of these is set by its host and by nothing else: Lambda, Vercel, and —
 * `K_SERVICE` — Cloud Run, which also covers Cloud Functions because the second
 * generation of those is Cloud Run underneath.
 */
const SERVERLESS = Boolean(
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.VERCEL ||
    process.env.K_SERVICE,
);

/**
 * Convincing `@sparticuz/chromium` that it is somewhere it recognises.
 *
 * The package ships Chromium *and* the shared libraries Chromium links against
 * — but it only unpacks the libraries when it thinks it is on Amazon Linux
 * 2023, and the way it decides is by looking for `AWS_EXECUTION_ENV`,
 * `AWS_LAMBDA_JS_RUNTIME`, `CODEBUILD_BUILD_IMAGE` or `VERCEL`. Cloud Run sets
 * none of them, so it unpacked the browser and skipped everything the browser
 * needs — which is why Chromium started and was dead a moment later with
 * `libnspr4.so: cannot open shared object file`.
 *
 * The same test also gates the call that puts that directory on
 * `LD_LIBRARY_PATH` and points `FONTCONFIG_PATH` at the unpacked fonts, so a
 * page with no libraries would have had no text either.
 *
 * Nothing else is behind the flag, and the libraries are built against glibc
 * 2.34 while Cloud Run's image carries 2.35 — newer, and backwards compatible,
 * so they load. It is read at import time, so it has to be set before the
 * import below rather than inside `launch()`.
 */
if (
  SERVERLESS &&
  !process.env.AWS_EXECUTION_ENV &&
  !process.env.AWS_LAMBDA_JS_RUNTIME &&
  !process.env.VERCEL
) {
  process.env.AWS_EXECUTION_ENV = "AWS_Lambda_nodejs22.x";
}

/**
 * Flags `@sparticuz/chromium` sets for Lambda that hurt everywhere else.
 *
 * Lambda forbids `prctl(PR_SET_NO_NEW_PRIVS)`, so Chromium cannot fork the
 * renderer and has to be squeezed into one process. Cloud Run's second
 * generation environment is a real sandbox with the whole syscall surface, and
 * one-process Chromium there is only a liability: rasterising, compositing and
 * screenshotting all queue behind the same thread, which is why photographing
 * a long page crawled and then timed out.
 *
 * Only dropped when the host is not Lambda — on Vercel, which *is* Lambda, the
 * flags stay exactly as the package intended.
 */
const LAMBDA_ONLY = new Set(
  process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL
    ? []
    : ["--single-process", "--no-zygote"],
);

/**
 * A browser, from wherever one can be had.
 *
 * Three ways, best first:
 *
 *   1. A browser somebody else is running. `BROWSER_WS_ENDPOINT` points at
 *      Browserless, Browserbase, Steel or a Chrome started by hand, and we
 *      drive it over the wire. Nothing is bundled, the machine's memory and
 *      time limits stop applying to the browser, and it is a real Chrome
 *      rather than a stripped one — which matters, because every site this
 *      product exists to measure is built for real Chrome.
 *   2. The Chromium built for Lambda. Compressed into the deployment and
 *      unpacked into /tmp on the first call, so a cold start pays a few
 *      seconds before anything is captured.
 *   3. The Chrome already installed, which is the development case.
 */
async function launch(): Promise<Browser> {
  const remote = process.env.BROWSER_WS_ENDPOINT;
  if (remote) {
    /* connectOverCDP rather than connect(): the hosted providers all speak
       plain Chrome DevTools Protocol, not Playwright's own server protocol. */
    return await chromium.connectOverCDP(remote);
  }

  if (SERVERLESS) {
    /* Imported here rather than at the top of the file so a laptop never
       loads a 50MB Lambda binary it has no use for. */
    const { default: packed } = await import("@sparticuz/chromium");

    /* The SwiftShader graphics stack stays on, deliberately.
     *
     * It draws a GPU with the CPU, and turning it off is the usual advice for
     * serverless — but this product photographs websites, and the sites worth
     * photographing put a shader in the hero. Without WebGL those canvases
     * never paint, and the capture comes back a flat grey rectangle that says
     * nothing about the page. The expensive option is the only honest one.
     *
     * What actually broke on Cloud Run was `--single-process`, filtered out
     * above: one thread cannot rasterise a software GPU and answer a
     * screenshot request at the same time.
     *
     * `CAPTURE_DISABLE_WEBGL=1` is the way back out without a deploy, should a
     * host turn out not to manage it: canvases then stop rendering instead of
     * the whole frame. Read before `args` and `executablePath`, both of which
     * consult the setting. */
    if (process.env.CAPTURE_DISABLE_WEBGL === "1") {
      packed.setGraphicsMode = false;
    }

    return await chromium.launch({
      args: [
        ...packed.args.filter((flag) => !LAMBDA_ONLY.has(flag)),
        "--no-sandbox",
        "--disable-setuid-sandbox",
      ],
      executablePath: await packed.executablePath(),
      headless: true,
    });
  }

  /* Prefer the Chrome already on the machine so nothing has to be downloaded. */
  try {
    return await chromium.launch({ channel: "chrome", headless: true });
  } catch {
    return await chromium.launch({ headless: true });
  }
}

/**
 * Sites reveal content on scroll, lazy-load images, and swap fonts late.
 * Measuring before any of that has happened reports a page nobody sees, so we
 * walk the whole page first and only then take the picture.
 */
/**
 * LCP, layout shift and long tasks are only ever delivered to an observer.
 * Asking for them after the fact returns nothing, which is why a page can
 * look like it has a perfect CLS of 0 when it visibly jumps. This runs before
 * any of the site's own code, so nothing is missed.
 */
const VITALS_PROBE = `
  window.__pw = { lcp: null, lcpEl: null, cls: 0, tbt: 0, glAt: null };
  /* A shader hero does not announce itself. It asks for a WebGL context, then
     paints on its own clock — sometimes several hundred milliseconds later,
     after compiling shaders and loading a texture — and none of that shows up
     as a pending image, a running animation or a network request, so every
     other thing we wait for below says the page is ready while the hero is
     still black. Noting the moment the context is asked for gives us
     something to wait from. */
  try {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      if (/webgl/i.test(String(kind)) && window.__pw.glAt === null) {
        window.__pw.glAt = performance.now();
      }
      return getContext.call(this, kind, ...rest);
    };
  } catch (e) {}
  try {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      window.__pw.lcp = last.startTime;
      window.__pwLcpNode = last.element || null;
      window.__pw.lcpUrl = last.url || null;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  } catch (e) {}
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__pw.cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch (e) {}
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__pw.tbt += Math.max(0, entry.duration - 50);
      }
    }).observe({ type: "longtask", buffered: true });
  } catch (e) {}
`;

/**
 * Cookie banners and newsletter pop-ups cover the page a visitor came to see,
 * and a screenshot of a modal is a screenshot of nothing. Accept or close them
 * the way a person would first, then hide whatever is still in the way.
 */
async function dismissOverlays(page: Page) {
  /* Clicking the real button is better than hiding: the site then behaves
     normally, lazy content loads, and scroll locks are released. */
  const accept = [
    "accept all",
    "accept cookies",
    "allow all",
    "i agree",
    "agree and continue",
    "got it",
    "no thanks",
    "no, thanks",
    "continue",
    "close",
    "dismiss",
    "maybe later",
  ];

  const before = page.url();

  for (let round = 0; round < 2; round += 1) {
    const clicked = await page
      .evaluate((labels: string[]) => {
        const seen = document.querySelectorAll<HTMLElement>(
          'button, [role="button"], a[role="button"], input[type="button"], input[type="submit"], [aria-label*="close" i], [class*="close" i]',
        );
        for (const el of Array.from(seen)) {
          const style = getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden") continue;
          const r = el.getBoundingClientRect();
          if (r.width < 8 || r.height < 8) continue;

          const text = (
            el.textContent ||
            el.getAttribute("aria-label") ||
            (el as HTMLInputElement).value ||
            ""
          )
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase();
          if (!text || text.length > 30) continue;

          /* Exact match only. Prefix matching turned "Continue to checkout"
             and "Close account" into consent buttons, and clicking those
             navigated the browser away mid-capture. */
          if (!labels.includes(text)) continue;

          /* It must actually be inside an overlay. The old code also accepted
             any fixed-position element, which is every sticky header and
             bottom CTA bar on the web — so the guard below was never really
             enforced. */
          const overlay = el.closest<HTMLElement>(
            '[role="dialog"], [aria-modal="true"], [class*="modal" i], [class*="popup" i], [class*="consent" i], [class*="cookie" i], [class*="gdpr" i], [class*="newsletter" i], [class*="subscribe" i], [class*="overlay" i], [id*="consent" i], [id*="cookie" i]',
          );
          if (!overlay) continue;

          /* Never click something that navigates. */
          const anchor = el.closest("a[href]") as HTMLAnchorElement | null;
          if (anchor && anchor.getAttribute("href")?.trim() &&
              !anchor.getAttribute("href")!.startsWith("#")) continue;

          el.click();
          return true;
        }
        return false;
      }, accept)
      .catch(() => false);

    if (!clicked) break;
    await page.waitForTimeout(500);

    /* If a click navigated us anyway, go back. Measuring a different page and
       reporting it as this one is the worst failure this module can produce. */
    if (page.url() !== before) {
      await page
        .goto(before, { waitUntil: "domcontentloaded", timeout: 20_000 })
        .catch(() => {});
      break;
    }
  }

  /* Record the real horizontal overflow before the unlock below forces
     overflow:visible. Measuring it afterwards reported sideways scroll on
     every site that deliberately clips a decorative element, and that check
     is a hard fail at one pixel. */
  await page
    .evaluate(() => {
      (window as unknown as { __pwOverflow?: number }).__pwOverflow = Math.max(
        0,
        Math.round(document.documentElement.scrollWidth - window.innerWidth),
      );
    })
    .catch(() => {});

  /* Anything left that still covers the page gets hidden, and any scroll lock
     the modal set is released so the capture can move down the page. */
  await page
    .addStyleTag({
      content: `
        [data-pw-overlay]{display:none!important}
        html,body{overflow:visible!important;position:static!important}
      `,
    })
    .catch(() => {});

  await page
    .evaluate(() => {
      const HINT =
        /modal|popup|pop-up|consent|cookie|gdpr|newsletter|subscribe|interstitial|backdrop|overlay|paywall|promo|drawer/i;

      for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
        const style = getComputedStyle(el);
        if (style.position !== "fixed" && style.position !== "sticky") continue;
        if (style.display === "none" || style.visibility === "hidden") continue;

        const r = el.getBoundingClientRect();
        const coversWidth = r.width > window.innerWidth * 0.6;
        const coversHeight = r.height > window.innerHeight * 0.25;
        const z = Number(style.zIndex) || 0;
        const hinted =
          HINT.test(el.className?.toString() ?? "") ||
          HINT.test(el.id ?? "") ||
          el.getAttribute("aria-modal") === "true" ||
          el.getAttribute("role") === "dialog";

        /* A hinted element, or anything big and floating above the page. */
        if (hinted || (coversWidth && coversHeight && z >= 100)) {
          /* Never hide the site's own header, which is fixed by design. */
          if (r.top < 90 && r.height < 140 && !hinted) continue;
          el.setAttribute("data-pw-overlay", "");
        }
      }
    })
    .catch(() => {});
}

/**
 * Forces anything transparent-but-occupying-space back into view.
 *
 * Scroll-reveal sections are invisible until they are scrolled past, and a
 * great many of them go invisible again on the way back up. Whatever the
 * scroll pass revealed has to be pinned open, or the capture gets white bands
 * where the content is.
 *
 * Cheap, idempotent, and safe to run more than once — which matters, because
 * an IntersectionObserver can fire again at any point between priming the page
 * and photographing it.
 */
async function revealAll(page: Page) {
  await page
    .evaluate(() => {
      for (const el of Array.from(
        document.body?.querySelectorAll<HTMLElement>("*") ?? [],
      )) {
        if (el.hasAttribute("data-pw-overlay")) continue;
        const style = getComputedStyle(el);
        if (Number(style.opacity) > 0.05) continue;
        const r = el.getBoundingClientRect();
        /* Only real bands of content, never icons or tracking pixels. */
        if (r.height < 24 || r.width < 60) continue;
        el.style.setProperty("opacity", "1", "important");
        el.style.setProperty("transform", "none", "important");
      }
    })
    .catch(() => {});
}

/**
 * Hides the furniture that does not scroll.
 *
 * A fixed header sits at the same place on the glass on every screen, so a page
 * photographed screen by screen gets one printed across every band of the
 * stitched image — a nav bar stamped through the middle of the page eight
 * times. Chromium's own full-page mode avoids this by rendering the document
 * once, which is exactly the mode that cannot be used here.
 *
 * Only `fixed`, never `sticky`: sticky elements pin inside their own container
 * and scroll away with it, so they belong in the picture where they appear.
 * The first screen is taken before this runs, so the header is in the capture
 * once, where a visitor sees it.
 *
 * Run after every screen, not just the first, because the furniture that shows
 * up halfway down a page — the sticky buy bar, the cookie notice that waits for
 * a scroll — is not there to be found on the first pass. Skipping anything
 * already marked keeps that safe: without it the second run would record
 * "hidden" as the value to restore, and put it back hidden.
 */
async function hideFixed(page: Page) {
  await page
    .evaluate(() => {
      for (const el of Array.from(
        document.body?.querySelectorAll<HTMLElement>("*") ?? [],
      )) {
        if (el.hasAttribute("data-pw-pinned")) continue;
        if (getComputedStyle(el).position !== "fixed") continue;
        const r = el.getBoundingClientRect();
        /* Real furniture, not a hidden helper or a one-pixel scroll sentinel. */
        if (r.width < 40 || r.height < 20) continue;
        el.setAttribute("data-pw-pinned", el.style.visibility || "");
        el.style.setProperty("visibility", "hidden", "important");
      }
    })
    .catch(() => {});
}

/**
 * Puts it all back. The page is measured again after the capture to check that
 * nothing moved while it was being photographed, and a header left hidden would
 * read as an element that had disappeared.
 */
async function showFixed(page: Page) {
  await page
    .evaluate(() => {
      for (const el of Array.from(
        document.querySelectorAll<HTMLElement>("[data-pw-pinned]"),
      )) {
        const prior = el.getAttribute("data-pw-pinned") ?? "";
        el.removeAttribute("data-pw-pinned");
        if (prior) el.style.setProperty("visibility", prior);
        else el.style.removeProperty("visibility");
      }
    })
    .catch(() => {});
}

async function primePage(page: Page) {
  /* Clear blocking overlays first. A consent modal holds a scroll lock, so
     scrolling underneath it does nothing: lazy images never load and the
     capture comes back full of blank bands that read as empty sections.
     A second pass runs after the scroll for the pop-ups that appear late. */
  await dismissOverlays(page);

  await page
    .evaluate(async () => {
      const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const step = Math.max(320, window.innerHeight * 0.75);
      const height = () =>
        Math.max(
          document.body?.scrollHeight ?? 0,
          document.documentElement.scrollHeight,
        );

      /* The ceiling matches MAX_PAGE_HEIGHT: scrolling past the point the
         capture stops only wastes time, and stopping short of it leaves the
         bottom of the page unloaded in a picture that includes it. */
      for (let y = 0; y < height() && y < 24000; y += step) {
        window.scrollTo(0, y);
        await pause(120);
      }
      window.scrollTo(0, height());
      await pause(400);
      window.scrollTo(0, 0);
      await pause(250);
    })
    .catch(() => {});

  await page.evaluate(() => document.fonts?.ready).catch(() => {});

  /* Pop-ups usually appear a beat after load, or on the first scroll, so
     clear them once the page has settled rather than before. */
  await dismissOverlays(page);

  /**
   * Scroll-reveal sections fade back out once they leave the viewport, so a
   * single full-page render would show blank bands where the content is. The
   * scroll above has already triggered every reveal; freeze the animations so
   * nothing can fade out again, and force anything still fully transparent
   * but occupying real space into view.
   */
  await page
    .addStyleTag({
      content: `*,*::before,*::after{
        animation-duration:0s!important;animation-delay:0s!important;
        transition-duration:0s!important;transition-delay:0s!important;
      }`,
    })
    .catch(() => {});

  await revealAll(page);

  await page.waitForTimeout(250);

  /* Anything still in flight after the scroll. */
  await page.waitForLoadState("load", { timeout: 8_000 }).catch(() => {});
  await page
    .waitForLoadState("networkidle", { timeout: 6_000 })
    .catch(() => {});

  /* Screenshotting while a section is still fading in captures the fade, not
     the page — which is where the black bands came from. Wait until every
     image has decoded and every entrance animation has finished. */
  await page
    .waitForFunction(
      () => {
        const images = Array.from(document.images);
        /* A lazy image that has never been asked for will never arrive, and
           waiting on it would stall every capture. One that has a resolved
           source has been asked for — the scroll pass above is what asked —
           and not waiting for it is exactly how a section ends up in the
           picture as a blank white rectangle. */
        const pending = images.filter(
          (img) =>
            !img.complete && (img.loading !== "lazy" || Boolean(img.currentSrc)),
        ).length;
        if (pending > 0) return false;

        const running = (document.getAnimations?.() ?? []).filter((a) => {
          if (a.playState !== "running") return false;
          const iterations = a.effect?.getTiming?.().iterations;
          /* Looping decoration never finishes; do not wait for it. */
          return iterations !== Infinity;
        }).length;

        return running === 0;
      },
      null,
      { timeout: 6_000, polling: 250 },
    )
    .catch(() => {});

  /* Text swapped in late is a different page from text that was never there.
     `document.fonts.ready` is the only reliable signal for it, and nothing
     above waits on it. */
  await page
    .evaluate(async () => {
      await document.fonts?.ready;
      return null;
    })
    .catch(() => {});

  /* And the shader. `glAt` is the moment the page asked for a WebGL context;
     it is null on the great majority of sites, and this resolves at once for
     them. Where it is set, give the thing time to compile and draw — a
     three-second cap, because a canvas that is still blank after that is
     broken rather than slow, and that is worth photographing too. */
  await page
    .waitForFunction(
      () => {
        const at = (window as unknown as { __pw?: { glAt?: number | null } })
          .__pw?.glAt;
        return at == null || performance.now() - at > 1200;
      },
      null,
      { timeout: 3_000, polling: 150 },
    )
    .catch(() => {});

  /* Last beat for anything that only paints on the next frame. */
  await page
    .evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(null))),
        ),
    )
    .catch(() => {});
  await page.waitForTimeout(600);
}

/* ------------------------------------------------------------------ *
 * Runs inside the page. Walks the DOM and records every element a
 * visitor can actually see, with where it sits, so a finding can be
 * drawn on the screenshot.
 * ------------------------------------------------------------------ */
function collectInPage(opts: { blocksOnly?: boolean; viewportOnly?: boolean } = {}) {
  const clean = (s: string) => s.replace(/\s+/g, " ").trim();
  /* VIDEO, IFRAME, CANVAS and AUDIO are deliberately NOT skipped. A section
     built around a video player is not an empty section. */
  const SKIP = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEMPLATE",
    "HEAD",
    "SVG",
    "MAP",
  ]);

  const MEDIA = new Set(["VIDEO", "IFRAME", "CANVAS", "AUDIO", "OBJECT", "EMBED"]);

  /** Says what a piece of media is, the way a person would describe it. */
  const describeMedia = (el: Element) => {
    const tag = el.tagName;
    if (tag === "VIDEO") {
      const video = el as HTMLVideoElement;
      const bits = [
        video.controls ? "with play controls" : "no visible controls",
        video.getAttribute("poster") ? "shows a preview frame" : null,
        video.autoplay ? "plays on its own" : null,
        video.muted ? "muted" : null,
      ].filter(Boolean);
      return `Video player (${bits.join(", ")})`;
    }
    if (tag === "IFRAME") {
      const src = (el as HTMLIFrameElement).src || "";
      if (/youtube|youtu\.be|vimeo|wistia|loom|dailymotion/i.test(src)) {
        return "Embedded video player";
      }
      if (/maps\.google|openstreetmap|mapbox/i.test(src)) return "Embedded map";
      if (/form|typeform|calendly|hubspot/i.test(src)) return "Embedded form";
      const title = el.getAttribute("title");
      return title ? `Embedded content: ${title}` : "Embedded content";
    }
    if (tag === "AUDIO") return "Audio player";
    if (tag === "CANVAS") return "Interactive graphic";
    return "Embedded object";
  };
  const BLOCKISH = new Set([
    "block",
    "flex",
    "grid",
    "list-item",
    "table",
    "table-row",
    "table-cell",
    "flow-root",
  ]);

  /**
   * textContent happily returns the contents of a nested <style> or <script>,
   * so a container can come back as a wall of CSS. Read only the text a
   * visitor can actually see.
   */
  const textOf = (el: Element) => {
    let out = "";
    const walkText = (node: Node) => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 3) out += child.nodeValue ?? "";
        else if (
          child.nodeType === 1 &&
          !SKIP.has((child as Element).tagName)
        ) {
          walkText(child);
        }
      }
    };
    walkText(el);
    return clean(out);
  };

  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const docH = Math.max(
    document.body?.scrollHeight ?? 0,
    document.documentElement.scrollHeight,
  );
  const docW = document.documentElement.scrollWidth;

  type Raw = {
    type: string;
    text: string;
    rect: { x: number; y: number; w: number; h: number };
    size: number;
    broken: boolean;
  };

  const blocks: Raw[] = [];

  /** True when the element's text is broken up by children that lay out on
   *  their own lines — meaning this is a container, not the text itself. */
  const splitsIntoBlocks = (el: Element): boolean => {
    for (const child of Array.from(el.children)) {
      if (SKIP.has(child.tagName)) continue;
      const s = getComputedStyle(child);
      if (s.display === "none") continue;
      if (BLOCKISH.has(s.display) && textOf(child)) return true;
      if (splitsIntoBlocks(child)) return true;
    }
    return false;
  };

  const isCta = (el: Element, style: CSSStyleDeclaration) => {
    const tag = el.tagName;
    if (tag === "BUTTON") return true;
    if (tag === "INPUT" && /^(submit|button)$/i.test((el as HTMLInputElement).type))
      return true;
    if (el.getAttribute("role") === "button") return true;
    if (tag !== "A") return false;
    if (/btn|button|cta/i.test(el.className?.toString() ?? "")) return true;
    const painted =
      style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
      style.backgroundImage !== "none" ||
      (parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none");
    const boxy =
      BLOCKISH.has(style.display) || style.display.startsWith("inline-");
    return painted && boxy;
  };

  /** Cheap, readable name for an image with no alt text. */
  const imageName = (src: string) => {
    const last = src.split("/").pop()?.split("?")[0] ?? "";
    let name = "";
    try {
      name = decodeURIComponent(last);
    } catch {
      name = last;
    }
    return /^[\w %.\-]{1,60}\.(png|jpe?g|gif|webp|avif|svg)$/i.test(name)
      ? name
      : "image";
  };

  const walk = (el: Element, depth: number) => {
    if (SKIP.has(el.tagName) || depth > 40) return;

    const style = getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) === 0
    ) {
      return;
    }

    /* Screen-reader-only text takes up space and passes every visibility test,
       but nothing is painted. Boxing one looks like we highlighted thin air. */
    const hiddenText =
      style.color === "transparent" ||
      style.color === "rgba(0, 0, 0, 0)" ||
      parseFloat(style.fontSize) === 0 ||
      parseFloat(style.textIndent) <= -999 ||
      /inset\(\s*50%|inset\(\s*100%/.test(style.clipPath) ||
      /rect\(\s*0px,\s*0px,\s*0px,\s*0px\s*\)/.test(style.clip);
    if (hiddenText) return;

    /* Scroll-reveal sections sit at opacity 0 until they animate in. Their box
       exists but nothing is drawn, so measuring one mid-reveal produces a rect
       over blank space. Only trust elements that are fully painted. */
    let opacity = Number(style.opacity);
    for (
      let parent = el.parentElement, depth = 0;
      parent && depth < 12;
      parent = parent.parentElement, depth += 1
    ) {
      opacity *= Number(getComputedStyle(parent).opacity);
      if (opacity <= 0.05) break;
    }
    /* Only skip what is genuinely invisible. Anything mid-fade is still a
       real element and will be fully painted by the time this screen is
       photographed. */
    if (opacity <= 0.05) return;

    const r = el.getBoundingClientRect();
    const x = Math.round(r.left + scrollX);
    const y = Math.round(r.top + scrollY);
    const w = Math.round(r.width);
    const h = Math.round(r.height);
    const onPage = w >= 10 && h >= 8 && y < docH + 100 && x + w > 0 && x < docW + 100;

    if (onPage) {
      if (MEDIA.has(el.tagName)) {
        blocks.push({
          type: "media",
          text: describeMedia(el),
          rect: { x, y, w, h },
          size: 0,
          broken: false,
        });
        return;
      }

      if (el.tagName === "IMG") {
        /* Hairline images are dividers, spacers and tracking pixels. Nothing
           useful can be said about them and a box round one is meaningless. */
        if (w < 24 || h < 24) return;

        const img = el as HTMLImageElement;
        const alt = (img.getAttribute("alt") ?? "").trim();
        const src = img.currentSrc || img.getAttribute("src") || "";
        /* An image with no resolved source yet is a lazy-loading placeholder
           waiting for its observer, not a broken picture — but it reports
           complete === true with naturalWidth 0, exactly like a real failure.
           Requiring a source first stops every IntersectionObserver gallery
           being reported as a page full of empty image slots. */
        const hasSource = Boolean(src) && !src.startsWith("data:");
        blocks.push({
          type: "img",
          text: alt || `${imageName(src)} (no alt text)`,
          rect: { x, y, w, h },
          size: 0,
          broken: hasSource && img.complete && img.naturalWidth === 0,
        });
        return;
      }

      const text = textOf(el);

      if (isCta(el, style)) {
        const label =
          text ||
          el.getAttribute("aria-label") ||
          (el as HTMLInputElement).value ||
          "";
        if (label) {
          blocks.push({
            type: "cta",
            text: clean(label),
            rect: { x, y, w, h },
            size: parseFloat(style.fontSize) || 16,
            broken: false,
          });
          return;
        }
      }

      /* A caption sitting next to a video must not swallow the video: if
         there is media inside, keep walking down to it. */
      const holdsMedia = Boolean(
        el.querySelector("video, iframe, audio, canvas, object, embed"),
      );

      if (text && !holdsMedia && !splitsIntoBlocks(el)) {
        /* Box the words, not the column they sit in. A centred heading in a
           full-width container would otherwise be outlined across the whole
           page, which reads as highlighting the wrong thing. */
        let box = { x, y, w, h };
        try {
          const range = document.createRange();
          range.selectNodeContents(el);
          const painted = Array.from(range.getClientRects()).filter(
            (rr) => rr.width > 1 && rr.height > 1,
          );
          if (painted.length) {
            const left = Math.min(...painted.map((rr) => rr.left));
            const top = Math.min(...painted.map((rr) => rr.top));
            const right = Math.max(...painted.map((rr) => rr.right));
            const bottom = Math.max(...painted.map((rr) => rr.bottom));
            box = {
              x: Math.round(left + scrollX),
              y: Math.round(top + scrollY),
              w: Math.round(right - left),
              h: Math.round(bottom - top),
            };
          } else {
            /* Nothing was painted at all — not a real block. */
            return;
          }
        } catch {
          /* keep the element box */
        }

        const size = parseFloat(style.fontSize) || 16;
        const weight = Number(style.fontWeight) || 400;
        const tag = el.tagName;

        let type: string;
        if (/^H[12]$/.test(tag)) type = tag.toLowerCase();
        else if (/^H[3-6]$/.test(tag)) type = "h3";
        else if (tag === "A") type = "link";
        else if (size >= 30) type = "h1";
        else if (size >= 22) type = "h2";
        else if (size >= 16 && weight >= 600) type = "h3";
        else type = "p";

        blocks.push({ type, text, rect: box, size, broken: false });
        return;
      }
    }

    for (const child of Array.from(el.children)) walk(child, depth + 1);
  };

  if (document.body) walk(document.body, 0);

  if (opts.blocksOnly) {
    const top = window.scrollY;
    const bottom = top + window.innerHeight;
    const inView = opts.viewportOnly
      ? blocks.filter((b) => b.rect.y + b.rect.h > top && b.rect.y < bottom)
      : blocks;
    return {
      blocks: inView,
      sections: [] as typeof sectionsRaw,
      links: [] as typeof linksRaw,
      size: { width: docW, height: docH },
      metrics: null as unknown as ReturnType<typeof Object>,
      mobile: null as unknown as ReturnType<typeof Object>,
    };
  }

  /* ------------------------- sections of the page -------------------------- */

  /* A visitor does not see "divs". They see bands: a header, a hero, a few
     blocks of content, a footer. Find those bands so every one of them can be
     reviewed, instead of only the parts that happened to have a problem. */
  const sectionsRaw: {
    label: string;
    heading: string;
    kind: string;
    rect: { x: number; y: number; w: number; h: number };
    wordCount: number;
    images: number;
    media: number;
    mediaNotes: string[];
    ctas: string[];
  }[] = [];

  const isBand = (el: Element) => {
    if (SKIP.has(el.tagName)) return false;
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    if (r.height < 60 || r.width < docW * 0.5) return false;
    return Boolean(
      textOf(el) || el.querySelector("img, svg, video"),
    );
  };

  /**
   * Modern pages wrap everything in a handful of layout divs. Taking the
   * outermost element would report the whole body as one section, so keep
   * splitting anything that is too tall to be a single band, and quietly walk
   * through wrappers that only hold one child.
   */
  const splitBands = (el: Element, depth: number): Element[] => {
    const kids = Array.from(el.children).filter(isBand);
    const height = el.getBoundingClientRect().height;

    if (kids.length === 1 && depth < 8) return splitBands(kids[0], depth + 1);

    const tooTallForOneBand = height > Math.max(1100, docH * 0.35);
    if (kids.length >= 2 && tooTallForOneBand && depth < 6) {
      return kids.flatMap((kid) => splitBands(kid, depth + 1));
    }

    return [el];
  };

  const kindOfSection = (el: Element, index: number, top: number) => {
    const tag = el.tagName.toLowerCase();
    const hint = `${el.id} ${el.className?.toString() ?? ""}`.toLowerCase();
    if (tag === "header" || tag === "nav" || /(^|\W)(header|navbar|topbar)/.test(hint))
      return "header";
    if (tag === "footer" || /footer/.test(hint)) return "footer";
    if (/hero|banner|masthead|jumbotron/.test(hint)) return "hero";
    return top < 200 || index === 0 ? "hero" : "section";
  };

  const bands = (document.body ? splitBands(document.body, 0) : [])
    .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    .filter((b) => b.rect.height >= 60)
    .sort((a, b) => a.rect.top - b.rect.top);

  let headerSeen = false;
  for (const [i, band] of bands.slice(0, 24).entries()) {
    const el = band.el;
    const top = Math.round(band.rect.top + scrollY);
    const text = textOf(el);
    const headingEl = el.querySelector<HTMLElement>("h1, h2, h3");
    const heading = clean(
      headingEl?.innerText || headingEl?.textContent || "",
    ).slice(0, 90);
    let kind = kindOfSection(el, i, top);
    /* Only the first band can be the header, and the hero is whatever comes
       straight after it. */
    if (kind === "header") {
      if (headerSeen) kind = "section";
      headerSeen = true;
    } else if (kind === "hero" && i > (headerSeen ? 1 : 0)) {
      kind = "section";
    }
    /* Whatever comes first after the header is the hero, heading or not. */
    if (kind === "section" && i === (headerSeen ? 1 : 0) && top < 900) {
      kind = "hero";
    }
    const ctas = Array.from(
      el.querySelectorAll("button, a[class*='btn' i], a[class*='button' i], a[class*='cta' i], [role='button']"),
    )
      .map((c) => textOf(c))
      .filter(Boolean)
      .slice(0, 6);

    const mediaEls = Array.from(
      el.querySelectorAll("video, iframe, audio, canvas, object, embed"),
    );
    const mediaNotes = [
      ...new Set(mediaEls.map((m) => describeMedia(m))),
    ].slice(0, 4);

    /* A band with no heading still needs a name a person recognises, so fall
       back to the first words in it, then to what it is made of. innerText is
       used rather than textContent so the words come out spaced the way they
       are rendered, not glued together. */
    const firstWords = clean((el as HTMLElement).innerText ?? text)
      .slice(0, 58)
      .trim();
    const fallback =
      kind === "header"
        ? "Header and navigation"
        : kind === "footer"
          ? "Footer"
          : firstWords
            ? `${firstWords}${text.length > 58 ? "…" : ""}`
            : mediaNotes.length
              ? mediaNotes[0]
              : el.querySelectorAll("img").length
                ? `${el.querySelectorAll("img").length} images, no text`
                : `Section ${i + 1}`;

    sectionsRaw.push({
      label: heading || fallback,
      heading,
      kind,
      rect: {
        x: Math.round(band.rect.left + scrollX),
        y: top,
        w: Math.round(band.rect.width),
        h: Math.round(band.rect.height),
      },
      wordCount: text ? text.split(" ").length : 0,
      images: el.querySelectorAll("img").length,
      media: mediaEls.length,
      mediaNotes,
      ctas,
    });
  }

  /* A band holding no words, no pictures, no media and no buttons is a layout
     wrapper, not a section anybody experiences. Flex and grid ordering means
     these can even sit on top of real content, which is how an empty spacer
     ends up being reported as a blank block that should be deleted. */
  for (let i = sectionsRaw.length - 1; i >= 0; i -= 1) {
    const s = sectionsRaw[i];
    if (!s.wordCount && !s.images && !s.media && !s.ctas.length) {
      sectionsRaw.splice(i, 1);
    }
  }

  /* Plenty of sites build a footer out of plain divs. If nothing claimed the
     role and the last band sits at the bottom of the page, that is the footer. */
  const lastBand = sectionsRaw[sectionsRaw.length - 1];
  if (
    lastBand &&
    !sectionsRaw.some((s) => s.kind === "footer") &&
    lastBand.rect.y > docH * 0.75 &&
    lastBand.rect.h < docH * 0.25
  ) {
    lastBand.kind = "footer";
    if (!lastBand.heading) lastBand.label = "Footer";
  }

  /* ------------------------------- links ---------------------------------- */

  const origin = location.origin;
  const linksRaw: {
    text: string;
    href: string;
    area: string;
    internal: boolean;
    newTab: boolean;
    noopener: boolean;
    dead: boolean;
    collapsed: boolean;
  }[] = [];

  for (const el of Array.from(document.querySelectorAll("a"))) {
    const raw = el.getAttribute("href") ?? "";
    const style = getComputedStyle(el);

    /* A link inside a menu that opens on hover or tap is still a real link.
       Record it, but mark it so nothing mistakes a collapsed menu for a
       missing or broken navigation. */
    const collapsed =
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) === 0;


    const dead = !raw || raw === "#" || /^javascript:/i.test(raw);
    let href = raw;
    let internal = true;
    if (!dead) {
      try {
        const resolved = new URL(raw, location.href);
        href = resolved.href;
        internal = resolved.origin === origin;
      } catch {
        internal = false;
      }
    }

    /* Plenty of sites never use <header> or <nav>. Fall back to the roles,
       the class names, and finally to where the link actually sits, because
       what a visitor calls "the navbar" is whatever is across the top. */
    const rect = el.getBoundingClientRect();
    const inFooter = Boolean(el.closest("footer, [role='contentinfo']"));
    const looksNav =
      Boolean(
        el.closest(
          "header, nav, [role='navigation'], [role='menubar'], [role='menu']",
        ),
      ) ||
      el.getAttribute("role") === "menuitem" ||
      /(^|[^a-z])(nav|navbar|menu|header|topbar)([^a-z]|$)/i.test(
        String(el.parentElement?.className ?? ""),
      ) ||
      rect.top + scrollY < 160;

    const area = inFooter ? "footer" : looksNav ? "nav" : "body";

    linksRaw.push({
      text: textOf(el) || el.getAttribute("aria-label") || "",
      href,
      area,
      internal,
      newTab: el.getAttribute("target") === "_blank",
      noopener: /noopener|noreferrer/.test(el.getAttribute("rel") ?? ""),
      dead,
      collapsed,
    });
  }

  /* ------------------------------ performance ------------------------------ */

  const nav = performance.getEntriesByType(
    "navigation",
  )[0] as PerformanceNavigationTiming | undefined;

  const fcp =
    performance.getEntriesByType("paint").find((p) => p.name === "first-contentful-paint")
      ?.startTime ?? null;

  const vitals = (
    window as unknown as {
      __pw?: { lcp: number | null; cls: number; tbt: number; lcpUrl?: string | null };
      __pwLcpNode?: Element | null;
    }
  ).__pw ?? { lcp: null, cls: 0, tbt: 0, lcpUrl: null };

  const lcpNode = (window as unknown as { __pwLcpNode?: Element | null })
    .__pwLcpNode;

  const lcp = vitals.lcp;
  const lcpElement = lcpNode
    ? `<${lcpNode.tagName.toLowerCase()}> ${
        clean(lcpNode.textContent ?? "").slice(0, 60) || vitals.lcpUrl || ""
      }`.trim()
    : (vitals.lcpUrl ?? null);

  const cls = vitals.cls;

  /* Total blocking time: the part of every long task over 50ms. This is what
     makes a page feel stuck even after it has painted. */
  const tbt = vitals.tbt;

  const resources = performance.getEntriesByType(
    "resource",
  ) as PerformanceResourceTiming[];

  const bytesByType = { script: 0, stylesheet: 0, image: 0, font: 0, other: 0 };
  let transferBytes = nav?.transferSize ?? 0;
  let largestImage: { url: string; bytes: number } | null = null;
  const bytesFor = new Map<string, number>();

  const kindOf = (r: PerformanceResourceTiming) =>
    r.initiatorType === "script"
      ? "script"
      : r.initiatorType === "link" || r.initiatorType === "css"
        ? "stylesheet"
        : r.initiatorType === "img" || r.initiatorType === "image"
          ? "image"
          : /\.(woff2?|ttf|otf|eot)(\?|$)/i.test(r.name)
            ? "font"
            : "other";

  for (const r of resources) {
    const bytes = r.transferSize || r.encodedBodySize || 0;
    transferBytes += bytes;
    const kind = kindOf(r) as keyof typeof bytesByType;
    bytesByType[kind] += bytes;
    bytesFor.set(r.name, bytes);
    if (kind === "image" && (!largestImage || bytes > largestImage.bytes)) {
      largestImage = { url: r.name, bytes };
    }
  }

  /* type="module" is deferred by definition, and nomodule never runs in a
     modern browser. Counting either as render-blocking penalised the correct
     way to ship JavaScript. Scripts injected after load (analytics tags) are
     async by spec but appear in the DOM by the time we read it, so anything
     without a parser-visible position is skipped too. */
  const blockingScripts = Array.from(
    document.querySelectorAll<HTMLScriptElement>("head script[src]"),
  ).filter(
    (s) =>
      !s.hasAttribute("async") &&
      !s.hasAttribute("defer") &&
      s.getAttribute("type") !== "module" &&
      !s.hasAttribute("nomodule"),
  ).length;

  /* A stylesheet loaded with media="print" onload="this.media='all'" — the
     recommended non-blocking pattern — reads as media="all" once it has run.
     Only count sheets that never carried that pattern. */
  const blockingStyles = Array.from(
    document.querySelectorAll<HTMLLinkElement>('head link[rel="stylesheet"]'),
  ).filter((l) => {
    if (l.hasAttribute("onload") || l.dataset.pwDeferred) return false;
    const media = l.getAttribute("media");
    return !media || media === "all" || media === "screen";
  }).length;

  const allImages = Array.from(document.querySelectorAll("img"));

  const legacyImageFormats = allImages.filter((img) =>
    /\.(jpe?g|png|gif)(\?|$)/i.test(img.currentSrc || ""),
  ).length;

  const imagesWithoutDimensions = allImages.filter((img) => {
    const s = getComputedStyle(img);
    if (s.aspectRatio && s.aspectRatio !== "auto") return false;
    return !img.getAttribute("width") || !img.getAttribute("height");
  }).length;

  const eagerOffscreenImages = allImages.filter((img) => {
    const top = img.getBoundingClientRect().top + scrollY;
    return top > window.innerHeight && img.loading !== "lazy";
  }).length;

  /* An image sent at 3000px wide into a 400px box is pure waste. */
  const oversizedImages: {
    url: string;
    natural: string;
    shown: string;
    bytes: number;
  }[] = [];
  for (const img of allImages) {
    const r2 = img.getBoundingClientRect();
    /* Always allow for a 2x display. The desktop context runs at DPR 1, so
       measuring against devicePixelRatio told every correctly built retina
       image that it was twice the size it needed to be. */
    const shownW = Math.round(r2.width * Math.max(2, window.devicePixelRatio || 1));
    if (!img.naturalWidth || !shownW || shownW < 10) continue;
    if (img.naturalWidth > shownW * 1.75 && img.naturalWidth - shownW > 200) {
      oversizedImages.push({
        url: img.currentSrc,
        natural: `${img.naturalWidth}x${img.naturalHeight}`,
        shown: `${Math.round(r2.width)}x${Math.round(r2.height)}`,
        bytes: bytesFor.get(img.currentSrc) ?? 0,
      });
    }
  }
  oversizedImages.sort((a, b) => b.bytes - a.bytes);

  let fontFaces = 0;
  let fontsBlockingText = 0;
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // cross-origin stylesheet
    }
    for (const rule of Array.from(rules)) {
      if (rule.constructor.name === "CSSFontFaceRule" || rule.type === 5) {
        fontFaces += 1;
        if (!/font-display\s*:\s*(swap|optional|fallback)/i.test(rule.cssText)) {
          fontsBlockingText += 1;
        }
      }
    }
  }

  const inlineStyleBytes = Array.from(document.querySelectorAll("style")).reduce(
    (sum, s) => sum + (s.textContent?.length ?? 0),
    0,
  );

  let domDepth = 0;
  const depthOf = (el: Element, d: number) => {
    if (d > domDepth) domDepth = d;
    for (const c of Array.from(el.children)) depthOf(c, d + 1);
  };
  if (document.body) depthOf(document.body, 1);

  /* ------------------------------- mobile ---------------------------------- */

  /* Prefer the value taken before the overlay unlock forced overflow:visible;
     fall back to a live read when that snapshot never ran. */
  const overflowSnapshot = (window as unknown as { __pwOverflow?: number })
    .__pwOverflow;
  const horizontalOverflow =
    overflowSnapshot ??
    Math.max(
      0,
      Math.round(document.documentElement.scrollWidth - window.innerWidth),
    );

  const tappable = Array.from(
    document.querySelectorAll(
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [onclick]',
    ),
  );
  const tapRects: { x: number; y: number; w: number; h: number }[] = [];
  const smallTapTargets: {
    text: string;
    size: string;
    rect: { x: number; y: number; w: number; h: number };
  }[] = [];
  for (const el of tappable) {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden") continue;
    const r2 = el.getBoundingClientRect();
    if (r2.width < 4 || r2.height < 4) continue;
    tapRects.push({
      x: r2.left + scrollX,
      y: r2.top + scrollY,
      w: r2.width,
      h: r2.height,
    });
    if (r2.width < 24 || r2.height < 24) {
      smallTapTargets.push({
        text: textOf(el).slice(0, 40) ||
          el.getAttribute("aria-label") ||
          el.tagName.toLowerCase(),
        size: `${Math.round(r2.width)}x${Math.round(r2.height)}`,
        rect: {
          x: Math.round(r2.left + scrollX),
          y: Math.round(r2.top + scrollY),
          w: Math.round(r2.width),
          h: Math.round(r2.height),
        },
      });
    }
  }

  let crowdedTapTargets = 0;
  for (let i = 0; i < tapRects.length; i += 1) {
    for (let j = i + 1; j < tapRects.length; j += 1) {
      const a = tapRects[i];
      const b = tapRects[j];
      const dx = Math.max(0, Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w)));
      const dy = Math.max(0, Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h)));
      if (dx < 8 && dy < 8 && (dx > 0 || dy > 0)) crowdedTapTargets += 1;
    }
  }

  let smallText = 0;
  for (const el of Array.from(document.querySelectorAll("p, li, span, td, div"))) {
    const own = Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.nodeValue ?? "")
      .join("")
      .trim();
    if (own.length < 20) continue;
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden") continue;
    if (parseFloat(s.fontSize) < 12) smallText += 1;
  }

  return {
    blocks,
    sections: sectionsRaw,
    links: linksRaw,
    size: { width: docW, height: docH },
    metrics: {
      ttfb: nav ? Math.round(nav.responseStart - nav.requestStart) : null,
      fcp: fcp != null ? Math.round(fcp) : null,
      lcp: lcp != null ? Math.round(lcp) : null,
      cls: Math.round(cls * 1000) / 1000,
      tbt: Math.round(tbt),
      domContentLoaded: nav
        ? Math.round(nav.domContentLoadedEventEnd - nav.startTime)
        : null,
      load: nav ? Math.round(nav.loadEventEnd - nav.startTime) : null,
      requests: resources.length + 1,
      transferBytes: Math.round(transferBytes),
      bytesByType,
      largestImage,
      lcpElement,
      blockingScripts,
      blockingStyles,
      legacyImageFormats,
      oversizedImages: oversizedImages.slice(0, 8),
      imagesWithoutDimensions,
      eagerOffscreenImages,
      domNodes: document.querySelectorAll("*").length,
      domDepth,
      fontFaces,
      fontsBlockingText,
      inlineStyleBytes,
    },
    mobile: {
      horizontalOverflow,
      smallTapTargets: smallTapTargets.slice(0, 12),
      smallText,
      crowdedTapTargets,
    },
  };
}

/**
 * The rects are measured before the screenshot, and the screenshot takes a few
 * seconds. If anything moved in between, the box would be drawn on the wrong
 * pixels. So measure again afterwards and keep only positions that did not
 * budge. A block with no rect can still be quoted, it just never gets a box.
 */
function keepStableRects(
  blocks: PageBlock[],
  after: PageBlock[] | null,
): PageBlock[] {
  if (!after) return blocks;

  const later = new Map<string, PageBlock>();
  for (const b of after) {
    const key = `${b.type}:${b.text}`;
    if (!later.has(key)) later.set(key, b);
  }

  return blocks.map((b) => {
    if (!b.rect) return b;
    const twin = later.get(`${b.type}:${b.text}`);
    const same =
      twin?.rect &&
      Math.abs(twin.rect.x - b.rect.x) <= 2 &&
      Math.abs(twin.rect.y - b.rect.y) <= 2 &&
      Math.abs(twin.rect.w - b.rect.w) <= 2 &&
      Math.abs(twin.rect.h - b.rect.h) <= 2;

    if (same) return b;
    const { rect: _drop, ...rest } = b;
    void _drop;
    return rest;
  });
}

type RawLink = {
  text: string;
  href: string;
  area: string;
  internal: boolean;
  newTab: boolean;
  noopener: boolean;
  dead: boolean;
  collapsed: boolean;
};

/**
 * The pages a visitor expects to be able to reach from a homepage.
 * Sites rarely use the obvious word: pricing lives at "Membership",
 * "Plans", "Upgrade" or "Join". Match the intent, not one label, or the
 * report tells people to add a page they already have.
 */
const EXPECTED_PAGES: { label: string; test: RegExp }[] = [
  {
    label: "Pricing",
    test: /pricing|price|plans?\b|cost|membership|subscribe|subscription|upgrade|packages?|tiers?|rates?|billing|buy|checkout|\bjoin\b|get[-\s]?started|start[-\s]?free|free[-\s]?trial|book[-\s]?a[-\s]?demo/i,
  },
  {
    label: "Contact",
    test: /contact|get[-\s]?in[-\s]?touch|support|help|customer[-\s]?service|talk[-\s]?to|reach[-\s]?us|enquir|inquir/i,
  },
  {
    label: "About",
    test: /about|our[-\s]?story|\bstory\b|\bteam\b|company|who[-\s]?we[-\s]?are|mission|careers?/i,
  },
  { label: "Privacy policy", test: /privacy|data[-\s]?protection|gdpr/i },
  {
    label: "Terms",
    test: /terms|\btos\b|legal|conditions|agreement|disclaimer/i,
  },
  {
    label: "Blog or updates",
    test: /blog|news|updates?|changelog|articles?|insights?|resources?|stories|journal|press/i,
  },
  {
    label: "Docs or FAQ",
    test: /docs?\b|documentation|faq|guides?|knowledge|tutorials?|academy|courses?|learn|training|help[-\s]?cent/i,
  },
];

/** HEAD is often blocked, so ask for the page and read only the status. */
async function statusOf(url: string): Promise<number | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
      headers: { "user-agent": "PageWisrBot/1.0" },
    });
    clearTimeout(timer);
    return res.status;
  } catch {
    return null;
  }
}

/**
 * Turns the raw list of anchors into something a person can act on: where the
 * links live, which ones are broken, and which pages a visitor will go looking
 * for and not find.
 */
async function auditLinks(
  links: RawLink[],
  pageUrl: string,
): Promise<LinkAudit> {
  const internal = links.filter((l) => l.internal && !l.dead);
  const external = links.filter((l) => !l.internal && !l.dead);

  const seen = new Map<string, RawLink>();
  for (const link of internal) {
    const key = link.href.split("#")[0];
    if (!seen.has(key)) seen.set(key, link);
  }

  let self = pageUrl;
  try {
    self = new URL(pageUrl).href.split("#")[0];
  } catch {
    /* keep as-is */
  }

  /* Check the destinations, newest-looking first, but never enough of them to
     hammer someone's server. */
  const toCheck = [...seen.entries()]
    .filter(([href]) => href.split("#")[0] !== self)
    .slice(0, 14);

  const statuses = await Promise.all(
    toCheck.map(async ([href]) => [href, await statusOf(href)] as const),
  );
  const statusFor = new Map(statuses);

  const destinations = [...seen.entries()].map(([href, link]) => ({
    href,
    text: link.text || "(no text)",
    area: link.area as "nav" | "body" | "footer",
    status: statusFor.get(href) ?? null,
  }));

  /* Anything that errors is only a *suspect* here. A signed-out request to an
     app route often 404s while a real visitor gets a sign-in screen, so the
     caller opens these in a browser before anyone calls them broken. */
  const suspects = destinations
    .filter((d) => d.status != null && d.status >= 400)
    .map((d) => ({ href: d.href, text: d.text, status: d.status ?? null }));

  const haystack = links
    .map((l) => `${l.href} ${l.text}`)
    .join(" ")
    .toLowerCase();

  const missingPages = EXPECTED_PAGES.filter((p) => !p.test.test(haystack)).map(
    (p) => p.label,
  );

  const labels = (area: string) => [
    ...new Set(
      links
        .filter((l) => l.area === area && l.text && !l.collapsed)
        .map((l) => l.text)
        .slice(0, 30),
    ),
  ];

  const menuLinks = [
    ...new Set(
      links
        .filter((l) => l.collapsed && l.text && l.area !== "footer")
        .map((l) => l.text)
        .slice(0, 30),
    ),
  ];

  return {
    total: links.length,
    internal: internal.length,
    external: external.length,
    destinations: destinations.slice(0, 40),
    missingPages,
    broken: suspects,
    gated: [],
    emptyText: links.filter((l) => !l.text && !l.dead).length,
    deadEnds: links.filter((l) => l.dead).length,
    unsafeExternal: external.filter((l) => l.newTab && !l.noopener).length,
    navLinks: labels("nav"),
    footerLinks: labels("footer"),
    menuLinks,
  };
}

/**
 * A status code is not a verdict. Open each suspect link the way a visitor
 * would and read the page: a sign-in screen means the link works and the
 * visitor simply is not logged in. Only a real "page not found" is broken.
 */
/** A link that leads into a sign-in, sign-up or OAuth handshake. */
function looksLikeAuth(href: string, text: string) {
  return (
    AUTH_ENDPOINT.test(href) ||
    /\/(sign-?in|sign-?up|log-?in|register|auth|account|onboard|get-?started|start-?free|try-?free|dashboard|app)(\/|\?|$)/i.test(
      href,
    ) ||
    /sign ?in|sign ?up|log ?in|register|create account|get started|start free|try free|continue with/i.test(
      text,
    )
  );
}

async function verifySuspects(
  browser: Browser,
  suspects: { href: string; text: string; status: number | null }[],
): Promise<{
  broken: { href: string; text: string; status: number | null }[];
  gated: { href: string; text: string }[];
}> {
  const broken: { href: string; text: string; status: number | null }[] = [];
  const gated: { href: string; text: string }[] = [];

  if (!suspects.length) return { broken, gated };

  const context = await browser.newContext({
    viewport: DESKTOP,
    userAgent: UA_DESKTOP,
    reducedMotion: "reduce",
  });

  try {
    for (const suspect of suspects.slice(0, 4)) {
      const page = await context.newPage();
      try {
        const response = await page.goto(suspect.href, {
          waitUntil: "domcontentloaded",
          timeout: 20_000,
        });
        /* Give client-rendered pages a chance to paint before reading them.
           A flat 1.2s wait declared every React app empty, and empty was
           treated as broken. */
        await page
          .waitForLoadState("networkidle", { timeout: 6_000 })
          .catch(() => {});

        const status = response?.status() ?? null;

        const verdict = await page.evaluate(() => {
          const text = (document.body?.innerText ?? "").toLowerCase();
          const url = location.href.toLowerCase();

          const looksSignedOut =
            /sign[ -]?in|log[ -]?in|create (an )?account|register|continue with (google|apple|email)/.test(
              text,
            ) ||
            Boolean(
              document.querySelector(
                'input[type="password"], form[action*="login" i], form[action*="signin" i], form[action*="auth" i]',
              ),
            ) ||
            /\/(sign-?in|log-?in|auth|login|register|sign-?up)(\/|\?|$)/.test(url);

          /* Anchored to a real not-found phrase. The old pattern matched a
             bare "404" or "not found" anywhere in the body, so an address of
             "404 Oak Street" or a search box reading "no results not found"
             condemned a working page. */
          const looksNotFound =
            /page not found|page (does ?n.t|doesn't|cannot be) (exist|found)|we can.?t find (that|the|this) page|error 404|404 error|\b404\b[^\d]{0,20}(page|error|not found)/.test(
              text,
            );

          /* A bot wall is not a broken link. */
          const looksBlocked =
            /just a moment|checking your browser|enable javascript|access denied|are you a robot|verify you are human|cloudflare/.test(
              text,
            );

          return {
            looksSignedOut,
            looksNotFound,
            looksBlocked,
            empty: text.trim().length < 40,
          };
        });

        if (verdict.looksSignedOut) {
          gated.push({ href: suspect.href, text: suspect.text });
        } else if (
          /* Broken now needs agreement: the server said gone AND the page
             reads like a not-found page. Either signal alone was wrong too
             often to be worth stating as fact. */
          (status === 404 || status === 410) &&
          verdict.looksNotFound
        ) {
          broken.push(suspect);
        }
        /* Everything else — a bot wall, an empty shell, a slow render, a
           status we cannot explain — stays unknown. Silence beats a false
           accusation, because the prompt treats this list as the only
           permitted source of truth about broken links. */
        void verdict.looksBlocked;
      } catch {
        /* Timeouts and navigation errors say nothing about the destination.
           They used to mark it broken, which condemned any slow or
           bot-blocked host. */
        if (looksLikeAuth(suspect.href, suspect.text)) {
          gated.push({ href: suspect.href, text: suspect.text });
        }
      } finally {
        await page.close().catch(() => {});
      }
    }
  } finally {
    await context.close().catch(() => {});
  }

  return { broken, gated };
}

type RawBlock = {
  type: string;
  text: string;
  rect: { x: number; y: number; w: number; h: number };
  size: number;
  broken: boolean;
};

/**
 * A headline that wraps onto three lines is three elements in the DOM but one
 * thing on the page. Merge the pieces back together so a finding pins to the
 * whole headline, not to the middle line of it.
 */
function tidyBlocks(
  raw: RawBlock[],
  size: { width: number; height: number },
): PageBlock[] {
  const area = (r: RawBlock["rect"]) => r.w * r.h;

  /* Drop a block that sits entirely inside a larger one saying the same thing. */
  let list = raw.filter(
    (b, i) =>
      b.text &&
      !raw.some(
        (o, j) =>
          j !== i &&
          area(o.rect) > area(b.rect) &&
          o.rect.x <= b.rect.x + 2 &&
          o.rect.y <= b.rect.y + 2 &&
          o.rect.x + o.rect.w >= b.rect.x + b.rect.w - 2 &&
          o.rect.y + o.rect.h >= b.rect.y + b.rect.h - 2 &&
          o.text.includes(b.text),
      ),
  );

  list.sort(
    (a, b) =>
      Math.round(a.rect.y / 10) - Math.round(b.rect.y / 10) || a.rect.x - b.rect.x,
  );

  const near = (a: number, b: number) => Math.abs(a - b) <= 4;
  const merged: RawBlock[] = [];
  for (const b of list) {
    const prev = merged[merged.length - 1];
    const mergeable =
      prev &&
      prev.type === b.type &&
      !["img", "cta", "link"].includes(prev.type) &&
      Math.abs(prev.size - b.size) <= 1;

    if (mergeable) {
      const gapY = b.rect.y - (prev.rect.y + prev.rect.h);
      const gapX = b.rect.x - (prev.rect.x + prev.rect.w);
      const stacked =
        near(prev.rect.x, b.rect.x) &&
        near(prev.rect.w, b.rect.w) &&
        gapY >= -2 &&
        gapY <= b.rect.h * 0.4;
      const inline =
        near(prev.rect.y, b.rect.y) &&
        gapX >= -2 &&
        gapX <= Math.max(8, b.size * 0.7);

      if (stacked || inline) {
        prev.text = `${prev.text} ${b.text}`.slice(0, 300);
        const right = Math.max(prev.rect.x + prev.rect.w, b.rect.x + b.rect.w);
        const bottom = Math.max(prev.rect.y + prev.rect.h, b.rect.y + b.rect.h);
        prev.rect.x = Math.min(prev.rect.x, b.rect.x);
        prev.rect.y = Math.min(prev.rect.y, b.rect.y);
        prev.rect.w = right - prev.rect.x;
        prev.rect.h = bottom - prev.rect.y;
        continue;
      }
    }
    merged.push({ ...b, rect: { ...b.rect } });
  }
  list = merged;

  const seen = new Set<string>();
  list = list.filter((b) => {
    const key = `${b.type}:${b.text.toLowerCase()}:${Math.round(b.rect.y / 6)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  /* Long pages produce hundreds of elements and we cannot send them all.
     Trimming by importance alone would keep 90 nav buttons and throw away the
     middle of the page, so the budget is spread across the page first and
     spent on the most pointable elements within each band. */
  if (list.length > MAX_BLOCKS) {
    const priority: Record<string, number> = {
      h1: 0,
      h2: 1,
      cta: 2,
      img: 3,
      h3: 4,
      p: 5,
      link: 6,
    };

    const BANDS = 12;
    const bandHeight = Math.max(1, size.height / BANDS);
    const buckets = new Map<number, RawBlock[]>();
    for (const b of list) {
      const key = Math.min(BANDS - 1, Math.floor(b.rect.y / bandHeight));
      const bucket = buckets.get(key);
      if (bucket) bucket.push(b);
      else buckets.set(key, [b]);
    }

    const share = Math.max(4, Math.floor(MAX_BLOCKS / buckets.size));
    const keep = new Set<RawBlock>();

    for (const bucket of buckets.values()) {
      [...bucket]
        .sort(
          (a, b) =>
            (priority[a.type] ?? 9) - (priority[b.type] ?? 9) ||
            b.rect.w * b.rect.h - a.rect.w * a.rect.h,
        )
        .slice(0, share)
        .forEach((b) => keep.add(b));
    }

    /* Any budget left over goes to the strongest remaining elements. */
    if (keep.size < MAX_BLOCKS) {
      [...list]
        .filter((b) => !keep.has(b))
        .sort((a, b) => (priority[a.type] ?? 9) - (priority[b.type] ?? 9))
        .slice(0, MAX_BLOCKS - keep.size)
        .forEach((b) => keep.add(b));
    }

    list = list.filter((b) => keep.has(b));
  }

  /* Clamp to the captured image so a full-bleed element cannot draw a pin
     outside the screenshot. Anything below the bottom of a very long capture
     keeps its text but loses its position, so it can still be quoted but can
     never be drawn somewhere it is not. */
  const clamp = (v: number, max: number) => Math.max(0, Math.min(v, max));

  return list.map((b, i) => {
    const base = {
      id: i + 1,
      type: b.type as PageBlock["type"],
      text: b.text,
      ...(b.broken ? { broken: true } : {}),
    };

    if (b.rect.y >= size.height - 4) return base;

    const x = clamp(b.rect.x, size.width);
    const y = clamp(b.rect.y, size.height);
    return {
      ...base,
      rect: {
        x,
        y,
        w: clamp(b.rect.x + b.rect.w, size.width) - x,
        h: clamp(b.rect.y + b.rect.h, size.height) - y,
      },
    };
  });
}

/**
 * The whole page, top to bottom, photographed a screen at a time and joined
 * back up.
 *
 * The obvious way to do this is Playwright's `fullPage`, with or without a
 * `clip`. Do not. Chromium implements it by overriding the page's device
 * metrics to the full height of the document and rendering once at that size —
 * which is why fixed headers appear only once in those captures, and it is also
 * why they are unusable here. A hero sized `100vh` is not one screen tall in
 * that mode, it is the entire document tall. On a site whose hero is a dark
 * shader gradient, the result was a capture that was solid black from top to
 * bottom, and re-laying-out a surface that size under software rendering — once
 * per band — is slow enough to look like the scan has hung. It did.
 *
 * So do what a person does. Scroll to each screen, let it settle, photograph
 * what is actually on the glass, and stitch the screens together. Every frame
 * is a plain viewport screenshot, which is the one path that renders the page
 * at the size it was laid out for and keeps WebGL content intact.
 *
 * Three things make the stitch honest:
 *
 *   - It only ever scrolls downward. Scroll-reveal sections fire their observer
 *     again on the way back up and a great many fade out again, which is where
 *     the blank bands in the old captures came from. Nothing here goes back up.
 *   - Each screen is placed at the scroll position the page actually reached,
 *     read back rather than assumed, so a site that hijacks scrolling cannot
 *     shift the picture out of alignment with the coordinates every finding is
 *     drawn from. If the page stops moving, so does the loop.
 *   - Fixed furniture is hidden after the first screen, so the header is in the
 *     capture once rather than stamped across every band.
 *
 * The screens double as the live view: each one is streamed the moment it
 * lands, so what the visitor watches is the capture itself rather than a
 * separate pass that has to be paid for twice.
 */
async function stitchedShot(
  page: Page,
  size: { width: number; height: number },
  onProgress?: OnProgress,
  budget?: { spent: number },
): Promise<{ data: string; width: number; height: number } | null> {
  const viewport = page.viewportSize() ?? DESKTOP;
  const width = Math.min(size.width, viewport.width);

  /* Measured again here rather than taken from the collect pass. Between the
     two, overlays were dismissed, fonts swapped and lazy content arrived —
     all of which change the height of the document, and a stale number is
     either a footer that never made it into the picture or a strip of blank
     paper underneath one. */
  const measured = await page
    .evaluate(() =>
      Math.max(
        document.body?.scrollHeight ?? 0,
        document.documentElement.scrollHeight,
        document.body?.offsetHeight ?? 0,
        document.documentElement.offsetHeight,
      ),
    )
    .catch(() => 0);

  const total = Math.min(
    Math.max(measured || size.height, viewport.height),
    MAX_PAGE_HEIGHT,
  );

  /* Start at the top, with anything that faded out while the page was being
     read and measured pinned open again. */
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  await revealAll(page);
  await page.waitForTimeout(300);

  const quality =
    total > 18000 ? 45 : total > 12000 ? 52 : total > 8000 ? 58 : total > 4000 ? 64 : 74;

  /* Where each screen actually landed, read back from the page rather than
     assumed. How tall it came back is read off the image itself further down,
     which is the only figure that can be trusted. */
  const bands: { top: number; buffer: Buffer }[] = [];
  const step = viewport.height;
  let reached = -1;

  for (let i = 0, target = 0; target < total && i < MAX_BANDS; i += 1, target += step) {
    const at = await page
      .evaluate((t) => {
        window.scrollTo(0, t);
        return Math.round(window.scrollY);
      }, target)
      .catch(() => null);

    if (at == null) break;

    /* The page was asked to move and did not. Either it has run out — the last
       scroll clamps against the bottom — or it is fighting us. Photographing
       the same screen again would only stack a duplicate on the stitch. */
    if (i > 0 && at <= reached) break;

    /* Reveals fire on the way down; pin whatever just appeared. Then two
       frames and a beat, because a screen photographed the instant it is
       scrolled to, on a host with no GPU, is a screen Chromium has not
       finished rasterising — which is where the blank white bands came from. */
    await revealAll(page);
    await page
      .evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(null))),
          ),
      )
      .catch(() => {});
    await page.waitForTimeout(240);

    const buffer = await page
      .screenshot({ type: "jpeg", quality, timeout: BAND_TIMEOUT })
      .catch((error) => {
        /* Said out loud. This used to fail into a `null` that looked, from the
           outside, exactly like a page we had chosen not to photograph. */
        console.error(`[capture] the screen at ${at}px failed`, error);
        return null;
      });

    /* Whatever was captured before the failure is still a real picture of the
       top of the page, and worth far more than nothing. */
    if (!buffer) break;
    bands.push({ top: at, buffer });
    reached = at;

    /* The header is in the picture once, on the screen a visitor first sees.
       From here down it would only be stamped through the stitch — and so
       would the buy bar that appears three screens in, which is why this runs
       after every screen rather than only the first. */
    await hideFixed(page);

    /* The same screen, shrunk, as the live view. Shrunk because the window it
       is shown in is a few hundred pixels wide — the live view is worth
       showing, not worth the visitor's bandwidth.

       Bytes are the only thing that stops this. There was a clock here too,
       inherited from when the previews were a separate pass that could be
       abandoned; against screens that are the capture itself it would have
       done nothing but leave the live view stopped halfway down a page that
       was still being photographed. */
    if (onProgress && budget && budget.spent < PREVIEW_BUDGET) {
      const small = await sharp(buffer)
        .resize({ width: LIVE_SHOT_WIDTH, withoutEnlargement: true })
        .jpeg({ quality: 62 })
        .toBuffer()
        .catch(() => null);

      if (small) {
        const data = `data:image/jpeg;base64,${small.toString("base64")}`;
        budget.spent += data.length;
        onProgress({ kind: "shot", y: at, total, width, index: i + 1, data });
      }
    }
  }

  /* Put the page back the way it was found. The header has to be visible again
     before the stable-rect recheck runs, or a still-hidden one reads as an
     element that vanished mid-scan; and the recheck is fairer taken from the
     top, which is where the first measurement was taken from. */
  await showFixed(page);
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});

  if (!bands.length) return null;

  /* Screens are photographed in CSS pixels and come back in device pixels — the
     phone pass renders at 2x — so the stitch is laid out in device pixels and
     converted back at the end. Measuring the images rather than trusting the
     viewport covers both, and needs no assumption about the ratio at all. */
  const sizes = await Promise.all(
    bands.map((b) =>
      sharp(b.buffer)
        .metadata()
        .then((m) => ({ width: m.width ?? 0, height: m.height ?? 0 }))
        .catch(() => null),
    ),
  );

  const first = sizes[0];
  if (!first?.width || !first?.height) {
    console.error("[capture] the first screen could not be measured");
    return null;
  }

  const scale = first.width / width || 1;

  const layout: { input: Buffer; top: number; left: number }[] = [];
  let canvasHeight = 0;
  let canvasWidth = 0;

  for (const [i, band] of bands.entries()) {
    const s = sizes[i];
    if (!s?.width || !s?.height) {
      console.error(`[capture] the screen at ${band.top}px could not be measured`);
      continue;
    }
    /* Placed where the page really was. The last screen usually overlaps the
       one before it, because scrolling clamps at the bottom of the document —
       composites are drawn in order, so the lower screen wins the overlap,
       which is the right way round. */
    const top = Math.round(band.top * scale);
    layout.push({ input: band.buffer, top, left: 0 });
    canvasHeight = Math.max(canvasHeight, top + s.height);
    canvasWidth = Math.max(canvasWidth, s.width);
  }

  if (!layout.length) return null;

  /* Reported back in CSS pixels, because that is the space every block rect was
     measured in — but derived from the pixels that actually exist, so a finding
     near the footer can never be drawn below the end of the image. */
  const height = Math.round(canvasHeight / scale);

  /* One screen is already the finished picture; joining it to nothing would
     only cost a decode and a re-encode. */
  if (layout.length === 1) {
    return {
      data: `data:image/jpeg;base64,${bands[0].buffer.toString("base64")}`,
      width,
      height,
    };
  }

  const stitched = await sharp({
    /* White, not black: it shows through only where a screen came up short, and
       a hairline of paper reads as the page while a hairline of ink reads as
       a fault in it. */
    create: {
      width: canvasWidth,
      height: canvasHeight,
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite(layout)
    .jpeg({ quality, mozjpeg: true })
    .toBuffer()
    .catch((error) => {
      console.error("[capture] the screens could not be joined", error);
      return null;
    });

  /* Falling back to the first screen alone would silently turn a whole page
     into its hero, which is exactly the failure this function exists to stop. */
  if (!stitched) return null;

  return {
    data: `data:image/jpeg;base64,${stitched.toString("base64")}`,
    width,
    height,
  };
}


/* ------------------------------------------------------------------ *
 * Not every 4xx is a fault.
 *
 * Sign-in widgets probe their identity provider on load. Firebase calls
 * accounts:signUp and accounts:lookup, Clerk and Auth0 call their session
 * endpoints, and all of them answer 400 or 401 to a visitor who is not
 * signed in. That is the flow working correctly. Counting those as failed
 * requests made the report announce a broken signup on sites whose signup
 * was fine, which is worse than saying nothing at all.
 * ------------------------------------------------------------------ */

/** Hosts and paths that answer 4xx to an anonymous visitor by design. */
const AUTH_ENDPOINT =
  /(identitytoolkit|securetoken|firebaseinstallations|firebaseremoteconfig|firebaselogging)\.googleapis\.com|accounts\.google\.com|apis\.google\.com|gsi\/|\.clerk\.accounts\.dev|clerk\.[\w.-]+\/v\d|\.auth0\.com|login\.microsoftonline\.com|appleid\.apple\.com|cognito-idp\.[\w-]+\.amazonaws\.com|\/auth\/v1\/|\/oauth2?\/|\/session(s)?(\?|$)|api\.stripe\.com/i;

/** Telemetry and ad beacons, which 4xx constantly and mean nothing to a visitor. */
const BEACON =
  /google-analytics\.com|googletagmanager\.com|doubleclick\.net|analytics\.google\.com|facebook\.(com|net)\/tr|connect\.facebook\.net|sentry\.io|ingest\.sentry|posthog\.com|mixpanel\.com|segment\.(io|com)|hotjar\.(com|io)|clarity\.ms|intercom\.io|fullstory\.com|amplitude\.com|datadoghq\.com/i;

/**
 * True when a 4xx on this request is expected rather than broken. Same-origin
 * failures are always reported: a 404 on your own script really is a fault.
 */
function expectedFailure(requestUrl: string, status: number, pageOrigin: string) {
  if (AUTH_ENDPOINT.test(requestUrl) || BEACON.test(requestUrl)) return true;

  /* Any 401 or 403 is an API refusing an anonymous caller, which is what it
     is supposed to do — and that is just as true of the site's own /api/me,
     /api/cart or /graphql as it is of someone else's. Origin is irrelevant
     here; the status is the whole signal. */
  if (status === 401 || status === 403) return true;

  /* A 404 on a third-party widget's asset is that vendor's problem, not a
     fault in the page being reviewed. Same-origin 404s still count: a missing
     script of your own really is broken. */
  if (status === 404) {
    try {
      return new URL(requestUrl).origin !== pageOrigin;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Renders the page in a real browser twice — desktop and phone — to collect
 * what raw HTML cannot give us: a picture, the position of every element,
 * measured performance, and what the response headers actually said.
 */
export async function capturePage(
  url: string,
  onProgress?: OnProgress,
): Promise<Capture> {
  const say = (stage: string) => onProgress?.({ kind: "stage", stage });
  const budget = { spent: 0 };
  const empty: Capture = {
    screenshot: null,
    html: null,
    page: null,
    blocks: [],
    sections: [],
    linkAudit: null,
    metrics: null,
    network: null,
    mobile: null,
    finalUrl: null,
    error: null,
  };

  let browser: Browser | null = null;

  try {
    say("Starting a browser");
    browser = await launch();

    /* ----------------------------- desktop ----------------------------- */

    const context = await browser.newContext({
      viewport: DESKTOP,
      deviceScaleFactor: 1,
      userAgent: UA_DESKTOP,
      reducedMotion: "reduce",
    });
    await context.addInitScript(VITALS_PROBE);

    const page = await context.newPage();

    /**
     * Popup windows are never the page we were asked to analyse. A Google or
     * Stripe sign-in opens one, and if it is left alive it holds the context
     * open, competes for CPU with the screenshot, and can steal focus so the
     * main page pauses its animations mid-capture. Close them immediately and
     * note that one appeared, so a sign-in flow reads as present rather than
     * as something we failed to find.
     */
    let sawPopup = false;
    context.on("page", (opened) => {
      if (opened === page) return;
      sawPopup = true;
      opened.close().catch(() => {});
    });

    /* Native dialogs block everything until answered. Dismiss rather than
       accept: accepting a confirm() can trigger a destructive action. */
    page.on("dialog", (dialog) => {
      dialog.dismiss().catch(() => {});
    });

    const redirects: NetworkFacts["redirects"] = [];
    const uncompressed: NetworkFacts["uncompressed"] = [];
    const uncached: NetworkFacts["uncached"] = [];
    const failed: NetworkFacts["failed"] = [];
    const origins = new Set<string>();
    /* Used to tell "your own asset is missing" from "someone else's API said
       no to an anonymous caller". */
    let pageOrigin = "";
    try {
      pageOrigin = new URL(url).origin;
    } catch {
      /* a malformed URL fails later, on navigation */
    }
    let securityHeaders: Record<string, string> = {};
    let serverCompression: string | null = null;
    let protocol: string | null = null;

    page.on("response", (response) => {
      const rUrl = response.url();
      if (!/^https?:/.test(rUrl)) return;

      const headers = response.headers();
      const status = response.status();

      try {
        origins.add(new URL(rUrl).origin);
      } catch {
        /* ignore */
      }

      if (status >= 300 && status < 400 && headers.location) {
        redirects.push({ from: rUrl, status });
      }
      /* Auth probes and telemetry beacons answer 4xx by design, so counting
         them here would report a working sign-in as a broken one. */
      if (status >= 400 && !expectedFailure(rUrl, status, pageOrigin)) {
        failed.push({ url: rUrl, status });
      }

      const type = headers["content-type"] ?? "";
      const encoding = headers["content-encoding"] ?? "";
      const length = Number(headers["content-length"] ?? 0);
      const compressible = /text\/|javascript|json|xml|\+xml|svg/i.test(type);

      if (compressible && !encoding && length > 2048) {
        uncompressed.push({ url: rUrl, bytes: length });
      }

      const cache = headers["cache-control"] ?? "";
      const isStatic = /\.(js|css|woff2?|png|jpe?g|gif|webp|avif|svg|ico)(\?|$)/i.test(
        rUrl,
      );
      if (
        isStatic &&
        status === 200 &&
        !/max-age=\s*(\d{5,})|immutable/i.test(cache)
      ) {
        uncached.push({ url: rUrl, cacheControl: cache || "not set" });
      }
    });

    say("Opening your page");
    /* Heavy marketing sites regularly need more than 30s for the first
       response. Losing the whole capture over it is not worth the saving. */
    let main = null;
    try {
      main = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
    } catch {
      say("Still loading. Giving it another moment");
      main = await page.goto(url, { waitUntil: "commit", timeout: 30_000 });
      await page.waitForLoadState("domcontentloaded", { timeout: 20_000 }).catch(() => {});
    }

    if (main) {
      const headers = main.headers();
      serverCompression = headers["content-encoding"] ?? null;
      securityHeaders = {
        "strict-transport-security": headers["strict-transport-security"] ?? "",
        "content-security-policy": headers["content-security-policy"] ?? "",
        "x-content-type-options": headers["x-content-type-options"] ?? "",
        "referrer-policy": headers["referrer-policy"] ?? "",
        "x-frame-options": headers["x-frame-options"] ?? "",
      };
      let chain = main.request().redirectedFrom();
      while (chain) {
        redirects.push({ from: chain.url(), status: 30 });
        chain = chain.redirectedFrom();
      }
    }

    /* Show the page the moment it paints. Everything after this — settling,
       scrolling, measuring, stitching — takes twenty seconds or more on a
       heavy site, and until now the viewer watched an empty skeleton for all
       of it and reasonably concluded nothing was happening. */
    if (onProgress) {
      void (async () => {
        /* Not the instant the DOM is ready, which is what this used to do.
           A hero built on a shader, a video or a web font paints a second or
           two after that, and the picture taken in between is a flat dark
           rectangle — which, dimmed by the overlay the live view puts over
           it, is exactly the grey screen people were watching while their
           site loaded perfectly well behind it.

           Bounded at every step, because this frame is decoration. Whatever
           it costs must not delay the measurements, and the capture pass
           further down sends real frames regardless. */
        await page.waitForLoadState("load", { timeout: 6_000 }).catch(() => {});
        await page
          .evaluate(async () => {
            await document.fonts?.ready;
            const at = (
              window as unknown as { __pw?: { glAt?: number | null } }
            ).__pw?.glAt;
            /* One beat for a shader that has only just been handed its
               context, then two frames for everything else. */
            if (at != null) await new Promise((r) => setTimeout(r, 900));
            await new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => r(null))),
            );
            return null;
          })
          .catch(() => {});

        const buf = await page
          .screenshot({ type: "jpeg", quality: 58, timeout: 10_000 })
          .catch(() => null);
        if (!buf) return;

        onProgress({
          kind: "preview",
          data: `data:image/jpeg;base64,${buf.toString("base64")}`,
        });
      })();
    }

    /* Layout shift is read before we scroll. Scrolling loads lazy content and
       shifts things by design, which is not the same as a page that jumps
       under a visitor who has not touched it yet. */
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
    const settledCls = await page
      .evaluate(
        () =>
          (window as unknown as { __pw?: { cls: number } }).__pw?.cls ?? null,
      )
      .catch(() => null);

    say("Scrolling the whole page so everything loads");
    await primePage(page);

    protocol = await page
      .evaluate(() => {
        const nav = performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming | undefined;
        return nav?.nextHopProtocol ?? null;
      })
      .catch(() => null);

    const finalUrl = page.url();
    const html = await page.content().catch(() => null);
    say("Reading every element and measuring performance");
    const collected = await page.evaluate(collectInPage, {});
    if (settledCls != null) {
      collected.metrics.cls = Math.round(settledCls * 1000) / 1000;
    }
    say("Photographing the page, section by section");
    const desktopShot = await stitchedShot(page, collected.size, onProgress, budget);

    const shotWidth = desktopShot?.width ?? collected.size.width;
    const shotHeight = desktopShot?.height ?? collected.size.height;

    /* Measure again and keep only the rects that did not move while the
       screenshot was being taken. A block that shifted keeps its text but
       loses its box, so nothing is ever drawn in the wrong place.

       This has to happen while the page is still open. It used to run after
       context.close(), so the evaluate always threw, recheck was always null,
       and the guard silently passed every rect through unchecked. */
    const recheck = await page
      .evaluate(collectInPage, {})
      .then((r) => tidyBlocks(r.blocks, { width: shotWidth, height: shotHeight }))
      .catch(() => null);

    const verifiedBlocks = keepStableRects(
      tidyBlocks(collected.blocks, { width: shotWidth, height: shotHeight }),
      recheck,
    );

    await context.close();

    /* ------------------------------ mobile ------------------------------ */

    let mobile: MobileEvidence | null = null;
    try {
      const mobileContext = await browser.newContext({
        viewport: MOBILE,
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        userAgent: UA_MOBILE,
        reducedMotion: "reduce",
      });
      await mobileContext.addInitScript(VITALS_PROBE);
      say("Rendering it again on a phone");
      const mobilePage = await mobileContext.newPage();
      await mobilePage.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: 25_000,
      });
      await primePage(mobilePage);
      const mobileCollected = await mobilePage.evaluate(collectInPage, {});
      const mobileShot = await stitchedShot(mobilePage, mobileCollected.size);
      await mobileContext.close();

      mobile = {
        screenshot: mobileShot?.data ?? null,
        page: mobileShot
          ? { width: mobileShot.width, height: mobileShot.height }
          : null,
        ...mobileCollected.mobile,
      };
    } catch {
      /* The desktop pass is the one that matters; a mobile failure only costs
         the mobile checks. */
      mobile = null;
    }

    say("Following your links to see which ones work");
    let linkAudit = await auditLinks(collected.links, finalUrl).catch(
      () => null,
    );

    if (linkAudit?.broken.length && browser) {
      const verified = await verifySuspects(browser, linkAudit.broken).catch(
        () => null,
      );
      if (verified) linkAudit = { ...linkAudit, ...verified };
    }

    return {
      screenshot: desktopShot?.data ?? null,
      html,
      page: desktopShot ? { width: shotWidth, height: shotHeight } : null,
      blocks: verifiedBlocks,
      sections: collected.sections.map((s, i) => ({
        ...s,
        id: i + 1,
        kind: s.kind as PageSection["kind"],
      })),
      linkAudit,
      metrics: collected.metrics as PageMetrics,
      network: {
        protocol,
        redirects: redirects.slice(0, 8),
        uncompressed: uncompressed.slice(0, 10),
        uncached: uncached.slice(0, 15),
        failed: failed.slice(0, 10),
        thirdPartyOrigins: (() => {
          try {
            const own = new URL(finalUrl).origin;
            return [...origins].filter((o) => o !== own).slice(0, 20);
          } catch {
            return [...origins].slice(0, 20);
          }
        })(),
        securityHeaders,
        serverCompression,
        openedPopup: sawPopup,
      },
      mobile,
      finalUrl,
      error: null,
    };
  } catch (error) {
    return {
      ...empty,
      error: error instanceof Error ? error.message : "Browser render failed.",
    };
  } finally {
    await browser?.close().catch(() => {});
  }
}