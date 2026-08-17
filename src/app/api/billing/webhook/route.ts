import { NextResponse } from "next/server";
import { syncSubscription } from "@/lib/billing/service";
import { claimEvent } from "@/lib/db/subscriptions";
import {
  parseEvent,
  readWebhookHeaders,
  subscriptionIdOf,
  verifyWebhook,
} from "@/lib/billing/webhook";

export const runtime = "nodejs";
/* Signed over the exact bytes that were sent, so nothing may rewrite them. */
export const dynamic = "force-dynamic";

/**
 * The only way subscription state gets into this database.
 *
 * Three rules, in this order:
 *
 *   1. Verify the Standard Webhooks signature. An unsigned or badly signed
 *      request is a forgery attempt and gets a 401 — including when no secret
 *      is configured, because then nothing can be trusted at all.
 *   2. Claim the `webhook-id`. Dodo retries up to eight times, so the same
 *      event will arrive again; the second one is a no-op.
 *   3. Ignore the body's contents and re-read the subscription from the API.
 *      Whatever order events arrive in, the state we store is the state Dodo
 *      reports right now.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const headers = readWebhookHeaders(request.headers);

  const verified = verifyWebhook(raw, headers);
  if (!verified.ok) {
    console.warn(`[billing:webhook] rejected — ${verified.reason}`);
    return NextResponse.json(
      { error: "Invalid signature." },
      { status: verified.reason === "unconfigured" ? 500 : 401 },
    );
  }

  const event = parseEvent(raw);
  if (!event) {
    return NextResponse.json({ error: "Unreadable payload." }, { status: 400 });
  }

  /* Anything past this point answers 200: a non-2xx makes Dodo retry, and
     retrying will not fix an event we have already handled or one that is
     not about a subscription. */
  try {
    const fresh = await claimEvent(headers.id!, event.type);
    if (!fresh) return NextResponse.json({ received: true, duplicate: true });

    const subscriptionId = subscriptionIdOf(event);
    if (!subscriptionId) {
      return NextResponse.json({ received: true, ignored: event.type });
    }

    const applied = await syncSubscription(subscriptionId, {
      id: headers.id!,
      type: event.type,
    });

    if (!applied) {
      /* A subscription that belongs to no PageWisr account — a test event, or
         one created outside this app. Worth seeing in the logs, not worth
         retrying. */
      console.warn(
        `[billing:webhook] ${event.type} for unmatched subscription ${subscriptionId}`,
      );
      return NextResponse.json({ received: true, matched: false });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    /* A failure on our side, not theirs — this one is worth a retry. */
    console.error("[billing:webhook] handling failed", error);
    return NextResponse.json({ error: "Could not process." }, { status: 500 });
  }
}
