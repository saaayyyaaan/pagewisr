"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { Menu, X } from "lucide-react";
import { LogoPlate } from "@/components/ui/marks";
import { useAuthDialog } from "@/components/auth/auth-dialog";
import { useWaitlist } from "@/components/waitlist/waitlist";
import { navLinksFor } from "@/lib/data";
import { cn } from "@/lib/utils";

/**
 * Floating dark pill, centred at the top, visible on every surface.
 *
 * `signedIn` is read on the server and handed in — see `SiteNav` — because the
 * links are not the same for everyone. Somebody without an account has no
 * dashboard to open, and a nav item that only ever lands on a sign-in page is
 * a dead end with a name on it.
 */
export function Nav({
  account,
  signedIn = false,
  waitlist = false,
}: {
  account?: React.ReactNode;
  signedIn?: boolean;
  /** Handed down from the server half rather than read here, so the bar and
      the page it sits on can never disagree about whether the door is shut. */
  waitlist?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [lifted, setLifted] = useState(false);
  const { scrollY } = useScroll();
  const auth = useAuthDialog();
  const wait = useWaitlist();
  const links = navLinksFor(signedIn, waitlist);

  useMotionValueEvent(scrollY, "change", (v) => setLifted(v > 40));

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="pad-x fixed inset-x-0 top-3 z-50 md:top-5"
      >
        <div
          className={cn(
            /* The pill grows when an account control is present. At 540px the
               logo, five links and an avatar collided and wrapped onto a
               second line. */
            "mx-auto flex h-[50px] w-full items-center justify-between gap-4 rounded-[11px] bg-void pr-2.5 pl-2.5 transition-[box-shadow,max-width] duration-[400ms] md:h-[54px] md:pr-3 md:pl-3",
            account ? "max-w-[620px]" : "max-w-[540px]",
            "hair-light",
            lifted
              ? "shadow-[0_14px_44px_-14px_rgba(0,0,0,0.75)]"
              : "shadow-[0_6px_24px_-16px_rgba(0,0,0,0.7)]",
          )}
        >
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 transition-opacity hover:opacity-80"
          >
            <LogoPlate />
            <span className="text-[12px] font-medium tracking-[-0.02em] whitespace-nowrap text-white">
              PageWisr
            </span>
          </Link>

          <ul className="hidden shrink-0 items-center gap-[18px] lg:flex">
            {links.map((l) => (
              <li key={l.label}>
                <Link
                  href={l.href}
                  className="link-underline text-[11.5px] tracking-[-0.01em] whitespace-nowrap text-white/65 transition-colors hover:text-white"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-2">
            {/* Rendered on the server and handed in, so the nav stays a client
                component without shipping any auth state to the browser. */}
            {account ??
              (waitlist ? (
                <button
                  type="button"
                  onClick={() => wait.open("nav")}
                  className="hidden h-[32px] items-center rounded-[7px] bg-white px-3.5 text-[11.5px] font-medium tracking-[-0.01em] text-ink transition-colors duration-300 hover:bg-paper sm:inline-flex"
                >
                  Join waitlist
                </button>
              ) : (
                <Link
                  href="/analyze"
                  className="hidden h-[32px] items-center rounded-[7px] bg-white px-3.5 text-[11.5px] font-medium tracking-[-0.01em] text-ink transition-colors duration-300 hover:bg-paper sm:inline-flex"
                >
                  Get Started
                </Link>
              ))}

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={open}
              className="grid size-[32px] place-items-center rounded-[7px] border border-white/15 text-white lg:hidden"
            >
              {open ? (
                <X className="size-3.5" strokeWidth={1.7} />
              ) : (
                <Menu className="size-3.5" strokeWidth={1.7} />
              )}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 bg-void/96 backdrop-blur-sm lg:hidden"
          >
            <motion.ul
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
              }}
              className="pad-x flex h-full flex-col justify-center gap-1"
            >
              {links.map((l) => (
                <motion.li
                  key={l.label}
                  variants={{
                    hidden: { opacity: 0, y: 18 },
                    show: { opacity: 1, y: 0 },
                  }}
                >
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="display block py-1 text-[10vw] text-white"
                  >
                    {l.label}
                  </Link>
                </motion.li>
              ))}
              {/* The white pill's account button is desktop-only, so this is
                  the only way in on a phone. A scan needs an account, so the
                  signed-out version says so rather than sending someone to a
                  form that will turn them away. */}
              <motion.li
                variants={{
                  hidden: { opacity: 0, y: 18 },
                  show: { opacity: 1, y: 0 },
                }}
                className="mt-8 flex flex-wrap items-center gap-2.5"
              >
                {waitlist ? (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      wait.open("nav-mobile");
                    }}
                    className="inline-flex h-10 items-center rounded-[8px] bg-orange px-5 text-[13px] font-medium text-white"
                  >
                    Join the waitlist
                  </button>
                ) : signedIn ? (
                  <Link
                    href="/analyze"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 items-center rounded-[8px] bg-orange px-5 text-[13px] font-medium text-white"
                  >
                    Analyze My Website
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        /* No `next`: signing in from the nav lands on the
                           dashboard, like every other plain sign-in. */
                        auth.open();
                      }}
                      className="inline-flex h-10 items-center rounded-[8px] bg-orange px-5 text-[13px] font-medium text-white"
                    >
                      Sign in
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        auth.open({ intent: "signup" });
                      }}
                      className="inline-flex h-10 items-center rounded-[8px] border border-white/20 px-5 text-[13px] font-medium text-white"
                    >
                      Create an account
                    </button>
                  </>
                )}
              </motion.li>
            </motion.ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
