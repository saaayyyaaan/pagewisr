import { NextResponse } from "next/server";
import { currentUserId } from "@/auth";
import { portalLink } from "@/lib/billing/service";
import { billingError, originOf } from "@/lib/billing/http";

export const runtime = "nodejs";

/**
 * A one-time link into Dodo's customer portal.
 *
 * Plans and cancellation live in our own dashboard; this is for invoices,
 * receipts and the card on file, which there is no reason to rebuild.
 */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const link = await portalLink(
      userId,
      `${originOf(request)}/dashboard/subscription`,
    );
    return NextResponse.json({ url: link });
  } catch (error) {
    return billingError("portal", error);
  }
}
