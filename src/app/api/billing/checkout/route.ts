import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isPlanKey } from "@/lib/billing/plans";
import { startCheckout } from "@/lib/billing/service";
import { billingError, jsonBody, originOf } from "@/lib/billing/http";

export const runtime = "nodejs";

/**
 * Starts a hosted checkout for the signed-in account.
 *
 * The browser chooses the billing period and nothing else. The price, the
 * product and the account the subscription is attached to are all decided
 * here, so a tampered request can at worst buy the other plan.
 */
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  const email = session?.user?.email;

  if (!userId || !email) {
    return NextResponse.json(
      { error: "Sign in to subscribe.", code: "signin_required" },
      { status: 401 },
    );
  }

  const body = await jsonBody(request);
  const plan = body.plan;
  if (!isPlanKey(plan)) {
    return NextResponse.json(
      { error: "Choose the monthly or the yearly plan." },
      { status: 400 },
    );
  }

  try {
    const url = await startCheckout({
      userId,
      email,
      name: session.user?.name ?? null,
      plan,
      returnUrl: `${originOf(request)}/dashboard/subscription?checkout=done`,
    });
    return NextResponse.json({ url });
  } catch (error) {
    return billingError("checkout", error);
  }
}
