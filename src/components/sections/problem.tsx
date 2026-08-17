"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Label } from "@/components/ui/marks";
import {
  Reveal,
  RevealLines,
  Stagger,
  StaggerItem,
  part,
} from "@/components/ui/reveal";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { analysisCategories } from "@/lib/data";

export function Problem() {
  return (
    <section id="analyze" className="bg-offwhite section-y">
      <div className="shell">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-2">
            <Reveal>
              <Label>The problem</Label>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <h2 className="display t-medium">
              <RevealLines
                lines={[
                  <span key="1" className="text-ash">
                    Your website might look good.
                  </span>,
                  <span key="2" className="text-ink">
                    That doesn&apos;t mean it works.
                  </span>,
                ]}
              />
            </h2>
          </div>

          <div className="flex items-end lg:col-span-3">
            <Reveal delay={0.15}>
              <p className="measure-sm text-[13.5px] leading-[1.55] text-graphite">
                Your friends will tell you it looks nice. PageWisr will tell you
                the message is vague, the button is asking too much and the
                proof is missing — because those are the things quietly costing
                you customers.
              </p>
            </Reveal>
          </div>
        </div>

        {/* 2 × 2 analysis grid */}
        <Stagger className="mt-14 grid gap-3 sm:grid-cols-2 md:mt-16">
          {analysisCategories.map((c) => (
            <StaggerItem key={c.title}>
              <SpotlightCard className="flex min-h-[190px] flex-col justify-between p-5 md:min-h-[220px] md:p-6">
                <motion.div
                  variants={part}
                  className="flex items-start justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    {/* A dot that fills on hover: the smallest possible signal
                        that the card is a live surface rather than a panel. */}
                    <span className="relative grid size-1.5 place-items-center">
                      <span className="absolute size-1.5 rounded-full bg-ink/20 transition-colors duration-300 group-hover:bg-orange" />
                      <span className="absolute size-1.5 scale-0 rounded-full bg-orange/30 transition-transform duration-500 group-hover:scale-[3.2]" />
                    </span>
                    <span className="t-label text-ink">{c.title}</span>
                  </span>

                  <span className="flex items-center gap-2">
                    <span className="t-meta text-ash">{c.n}</span>
                    <ArrowUpRight
                      className="size-3.5 -translate-x-1 text-ash opacity-0 transition-all duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:text-orange group-hover:opacity-100"
                      strokeWidth={2}
                    />
                  </span>
                </motion.div>

                <motion.p
                  variants={part}
                  className="display mt-8 text-[clamp(1.05rem,1.5vw,1.45rem)] text-ink"
                >
                  {c.question}
                </motion.p>

                <motion.div variants={part} className="mt-6">
                  {/* The rule draws itself across on hover, left to right, so
                      the chips underneath read as being revealed by it. */}
                  <span className="block h-px w-full origin-left scale-x-100 bg-ink/8">
                    <span className="block h-px w-full origin-left scale-x-0 bg-ink/25 transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
                  </span>

                  <ul className="mt-4 flex flex-wrap gap-x-2 gap-y-1.5">
                    {c.details.map((d, i) => (
                      <li
                        key={d}
                        className="t-meta rounded-[5px] border border-transparent px-1.5 py-0.5 text-ash transition-all duration-300 group-hover:border-ink/10 group-hover:bg-white group-hover:text-graphite"
                        style={{ transitionDelay: `${i * 45}ms` }}
                      >
                        {d}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
