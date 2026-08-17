"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { Label } from "@/components/ui/marks";
import { Reveal, RevealLines, riseIn } from "@/components/ui/reveal";
import { faqs } from "@/lib/data";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-offwhite py-20 md:py-28">
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <Reveal>
              <Label className="mb-8">FAQ</Label>
            </Reveal>
            <h2 className="display t-medium">
              <RevealLines
                lines={[
                  <span key="1">Everything you</span>,
                  <span key="2" className="text-ash">
                    need to know.
                  </span>,
                ]}
              />
            </h2>
          </div>
        </div>

        <div className="lg:col-span-7 lg:col-start-6">
          <ul className="rule-t">
            {faqs.map((f, i) => {
              const isOpen = open === i;
              return (
                /* The row animates, not a wrapper around it — a div between the
                   ul and its li would be invalid markup. Delay is clamped so a
                   long list does not trail off. */
                <motion.li
                  key={f.q}
                  {...riseIn(Math.min(i, 5) * 0.06, 14)}
                  className="group border-b border-ink/8"
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex min-h-[58px] w-full items-center justify-between gap-6 py-4 text-left"
                  >
                    <span
                      className={`text-[clamp(0.875rem,1.1vw,1.05rem)] leading-[1.35] tracking-[-0.025em] text-ink transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "" : "group-hover:translate-x-1"
                      }`}
                    >
                      {f.q}
                    </span>
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-[7px] border transition-colors duration-300 ${
                        isOpen
                          ? "border-ink/25 bg-ink/[0.04]"
                          : "border-ink/12 group-hover:border-ink/30"
                      }`}
                    >
                      <Plus
                        className={`size-3.5 text-ink transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? "rotate-45" : ""
                        }`}
                        strokeWidth={1.7}
                      />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: 0.4,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <motion.p
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.35,
                            delay: 0.08,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="max-w-[62ch] pb-5 text-[13px] leading-[1.6] text-graphite"
                        >
                          {f.a}
                        </motion.p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
