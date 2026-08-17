import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { resumeSubscription, subscriptionView } from "@/lib/billing/service";
import { billingError } from "@/lib/billing/http";

export const runtime = "nodejs";

/** Undoes a scheduled cancellation, while there is still time left to keep. */
export async function POST() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    await resumeSubscription(userId);
    return NextResponse.json({ subscription: await subscriptionView(userId) });
  } catch (error) {
    return billingError("resume", error);
  }
}
