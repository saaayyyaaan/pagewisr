import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import {
  getScan,
  setScanListed,
  setScanShared,
  type ScanSummary,
} from "@/lib/db/scans";
import {
  publishEntry,
  setEntryReportShared,
  unpublishEntry,
} from "@/lib/db/community";
import { originOf } from "@/lib/billing/http";
import { waitlistRefusal } from "@/lib/waitlist/gate";

export const runtime = "nodejs";

type Body = { shared?: boolean; listed?: boolean };

/**
 * Turns a report's public link on or off, and lists or unlists the site.
 *
 * Two decisions, not one. `shared` publishes the WRITTEN REPORT — the verdict,
 * the findings, the rewrites — at /r/<id>. `listed` puts the SCORES in the
 * public ranking. Neither one turns the other on, so free exposure never
 * quietly hands out the teardown and a link sent to a colleague never puts the
 * site on a leaderboard.
 *
 * Both are the owner's decision and nobody else's: every query here is by
 * scan id *and* user id, so an id guessed from someone else's share link
 * cannot be used to change what it shows.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  /* Closed while the waitlist is up. The page that calls this is already
     unreachable by then; this is the copy of that rule which a request sent
     by hand actually hits. */
  const refused = await waitlistRefusal();
  if (refused) return refused;

  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { id } = await params;
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    body = {};
  }

  const scan = await getScan(userId, id);
  if (!scan) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    let summary: ScanSummary | null = null;

    if (typeof body.shared === "boolean") {
      summary = await setScanShared(userId, id, body.shared);

      /* The listing keeps its scores either way. All this changes is whether
         the scorecard is allowed to offer a way through to the report — and
         only for the run the listing actually points at. */
      await setEntryReportShared(scan.host, userId, id, body.shared);
    }

    if (typeof body.listed === "boolean") {
      summary = await setScanListed(userId, id, body.listed);

      if (body.listed) {
        /* Scores and identity. Nothing written, on purpose: the ranking says
           how the site scored, not what is wrong with it. */
        const result = await publishEntry({
          host: scan.host,
          url: scan.url,
          name: scan.name || scan.host,
          category: scan.category || "—",
          favicon: scan.favicon ?? null,
          userId,
          overallScore: scan.overallScore,
          scores: scan.scores,
          scanId: id,
          shotKey: scan.screenshotKey,
          /* Whatever the report's own switch already says. */
          reportShared: scan.shared ?? false,
          at: scan.at,
        });

        if (result === "owned-by-someone-else") {
          /* Undo the flag rather than claim a listing that is not there. */
          await setScanListed(userId, id, false);
          return NextResponse.json(
            {
              error: `${scan.host} is already listed by the account that scanned it first.`,
              code: "host_taken",
            },
            { status: 409 },
          );
        }
      } else {
        await unpublishEntry(scan.host, userId);
      }
    }

    return NextResponse.json({
      scan: summary,
      url: `${originOf(request)}/r/${id}`,
      embed: `${originOf(request)}/embed/${id}`,
    });
  } catch (error) {
    console.error("[scans:share] failed", error);
    return NextResponse.json(
      { error: "Could not change the sharing for that report." },
      { status: 500 },
    );
  }
}
