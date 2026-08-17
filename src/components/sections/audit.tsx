"use client";

import { motion } from "framer-motion";
import { Evidence, Label } from "@/components/ui/marks";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";
import { Reveal, RevealLines, riseIn } from "@/components/ui/reveal";
import { auditCategories, auditFindings, auditScore } from "@/lib/data";
import { cn } from "@/lib/utils";

export function Audit() {
  return (
    <section id="audit" className="bg-offwhite section-y">
      <div className="shell">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-2">
            <Reveal>
              <Label>The report</Label>
            </Reveal>
          </div>
          <div className="lg:col-span-7">
            <h2 className="display t-medium">
              <RevealLines
                lines={[
                  <span key="1">Not a summary.</span>,
                  <span key="2" className="text-ash">
                    An actual diagnosis.
                  </span>,
                ]}
              />
            </h2>
          </div>
          <div className="flex items-end lg:col-span-3">
            <Reveal delay={0.15}>
              <p className="measure-sm text-[13.5px] leading-[1.55] text-graphite">
                Every finding points at something real on your page, and none of
                them are softened. If the part you are proudest of is the part
                doing the damage, it says so.
              </p>
            </Reveal>
          </div>
        </div>

        {/* report */}
        <Reveal y={40} className="mt-12 md:mt-16">
          <div className="hair overflow-hidden rounded-[14px] bg-white">
            {/* header */}
            <div className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/8 p-5 md:p-7">
              <div>
                <p className="t-label text-ash">PageWisr audit</p>
                <p className="mt-2.5 text-[13.5px] tracking-[-0.01em] text-ink">
                  yourwebsite.com
                  <span className="t-meta ml-3 text-ash">
                    analyzed 4 minutes ago
                  </span>
                </p>
              </div>

              <div className="flex items-end gap-2">
                <CountUp
                  to={auditScore}
                  className="display text-[clamp(2.4rem,5vw,3.75rem)] text-ink"
                />
                <span className="t-meta pb-3 text-ash">/ 100</span>
              </div>
            </div>

            {/* category bars */}
            <div className="grid gap-x-10 gap-y-1 border-b border-ink/8 p-5 md:grid-cols-2 md:p-7">
              {auditCategories.map((c, i) => (
                <div key={c.label} className="flex items-center gap-5 py-3">
                  <span className="t-label w-24 shrink-0 text-graphite">
                    {c.label}
                  </span>
                  <span className="h-px flex-1 bg-ink/10">
                    <motion.span
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: c.value / 100 }}
                      viewport={{ once: true, amount: 0.6 }}
                      transition={{
                        duration: 1.2,
                        delay: 0.1 + i * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{ originX: 0 }}
                      className="block h-px bg-ink"
                    />
                  </span>
                  <span className="display w-7 shrink-0 text-right text-[16px] text-ink">
                    {c.value}
                  </span>
                </div>
              ))}
            </div>

            {/* findings */}
            <div className="p-5 md:p-7">
              <h3 className="t-label text-ash">Biggest issues</h3>

              <ul className="mt-6">
                {auditFindings.map((f, i) => (
                  /* One at a time, in the order they are ranked. The bars above
                     already animate in sequence; the findings arriving as a
                     block underneath them broke that rhythm. */
                  <motion.li
                    key={f.n}
                    {...riseIn(Math.min(i, 4) * 0.09, 16)}
                    className="grid gap-6 border-t border-ink/8 py-6 first:border-t-0 first:pt-0 md:grid-cols-12 md:gap-10"
                  >
                    <div className="md:col-span-7">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="t-meta text-ash">{f.n}</span>
                        <span
                          className={cn(
                            "t-label rounded-[5px] px-2 py-1",
                            f.priority === "HIGH"
                              ? "bg-orange text-white"
                              : "bg-ink/10 text-graphite",
                          )}
                        >
                          {f.priority}
                        </span>
                        <Evidence level={f.evidence} />
                      </div>

                      <p className="display mt-3 text-[clamp(1.05rem,1.6vw,1.4rem)] text-ink">
                        {f.title}
                      </p>
                      <p className="t-meta mt-3 text-ash">{f.where}</p>
                    </div>

                    <div className="md:col-span-5">
                      <p className="text-[13px] leading-[1.55] text-graphite">
                        {f.body}
                      </p>
                      <p className="mt-4 flex gap-3 text-[13px] leading-[1.5] text-ink">
                        <span className="t-label mt-[3px] shrink-0 text-ash">
                          Fix
                        </span>
                        {f.fix}
                      </p>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </div>

            {/* The report is the product, so the section that shows it asks
                for the click. Previously only four of eighteen sections did. */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/8 p-5 md:p-7">
              <p className="text-[13.5px] leading-[1.5] text-graphite">
                This is a real report, on a real page.{" "}
                <span className="text-ink">Yours takes about a minute.</span>
              </p>
              <Button href="/analyze" variant="ink" size="md">
                Analyze my website
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
