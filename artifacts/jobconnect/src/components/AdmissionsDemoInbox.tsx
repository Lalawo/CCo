import { useMemo, useState } from "react";
import { admissionsDemoUniversities } from "@/data/admissions-demo";
import {
  filterDemoInboxItems,
  mapDemoInboxItems,
  paginateDemoInboxItems,
} from "@/lib/admissions-demo-inbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, ChevronLeft, ChevronRight, FileText, Search, ShieldAlert } from "lucide-react";

const PAGE_SIZE = 10;
const displayDate = (date: string) => new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(`${date}T00:00:00Z`));

export default function AdmissionsDemoInbox() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const items = useMemo(() => mapDemoInboxItems(admissionsDemoUniversities), []);
  const filtered = useMemo(() => filterDemoInboxItems(items, search), [items, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = paginateDemoInboxItems(filtered, currentPage, PAGE_SIZE);
  const selected = items.find(({ id }) => id === selectedId);

  return <section aria-labelledby="admissions-demo-inbox-title" data-testid="admissions-demo-inbox"
    className="overflow-hidden rounded-2xl border border-amber-300 bg-[#fffdf8] shadow-[0_8px_28px_rgba(114,80,31,.07)]">
    <div className="border-b border-amber-200 bg-[linear-gradient(110deg,#fff5df,#fffaf0_58%,#f8f4ea)] px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900"><FileText className="h-5 w-5" /></span>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[.13em] text-amber-800">Hàng đợi minh họa · tách biệt dữ liệu máy chủ</p>
            <h2 id="admissions-demo-inbox-title" className="mt-1 text-lg font-extrabold tracking-tight text-[#382d1d] sm:text-xl">50 tin tuyển sinh chờ duyệt · minh họa</h2>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-[#715a38]">Bản dựng giao diện từ 50 bộ dữ liệu demo có sẵn; chỉ để xem cách hộp thư hoạt động.</p>
          </div>
        </div>
        <div className="shrink-0 rounded-lg border border-amber-300 bg-white/80 px-3 py-2 text-xs font-bold text-amber-950" data-testid="status-demo-inbox-count">
          {items.length} bản minh họa
        </div>
      </div>
      <p role="note" className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300/80 bg-white/75 px-3 py-2 text-xs font-semibold leading-5 text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        Tin giả định, không phải trường gửi thật; không thể duyệt/xuất bản thật.
      </p>
      <p className="mt-1.5 pl-6 text-[11px] leading-4 text-amber-900">Các trường và địa phương chỉ làm ngữ cảnh minh họa. Nguồn chưa xác minh; không thuộc quy trình kiểm duyệt thật.</p>
    </div>

    <div className="space-y-3 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-md">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            aria-label="Tìm trường, tỉnh thành hoặc tiêu đề trong tin minh họa"
            placeholder="Tìm trường, tỉnh thành, tiêu đề…"
            data-testid="input-search-demo-inbox"
            className="w-full rounded-xl border border-amber-200 bg-white py-2.5 pl-9 pr-3 text-sm text-[#382d1d] outline-none placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
        </label>
        <p className="text-xs font-medium text-slate-600" data-testid="text-demo-inbox-counts">
          Tổng <strong className="text-[#382d1d]">{items.length}</strong>
          <span className="mx-1.5 text-slate-300">/</span>
          Đã lọc <strong className="text-[#382d1d]">{filtered.length}</strong>
          <span className="mx-1.5 text-slate-300">/</span>
          Trang <strong className="text-[#382d1d]">{visible.length}</strong> mục
        </p>
      </div>

      {visible.length ? <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="hidden grid-cols-[minmax(190px,1.2fr)_minmax(240px,2fr)_115px_170px_90px] gap-3 bg-[#f5f4ef] px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-[.09em] text-slate-500 lg:grid">
          <span>Trường · tỉnh/thành</span><span>Tiêu đề</span><span>Ngày</span><span>Trạng thái</span><span className="text-right">Nguồn</span>
        </div>
        <ul className="divide-y divide-slate-100">
          {visible.map((item) => <li key={item.id} data-testid={`row-demo-inbox-${item.id}`}>
            <button type="button" onClick={() => setSelectedId(item.id)} data-testid={`button-open-demo-${item.id}`}
              aria-label={`Xem toàn bài minh họa: ${item.title}`}
              className="grid w-full gap-2 px-4 py-3 text-left transition-colors hover:bg-amber-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-600 lg:grid-cols-[minmax(190px,1.2fr)_minmax(240px,2fr)_115px_170px_90px] lg:items-center lg:gap-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-[#26364a]">{item.schoolName}</span>
                <span className="block text-xs text-slate-500">{item.province}</span>
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-5 text-[#26364a]">{item.title}</span>
                <span className="mt-0.5 block line-clamp-1 text-xs leading-4 text-slate-500">{item.summary}</span>
              </span>
              <span className="text-xs tabular-nums text-slate-600"><span className="lg:hidden">Ngày · </span>{displayDate(item.date)}</span>
              <span><span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">Chờ duyệt · Minh họa</span></span>
              <span className="text-left text-[11px] font-semibold text-slate-500 lg:text-right">Chưa xác minh</span>
            </button>
          </li>)}
        </ul>
      </div> : <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/40 px-5 py-9 text-center">
        <AlertTriangle className="mx-auto h-5 w-5 text-amber-800" />
        <p className="mt-2 text-sm font-bold text-[#382d1d]">Không có tin minh họa khớp</p>
        <p className="mt-1 text-xs text-slate-600">Thử tìm theo tên trường, tỉnh/thành hoặc tiêu đề khác.</p>
      </div>}

      <div className="flex flex-col gap-2 border-t border-amber-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-slate-500">Đang xem trang {currentPage} / {pageCount} · tối đa {PAGE_SIZE} tin mỗi trang</p>
        <nav aria-label="Phân trang tin minh họa" className="flex items-center gap-2">
          <button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}
            data-testid="button-demo-inbox-previous" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
            <ChevronLeft className="h-4 w-4" />Trước
          </button>
          <span aria-live="polite" className="min-w-16 text-center text-xs font-bold text-slate-600">{currentPage} / {pageCount}</span>
          <button type="button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}
            data-testid="button-demo-inbox-next" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
            Sau<ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </div>

    <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelectedId(null); }}>
      <DialogContent className="max-h-[88dvh] max-w-3xl overflow-y-auto border-amber-200 bg-[#fffdf8] p-0 text-[#26364a]">
        {selected && <>
          <div className="border-b border-amber-200 bg-amber-50/80 px-5 py-5 pr-12 sm:px-7">
            <p className="text-[11px] font-extrabold uppercase tracking-[.13em] text-amber-800">Bài viết đầy đủ · bản minh họa · chưa xác minh</p>
            <DialogHeader className="mt-2 space-y-2 text-left">
              <DialogTitle className="text-xl font-extrabold leading-tight text-[#26364a] sm:text-2xl">{selected.title}</DialogTitle>
              <DialogDescription className="text-sm leading-5 text-slate-600">{selected.schoolName} · {selected.province} · {displayDate(selected.date)}</DialogDescription>
            </DialogHeader>
            <p role="note" className="mt-3 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold leading-5 text-amber-950">Tin giả định, không phải trường gửi thật; không thể duyệt/xuất bản thật.</p>
          </div>
          <article className="space-y-4 px-5 py-5 sm:px-7" aria-label="Toàn văn bài tuyển sinh minh họa">
            <p className="rounded-lg bg-[#f5f4ef] p-3 text-sm font-medium leading-6 text-slate-700">{selected.summary}</p>
            {selected.paragraphs.map((paragraph, index) =>
              <p key={`${selected.id}-paragraph-${index}`} className="text-sm leading-7 text-slate-700">{paragraph}</p>,
            )}
          </article>
          <div className="border-t border-amber-100 px-5 py-4 text-xs font-semibold text-amber-900 sm:px-7">
            Nguồn: Chưa xác minh · Trạng thái chỉ mô phỏng: Chờ duyệt · Minh họa
          </div>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}