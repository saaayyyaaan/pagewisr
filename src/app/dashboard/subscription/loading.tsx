import {
  DashboardSkeleton,
  NavSkeleton,
} from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite">
        <DashboardSkeleton title="your plan" rows={3} />
      </main>
    </>
  );
}
