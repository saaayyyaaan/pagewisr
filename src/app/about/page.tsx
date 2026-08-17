import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { SiteNav } from "@/components/layout/site-nav";
import { Footer } from "@/components/layout/footer";
import { PageHero } from "@/components/layout/page-shell";
import { XMark } from "@/components/share/brand-icons";
import { Label } from "@/components/ui/marks";
import { Reveal } from "@/components/ui/reveal";
import { site, tagline } from "@/lib/data";
import { WaitlistLink } from "@/components/waitlist/waitlist";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbLd, graph } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About",
  description:
    "PageWisr is built by Sayan, an independent developer, for people who keep being told their website looks nice and still cannot work out why nobody buys.",
};

/** What the product refuses to do, said as four short promises. */
const principles = [
  {
    n: "01",
    title: "Evidence, or nothing",
    body: "Every claim in a report is marked as observed, inferred or unknown. If PageWisr cannot see it on your page, it does not get to have an opinion about it.",
  },
  {
    n: "02",
    title: "Specific beats polite",
    body: "A score you cannot act on is decoration. Findings name the exact line, button or section, and every one of them comes with the fix written out.",
  },
  {
    n: "03",
    title: "Private until you say so",
    body: "Your reports belong to you. Nothing is published, ranked or shown to anyone until you turn it on yourself — and turning it off takes it down straight away.",
  },
  {
    n: "04",
    title: "A person, not a queue",
    body: "There is no support portal. You email me, and I answer — usually the same day, occasionally with a fix already shipped.",
  },
];

export default function AboutPage() {
  return (
    <>
      {/* The page Google reads to decide whether there is a real person and a
          real company behind the product — which is most of what "authority"
          means for a site this young. */}
      <JsonLd data={graph(breadcrumbLd([{ name: "About", path: "/about" }]))} />

      <SiteNav />

      <main className="min-h-screen bg-offwhite">
        <PageHero
          label="About"
          title={[
            <span key="1">Built by one person</span>,
            <span key="2" className="text-white/40 italic">
              who got tired of “looks nice”.
            </span>,
          ]}
          lead="PageWisr exists because that sentence is the most useless feedback a website can get — and until now, the only alternative was paying an agency four figures to say something more useful."
        />

        {/* Who is actually behind this. */}
        <section className="shell pt-14 pb-4 md:pt-20">
          <Reveal>
            <div className="hair flex flex-col items-start gap-8 rounded-[16px] bg-white p-7 sm:flex-row sm:items-start md:gap-10 md:p-10">
              <div className="shrink-0">
                {/* The initial sits underneath rather than beside: if the photo
                    has not been dropped into /public yet, or a slow connection
                    never gets it, the card still reads as a portrait plate
                    instead of a broken-image icon. */}
                <div className="hair relative size-[110px] shrink-0 overflow-hidden rounded-[14px] bg-ink md:size-[130px]">
                  <span
                    aria-hidden
                    className="display absolute inset-0 grid place-items-center text-[42px] text-white/25"
                  >
                    {site.founder.name.charAt(0)}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={site.founder.avatar}
                    alt={site.founder.name}
                    width={260}
                    height={260}
                    loading="lazy"
                    decoding="async"
                    className="relative size-full object-cover"
                  />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <Label>The whole team</Label>
                <p className="display mt-4 text-[clamp(1.5rem,2.4vw,2.1rem)] text-ink">
                  {site.founder.name}
                </p>
                <p className="mt-1 text-[13.5px] text-ash">
                  {site.founder.role}, PageWisr
                </p>

                <p className="measure mt-4 text-[14px] leading-[1.65] text-graphite">
                  I design and write every part of this — the scoring, the
                  reports, the copy on this page and the emails you get back
                  when something breaks. If PageWisr says something wrong about
                  your site, there is exactly one person to blame, and you can
                  reach him in two clicks.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <a
                    href={site.founder.x}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex h-9 items-center gap-2 rounded-[8px] bg-ink px-4 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-void"
                  >
                    <XMark className="size-3.5 shrink-0" />
                    {site.founder.handle}
                    <ArrowUpRight
                      className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.8}
                    />
                  </a>

                  <a
                    href={`mailto:${site.email}`}
                    className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-ink/15 px-4 text-[12.5px] font-medium text-ink transition-colors duration-300 hover:border-ink/40 hover:bg-ink/[0.03]"
                  >
                    <Mail className="size-3.5" strokeWidth={1.8} />
                    {site.email}
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* The story, kept to the part that matters. */}
        <section className="shell py-14 md:py-20">
          <div className="grid gap-y-8 md:grid-cols-12 md:gap-x-10">
            <div className="md:col-span-4">
              <Reveal>
                <Label>Why it exists</Label>
              </Reveal>
            </div>

            <div className="space-y-5 text-[15px] leading-[1.7] text-graphite md:col-span-7 md:col-start-6">
              <Reveal delay={0.05}>
                <p className="display text-[clamp(1.35rem,2.2vw,1.9rem)] leading-[1.15] text-ink">
                  Every founder I know has shipped a site they were proud of and
                  then watched people leave it without a word.
                </p>
              </Reveal>

              <Reveal delay={0.1}>
                <p>
                  You ask friends and they say it looks nice. You post it
                  somewhere and get two likes and no answers. Analytics tell you
                  that eighty per cent of people left the first screen, which is
                  a number, not a reason. The one thing nobody gives you is the
                  honest sentence: <em>here is what is wrong, and here is what
                  to do about it.</em>
                </p>
              </Reveal>

              <Reveal delay={0.15}>
                <p>
                  So PageWisr does that. It opens your page the way a first-time
                  visitor would, judges it against the same standard every time,
                  and hands back a score out of 100 with the findings ranked by
                  how much they are costing you. Not a checklist of missing meta
                  tags — the reasons people are leaving.
                </p>
              </Reveal>

              <Reveal delay={0.2}>
                <p>
                  It has to be useful to somebody who is not a designer, so
                  every finding says where it is on the page, why it matters and
                  what to replace it with. And it has to be honest, so it will
                  happily tell you the part you are proudest of is the part
                  doing the damage.
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* The rules the product is held to. */}
        <section className="bg-white section-y">
          <div className="shell">
            <Reveal>
              <Label>What it will not do</Label>
            </Reveal>

            <div className="mt-10 grid gap-px bg-hairline md:grid-cols-2">
              {principles.map((p, i) => (
                <Reveal key={p.n} delay={Math.min(i, 3) * 0.06}>
                  <div className="h-full bg-white p-7 md:p-9">
                    <p className="t-meta text-ash">{p.n}</p>
                    <h2 className="t-small-display mt-3 text-ink">{p.title}</h2>
                    <p className="mt-3 text-[13.5px] leading-[1.65] text-graphite">
                      {p.body}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* The same promise the hero opens with, one more time. */}
        <section className="shell py-16 md:py-24">
          <div className="dark-zone grain panel relative overflow-hidden bg-void p-8 text-white md:p-14">
            <p className="display text-[clamp(1.5rem,3vw,2.4rem)]">
              {tagline}
            </p>
            <p className="mt-4 max-w-[46ch] text-[14px] leading-[1.6] text-white/50">
              One free scan, the whole report, no card. If it tells you
              something you already knew, you have lost nothing but a minute.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <WaitlistLink
                href="/analyze"
                source="about"
                waitlistLabel="Join the waitlist"
                className="group inline-flex h-10 items-center gap-2 rounded-[8px] bg-orange px-5 text-[12.5px] font-medium text-white transition-colors duration-300 hover:bg-warm"
              >
                Scan my site free
                <ArrowRight
                  className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={2}
                />
              </WaitlistLink>
              <Link
                href="/contact"
                className="inline-flex h-10 items-center rounded-[8px] border border-white/20 px-5 text-[12.5px] font-medium text-white transition-colors duration-300 hover:border-white/45 hover:bg-white/[0.06]"
              >
                Get in touch
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
