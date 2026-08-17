import Link from "next/link";
import { ShaderBackdrop } from "@/components/ui/shader-backdrop";
import { Logo } from "@/components/ui/marks";
import { Reveal } from "@/components/ui/reveal";
import { footerColumnsFor, site, tagline, taglineSub } from "@/lib/data";
import { waitlistActive } from "@/lib/waitlist/gate";

export async function Footer() {
  /* Behind the waitlist the Product column keeps the pitch — how it works, the
     ranking, the price — and drops the two links that lead somewhere the
     visitor is not allowed to be. */
  const columns = footerColumnsFor(await waitlistActive());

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

            {/* The same line the hero opens with. */}
            <p className="display mt-5 max-w-[16rem] text-[19px] text-white/85">
              {tagline}
            </p>
            <p className="measure-sm mt-4 text-[13px] leading-[1.55] text-white/40">
              {taglineSub}
            </p>
          </div>

          {columns.map((col) => (
            <nav key={col.title} className="lg:col-span-2">
              <h3 className="t-label text-white/35">{col.title}</h3>
              <ul className="mt-5 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {/* Anything that leaves the site is a plain anchor: a mailto
                        or an x.com URL is not a route, and opening it in the
                        same tab loses the page somebody was reading. */}
                    {l.external ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link-underline text-[13px] text-white/65 transition-colors hover:text-white"
                      >
                        {l.label}
                      </a>
                    ) : (
                      <Link
                        href={l.href}
                        className="link-underline text-[13px] text-white/65 transition-colors hover:text-white"
                      >
                        {l.label}
                      </Link>
                    )}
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
          <p className="t-meta flex flex-wrap items-center gap-x-4 gap-y-2 text-white/35">
            <span>
              Built by{" "}
              <Link
                href="/about"
                className="link-underline text-white/60 transition-colors hover:text-white"
              >
                {site.founder.name}
              </Link>
            </span>
            <a
              href={`mailto:${site.email}`}
              className="link-underline text-white/60 transition-colors hover:text-white"
            >
              {site.email}
            </a>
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
