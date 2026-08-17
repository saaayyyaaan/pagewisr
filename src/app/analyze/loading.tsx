import { AnalyzeSkeleton } from "@/components/ui/skeleton";

/**
 * The Suspense fallback for /analyze.
 *
 * The route reads the session on the server, so there is always a round trip
 * between the click and the first paint. With a `loading.tsx` present, Next
 * prefetches this file and shows it the instant the link is clicked — the
 * navigation stops feeling like a page load and starts feeling like a state
 * change.
 */
export default function Loading() {
  return <AnalyzeSkeleton />;
}
