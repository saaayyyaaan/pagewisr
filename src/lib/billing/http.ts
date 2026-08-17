import "server-only";
import { NextResponse } from "next/server";
import { DodoError } from "@/lib/billing/dodo";
import { BillingError } from "@/lib/billing/service";

/**
 * The bits every billing route repeats: where we are, and what to say when
 * something upstream goes wrong.
 */

/**
 * The public origin of this deployment.
 *
 * `AUTH_URL` first, because behind a proxy the request URL is the internal
 * one and a checkout return URL pointing at `http://10.0.0.4:3000` is a dead
 * end for the customer.
 */
export const originOf = (request: Request) => {
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto =
    request.headers.get("x-forwarded-proto") ||
    (process.env.NODE_ENV === "production" ? "https" : "http");

  if (
    host &&
    !host.includes("localhost") &&
    !host.includes("127.0.0.1") &&
    !host.includes("0.0.0.0")
  ) {
    return `${proto}://${host}`;
  }

  return (
    process.env.AUTH_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (host ? `${proto}://${host}` : new URL(request.url).origin)
  );
};

const STATUS: Record<BillingError["code"], number> = {
  unconfigured: 503,
  no_subscription: 404,
  already_on_plan: 409,
  not_active: 409,
};

/** Never leaks an upstream body: Dodo errors can quote request payloads. */
export function billingError(scope: string, error: unknown) {
  if (error instanceof BillingError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: STATUS[error.code] },
    );
  }

  console.error(`[billing:${scope}]`, error);

  if (error instanceof DodoError) {
    return NextResponse.json(
      { error: "The payment provider rejected that request.", code: "provider" },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { error: "Something went wrong.", code: "unknown" },
    { status: 500 },
  );
}

/** Body parsing that cannot throw. */
export async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
