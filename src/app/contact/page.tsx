import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { PageHero, DocList } from "@/components/layout/page-shell";
import { XMark } from "@/components/share/brand-icons";
import { Label } from "@/components/ui/marks";
import { Reveal } from "@/components/ui/reveal";
import { site } from "@/lib/data";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact",
  description:
    "Email sayan@pagewisr.com, or find PageWisr on X. One person reads everything that arrives, and usually answers the same day.",
};

export default function ContactPage() {
  return (
    <>
      <SiteNav />

      <main className="min-h-screen bg-offwhite">
        <PageHero
          label="Contact"
          title={[
            <span key="1">Write to a person,</span>,
            <span key="2" className="text-white/40 italic">
              not a ticket system.
            </span>,
          ]}
          lead="There is no support desk and no chatbot. Everything that arrives is read by the person who built PageWisr, usually within the day."
        />

        {/* The three ways through, in order of how well they work. */}
        <section className="shell pt-14 pb-4 md:pt-20">
          <div className="grid gap-px bg-hairline md:grid-cols-3">
            <Reveal>
              <a
                href={`mailto:${site.email}`}
                className="group flex h-full flex-col bg-white p-7 transition-colors duration-300 hover:bg-paper/60 md:p-9"
              >
                <span className="grid size-10 place-items-center rounded-[10px] bg-orange text-white">
                  <Mail className="size-4" strokeWidth={1.9} />
                </span>
                <p className="t-label mt-6 text-ash">Best for anything real</p>
                <p className="mt-2 text-[15px] font-medium tracking-[-0.015em] text-ink">
                  {site.email}
                </p>
                <p className="mt-3 text-[13px] leading-[1.6] text-graphite">
                  Bugs, billing, a report that got something wrong, deleting
                  your account, or telling me the product is missing the one
                  thing you needed.
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                  Send an email
                  <ArrowUpRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.8}
                  />
                </span>
              </a>
            </Reveal>

            <Reveal delay={0.06}>
              <a
                href={site.founder.x}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col bg-white p-7 transition-colors duration-300 hover:bg-paper/60 md:p-9"
              >
                <span className="grid size-10 place-items-center rounded-[10px] bg-ink text-white">
                  <XMark className="size-4 shrink-0" />
                </span>
                <p className="t-label mt-6 text-ash">The founder</p>
                <p className="mt-2 text-[15px] font-medium tracking-[-0.015em] text-ink">
                  {site.founder.handle}
                </p>
                <p className="mt-3 text-[13px] leading-[1.6] text-graphite">
                  {site.founder.name} — what is being built, what broke this
                  week, and the occasional argument about landing pages. DMs are
                  open.
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                  Open on X
                  <ArrowUpRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.8}
                  />
                </span>
              </a>
            </Reveal>

            <Reveal delay={0.12}>
              <a
                href={site.x}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col bg-white p-7 transition-colors duration-300 hover:bg-paper/60 md:p-9"
              >
                <span className="grid size-10 place-items-center rounded-[10px] bg-ink text-white">
                  <XMark className="size-4 shrink-0" />
                </span>
                <p className="t-label mt-6 text-ash">The product</p>
                <p className="mt-2 text-[15px] font-medium tracking-[-0.015em] text-ink">
                  {site.xHandle}
                </p>
                <p className="mt-3 text-[13px] leading-[1.6] text-graphite">
                  Release notes, teardowns of real pages, and the scores coming
                  out of the community ranking.
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                  Follow PageWisr
                  <ArrowUpRight
                    className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.8}
                  />
                </span>
              </a>
            </Reveal>
          </div>
        </section>

        {/* The things that make a reply fast instead of a thread. */}
        <section className="shell py-14 md:py-20">
          <div className="grid gap-y-8 md:grid-cols-12 md:gap-x-10">
            <div className="md:col-span-4">
              <Reveal>
                <Label>Before you write</Label>
              </Reveal>
              <Reveal delay={0.05}>
                <p className="display mt-6 text-[clamp(1.3rem,2.2vw,1.85rem)] text-ink">
                  Four lines that turn a reply into a fix.
                </p>
              </Reveal>
            </div>

            <div className="space-y-6 md:col-span-7 md:col-start-6">
              <Reveal delay={0.1}>
                <div className="text-[14px] leading-[1.65] text-graphite">
                  <DocList
                    items={[
                      "The address you scanned, exactly as you typed it.",
                      "The email you signed in with, so I can find the run.",
                      "What you expected, and what happened instead.",
                      "Roughly when it happened — the server logs are timestamped.",
                    ]}
                  />
                </div>
              </Reveal>

              <Reveal delay={0.15}>
                <div className="hair rounded-[12px] bg-white p-6">
                  <p className="t-label text-ash">Already answered</p>
                  <ul className="mt-4 space-y-2.5 text-[13.5px] text-graphite">
                    <li>
                      Billing, cancelling and why there are no refunds —{" "}
                      <Link
                        href="/refunds"
                        className="link-underline font-medium text-ink"
                      >
                        the refund policy
                      </Link>
                      .
                    </li>
                    <li>
                      What is stored and how to delete it —{" "}
                      <Link
                        href="/privacy"
                        className="link-underline font-medium text-ink"
                      >
                        the privacy policy
                      </Link>
                      .
                    </li>
                    <li>
                      How the score is worked out —{" "}
                      <Link
                        href="/#faq"
                        className="link-underline font-medium text-ink"
                      >
                        the FAQ
                      </Link>
                      .
                    </li>
                  </ul>
                </div>
              </Reveal>

              <Reveal delay={0.2}>
                <p className="text-[13px] leading-[1.6] text-ash">
                  One person answers all of this, so a difficult question may
                  take a couple of days. Nothing goes unanswered.
                </p>
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
