import { NavSkeleton, ReportSkeleton } from "@/components/ui/skeleton";

/**
 * A shared report reads a document out of Mongo and signs a screenshot URL, so
 * this is the one route where the wait is real rather than incidental — and
 * the one most likely to be opened by somebody who has never been here before.
 */
export default function Loading() {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite">
        <ReportSkeleton />
      </main>
    </>
  );
}
