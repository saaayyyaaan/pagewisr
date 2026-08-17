"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { EASE } from "@/components/analyze/kit";
import { Report } from "@/components/analyze/report";
import { ShareBar } from "@/components/share/share-bar";
import { EmptyState } from "@/components/dashboard/shell";
import { ReportSkeleton } from "@/components/ui/skeleton";
import { when } from "@/components/dashboard/bits";
import { useScan } from "@/lib/scans-client";
import type { PageEvidence } from "@/lib/engine/types";

/**
 * A report from history, rendered by the same <Report/> the live analysis
 * uses. The evaluation and evidence come back whole from Mongo, and the API
 * points the screenshot fields at the WebP copies in R2, so a saved report is
 * indistinguishable from a fresh one.
 */
export function StoredReport({ id }: { id: string }) {
  const { scan, loading } = useScan(id);
  const ready = !loading;

  if (!ready) return <ReportSkeleton />;

  if (!scan) {
    return (
      <div className="shell-wide pt-[104px] pb-24 md:pt-[124px]">
        <EmptyState
          title="That report is no longer here"
          body="Reports are kept in this browser only, and the oldest are dropped when space runs out. Run the analysis again to get a fresh one."
        />
      </div>
    );
  }

  return (
    <div className="shell-wide pt-[104px] pb-24 md:pt-[124px]">
      {/* where you are, and the way back */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3"
      >
        <Link
          href={`/dashboard/${encodeURIComponent(scan.host)}`}
          className="inline-flex h-9 items-center gap-2 rounded-[7px] border border-ink/12 px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:border-ink/35 hover:bg-ink/[0.03]"
        >
          <ArrowLeft className="size-3.5" strokeWidth={2} />
          {scan.host}
        </Link>

        <div className="min-w-0">
          <p className="t-meta text-ash">
            Scanned {when(scan.at)} · {new Date(scan.at).toLocaleString()}
          </p>
        </div>

        <Link
          href={`/analyze?url=${encodeURIComponent(scan.url)}`}
          className="ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-[7px] bg-ink px-4 text-[12.5px] font-medium text-white transition-colors hover:bg-void"
        >
          <RotateCcw className="size-3.5" strokeWidth={2} />
          Scan again
        </Link>
      </motion.div>

      {/* The owner's copy: both switches, and every way to pass it on. */}
      <ShareBar
        id={id}
        host={scan.host}
        score={scan.overallScore}
        shared={scan.shared}
        listed={scan.listed}
        owner
        className="mb-3"
      />

      <Report
        evaluation={scan.evaluation}
        evidence={scan.evidence as unknown as PageEvidence}
        archived
      />
    </div>
  );
}
