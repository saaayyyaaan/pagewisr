import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { cancelSubscription, subscriptionView } from "@/lib/billing/service";
import { billingError } from "@/lib/billing/http";
import { waitlistRefusal } from "@/lib/waitlist/gate";

export const runtime = "nodejs";

/**
 * Cancels at the end of the period that has already been paid for.
 *
 * Pro stays on until that date — the subscription is still `active` in Dodo
 * until then — so cancelling never takes away time somebody bought.
 */
export async function POST() {
  /* Closed while the waitlist is up. The page that calls this is already
     unreachable by then; this is the copy of that rule which a request sent
     by hand actually hits. */
  const refused = await waitlistRefusal();
  if (refused) return refused;

  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    await cancelSubscription(userId);
    return NextResponse.json({ subscription: await subscriptionView(userId) });
  } catch (error) {
    return billingError("cancel", error);
  }
}
