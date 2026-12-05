import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowRight, BookOpen, ExternalLink, FileText, Search, Sparkles } from "lucide-react";
import { usePublishedDesignContent, safeContentUrl, type DesignContentKind, type DesignContentRecord } from "@/lib/design-content";
import { contentOrigin, publicationLabel, publicContentQueryState, withPublicationFields } from "@/lib/content-publication";

export const discoveryNav = [
  { href: "/dinh-huong/ban-than", label: "Hiểu mình" },
  { href: "/dinh-huong/nganh-nghe", label: "Khám phá ngành nghề" },
  { href: "/dinh-huong/chon-nganh", label: "Chọn ngành học" },
  { href: "/dinh-huong/lo-trinh", label: "Lộ trình" },
  { href: "/dinh-huong/co-hoi", label: "Cơ hội việc làm" },
  { href: "/dinh-huong/thu-vien", label: "Thư viện hướng nghiệp" },
];

export function isApprovedPublishedRecord(record: DesignContentRecord) {
  return record.origin === "shared" && record.status === "published" && record.reviewStatus === "approved";
}

export function DiscoveryFrame({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return <main className="min-h-[70vh] bg-[#f7f8fa] text-[#172235]">
    <section className="relative overflow-hidden border-b border-[#e4e8ee] bg-white">
      <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full bg-[#fff0e2]" />
      <div className="pointer-events-none absolute right-36 top-14 h-28 w-28 rounded-full border-[18px] border-[#f9e2e4]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-9 pt-9 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap gap-2">
          {discoveryNav.map(item => <Link key={item.href} href={item.href} data-testid={`link-discovery-${item.href.split("/").pop()}`} aria-current={item.href === window.location.pathname ? "page" : undefined} className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${item.href === window.location.pathname ? "bg-[#172235] text-white" : "border border-[#e0e5eb] bg-white text-[#5e6b7d] hover:border-[#ba1c36] hover:text-[#ba1c36]"}`}>{item.label}</Link>)}
        </div>
        <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#ba1c36]"><Sparkles className="h-4 w-4" />{eyebrow}</p>
        <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#667386] sm:text-base">{intro}</p>
      </div>
    </section>
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
  </main>;
}

export function PublishedPreviews({ kinds, title = "Góc hướng dẫn", filter }: { kinds: DesignContentKind | DesignContentKind[]; title?: string; filter?: (record: DesignContentRecord) => boolean }) {
  const query = usePublishedDesignContent(kinds);
  const { records } = query;
  const queryState = publicContentQueryState(query);
  const visible = useMemo(() => {
    const publicRecords = records.filter(isApprovedPublishedRecord).map(withPublicationFields);
    return filter ? publicRecords.filter(filter) : publicRecords;
  }, [records, filter]);
  const [openId, setOpenId] = useState<string | null>(null);
  if (queryState.error && visible.length === 0) return <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" data-testid="status-preview-error">{queryState.error}{queryState.retry && <button type="button" onClick={queryState.retry} className="ml-2 font-bold underline">Thử tải lại</button>}</div>;
  return <section className="mt-10" aria-label={title}>
    <div className="mb-4 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#ba1c36]">Tham khảo</p><h2 className="mt-1 text-xl font-bold">{title}</h2></div><span className="text-xs text-[#8290a1]">{visible.length} nội dung</span></div>
    {queryState.error && <div role="alert" className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" data-testid="status-preview-error">{queryState.error}{queryState.retry && <button type="button" onClick={queryState.retry} className="ml-2 font-bold underline">Thử tải lại</button>}</div>}
    {queryState.loading && <div className="mb-4 space-y-2" role="status" aria-label="Đang tải nội dung đã duyệt">{[1, 2].map(i => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white" />)}</div>}
    {!queryState.loading && visible.length === 0 && !queryState.error && <div className="rounded-2xl border border-dashed border-[#d5dce5] bg-white p-5 text-sm text-[#718096]" data-testid="empty-preview">Chưa có nội dung tham khảo được xuất bản từ máy chủ hoặc bản xem trước cục bộ trong mục này.</div>}
    {!queryState.loading && visible.length > 0 && <div className="grid gap-3 md:grid-cols-2">{visible.map(record => <article key={record.id} className="rounded-2xl border border-[#e1e6ed] bg-white p-5 shadow-[0_8px_24px_-20px_rgba(23,34,53,.4)]" data-testid={`card-preview-${record.id}`}>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#a85718]"><span className="rounded-full bg-[#fff3e8] px-2.5 py-1">{publicationLabel(record, "editorial")}</span>{record.year && <span>{record.year}</span>}</div>
        <h3 className="font-bold">{record.title}</h3>{record.summary && <p className="mt-1 text-sm leading-6 text-[#687589]">{record.summary}</p>}
        {record.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{record.tags.map(tag => <span key={tag} className="rounded-full bg-[#f2f4f7] px-2.5 py-1 text-[11px] text-[#617084]">{tag}</span>)}</div>}
        {openId === record.id && <div className="mt-4 border-t border-[#edf0f4] pt-4"><p className="mb-3 rounded-lg bg-[#f7f8fa] p-3 text-xs leading-5 text-[#596477]">{contentOrigin(record) === "shared" ? "Tài liệu biên tập đã được duyệt để tham khảo; không phải thông tin chính thức do trường hoặc cơ quan nhà nước ban hành." : "Bản xem trước cục bộ trong môi trường phát triển; chưa được xác minh."}</p><p className="whitespace-pre-wrap text-sm leading-6 text-[#39485c]">{record.body || "Chưa có nội dung chi tiết."}</p>{record.sourceUrl && safeContentUrl(record.sourceUrl) && <a href={safeContentUrl(record.sourceUrl)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#ba1c36]">Mở nguồn tham khảo <ExternalLink className="h-3.5 w-3.5" /></a>}</div>}
        <button type="button" data-testid={`button-preview-details-${record.id}`} onClick={() => setOpenId(openId === record.id ? null : record.id)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#172235] hover:text-[#ba1c36]">{openId === record.id ? "Thu gọn" : "Đọc nội dung"} <ArrowRight className="h-4 w-4" /></button>
       </article>)}</div>}
  </section>;
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: React.ReactNode }) {
  return <div className="rounded-3xl border border-dashed border-[#d5dce5] bg-white px-6 py-12 text-center" data-testid="empty-state"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff0e2] text-[#b45c18]"><BookOpen className="h-6 w-6" /></div><h3 className="font-bold">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#718096]">{message}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="flex w-full items-center gap-3 rounded-xl border border-[#dfe5ec] bg-white px-4 py-3 focus-within:border-[#ba1c36] focus-within:ring-2 focus-within:ring-[#ba1c36]/10"><Search className="h-4 w-4 shrink-0 text-[#8a96a6]" /><input data-testid="input-search-discovery" value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#9aa5b3]" /></label>;
}

export function SourceHint() {
  return <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-[#8390a0]"><FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />Danh mục phản ánh dữ liệu thực tế hiện có, không xác nhận tuyển sinh trong một năm cụ thể. Nội dung máy chủ đã được duyệt được phân biệt với bản xem trước cục bộ (chỉ có ở môi trường phát triển và chưa xác minh); tài liệu biên tập vẫn không thay thế thông tin chính thức từ đơn vị liên quan.</p>;
}