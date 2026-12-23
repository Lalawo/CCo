import type { ComponentType, ReactNode } from "react";
import PageHero, { type Crumb } from "./PageHero";

/**
 * Building blocks for every public detail screen (job, internship, school, company…), so they share
 * one reading order: dark header with identity, key facts and the main action → content sections on
 * the left → summary facts and related items in a sticky column on the right.
 */

type Icon = ComponentType<{ className?: string }>;

export const DETAIL_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export function DetailHero({ crumbs, logo, title, subtitle, chips = [], actions, meta }: {
  crumbs: Crumb[];
  logo?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  chips?: { icon: Icon; label: ReactNode; tone?: "brand" | "plain" }[];
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <PageHero compact containerClassName={DETAIL_CONTAINER} crumbs={crumbs} testId="detail-hero"
      title={<span className="flex items-center gap-3 sm:items-start sm:gap-4">{logo && <span className="shrink-0 rounded-2xl bg-white p-1">{logo}</span>}<span className="block min-w-0 text-[21px] sm:pt-1 leading-tight sm:text-[32px]">{title}</span></span>}
      description={subtitle ? <div className={logo ? "sm:pl-[72px]" : ""}>{subtitle}</div> : undefined}
    >
      {chips.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chips.map(({ icon: ChipIcon, label, tone }, index) => (
            <li key={index} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] sm:px-3 sm:py-1.5 sm:text-[13px] font-semibold ${tone === "brand" ? "bg-[#c51e4b] text-white" : "bg-white/10 text-white/90"}`}>
              <ChipIcon className="h-4 w-4" />{label}
            </li>
          ))}
        </ul>
      )}
      {(actions || meta) && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {actions}
          {meta && <span className="text-xs text-white/55 sm:ml-auto">{meta}</span>}
        </div>
      )}
    </PageHero>
  );
}

export function DetailLayout({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="bg-[#f6f7f9]">
      <div className={`${DETAIL_CONTAINER} grid gap-6 py-6 sm:py-8 ${aside ? "lg:grid-cols-[1fr_340px]" : ""}`}>
        <div className="min-w-0 space-y-4">{children}</div>
        {aside && <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">{aside}</aside>}
      </div>
    </div>
  );
}

export function DetailSection({ title, icon: SectionIcon, children, id, action }: { title: string; icon?: Icon; children: ReactNode; id?: string; action?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-[#e6e8ed] bg-white p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#141d2f]">
          {SectionIcon && <span className="h-5 w-1 rounded-full bg-[#c51e4b]" aria-hidden />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function DetailText({ text, empty = "Chưa cập nhật." }: { text?: string | null; empty?: string }) {
  if (!text?.trim()) return <p className="text-sm text-[#98a2b3]">{empty}</p>;
  return <div className="whitespace-pre-line text-[15px] leading-7 text-[#344054]">{text}</div>;
}

export function FactList({ items }: { items: { icon: Icon; label: string; value: ReactNode }[] }) {
  return (
    <dl className="space-y-3.5">
      {items.map(({ icon: FactIcon, label, value }) => (
        <div key={label} className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46]"><FactIcon className="h-4 w-4" /></span>
          <div className="min-w-0">
            <dt className="text-xs text-[#667085]">{label}</dt>
            <dd className="text-sm font-semibold text-[#1d2939]">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
      <h2 className="mb-4 font-display text-base font-bold text-[#141d2f]">{title}</h2>
      {children}
    </section>
  );
}

/** Bottom bar on phones so the main action is always one tap away. */
export function MobileActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-[#e6e8ed] bg-white/95 px-4 pb-[calc(.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_20px_-16px_rgba(20,31,52,.4)] backdrop-blur lg:hidden">
      {children}
    </div>
  );
}

export const heroPrimary = "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#c51e4b] px-6 text-sm font-bold text-white transition hover:bg-[#a91840] disabled:opacity-60";
export const heroSecondary = "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 px-4 text-sm font-semibold text-white transition hover:bg-white/10";
