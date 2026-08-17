import Link from "next/link";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Logo } from "@/components/ui/marks";
import { Reveal } from "@/components/ui/reveal";
import { footerColumns } from "@/lib/data";

export function Footer() {
  /* Full bleed to the bottom of the window: the gutter the layout adds would
     otherwise leave a pale band under the darkest part of the page. */
  return (
    <footer className="dark-zone relative isolate -mx-[var(--edge)] -mb-[var(--edge)] bg-void text-white">
      <ShaderBackdrop />

      <div className="shell relative pt-16 pb-8 md:pt-24">
        <div className="grid grid-cols-2 gap-y-10 lg:grid-cols-12 lg:gap-x-8">
          <div className="col-span-2 lg:col-span-4">
            <Link href="/" className="flex items-center gap-2.5">
              <Logo className="size-6 text-white" />
              <span className="display text-[17px]">PageWisr</span>
            </Link>
            <p className="t-label mt-5 text-white/40">
              Understand. Improve. Compare.
            </p>
            <p className="measure-sm mt-5 text-[13px] leading-[1.55] text-white/40">
              Honest, evidence-based website evaluation. No hype, clear answers,
              better websites.
            </p>
          </div>

          {footerColumns.map((col) => (
            <nav key={col.title} className="lg:col-span-2">
              <h3 className="t-label text-white/35">{col.title}</h3>
              <ul className="mt-5 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="link-underline text-[13px] text-white/65 transition-colors hover:text-white"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 md:flex-row md:items-center md:justify-between">
          <p className="t-meta text-white/35">
            © {new Date().getFullYear()} PageWisr. All rights reserved.
          </p>
          <p className="t-meta text-white/35">
            Built for people who want the truth about their homepage.
          </p>
        </div>
      </div>

      {/* oversized wordmark, deliberately bleeding past the container */}
      <Reveal y={40} amount={0.1}>
        <div className="relative w-full overflow-hidden">
          <span
            aria-hidden="true"
            className="display block translate-y-[0.14em] pl-[calc(var(--pad)-0.05em)] text-[15vw] leading-[0.8] whitespace-nowrap text-white/[0.07]"
          >
            PAGEWISR
          </span>
        </div>
      </Reveal>
    </footer>
  );
}
