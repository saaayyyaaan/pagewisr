import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { deleteScan, getScan } from "@/lib/db/scans";
import { deleteObject, shotUrl } from "@/lib/r2";
import { waitlistRefusal } from "@/lib/waitlist/gate";

export const runtime = "nodejs";

/** One scan in full, including everything needed to rebuild the report. */
export async function GET(
  _request: Request,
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
  const scan = await getScan(userId, id);
  if (!scan) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  /**
   * The base64 images were lifted out into R2 before storing. Point the
   * evidence back at them so a saved report renders exactly like a live one —
   * the report only ever uses these as an <img src>, so a URL does the job.
   */
  const rehydrated = {
    ...scan,
    evidence: {
      ...scan.evidence,
      screenshot: shotUrl(scan.screenshotKey),
      mobile: scan.evidence?.mobile
        ? {
            ...scan.evidence.mobile,
            screenshot: shotUrl(scan.mobileScreenshotKey),
          }
        : null,
    },
  };

  return NextResponse.json({ scan: rehydrated });
}

export async function DELETE(
  _request: Request,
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
  /* Read it first so the images can go too — an orphaned object in R2 is
     billed forever and referenced by nothing. */
  const scan = await getScan(userId, id);
  const removed = await deleteScan(userId, id);

  if (removed && scan) {
    await Promise.all([
      scan.screenshotKey ? deleteObject(scan.screenshotKey) : null,
      scan.mobileScreenshotKey ? deleteObject(scan.mobileScreenshotKey) : null,
    ]);
  }

  return NextResponse.json({ ok: removed });
}
