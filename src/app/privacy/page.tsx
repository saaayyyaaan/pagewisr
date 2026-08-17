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
  alternates: { canonical: "/privacy" },
  title: "Privacy",
  description:
    "What PageWisr collects, why it collects it, who it is shared with, and how to get it deleted. Written in plain English.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteNav />

      <main className="min-h-screen bg-offwhite">
        <PageHero
          label={`Last updated ${site.updated}`}
          title={[
            <span key="1">Your data, and what</span>,
            <span key="2" className="text-white/40 italic">
              we actually do with it.
            </span>,
          ]}
          lead="No cookie banners full of partners, no advertising trackers, no data sold to anyone. This page says exactly what is stored, why, and how to make it go away."
        />

        <div className="shell pt-14 pb-24 md:pt-20">
          <div className="mx-auto max-w-[1000px]">
            <DocSection n="01" title="Who is behind this">
              <p>
                PageWisr is run by {site.founder.name}, an independent developer
                — not a company with a privacy department. One person handles
                the servers, the database and every email that arrives about
                them.
              </p>
              <p>
                Questions, corrections and deletion requests all go to the same
                place:{" "}
                <a
                  href={`mailto:${site.email}`}
                  className="link-underline font-medium text-ink"
                >
                  {site.email}
                </a>
                .
              </p>
            </DocSection>

            <DocSection n="02" title="What we collect">
              <p>Three things, and nothing beyond them.</p>
              <DocList
                items={[
                  <>
                    <strong className="font-medium text-ink">
                      Your account.
                    </strong>{" "}
                    Signing in happens through Google. We receive your name,
                    email address and profile picture. We never see your Google
                    password.
                  </>,
                  <>
                    <strong className="font-medium text-ink">
                      The pages you scan.
                    </strong>{" "}
                    The address you submit, screenshots of the page, its visible
                    text and the report we produce from them.
                  </>,
                  <>
                    <strong className="font-medium text-ink">
                      Your plan.
                    </strong>{" "}
                    Whether you are on Free or Pro, when the current period
                    ends, and the customer reference our payment provider gives
                    us. Card numbers never reach our servers.
                  </>,
                ]}
              />
              <p>
                There are no advertising cookies, no third-party analytics
                scripts and no session recorders on this site. The only cookie
                we set is the one that keeps you signed in.
              </p>
            </DocSection>

            <DocSection n="03" title="Why we keep it">
              <DocList
                items={[
                  "To sign you in and show you your own reports, and nobody else's.",
                  "To produce the report you asked for, and to keep it so you can open it again later and compare it with a newer run.",
                  "To count the free scan fairly, so one free account gets one free scan.",
                  "To know whether your subscription is active when you open a Pro feature.",
                  "To reply when you email us.",
                ]}
              />
            </DocSection>

            <DocSection n="04" title="What is public, and what is not">
              <p>
                Every report is private by default. It becomes readable by
                other people only when you turn it on yourself:
              </p>
              <DocList
                items={[
                  <>
                    <strong className="font-medium text-ink">
                      A public link
                    </strong>{" "}
                    makes one report openable by anyone holding its address.
                  </>,
                  <>
                    <strong className="font-medium text-ink">
                      Listing in the community
                    </strong>{" "}
                    adds the site to the{" "}
                    <Link href="/community" className="link-underline font-medium text-ink">
                      public ranking
                    </Link>{" "}
                    with its icon, address, score and headline finding.
                  </>,
                ]}
              />
              <p>
                Both are switches you control, and switching either off removes
                the report — and its screenshots — from public view
                immediately. Your name and email are never shown next to a
                listing.
              </p>
            </DocSection>

            <DocSection n="05" title="Who else touches it">
              <p>
                A handful of services do the work we do not run ourselves. Each
                one gets only what it needs to do its job:
              </p>
              <DocList
                items={[
                  <>
                    <strong className="font-medium text-ink">Google</strong> —
                    sign-in, and the AI model that reads the page and writes
                    the report.
                  </>,
                  <>
                    <strong className="font-medium text-ink">MongoDB</strong> —
                    where accounts, reports and plan state are stored.
                  </>,
                  <>
                    <strong className="font-medium text-ink">Cloudflare</strong>{" "}
                    — where page screenshots are stored, in a private bucket.
                  </>,
                  <>
                    <strong className="font-medium text-ink">
                      Dodo Payments
                    </strong>{" "}
                    — checkout, subscriptions and invoices. They handle the card
                    details; we only ever see the result.
                  </>,
                  <>
                    <strong className="font-medium text-ink">
                      Our hosting provider
                    </strong>{" "}
                    — the servers this site runs on.
                  </>,
                ]}
              />
              <p>
                Nothing is sold, rented or handed to advertisers. Data is
                disclosed to anyone else only if the law requires it.
              </p>
            </DocSection>

            <DocSection n="06" title="Where it lives, and for how long">
              <p>
                These services run on infrastructure in several countries,
                so your data may be processed outside the one you live in.
              </p>
              <p>
                Reports are kept until you delete them or ask us to close your
                account. Delete a report and its screenshots go with it. Close
                your account and everything tied to it is removed, except the
                records our payment provider must keep for tax and accounting.
              </p>
            </DocSection>

            <DocSection n="07" title="What you can ask for">
              <DocList
                items={[
                  "A copy of everything stored about you.",
                  "A correction, if something is wrong.",
                  "Deletion of a single report, or of your entire account.",
                  "Removal of a site from the public ranking.",
                ]}
              />
              <p>
                Email{" "}
                <a
                  href={`mailto:${site.email}`}
                  className="link-underline font-medium text-ink"
                >
                  {site.email}
                </a>{" "}
                from the address you signed up with and it gets done. No form,
                no ticket queue.
              </p>
            </DocSection>

            <DocSection n="08" title="Children">
              <p>
                PageWisr is a tool for people who run websites and is not
                intended for anyone under 16. We do not knowingly keep data
                about children — if you believe we have, write to us and it
                will be removed.
              </p>
            </DocSection>

            <DocSection n="09" title="Changes">
              <p>
                If this policy changes in a way that affects you, the date at
                the top of this page changes with it, and anyone with an active
                subscription gets an email. Continuing to use PageWisr after a
                change means the updated policy applies.
              </p>
            </DocSection>

            <Reveal className="rule-t mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 pt-8">
              <p className="text-[13.5px] text-graphite">
                Something here unclear or wrong?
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
                href="/refunds"
                className="link-underline text-[13px] text-graphite transition-colors hover:text-ink"
              >
                Refund policy
              </Link>
            </Reveal>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
