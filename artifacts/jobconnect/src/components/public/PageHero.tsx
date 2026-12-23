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
      <div aria-hidden className="cc-grain pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(52rem_26rem_at_95%_-25%,rgba(197,30,75,.55),transparent),radial-gradient(36rem_22rem_at_-10%_140%,rgba(255,106,94,.25),transparent),radial-gradient(20rem_12rem_at_70%_120%,rgba(255,200,61,.16),transparent)]" />
        <div className="absolute inset-0 opacity-[.08] [background-image:radial-gradient(white_1px,transparent_1.4px)] [background-size:24px_24px] [mask-image:linear-gradient(100deg,transparent_30%,black_80%)]" />
        <svg className="cc-float absolute -right-16 -top-24 h-80 w-80 text-white/10" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="96" stroke="currentColor" strokeWidth=".8" />
          <circle cx="100" cy="100" r="70" stroke="currentColor" strokeWidth=".8" strokeDasharray="2 6" />
          <circle cx="100" cy="100" r="44" stroke="currentColor" strokeWidth=".8" />
        </svg>
        <svg className="absolute right-[22%] top-8 hidden h-6 w-6 text-[#ff8aa2]/70 md:block" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c.6 6 5.4 11.4 12 12-6.6.6-11.4 6-12 12-.6-6-5.4-11.4-12-12C6.6 11.4 11.4 6 12 0Z" /></svg>
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#e0264f]/60 to-[#ffa93e]/60" />
      </div>
      <div className={`${containerClassName} ${compact ? "py-5 sm:py-8" : "py-6 sm:py-12"}`}>
        <div className={aside ? "grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end" : undefined}>
          <div className="min-w-0">
            {crumbs && crumbs.length > 0 && (
              <nav aria-label="Đường dẫn" className="mb-3 flex flex-wrap items-center gap-1 text-xs text-white/55">
                {crumbs.map((crumb, index) => (
                  <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1">
                    {index > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                    {crumb.href ? <Link href={crumb.href} className="py-1 hover:text-white">{crumb.label}</Link> : <span className="text-white/80">{crumb.label}</span>}
                  </span>
                ))}
              </nav>
            )}
            {eyebrow && <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.2em] text-[#ff8aa2]"><span aria-hidden className="h-px w-7 bg-current opacity-60" />{eyebrow}</p>}
            <h1 className={`${eyebrow ? "mt-2" : ""} max-w-3xl text-balance font-display text-[27px] font-extrabold leading-[1.15] tracking-[-.04em] sm:text-[42px]`}>{typeof title === "string" ? <HeroTitle text={title} /> : title}</h1>
            {description && <div className="mt-2.5 max-w-2xl text-sm leading-6 sm:mt-3 sm:text-[15px] sm:leading-7 text-[#c3cde0]">{description}</div>}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
        {children && <div className="mt-5 sm:mt-6">{children}</div>}
      </div>
    </section>
  );
}

/** Shared classes so search forms inside page heroes look the same everywhere. */
export const heroField = "h-12 w-full rounded-xl border-0 bg-white px-3 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-[#ff8aa2]";
export const heroButton = "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#bd1e46] px-6 text-sm font-bold text-white transition hover:bg-[#a91840] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** The last word or two of a page title gets the serif accent, so every page header has the same signature. */
function HeroTitle({ text }: { text: string }) {
  const marked = text.match(/^(.*)\*([^*]+)\*(.*)$/);
  if (marked) return <>{marked[1]}<span className="cc-accent text-[#ff8aa2]">{marked[2]}</span>{marked[3]}</>;
  const words = text.trim().split(/\s+/);
  if (words.length < 3) return <>{text}</>;
  const tail = 2; // Vietnamese words are mostly two syllables
  return <>{words.slice(0, -tail).join(" ")} <span className="cc-accent text-[#ff8aa2]">{words.slice(-tail).join(" ")}</span></>;
}
