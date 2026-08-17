import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, googleConfigured, signIn } from "@/auth";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Label } from "@/components/ui/marks";
import { Reveal, RevealLines } from "@/components/ui/reveal";
import { waitlistActive } from "@/lib/waitlist/gate";

export const metadata: Metadata = {
  /* Kept out of the index. Crawlable on purpose — a page blocked in
     robots.txt can still be listed from links alone, because the crawler
     never gets in far enough to read this. */
  robots: { index: false, follow: false },
  title: "Sign in — PageWisr",
  description: "Sign in with Google to keep your reports and track your scores.",
};

/* Depends on the session, so it is never prerendered. */
export const dynamic = "force-dynamic";

/* Closed while the waitlist is up. Signing in has nothing to do with getting
   past the waitlist — the preview token decides that — so an account created
   here would open nothing anyway, and the sign-in screen is the one page that
   would make a closed product look open. */

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (await waitlistActive()) redirect("/");

  const session = await auth();
  const { next } = await searchParams;
  const to = next && next.startsWith("/") ? next : "/dashboard";

  if (session?.user) redirect(to);

  return (
    <>
      <SiteNav />
      <main className="min-h-screen bg-offwhite pt-[104px] pb-24 md:pt-[124px]">
        <div className="shell">
          <section className="dark-zone panel relative isolate overflow-hidden bg-void text-white">
            <ShaderBackdrop />
            <div className="relative flex min-h-[420px] flex-col items-center justify-center px-6 py-20 text-center md:py-28">
              <Reveal y={12} duration={0.6}>
                <Label invert>Your workspace</Label>
              </Reveal>

              {/* Masked lines on mount, the same entrance the landing page and
                  every other hero on the site use. */}
              <h1 className="display mt-6 max-w-2xl text-[clamp(1.9rem,3.7vw,3.35rem)] text-white">
                <RevealLines
                  animateOnMount
                  delay={0.15}
                  stagger={0.09}
                  lines={[
                    <span key="1">Keep every report,</span>,
                    <span key="2" className="text-white/40">
                      and watch the score move.
                    </span>,
                  ]}
                />
              </h1>

              <Reveal y={16} delay={0.4} duration={0.7} className="mt-5">
                <p className="mx-auto max-w-md text-[14.5px] leading-[1.6] text-white/55">
                  Sign in to save your analyses, compare a page against its own
                  past, and see exactly what your changes were worth.
                </p>
              </Reveal>

              {googleConfigured ? (
                <>
                  {/* A server action, so there is no client-side auth code. */}
                  <Reveal y={16} delay={0.55} duration={0.7}>
                    <form
                      action={async () => {
                        "use server";
                        await signIn("google", { redirectTo: to });
                      }}
                      className="mt-10"
                    >
                      <button
                        type="submit"
                        className="inline-flex h-11 items-center gap-3 rounded-[9px] bg-white px-5 text-[13.5px] font-medium text-ink transition-colors duration-300 hover:bg-paper"
                      >
                        <GoogleMark />
                        Continue with Google
                      </button>
                    </form>
                  </Reveal>

                  <Reveal y={10} delay={0.7} duration={0.6}>
                    <p className="mt-6 text-[11.5px] text-white/35">
                      We only ever read your name, email and profile picture.
                    </p>
                  </Reveal>
                </>
              ) : (
                /* Say what is actually wrong, here, rather than sending the
                   visitor to Google to be told "Access blocked". */
                <Reveal
                  y={16}
                  delay={0.5}
                  duration={0.7}
                  className="hair-light mt-10 max-w-lg rounded-[12px] p-5 text-left"
                >
                  <p className="t-label text-orange">Sign-in is not set up yet</p>
                  <p className="mt-3 text-[13px] leading-[1.6] text-white/60">
                    <code className="text-white/80">AUTH_GOOGLE_ID</code> and{" "}
                    <code className="text-white/80">AUTH_GOOGLE_SECRET</code> are
                    empty in <code className="text-white/80">.env.local</code>.
                    Add the OAuth client from Google Cloud Console and restart
                    the dev server — environment variables are only read at
                    startup.
                  </p>
                  <p className="t-meta mt-4 text-white/35">
                    Redirect URI to register: http://localhost:3000/api/auth/callback/google
                  </p>
                </Reveal>
              )}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.95-2.91l-3.88-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.28a12 12 0 0 0 0 10.76l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.62l3.99 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}
