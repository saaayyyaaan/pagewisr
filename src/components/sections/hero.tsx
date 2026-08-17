"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { RevealLines } from "@/components/ui/reveal";
import { HeroVisual } from "@/components/sections/hero-visual";
import { useWaitlist, WaitlistForm } from "@/components/waitlist/waitlist";

const EASE = [0.22, 1, 0.36, 1] as const;

const rise = (delay: number, duration = 0.8) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration, delay, ease: EASE },
});

/**
 * The mount choreography, tightened.
 *
 * Everything below starts at opacity 0 and waits for hydration plus its own
 * delay, which means the delay on the headline *is* the site's Largest
 * Contentful Paint. The chain used to run to 1.3s: the headline landed at
 * 0.55s, the field somebody came here to type in at 1.0s, and the product
 * shot at 1.3s — a second and a third of a black screen on a fast connection,
 * and longer on a slow one, before anything was readable.
 *
 * The order and the overlap are unchanged, so it still reads as one movement
 * rather than five things appearing at once. It is the same choreography
 * played at roughly double speed.
 */

/**
 * Centred, and deliberately short.
 *
 * A headline, one line, one field, and the one sentence that removes the
 * reason not to type: it is free and it takes no card. Everything else is
 * said properly further down the page. A hero has one job — make the next
 * click obvious.
 */
export function Hero() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  /* Held back, so the field asks for the one thing we can act on: an address
     to tell them at. The rest of the hero is untouched — someone deciding
     whether to wait for this still needs to see what it is. */
  const { active: waitlist } = useWaitlist();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = url.trim();
    setBusy(true);
    router.push(value ? `/analyze?url=${encodeURIComponent(value)}` : "/analyze");
  };

  return (
    <section
      id="top"
      className="dark-zone relative isolate -mx-[var(--edge)] overflow-hidden bg-black"
    >
      <ShaderBackdrop />

      <div className="shell relative flex flex-col items-center pt-32 text-center md:pt-40">
        {/* The one word people remember this by. It sits above the headline
            because it is also the warning: nobody should press analyze
            expecting to be told their site looks nice. */}
        <motion.p
          {...rise(0.06, 0.5)}
          className="hair-light inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3.5 py-1.5 text-[11.5px] tracking-[-0.01em] text-white/70 backdrop-blur-md"
        >
          <span aria-hidden className="size-1.5 rounded-full bg-orange" />
          {waitlist
            ? "Private beta · Invites going out now"
            : "Brutally honest feedback on your website"}
        </motion.p>

        {/* The headline, and the promise the whole site is built on. The
            second line drops to italic and to a deeper grey: the first line is
            the offer, the second is the cost of ignoring it, and setting them
            identically made a single flat statement out of two different
            sentences. The same words close the footer. */}
        <h1 className="display mt-6 text-[clamp(2.4rem,6vw,4.75rem)] text-white">
          <RevealLines
            animateOnMount
            delay={0.14}
            stagger={0.08}
            lines={[
              <span key="1">Know what your website</span>,
              <span key="2" className="text-white/75 italic">
                is costing you.
              </span>,
            ]}
          />
        </h1>

        {/* What it actually does, in the words a visitor would use.

            The old line described the machinery — a real browser, four scored
            categories, a minute. Nobody wants a browser. They want to know why
            people leave, so the sentence starts there and ends on the one
            thing they get: what to fix first. */}
        <motion.p
          {...rise(0.3, 0.6)}
          className="mt-6 max-w-[520px] text-[15.5px] leading-[1.55] text-white/55"
        >
          People land on your site, decide in seconds, and leave without telling
          you why. PageWisr reads it the way they do and tells you the truth —
          scored out of 100, blunt about what is wrong, and specific about what
          to fix first.
        </motion.p>

        {/* one field — an address to scan, or an address to write to */}
        {waitlist ? (
          <motion.div {...rise(0.4, 0.6)} className="mt-9 w-full max-w-[440px]">
            <WaitlistForm source="hero" cta="Get early access" />
          </motion.div>
        ) : (
          <motion.form
            {...rise(0.4, 0.6)}
            onSubmit={submit}
            className="relative mt-9 w-full max-w-[440px]"
          >
            {/* the ring only lights when the field is live */}
            <motion.span
              aria-hidden
              className="pointer-events-none absolute -inset-[3px] rounded-[15px] bg-white/20 blur-md"
              animate={{ opacity: focused ? 1 : 0 }}
              transition={{ duration: 0.35, ease: EASE }}
            />

            <div
              className={`relative flex items-center gap-2 rounded-[12px] border bg-white/[0.06] p-1.5 backdrop-blur-md transition-colors duration-300 ${
                focused ? "border-white/30" : "border-white/12"
              }`}
            >
              <label htmlFor="hero-url" className="sr-only">
                Your website address
              </label>
              <input
                id="hero-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="yourwebsite.com"
                inputMode="url"
                autoComplete="url"
                className="min-w-0 flex-1 bg-transparent px-3 text-[15px] tracking-[-0.02em] text-white outline-none placeholder:text-white/25"
              />
              <button
                type="submit"
                disabled={busy}
                className="group relative inline-flex h-10 shrink-0 items-center gap-2 overflow-hidden rounded-[9px] bg-orange px-4 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-warm disabled:opacity-80"
              >
                <span className="relative z-10 flex items-center gap-2">
                  {busy ? "Starting" : "Analyze free"}
                  {busy ? (
                    <motion.span
                      className="block size-3.5 rounded-full border-[1.6px] border-white/30 border-t-white"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                    />
                  ) : (
                    <ArrowUp
                      className="size-3.5 rotate-45 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={2.2}
                    />
                  )}
                </span>
                {/* a sheen that crosses on hover */}
                <span className="pointer-events-none absolute inset-0 translate-x-[-120%] bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.35),transparent)] transition-transform duration-700 group-hover:translate-x-[120%]" />
              </button>
            </div>
          </motion.form>
        )}

        {/* The only objections worth answering here — and only true ones.
            This used to say "No account needed", which it is not: reports are
            saved against a user, and sign-in is Google. */}
        <motion.p
          {...rise(0.5, 0.5)}
          className="mt-4 text-[12.5px] text-white/35"
        >
          {waitlist
            ? "No spam · One email when your invite is ready"
            : "Free to use · No credit card · Sign in with Google"}
        </motion.p>

        {/* the product, rising out of the light */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.62, ease: EASE }}
          className="relative mt-16 w-full max-w-[940px] md:mt-20"
        >
          <div className="relative">
            <HeroVisual />
          </div>
          {/* the floor, so the capture ends in the dark rather than on a cut
              edge — the shader's third colour is black, so this meets it */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -bottom-1 h-28 bg-[linear-gradient(180deg,transparent,#000000)]"
          />
        </motion.div>
      </div>
    </section>
  );
}
