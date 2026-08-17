import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { getObject } from "@/lib/r2";

export const runtime = "nodejs";

/**
 * Serves a screenshot out of the private R2 bucket.
 *
 * Keys are prefixed with the owner's user id, so checking that prefix is
 * enough to stop one account reading another's captures — no signed URLs to
 * expire and no public bucket to leave open by accident.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { key: parts } = await params;
  const key = parts.join("/");

  if (!key.startsWith(`${userId}/`)) {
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
        /* Keys embed a timestamp and are never rewritten. */
        "cache-control": "private, max-age=31536000, immutable",
        ...(object.contentLength
          ? { "content-length": String(object.contentLength) }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
