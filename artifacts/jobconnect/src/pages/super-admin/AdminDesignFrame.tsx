import type { ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, ArrowUpRight, PencilRuler } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";

type Props = {
  moduleId: "admissions" | "career" | "explore";
  title: string;
  description: string;
  legacyPage: ReactNode;
  children: ReactNode;
};

export default function AdminDesignFrame({ moduleId, title, description, legacyPage, children }: Props) {
  const [location] = useLocation();
  const search = useSearch();
  const path = location.split("?")[0];
  const live = new URLSearchParams(search).get("mode") === "real";
  if (live) return <>
    {legacyPage}
    <Link href={path} data-testid={`button-return-design-${moduleId}`} className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-xl hover:bg-slate-700">
      <ArrowLeft className="h-4 w-4" />Trở về bản thiết kế
    </Link>
  </>;
  return <SuperAdminLayout designPreview>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3" data-testid={`design-mode-${moduleId}`}>
      <p className="inline-flex items-center gap-2 text-xs leading-5 text-indigo-950"><PencilRuler className="h-4 w-4 shrink-0" /><span><strong>Bản thiết kế</strong> · Bạn có thể thử mọi thao tác. Chỉ lưu trên trình duyệt, không thay đổi dữ liệu thật.</span></p>
      <Link href={`${path}?mode=real`} data-testid={`button-real-data-${moduleId}`} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-indigo-800 hover:underline">Quản lý dữ liệu thật<ArrowUpRight className="h-3.5 w-3.5" /></Link>
    </div>
    <header className="mb-7">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#005aff]">Super Admin · Quản lý và giám sát</p>
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl" data-testid={`title-design-${moduleId}`}>{title}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">{description}</p>
    </header>
    {children}
  </SuperAdminLayout>;
}