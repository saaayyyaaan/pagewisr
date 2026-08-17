import {
  LoadingAnnounce,
  NavSkeleton,
  PageHeroSkeleton,
  RowsSkeleton,
  Skeleton,
} from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <NavSkeleton />
      <main className="min-h-screen bg-offwhite">
        <LoadingAnnounce what="the community ranking" />
        <PageHeroSkeleton />
        <div className="shell pt-10 pb-24 md:pt-14">
          {/* the sort tabs and the search field */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex gap-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-28 rounded-[9px]" />
              ))}
            </div>
            <Skeleton className="h-9 w-full max-w-[260px] rounded-[9px]" />
          </div>
          <Skeleton className="mt-4 h-[9px] w-64" />
          <div className="mt-6">
            <RowsSkeleton rows={8} />
          </div>
        </div>
      </main>
    </>
  );
}
