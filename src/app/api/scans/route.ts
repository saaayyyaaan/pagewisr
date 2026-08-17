import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { listScans, listSites } from "@/lib/db/scans";

export const runtime = "nodejs";

/** Every scan for the signed-in user, plus one entry per site. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const [scans, sites] = await Promise.all([
      listScans(userId),
      listSites(userId),
    ]);
    return NextResponse.json({ scans, sites });
  } catch (error) {
    console.error("[scans] list failed", error);
    return NextResponse.json(
      { error: "Could not read your scans." },
      { status: 500 },
    );
  }
}
