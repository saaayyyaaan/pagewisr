import { DashboardSkeleton, NavSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite">
        <DashboardSkeleton title="this site" />
      </main>
    </>
  );
}
