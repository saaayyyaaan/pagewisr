import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { subscriptionView } from "@/lib/billing/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The signed-in account's billing state, for the dashboard to render. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const view = await subscriptionView(userId);
    return NextResponse.json(
      { subscription: view },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    console.error("[billing:subscription]", error);
    return NextResponse.json(
      { error: "Could not read your subscription." },
      { status: 500 },
    );
  }
}
