import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { ChevronRight, Info } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero from "@/components/public/PageHero";
import ScrollRow from "@/components/public/ScrollRow";
import { TOOLS_MENU_ITEMS } from "@/data/tools";

export function usePageTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | Công cụ CareerConnect`;
    return () => { document.title = previous; };
  }, [title]);
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-xs text-white/60">
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRight className="h-3 w-3" />}
          {item.href ? <Link href={item.href} className="hover:text-white">{item.label}</Link> : <span className="text-white/90">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function ToolTabs() {
  const [location] = useLocation();
  const isActive = (href: string) => location === href || location.startsWith(`${href}/`) || (href.endsWith("trac-nghiem-tinh-cach") && location.startsWith("/cong-cu/trac-nghiem/"));
  return (
    <div className="border-b border-[#e7e9ee] bg-white">
      <ScrollRow nowrap className="mx-auto max-w-7xl gap-1 px-3 sm:px-8" data-testid="tool-tabs">
        <TabLink href="/cong-cu" active={location === "/cong-cu"}>Tất cả công cụ</TabLink>
        {TOOLS_MENU_ITEMS.map(item => { const href = item.href ?? item.children![0].href!; return <TabLink key={item.id} href={href} active={isActive(href)}>{item.label}</TabLink>; })}
      </ScrollRow>
    </div>
  );
}

function TabLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return <Link href={href} aria-current={active ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-3 py-3 text-[13px] font-semibold transition ${active ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#4a556b] hover:text-[#bd1e46]"}`}>{children}</Link>;
}

export function ToolPage({ title, description, crumbs, children, hero }: { title: string; description: string; crumbs: { label: string; href?: string }[]; children: ReactNode; hero?: ReactNode }) {
  usePageTitle(title);
  return (
    <PublicLayout>
      <PageHero
        containerClassName="mx-auto max-w-7xl px-5 sm:px-8"
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Công cụ", href: "/cong-cu" }, ...crumbs]}
        title={title}
        description={description}
      >
        {hero}
      </PageHero>
      <ToolTabs />
      <div className="cc-mesh">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10">{children}</div>
      </div>
    </PublicLayout>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[20px] border border-[rgba(15,35,80,.07)] p-5 ${/\bbg-/.test(className) ? "" : "bg-white"} shadow-[0_1px_2px_rgba(16,32,72,.04),0_12px_32px_-22px_rgba(16,32,72,.28)] ${className}`}>{children}</section>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className="flex gap-2 rounded-lg border border-[#f0d9b5] bg-[#fff8ec] px-3 py-2.5 text-xs leading-5 text-[#7a5a1e]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{children}</span></p>;
}

export function Article({ sections }: { sections: { heading: string; paragraphs: string[]; bullets?: string[] }[] }) {
  return (
    <div className="space-y-5">
      {sections.map(s => (
        <div key={s.heading}>
          <h2 className="text-base font-bold text-[#172235]">{s.heading}</h2>
          {s.paragraphs.map((p, i) => <p key={i} className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p}</p>)}
          {s.bullets && <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-6 text-[#4a556b]">{s.bullets.map(b => <li key={b}>{b}</li>)}</ul>}
        </div>
      ))}
    </div>
  );
}

export function Bar({ label, value, color = "#bd1e46", suffix = "%" }: { label: string; value: number; color?: string; suffix?: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs font-semibold text-[#29364e]"><span>{label}</span><span>{value}{suffix}</span></div>
      <div className="mt-1 h-2 rounded-full bg-[#eef0f4]"><div className="h-2 rounded-full" style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: color }} /></div>
    </div>
  );
}
