import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, BadgeAlert } from "lucide-react";
import type { DemoUniversity } from "@/data/admissions-demo";

export function DemoNotice() {
  return (
    <aside className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-[#ecd5a8] bg-[#fff8e9] px-3 py-2 text-xs text-[#765f35]" role="note" data-testid="notice-demo-data">
      <DemoTag /><span>Nội dung giả lập, chưa xác minh; không dùng để quyết định tuyển sinh.</span>
    </aside>
  );
}

export function DemoTag() {
  return <span className="inline-flex items-center gap-1 rounded-full border border-[#f0d9ad] bg-[#fff8e9] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.08em] text-[#875b13]"><BadgeAlert className="h-3 w-3" /> Minh họa / chưa xác minh</span>;
}

export function DemoShell({ title, eyebrow, description, children }: { title: string; eyebrow: string; description: string; children: ReactNode }) {
  return (
    <div className="min-h-[70vh] bg-[#f7f8fa]">
      <div className="border-b border-[#e7e9ee] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#bd1e46]">{eyebrow} · Tuyển sinh 2026</p>
          <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div><h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-[-.045em] text-[#172235] sm:text-[2.5rem]">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#697488]">{description}</p></div>
            <DemoTag />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-7 sm:py-8"><DemoNotice />{children}</div>
    </div>
  );
}

export function SchoolLink({ school, children }: { school: DemoUniversity; children?: ReactNode }) {
  return <Link href={`/truong-hoc/${school.id}`} className="font-semibold text-[#b61e45] hover:text-[#861633] hover:underline" data-testid={`link-school-${school.id}`}>{children ?? school.name}</Link>;
}

export function ReturnLink({ href = "/truong-hoc", label = "Quay lại danh sách trường" }: { href?: string; label?: string }) {
  return <Link href={href} className="inline-flex items-center gap-2 text-sm font-semibold text-[#536076] hover:text-[#bd1e46]"><ArrowLeft className="h-4 w-4" />{label}</Link>;
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  return <div className="mt-6 flex items-center justify-between border-t border-[#e7e9ee] pt-4">
    <span className="text-xs text-[#778195]">Trang {page} / {pages}</span>
    <div className="flex gap-2">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-lg border border-[#dfe3e9] bg-white px-3 py-2 text-xs font-semibold text-[#39465c] disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-page-previous">Trước</button>
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-[#dfe3e9] bg-white px-3 py-2 text-xs font-semibold text-[#39465c] disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-page-next">Tiếp <ArrowRight className="h-3.5 w-3.5" /></button>
    </div>
  </div>;
}