import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { PageHero } from "@/components/layout/page-shell";
import { WaitlistAdmin } from "@/components/waitlist/admin";
import { countSignups, listSignups, readWaitlistEnabled } from "@/lib/db/waitlist";
import { isOwner } from "@/lib/waitlist/gate";

export const metadata: Metadata = {
  title: "Waitlist",
  /* Not that a crawler could reach it, but saying so costs nothing. */
  robots: { index: false, follow: false },
};

/* The switch and the list are both live values. Nothing here is ever cached. */
export const dynamic = "force-dynamic";

/**
 * The one page only the owner can open.
 *
 * `notFound()` rather than a redirect or a 403: to anybody who is not the
 * owner this URL should look like a URL that does not exist. A "you are not
 * allowed here" page confirms there is a here.
 *
 * Getting in is the same as getting past the waitlist itself: carry the cookie
 * that `/api/waitlist/preview?token=…` leaves behind. One secret for the whole
 * thing — no account to create, no allow-list to keep correct, no separate
 * admin password to lose.
 */
export default async function WaitlistAdminPage() {
  if (!(await isOwner())) notFound();

  const [enabled, entries, count] = await Promise.all([
    readWaitlistEnabled(),
    listSignups(),
    countSignups(),
  ]);

  return (
    <>
      <SiteNav />

      <main className="min-h-screen bg-offwhite">
        <PageHero
          label="Owner only"
          title={[
            <span key="1">The waitlist,</span>,
            <span key="2" className="text-white/40 italic">
              and who is on it.
            </span>,
          ]}
          lead="One switch decides whether the world sees a landing page with an email field or the product itself. It takes effect on the next request — there is nothing to redeploy."
        />

        <div className="shell pt-14 pb-24 md:pt-20">
          <div className="mx-auto max-w-[860px]">
            <WaitlistAdmin
              enabled={enabled}
              entries={entries}
              count={count}
            />

            <p className="mt-6 text-[12.5px] leading-[1.6] text-ash">
              You are seeing the real site because this browser is carrying the
              preview cookie from{" "}
              <code className="rounded-[4px] bg-ink/[0.05] px-1.5 py-[1px] text-[11.5px]">
                /api/waitlist/preview?token=…
              </code>
              . Open that link in any other browser to let it through too. To
              check what a stranger sees, open{" "}
              <code className="rounded-[4px] bg-ink/[0.05] px-1.5 py-[1px] text-[11.5px]">
                /api/waitlist/preview?clear=1
              </code>{" "}
              and you are back outside.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
