import { NavSkeleton, ReportSkeleton } from "@/components/ui/skeleton";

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
