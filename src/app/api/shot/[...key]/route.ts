import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { isPublicShotKey } from "@/lib/db/scans";
import { isListedShotKey } from "@/lib/db/community";
import { getObject } from "@/lib/r2";

export const runtime = "nodejs";

/**
 * Serves a screenshot out of the private R2 bucket.
 *
 * Three ways in, and no others. Keys are prefixed with the owner's user id, so
 * checking that prefix is enough to stop one account reading another's
 * captures. Everyone else gets in only when the owner published something the
 * capture belongs to: a report they shared, or a site they listed — a listing
 * shows the site as it was scored, and a picture of a public page gives away
 * nothing the address does not. Both are read from the database, so revoking
 * either closes the image with it. No signed URLs to expire, no public bucket
 * to leave open.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key: parts } = await params;
  const key = parts.join("/");

  const userId = await currentUserId().catch(() => null);
  const owned = Boolean(userId) && key.startsWith(`${userId}/`);
  const isPublic = owned
    ? false
    : (await isPublicShotKey(key).catch(() => false)) ||
      (await isListedShotKey(key).catch(() => false));

  if (!owned && !isPublic) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const object = await getObject(key);
    if (!object.body) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    return new Response(object.body, {
      headers: {
        "content-type": object.contentType,
        /* Keys embed a timestamp and are never rewritten. A shared capture may
           sit in a CDN; a private one must not. */
        "cache-control": isPublic
          ? "public, max-age=31536000, immutable"
          : "private, max-age=31536000, immutable",
        ...(object.contentLength
          ? { "content-length": String(object.contentLength) }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
