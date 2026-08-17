import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import {
  getScan,
  setScanListed,
  setScanShared,
  type ScanSummary,
} from "@/lib/db/scans";
import { publishEntry, unpublishEntry } from "@/lib/db/community";
import { originOf } from "@/lib/billing/http";

export const runtime = "nodejs";

type Body = { shared?: boolean; listed?: boolean };

/**
 * Turns a report's public link on or off, and lists or unlists the site.
 *
 * Both are the owner's decision and nobody else's: every query here is by
 * scan id *and* user id, so an id guessed from someone else's share link
 * cannot be used to change what it shows.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
      /* A private report cannot stay in a public ranking. */
      if (!body.shared) await unpublishEntry(scan.host, userId);
    }

    if (typeof body.listed === "boolean") {
      summary = await setScanListed(userId, id, body.listed);

      if (body.listed) {
        const result = await publishEntry({
          host: scan.host,
          url: scan.url,
          name: scan.name || scan.host,
          category: scan.category || "—",
          favicon: scan.favicon ?? null,
          userId,
          overallScore: scan.overallScore,
          scores: scan.scores,
          summary: scan.summary,
          biggestProblem: scan.biggestProblem,
          scanId: id,
          shotKey: scan.screenshotKey,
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
