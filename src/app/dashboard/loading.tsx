import { DashboardSkeleton, NavSkeleton } from "@/components/ui/skeleton";

/**
 * Covers every dashboard route that does not name its own fallback — the
 * overview, and anything added later. `[host]` and `[host]/[scan]` override
 * this because they draw a different shape.
 */
export default function Loading() {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite">
        <DashboardSkeleton />
      </main>
    </>
  );
}
