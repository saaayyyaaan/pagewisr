"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CreditCard, LayoutGrid, LogOut, ScanLine } from "lucide-react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The signed-in control: an avatar, and a menu behind it.
 *
 * The nav pill is a fixed-width piece of furniture. Putting a name and a
 * "Sign out" button in it directly made the whole bar wrap onto two lines,
 * so everything except the avatar lives in the menu.
 */
export function AccountMenu({
  name,
  email,
  image,
  signOutAction,
}: {
  name: string | null;
  email: string | null;
  image: string | null;
  /** A server action, handed in so no auth code ships to the browser. */
  signOutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  /* Close on an outside click or Escape, like every other menu. */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initial = (name ?? email ?? "?").slice(0, 1).toUpperCase();

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account"
        className={cn(
          "grid size-[32px] shrink-0 place-items-center overflow-hidden rounded-[8px] transition-all duration-300",
          open
            ? "ring-2 ring-white/60"
            : "ring-1 ring-white/20 hover:ring-white/50",
        )}
      >
        {image ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={image}
            alt=""
            width={32}
            height={32}
            decoding="async"
            className="size-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="grid size-full place-items-center bg-white/15 text-[11px] font-medium text-white">
            {initial}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="absolute right-0 z-50 mt-2.5 w-[236px] origin-top-right overflow-hidden rounded-[12px] border border-white/12 bg-[#0b0b0b] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]"
          >
            {/* who you are */}
            <div className="flex items-center gap-3 border-b border-white/10 p-3.5">
              {image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={image}
                  alt=""
                  width={36}
                  height={36}
                  decoding="async"
                  className="size-9 shrink-0 rounded-[8px] object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="grid size-9 shrink-0 place-items-center rounded-[8px] bg-white/15 text-[13px] font-medium text-white">
                  {initial}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-white">
                  {name ?? "Signed in"}
                </span>
                <span className="t-meta block truncate text-white/40">
                  {email}
                </span>
              </span>
            </div>

            <div className="p-1.5">
              <Item href="/dashboard" icon={<LayoutGrid className="size-3.5" strokeWidth={2} />}>
                Dashboard
              </Item>
              <Item href="/analyze" icon={<ScanLine className="size-3.5" strokeWidth={2} />}>
                New analysis
              </Item>
              <Item
                href="/dashboard/subscription"
                icon={<CreditCard className="size-3.5" strokeWidth={2} />}
              >
                Subscription
              </Item>
            </div>

            <form action={signOutAction} className="border-t border-white/10 p-1.5">
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-left text-[12.5px] text-white/60 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white"
              >
                <LogOut className="size-3.5" strokeWidth={2} />
                Sign out
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Item({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      className="flex items-center gap-2.5 rounded-[8px] px-3 py-2.5 text-[12.5px] text-white/70 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white"
    >
      {icon}
      {children}
    </Link>
  );
}
