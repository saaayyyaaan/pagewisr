import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isPlanKey } from "@/lib/billing/plans";
import { startCheckout } from "@/lib/billing/service";
import { billingError, jsonBody, originOf } from "@/lib/billing/http";
import { waitlistRefusal } from "@/lib/waitlist/gate";

export const runtime = "nodejs";

/**
 * Where to land after paying.
 *
 * The browser may name a page, because someone who upgrades halfway through a
 * scan should come back to that scan rather than to the billing screen. It may
 * only name a page on this site: anything that is not a single-slash relative
 * path is dropped, so the return URL cannot be pointed at another origin.
 */
function returnPath(next: unknown): string {
  if (typeof next !== "string") return "/dashboard/subscription";
  if (!next.startsWith("/") || next.startsWith("//")) {
    return "/dashboard/subscription";
  }
  return next;
}

/**
 * Starts a hosted checkout for the signed-in account.
 *
 * The browser chooses the billing period and nothing else. The price, the
 * product and the account the subscription is attached to are all decided
 * here, so a tampered request can at worst buy the other plan.
 */
export async function POST(request: Request) {
  /* Closed while the waitlist is up. The page that calls this is already
     unreachable by then; this is the copy of that rule which a request sent
     by hand actually hits. */
  const refused = await waitlistRefusal();
  if (refused) return refused;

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

  const back = returnPath(body.next);
  const joiner = back.includes("?") ? "&" : "?";

  try {
    const url = await startCheckout({
      userId,
      email,
      name: session.user?.name ?? null,
      plan,
      returnUrl: `${originOf(request)}${back}${joiner}checkout=done`,
    });
    return NextResponse.json({ url });
  } catch (error) {
    return billingError("checkout", error);
  }
}
