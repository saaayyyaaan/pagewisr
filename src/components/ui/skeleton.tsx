import { cn } from "@/lib/utils";

/**
 * Loading placeholders, shaped like the thing that is coming.
 *
 * Every one of these is a server component with no state and no motion library
 * behind it — the sweep is a CSS animation. That matters: a skeleton that has
 * to wait for React to hydrate before it appears is not a loading state, it is
 * a second loading state.
 *
 * The rule everywhere below is that the placeholder occupies the same box as
 * the real content. A skeleton that is the wrong height moves the page when
 * the data lands, which is worse than no skeleton at all.
 */

export function Skeleton({
  className,
  /** Rare: for a placeholder sitting on a dark surface outside a `dark-zone`. */
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn("block skeleton", dark && "skeleton-dark", className)}
    />
  );
}

/**
 * A paragraph. Widths vary and the last line is short, because a stack of
 * identical full-width bars reads as a barcode rather than as text.
 */
const LINE_WIDTHS = ["100%", "94%", "88%", "97%", "91%"];

export function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <span className={cn("block space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className="block h-[10px] skeleton"
          style={{
            width: i === lines - 1 ? "62%" : LINE_WIDTHS[i % LINE_WIDTHS.length],
          }}
        />
      ))}
    </span>
  );
}

/** The status line every skeleton screen owes a screen reader. */
export function LoadingAnnounce({ what }: { what: string }) {
  return (
    <p role="status" aria-live="polite" className="sr-only">
      Loading {what}…
    </p>
  );
}

/* ---------------------------------------------------------------------- */
/* Composed screens                                                        */
/* ---------------------------------------------------------------------- */

/**
 * The floating nav pill, as markup only.
 *
 * `loading.tsx` is a Suspense fallback, so it cannot contain anything that
 * suspends — and the real <SiteNav/> is async, because it resolves the session.
 * Without this the bar would vanish for the length of every navigation and come
 * back, which looks like the page reloaded. This is the same pill, the same
 * height and the same position, minus the links it cannot know yet.
 */
export function NavSkeleton() {
  return (
    <div aria-hidden className="pad-x fixed inset-x-0 top-3 z-50 md:top-5">
      <div className="hair-light mx-auto flex h-[50px] w-full max-w-[620px] items-center justify-between gap-4 rounded-[11px] bg-void px-2.5 shadow-[0_6px_24px_-16px_rgba(0,0,0,0.7)] md:h-[54px] md:px-3">
        <div className="flex shrink-0 items-center gap-2">
          <Skeleton dark className="size-[30px] rounded-[7px]" />
          <Skeleton dark className="h-[10px] w-16" />
        </div>
        <div className="hidden shrink-0 items-center gap-[18px] lg:flex">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} dark className="h-[9px] w-14" />
          ))}
        </div>
        <Skeleton dark className="size-[32px] shrink-0 rounded-[7px]" />
      </div>
    </div>
  );
}

/** The dark hero every standalone page opens with, before its type arrives. */
export function PageHeroSkeleton() {
  return (
    <div className="dark-zone relative isolate -mx-[var(--edge)] overflow-hidden bg-[#000208]">
      {/* The same painted gradient the shader fades in over, so the header is
          the right colour from the first frame whether or not WebGL starts. */}
      <div className="shader-poster absolute inset-0" />
      <div className="shell relative pt-[104px] pb-14 md:pt-[132px] md:pb-20">
        <Skeleton className="h-[10px] w-24" />
        <Skeleton className="mt-6 h-9 w-[min(460px,80%)]" />
        <Skeleton className="mt-3 h-9 w-[min(320px,60%)]" />
        <Skeleton className="mt-6 h-[10px] w-[min(520px,90%)]" />
        <Skeleton className="mt-2 h-[10px] w-[min(430px,75%)]" />
      </div>
    </div>
  );
}

/** One row in a ranked list: rank, icon, name, score. */
export function RowSkeleton() {
  return (
    <div className="hair flex h-[68px] items-center gap-3 rounded-[12px] bg-white/60 px-4">
      <Skeleton className="size-5 shrink-0 rounded-[4px]" />
      <Skeleton className="size-5 shrink-0 rounded-[6px]" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-[11px] w-[38%]" />
        <Skeleton className="h-[9px] w-[22%]" />
      </div>
      <Skeleton className="h-7 w-12 shrink-0 rounded-[7px]" />
    </div>
  );
}

export function RowsSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <RowSkeleton key={i} />
      ))}
    </div>
  );
}

/** A white card with a heading and a few lines. */
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("hair rounded-[14px] bg-white p-6", className)}>
      <Skeleton className="h-[10px] w-20" />
      <Skeleton className="mt-4 h-6 w-[55%]" />
      <div className="mt-5 space-y-2">
        <Skeleton className="h-[10px] w-full" />
        <Skeleton className="h-[10px] w-[88%]" />
        <Skeleton className="h-[10px] w-[64%]" />
      </div>
    </div>
  );
}

/** The nine category bars, on the scorecard and in the dashboard. */
export function ScoresSkeleton({ rows = 9 }: { rows?: number }) {
  return (
    <div className="space-y-3.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-[10px] w-[110px] shrink-0" />
          <Skeleton className="h-[6px] flex-1 rounded-full" />
          <Skeleton className="h-[10px] w-7 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/**
 * A written page — privacy, terms, refunds, about, contact.
 *
 * These have no data to wait for, but <SiteNav/> resolves a session, which
 * makes them dynamic and gives every one of them a server round trip. This is
 * what fills it.
 */
export function DocPageSkeleton({ what }: { what: string }) {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite">
        <LoadingAnnounce what={what} />
        <PageHeroSkeleton />
        <div className="shell pt-14 pb-24 md:pt-20">
          <div className="mx-auto max-w-[1000px] space-y-12">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="grid gap-4 md:grid-cols-[80px_1fr]">
                <Skeleton className="h-[10px] w-8" />
                <div>
                  <Skeleton className="h-6 w-[min(340px,60%)]" />
                  <div className="mt-5">
                    <SkeletonText lines={4} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}

/** The analyze tool before the form arrives: dark hero, one input. */
export function AnalyzeSkeleton() {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite pb-24">
        <LoadingAnnounce what="the analyzer" />
        <div className="dark-zone shader-poster relative isolate -mx-[var(--edge)] overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.12),rgba(0,0,0,0.26)_55%,rgba(0,0,0,0.34))]" />
          <div className="shell relative flex min-h-[560px] flex-col items-center justify-center py-20 md:min-h-[620px] md:py-24">
            <Skeleton className="h-10 w-[min(560px,86%)]" />
            <Skeleton className="mt-3 h-10 w-[min(360px,62%)]" />
            <Skeleton className="mt-7 h-[10px] w-[min(480px,80%)]" />
            <Skeleton className="mt-2 h-[10px] w-[min(380px,64%)]" />
            <Skeleton className="mt-9 h-[56px] w-full max-w-[440px] rounded-[12px]" />
          </div>
        </div>
        <div className="shell mt-6 grid gap-3 sm:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </main>
    </>
  );
}

/** A listed site's public scorecard: the capture, then the nine categories. */
export function ScorecardSkeleton() {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite">
        <LoadingAnnounce what="this scorecard" />
        <PageHeroSkeleton />
        <div className="shell pt-8 pb-24 md:pt-12">
          <div className="grid gap-3 lg:grid-cols-[1fr_360px]">
            <div className="hair overflow-hidden rounded-[14px] bg-white">
              <Skeleton className="h-[420px] rounded-none sm:h-[520px]" />
            </div>
            <div className="space-y-3">
              <div className="hair rounded-[14px] bg-white p-6">
                <Skeleton className="h-[10px] w-24" />
                <Skeleton className="mt-5 h-12 w-24" />
                <div className="mt-7">
                  <ScoresSkeleton />
                </div>
              </div>
              <CardSkeleton />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

/** A grid of score tiles — nine categories, three across. */
export function TilesSkeleton({ count = 9 }: { count?: number }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className="hair rounded-[12px] bg-white p-5">
          <Skeleton className="h-[9px] w-24" />
          <Skeleton className="mt-4 h-7 w-14" />
          <Skeleton className="mt-4 h-[5px] rounded-full" />
        </li>
      ))}
    </ul>
  );
}

/**
 * Everything on the overview *below* the dark panel.
 *
 * Body only, on purpose. The panel itself — and the shader in it — needs
 * nothing from the server, so `DashboardOverview` draws the real one straight
 * away and this fills in only what is still in flight. There used to be a
 * painted stand-in for that panel here, and it was a mistake: it meant the
 * dashboard showed a flat imitation of the gradient and then replaced it with
 * the gradient, which reads as the backdrop loading twice.
 */
export function OverviewBodySkeleton() {
  return (
    <>
      <div className="mb-3 grid gap-3 md:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <Skeleton className="mb-4 h-[9px] w-40" />
      <TilesSkeleton />
    </>
  );
}

/**
 * One site's history, in the shape the real page has: the score card, the
 * nine categories, the four measured figures, then a row per run.
 *
 * No dark panel — that page does not have one. An earlier version opened with
 * one anyway, so the screen went dark and then white as soon as the data
 * landed.
 */
export function SiteHistorySkeleton() {
  return (
    <>
      <LoadingAnnounce what="this site" />

      {/* latest score, headline, bar, and the big number beside it */}
      <div className="hair mb-3 rounded-[14px] bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="min-w-0 flex-1">
            <Skeleton className="h-[9px] w-24" />
            <Skeleton className="mt-4 h-6 w-[min(420px,80%)]" />
            <Skeleton className="mt-3 h-[10px] w-[min(260px,50%)]" />
            <Skeleton className="mt-5 h-[6px] max-w-md rounded-full" />
          </div>
          <Skeleton className="h-12 w-24 shrink-0" />
        </div>
      </div>

      {/* category by category */}
      <Skeleton className="mb-4 h-[9px] w-52" />
      <div className="hair mb-3 rounded-[14px] bg-white">
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-6 border-b border-ink/8 p-5 last:border-b-0 md:p-6"
          >
            <Skeleton className="h-[10px] w-[110px] shrink-0" />
            <Skeleton className="h-[6px] flex-1 rounded-full" />
            <Skeleton className="h-[10px] w-7 shrink-0" />
          </div>
        ))}
      </div>

      {/* the measured half */}
      <Skeleton className="mb-4 h-[9px] w-24" />
      <div className="hair mb-3 rounded-[14px] bg-white p-5 md:p-6">
        <div className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="h-[9px] w-16" />
              <Skeleton className="mt-3 h-7 w-12" />
            </div>
          ))}
        </div>
      </div>

      {/* every run */}
      <Skeleton className="mb-4 h-[9px] w-24" />
      <RowsSkeleton rows={4} />
    </>
  );
}

/** The plan page: what you are on, then what you could move to. */
export function SubscriptionSkeleton() {
  return (
    <>
      <LoadingAnnounce what="your plan" />
      <div className="hair rounded-[14px] bg-white p-6 md:p-8">
        <Skeleton className="h-[9px] w-24" />
        <Skeleton className="mt-4 h-8 w-44" />
        <div className="mt-6 space-y-2">
          <Skeleton className="h-[10px] w-[70%]" />
          <Skeleton className="h-[10px] w-[52%]" />
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <Skeleton className="h-10 w-36 rounded-[8px]" />
          <Skeleton className="h-10 w-28 rounded-[8px]" />
        </div>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </>
  );
}

/**
 * The dashboard, index and all.
 *
 * The index is drawn too. It is the part that makes the frame recognisable,
 * and leaving it blank made every dashboard route flash a bare column before
 * settling.
 */
export function DashboardSkeleton({
  title,
  rows = 4,
}: {
  title?: string;
  rows?: number;
}) {
  return (
    <div className="shell-wide pt-[104px] pb-24 md:pt-[124px]">
      <LoadingAnnounce what={title ?? "your dashboard"} />
      <div className="grid gap-4 lg:grid-cols-[248px_1fr] lg:gap-10">
        <div className="hair h-fit self-start rounded-[14px] bg-white/60 p-2.5 lg:sticky lg:top-[110px]">
          <Skeleton className="mx-3 h-[9px] w-16" />
          <div className="mt-3 space-y-1.5">
            <Skeleton className="h-9 rounded-[9px]" />
            <Skeleton className="h-9 rounded-[9px]" />
          </div>
          <Skeleton className="mt-2 h-10 rounded-[9px]" />
          <Skeleton className="mt-6 mx-3 h-[9px] w-16" />
          <div className="mt-3 space-y-1.5">
            {Array.from({ length: rows }).map((_, i) => (
              <Skeleton key={i} className="h-9 rounded-[9px]" />
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-6 flex items-baseline justify-between gap-6">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-[10px] w-24" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="hair rounded-[14px] bg-white p-5">
                <Skeleton className="h-[9px] w-16" />
                <Skeleton className="mt-4 h-9 w-20" />
                <Skeleton className="mt-3 h-[9px] w-24" />
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
            <div className="hair rounded-[14px] bg-white p-6">
              <Skeleton className="h-[10px] w-24" />
              <div className="mt-6">
                <ScoresSkeleton />
              </div>
            </div>
            <CardSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The report: index on the left, a tall page capture on the right.
 *
 * Used by the stored report, the shared report and the dashboard's scan view,
 * all three of which draw the same two-column frame.
 */
export function ReportSkeleton() {
  return (
    <div className="shell-wide pt-[104px] pb-24 md:pt-[124px]">
      <LoadingAnnounce what="this report" />

      <div className="hair flex flex-wrap items-center gap-4 rounded-[14px] bg-white p-5">
        <Skeleton className="size-10 shrink-0 rounded-[10px]" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-[13px] w-48" />
          <Skeleton className="h-[10px] w-32" />
        </div>
        <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[240px_1fr]">
        <div className="hair h-fit rounded-[14px] bg-white/60 p-2.5">
          <div className="space-y-1.5">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-9 rounded-[9px]" />
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="hair overflow-hidden rounded-[14px] bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
              <Skeleton className="h-[9px] w-28" />
              <Skeleton className="h-[9px] w-20" />
            </div>
            <Skeleton className="h-[360px] rounded-none sm:h-[440px]" />
          </div>
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    </div>
  );
}
