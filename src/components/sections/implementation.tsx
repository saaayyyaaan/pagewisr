"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";
import { Label } from "@/components/ui/marks";
import { Reveal, RevealLines, riseIn } from "@/components/ui/reveal";
import { AGENTS } from "@/components/ui/tool-marks";
import { agentPrompt, implementationDo, implementationDont } from "@/lib/data";

export function Implementation() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(agentPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="implementation"
      className="dark-zone grain panel bg-void py-20 text-white md:py-28"
    >
      <div className="shell">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-3">
            <Reveal>
              <Label invert>Implementation</Label>
            </Reveal>
          </div>
          <div className="lg:col-span-5">
            <h2 className="display t-medium text-white">
              <RevealLines
                lines={[
                  <span key="1" className="text-white/40">
                    Don&apos;t stop at the diagnosis.
                  </span>,
                  <span key="2">Fix it.</span>,
                ]}
              />
            </h2>
          </div>
          <div className="flex items-end lg:col-span-4">
            <Reveal delay={0.15}>
              <p className="measure-sm text-[15px] leading-[1.55] text-white/55">
                Every major issue comes with a practical implementation guide
                explaining exactly what to do, what not to change, and what to
                check afterward.
              </p>
            </Reveal>
          </div>
        </div>

        {/* The implementation panel.
        
            The card itself rises as one object, and then its contents arrive in
            reading order behind it — header, instruction, the two lists, the
            footer. Revealing the whole thing as a single block, which is what
            this did before, wastes the one moment where the panel can explain
            its own structure. */}
        <Reveal y={40} className="mt-12 md:mt-16">
          <div className="overflow-hidden rounded-[14px] bg-offwhite text-ink">
            <motion.div
              {...riseIn(0.1, 12)}
              className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/8 p-5 md:p-7"
            >
              <div>
                <span className="t-label text-orange">Fix #01</span>
                <h3 className="display mt-3 text-[clamp(1.2rem,2.2vw,1.85rem)]">
                  Improve CTA clarity
                </h3>
              </div>
              <span className="t-label rounded-[6px] bg-ink px-2.5 py-1.5 text-white">
                High impact · ~5 min
              </span>
            </motion.div>

            <motion.div
              {...riseIn(0.18, 12)}
              className="border-b border-ink/8 p-5 md:p-7"
            >
              <h4 className="t-label text-ash">What to change</h4>
              <p className="mt-3 max-w-2xl text-[14.5px] leading-[1.5] tracking-[-0.015em]">
                Replace the generic CTA with an outcome-oriented action.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2">
              <div className="border-b border-ink/8 p-5 md:border-r md:border-b-0 md:p-7">
                <h4 className="t-label text-ash">Do</h4>
                <ol className="mt-5 space-y-3">
                  {implementationDo.map((d, i) => (
                    <motion.li
                      key={d}
                      {...riseIn(0.3 + Math.min(i, 4) * 0.07, 10)}
                      className="flex gap-4"
                    >
                      <span className="grid size-5 shrink-0 place-items-center rounded-[5px] bg-ink text-white">
                        <Check className="size-3" strokeWidth={2.4} />
                      </span>
                      <span className="text-[13px] leading-[1.5]">
                        <span className="t-meta mr-2 text-ash">0{i + 1}</span>
                        {d}
                      </span>
                    </motion.li>
                  ))}
                </ol>
              </div>

              <div className="p-5 md:p-7">
                <h4 className="t-label text-ash">Don&apos;t</h4>
                <ul className="mt-5 space-y-3">
                  {implementationDont.map((d, i) => (
                    <motion.li
                      key={d}
                      /* Offset behind the Do column, so the two lists read
                         left then right rather than filling in together. */
                      {...riseIn(0.38 + Math.min(i, 4) * 0.07, 10)}
                      className="flex gap-4"
                    >
                      <span className="grid size-5 shrink-0 place-items-center rounded-[5px] border border-ink/15 text-ash">
                        <X className="size-3" strokeWidth={2.4} />
                      </span>
                      <span className="text-[13px] leading-[1.5] text-graphite">
                        {d}
                      </span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </div>

            <motion.div
              {...riseIn(0.5, 12)}
              className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/8 p-5 md:p-7"
            >
              {/* The tools, as marks rather than a sentence. A visitor scanning
                  this panel is looking for their own editor in the list, and a
                  row of glyphs answers that faster than prose does. */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="t-label mr-1 text-ash">Paste into</span>
                {AGENTS.map(({ name, Mark }) => (
                  <span
                    key={name}
                    className="group inline-flex items-center gap-2 rounded-[8px] border border-ink/10 bg-white px-2.5 py-1.5 text-[12px] tracking-[-0.01em] text-graphite transition-all duration-300 hover:-translate-y-px hover:border-ink/25 hover:text-ink"
                  >
                    <Mark className="size-3.5 text-ash transition-colors duration-300 group-hover:text-orange" />
                    {name}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={copy}
                className="group inline-flex h-[38px] items-center gap-2 rounded-[7px] bg-ink px-4.5 text-[12.5px] font-medium tracking-[-0.01em] text-white transition-colors duration-300 hover:bg-void"
              >
                {copied ? "Prompt copied" : "Generate Implementation Prompt"}
                {copied ? (
                  <Check className="size-4" strokeWidth={2} />
                ) : (
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                    strokeWidth={1.7}
                  />
                )}
              </button>
            </motion.div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
