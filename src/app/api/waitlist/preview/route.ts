import { NextResponse } from "next/server";
import { PREVIEW_COOKIE } from "@/lib/waitlist/gate";
import { originOf } from "@/lib/billing/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The preview link: `/api/waitlist/preview?token=…`.
 *
 * The one way past the waitlist. No account, no allow-list of addresses —
 * paste the link on a laptop, a phone, or in a private window and the real site
 * is there, for thirty days or until the token changes.
 *
 * A route rather than a query parameter the pages read, because the point is
 * to leave something behind: the token has to survive the next navigation, and
 * only a `Set-Cookie` does that. It is httpOnly so no script can read it back
 * out, and it is the *only* thing in the response, so the token never ends up
 * rendered into a page.
 *
 * `?clear=1` takes it away again, which is how the owner checks that the
 * waitlist actually looks right to a stranger.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const home = new URL("/", originOf(request));

  if (url.searchParams.get("clear")) {
    const response = NextResponse.redirect(home);
    response.cookies.delete(PREVIEW_COOKIE);
    return response;
  }

  const secret = process.env.WAITLIST_PREVIEW_TOKEN;
  const given = url.searchParams.get("token");

  /* A short or unset secret disables the door rather than making it easy to
     walk through: without this an empty env var would match an empty token. */
  if (!secret || secret.length < 8 || given !== secret) {
    return NextResponse.redirect(home);
  }

  const response = NextResponse.redirect(home);
  response.cookies.set(PREVIEW_COOKIE, secret, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    domain: process.env.NODE_ENV === "production" ? ".pagewisr.com" : undefined,
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
