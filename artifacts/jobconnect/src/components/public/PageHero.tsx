import type { ReactNode } from "react";
import { Link } from "wouter";
import { ChevronRight } from "lucide-react";

/**
 * One header style for every public page (jobs, companies, admissions, tools, blog…), matching the
 * homepage hero: dark navy, brand glow, breadcrumb, eyebrow, title, description and an optional
 * slot for a search form, tabs or actions. Pass `containerClassName` so the header lines up with
 * the page body below it.
 */
export type Crumb = { label: string; href?: string };

export default function PageHero({
  title, description, eyebrow, crumbs, children, aside, containerClassName = "mx-auto w-full max-w-6xl px-4 sm:px-6", compact, testId,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  crumbs?: Crumb[];
  children?: ReactNode;
  aside?: ReactNode;
  containerClassName?: string;
  compact?: boolean;
  testId?: string;
}) {
  return (
    <section className="relative isolate z-10 bg-[#0b1220] text-white" data-testid={testId ?? "page-hero"}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(48rem_22rem_at_92%_-20%,rgba(197,30,75,.38),transparent),radial-gradient(34rem_20rem_at_-8%_130%,rgba(99,102,241,.22),transparent)]" />
        <div className="absolute inset-0 opacity-[.06] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>
      <div className={`${containerClassName} ${compact ? "py-7 sm:py-8" : "py-9 sm:py-12"}`}>
        <div className={aside ? "grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end" : undefined}>
          <div className="min-w-0">
            {crumbs && crumbs.length > 0 && (
              <nav aria-label="Đường dẫn" className="mb-3 flex flex-wrap items-center gap-1 text-xs text-white/55">
                {crumbs.map((crumb, index) => (
                  <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1">
                    {index > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                    {crumb.href ? <Link href={crumb.href} className="hover:text-white">{crumb.label}</Link> : <span className="text-white/80">{crumb.label}</span>}
                  </span>
                ))}
              </nav>
            )}
            {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#ff8aa2]">{eyebrow}</p>}
            <h1 className={`${eyebrow ? "mt-2" : ""} max-w-3xl font-display text-[28px] font-extrabold leading-tight tracking-[-.035em] sm:text-[38px]`}>{title}</h1>
            {description && <div className="mt-2 max-w-2xl text-[15px] leading-7 text-[#b9c2d3]">{description}</div>}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

/** Shared classes so search forms inside page heroes look the same everywhere. */
export const heroField = "h-12 w-full rounded-xl border-0 bg-white px-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-[#ff8aa2]";
export const heroButton = "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#c51e4b] px-6 text-sm font-bold text-white transition hover:bg-[#a91840] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
