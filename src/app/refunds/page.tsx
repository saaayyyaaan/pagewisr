import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import {
  PageHero,
  DocSection,
  DocList,
  Reveal,
} from "@/components/layout/page-shell";
import { site } from "@/lib/data";

export const metadata: Metadata = {
  alternates: { canonical: "/refunds" },
  title: "Refunds",
  description:
    "PageWisr does not give refunds: every scan spends AI compute the moment you press analyze. Try it free first, and cancel whenever you like.",
};

export default function RefundsPage() {
  return (
    <>
      <SiteNav />

      <main className="min-h-screen bg-offwhite">
        <PageHero
          label={`Last updated ${site.updated}`}
          title={[
            <span key="1">No refunds — and here is why,</span>,
            <span key="2" className="text-white/40 italic">
              before you pay.
            </span>,
          ]}
          lead="Every scan spends real AI compute the second you press analyze, and that money is gone whether you liked the report or not. So we say it plainly here rather than in a paragraph you find afterwards."
        />

        <div className="shell pt-14 pb-24 md:pt-20">
          <div className="mx-auto max-w-[1000px]">
            <DocSection n="01" title="The policy, in one line">
              <p className="text-[15px] leading-[1.6] text-ink">
                All payments to PageWisr are final. We do not refund
                subscriptions, in whole or in part, once a billing period has
                started.
              </p>
              <p>
                That applies to monthly and yearly plans alike, whether you ran
                one scan in the period or three hundred.
              </p>
            </DocSection>

            <DocSection n="02" title="Why">
              <p>
                PageWisr is not a seat you rent. Each scan opens your page in a
                real browser, captures it, and sends it through a large AI
                model that charges us per run. That cost lands immediately and
                cannot be reversed, returned or resold.
              </p>
              <p>
                Refunding a subscription would mean giving back money that has
                already been spent producing the reports sitting in your
                dashboard. A one-person product cannot absorb that, so instead
                of pricing it in and charging everybody more, we say no
                refunds and keep the price at $9.99.
              </p>
            </DocSection>

            <DocSection n="03" title="So try it free first">
              <p>
                Every account gets a{" "}
                <Link href="/analyze" className="link-underline font-medium text-ink">
                  full scan for free
                </Link>
                : the complete report, every finding, every fix, nothing
                blurred out. Read it, decide whether it is worth $9.99, and
                only then pay.
              </p>
              <p>
                You can also read{" "}
                <Link href="/community" className="link-underline font-medium text-ink">
                  reports other people have published
                </Link>{" "}
                before you spend anything at all.
              </p>
            </DocSection>

            <DocSection n="04" title="Cancelling">
              <p>
                Cancel whenever you like, from{" "}
                <Link
                  href="/dashboard/subscription"
                  className="link-underline font-medium text-ink"
                >
                  your subscription page
                </Link>
                . It takes one click and does not need an email to us.
              </p>
              <DocList
                items={[
                  "You keep Pro until the end of the period you have already paid for.",
                  "Nothing is charged after that.",
                  "The unused part of the current period is not refunded.",
                  "Your reports stay in your dashboard — cancelling does not delete them.",
                ]}
              />
            </DocSection>

            <DocSection n="05" title="Switching plans">
              <p>
                Moving between monthly and yearly is handled by our payment
                provider, which prices the change from the time you make it. A
                switch is not a refund and does not return money already
                billed.
              </p>
            </DocSection>

            <DocSection n="06" title="When we do put it right">
              <p>
                No refunds does not mean no fixes. Write to us and we will
                sort it out if:
              </p>
              <DocList
                items={[
                  "You were charged twice for the same period.",
                  "You were charged after cancelling.",
                  "Somebody used your card without permission.",
                  "A scan you paid for never produced a report because something on our side broke.",
                ]}
              />
              <p>
                In the last case the usual remedy is re-running the scan rather
                than returning money — but if we cannot deliver what you paid
                for at all, we will not keep it.
              </p>
            </DocSection>

            <DocSection n="07" title="Chargebacks">
              <p>
                If something looks wrong on your statement, email us before
                calling your bank. A chargeback freezes the account while it is
                investigated, and almost every case turns out to be something
                we could have solved the same day.
              </p>
            </DocSection>

            <DocSection n="08" title="Your legal rights">
              <p>
                Where the law where you live gives you a refund right that this
                policy cannot take away, that law wins. Nothing here is meant
                to remove a protection you are entitled to.
              </p>
            </DocSection>

            <Reveal className="rule-t mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 pt-8">
              <p className="text-[13.5px] text-graphite">
                A billing question, or something that looks wrong?
              </p>
              <a
                href={`mailto:${site.email}`}
                className="inline-flex h-9 items-center rounded-[8px] bg-ink px-4 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-void"
              >
                Email {site.email}
              </a>
              <Link
                href="/terms"
                className="link-underline text-[13px] text-graphite transition-colors hover:text-ink"
              >
                Terms of service
              </Link>
              <Link
                href="/privacy"
                className="link-underline text-[13px] text-graphite transition-colors hover:text-ink"
              >
                Privacy policy
              </Link>
            </Reveal>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
