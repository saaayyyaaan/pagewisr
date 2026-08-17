import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { isPlanKey } from "@/lib/billing/plans";
import { subscriptionView, switchPlan } from "@/lib/billing/service";
import { billingError, jsonBody } from "@/lib/billing/http";

export const runtime = "nodejs";

/**
 * Monthly ⇄ yearly, on the subscription this account owns.
 *
 * The subscription id is looked up from the session, never accepted from the
 * request, so nobody can change somebody else's plan by guessing an id.
 */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { plan } = await jsonBody(request);
  if (!isPlanKey(plan)) {
    return NextResponse.json(
      { error: "Choose the monthly or the yearly plan." },
      { status: 400 },
    );
  }

  try {
    const { scheduled } = await switchPlan(userId, plan);
    return NextResponse.json({
      scheduled,
      subscription: await subscriptionView(userId),
    });
  } catch (error) {
    return billingError("change-plan", error);
  }
}
