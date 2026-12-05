import { useMemo, useState } from "react";
import { BookOpen, MapPin, MoveUpRight, Pencil, Plus, Route, Search, ShieldAlert, Sparkles } from "lucide-react";
import { Link } from "wouter";
import type { ExploreToolConfig, ExploreToolId, Guide, ScenarioEvent } from "./explore-workspace-state";
import { calculateScenario, paginate, previewToolDescription, previewToolHelpText, TOOL_META } from "./explore-workspace-state";

const names: Record<ExploreToolId, string> = { schools: "So sánh trường", majors: "So sánh ngành", programs: "So sánh chương trình", map: "Bản đồ trường" };
const paths: Record<ExploreToolId, string> = { schools: "/so-sanh/truong-hoc", majors: "/so-sanh/nganh", programs: "/so-sanh/chuong-trinh", map: "/ban-do" };
const cell = "border-b border-[#e6ede8] px-3 py-3.5 align-top text-xs leading-5 last:border-0";

export function ToolReadiness({ tool, onEdit, onToggle }: { tool: ExploreToolConfig; onEdit: () => void; onToggle: () => void }) {
  const meta = TOOL_META[tool.id];
  const complete = meta.coverage.filter((item) => item.state === "Có").length;
  return (
    <section className="ew-enter grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(270px,.75fr)]" data-testid={`section-tool-detail-${tool.id}`}>
      <div className="overflow-hidden rounded-[22px] border border-[#dce7e2] bg-[#fffefa] shadow-[0_12px_40px_-33px_rgba(22,55,49,.45)]">
        <div className="bg-[#eaf3ee] px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[.12em] text-[#59716a]">{meta.family}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${tool.available ? "bg-[#d6ebe0] text-[#25705e]" : "bg-[#f3e4d8] text-[#986446]"}`}>{tool.available ? "Hiện trong bản xem trước" : "Đang ẩn trong bản xem trước"}</span></div>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.035em] text-[#183335] sm:text-[30px]" data-testid={`text-tool-title-${tool.id}`}>{tool.title}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#5d716d]">{previewToolDescription(tool)}</p>
            </div>
            <button type="button" onClick={onEdit} className="inline-flex items-center gap-2 rounded-xl border border-[#cadbd2] bg-white px-3.5 py-2.5 text-xs font-bold text-[#385c55] transition hover:border-[#167e73] hover:text-[#167e73]" data-testid={`button-edit-tool-${tool.id}`}><Pencil className="h-3.5 w-3.5" />Chỉnh công cụ</button>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#d7e5dd] pt-4 text-xs text-[#5c746d]">
            <span className="inline-flex items-center gap-1.5"><Route className="h-3.5 w-3.5" />{meta.sourceLabel}</span>
            <span>{meta.coverage.length} điểm dữ liệu được rà soát</span>
            <span>{complete}/{meta.coverage.length} trường đủ theo trang hiện tại</span>
          </div>
        </div>
        <div className="px-5 py-5 sm:px-7">
          <div className="flex items-end justify-between gap-3">
            <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#78908a]">Độ phủ & khoảng trống</p><h3 className="mt-1 font-display text-lg font-bold text-[#183335]">Thông tin thực sự có trên trang</h3></div>
            <span className="hidden rounded-full bg-[#f0f4f1] px-3 py-1.5 text-[10px] font-bold text-[#668078] sm:inline">Dựa trên triển khai công khai</span>
          </div>
          <div className="mt-4 overflow-hidden rounded-xl border border-[#e1eae4]">
            <table className="w-full text-left" data-testid={`table-coverage-${tool.id}`}>
              <thead className="bg-[#f5f8f4]"><tr><th className="px-3 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-[#71857e]">Trường dữ liệu</th><th className="w-24 px-3 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-[#71857e]">Độ phủ</th><th className="hidden px-3 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-[#71857e] sm:table-cell">Ghi chú</th></tr></thead>
              <tbody>{meta.coverage.map((item) => <tr key={item.label} className="last:[&>td]:border-0"><td className={`${cell} font-semibold text-[#38504c]`}>{item.label}<span className="mt-0.5 block text-[10px] font-normal leading-4 text-[#75837f] sm:hidden">{item.note}</span></td><td className={cell}><span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-extrabold ${item.state === "Có" ? "bg-[#e4f2e9] text-[#26705c]" : item.state === "Một phần" ? "bg-[#f8efdc] text-[#96713b]" : "bg-[#f2e8e3] text-[#9b5e4c]"}`}>{item.state}</span></td><td className={`${cell} hidden text-[#75837f] sm:table-cell`}>{item.note}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </div>
      <aside className="space-y-4">
        <section className="rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-5 sm:p-6">
          <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#78908a]">Thông tin vận hành</p>
          <dl className="mt-4 divide-y divide-[#e8eee9]">
            <div className="flex justify-between gap-4 py-3"><dt className="text-xs text-[#71817d]">Vị trí bản xem trước</dt><dd className="text-xs font-bold text-[#304e49]">#{tool.order} / 4</dd></div>
            <div className="flex justify-between gap-4 py-3"><dt className="text-xs text-[#71817d]">Giới hạn so sánh</dt><dd className="text-xs font-bold text-[#304e49]">{tool.compareLimit} mục</dd></div>
            <div className="flex justify-between gap-4 py-3"><dt className="text-xs text-[#71817d]">Nguồn mặc định</dt><dd className="max-w-[58%] text-right text-xs font-bold text-[#304e49]">{tool.source === "catalog" ? "Danh mục hiện có" : "Danh mục và hướng dẫn"}</dd></div>
          </dl>
          <p className="mt-2 rounded-xl bg-[#f4f7f3] p-3 text-xs leading-5 text-[#627570]">{previewToolHelpText(tool)}</p>
          <Link href={paths[tool.id]} target="_blank" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#183f3b] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#116c63]" data-testid={`link-open-tool-${tool.id}`}>Mở trang công khai <MoveUpRight className="h-3.5 w-3.5" /></Link>
          <button type="button" onClick={onToggle} className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-xs font-bold transition ${tool.available ? "border-[#efd9cd] text-[#945946] hover:bg-[#fff4ef]" : "border-[#cde2d7] text-[#26705c] hover:bg-[#edf7f0]"}`} data-testid={`button-toggle-tool-${tool.id}`}>{tool.available ? "Ẩn trong bản xem trước" : "Hiện trong bản xem trước"}</button>
        </section>
        <section className="rounded-[22px] border border-[#eadfce] bg-[#fbf5e9] p-5 sm:p-6">
          <div className="flex gap-3"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#a4763d]" /><div><p className="text-xs font-extrabold text-[#705632]">Không thay đổi trang thật</p><p className="mt-1.5 text-xs leading-5 text-[#7f6d52]">Trạng thái ở đây chỉ áp dụng trong bản thiết kế trên trình duyệt. Trang liên kết mở đúng đường dẫn công khai hiện có, cấu hình phía máy chủ không bị tác động.</p></div></div>
        </section>
      </aside>
    </section>
  );
}

export function GuideLibrary({ guides, filter, onFilter, onEdit, onAdd }: {
  guides: Guide[]; filter: ExploreToolId | "all"; onFilter: (value: ExploreToolId | "all") => void; onEdit: (guide: Guide) => void; onAdd: () => void;
}) {
  const shown = guides.filter((guide) => filter === "all" || guide.tool === filter);
  return (
    <section className="ew-enter rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 shadow-[0_12px_40px_-33px_rgba(22,55,49,.45)] sm:p-6" data-testid="section-guide-library">
      <header className="flex flex-col gap-4 border-b border-[#e7eee9] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#78908a]">Biên tập độc lập</p><h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#183335]">Hướng dẫn người học</h2><p className="mt-1 max-w-xl text-xs leading-5 text-[#71817d]">Bản tham khảo nguyên bản hoặc nội dung bạn sửa trong bản thiết kế. Không phải thông báo chính thức.</p></div>
        <button type="button" onClick={onAdd} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#167e73] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#116c63]" data-testid="button-add-guide"><Plus className="h-4 w-4" />Thêm hướng dẫn</button>
      </header>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Lọc hướng dẫn">
        {([["all", "Tất cả"], ...Object.entries(names)] as [ExploreToolId | "all", string][]).map(([id, label]) => <button key={id} type="button" onClick={() => onFilter(id)} className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${filter === id ? "border-[#183f3b] bg-[#183f3b] text-white" : "border-[#e0e9e3] bg-white text-[#60756f] hover:border-[#9dbbb0]"}`} data-testid={`filter-guide-${id}`}>{label}</button>)}
      </div>
      {!shown.length ? <div className="mt-5 rounded-2xl border border-dashed border-[#d7e5dc] px-5 py-12 text-center"><BookOpen className="mx-auto h-7 w-7 text-[#88a197]" /><p className="mt-3 text-sm font-bold text-[#38534e]">Chưa có hướng dẫn phù hợp</p><p className="mt-1 text-xs text-[#788984]">Thử bộ lọc khác hoặc viết hướng dẫn mới.</p></div>
        : <div className="mt-5 grid gap-3 md:grid-cols-2">{shown.map((guide) => <button key={guide.id} type="button" onClick={() => onEdit(guide)} className="group rounded-2xl border border-[#e2ebe5] bg-[#fffefa] p-4 text-left transition hover:-translate-y-0.5 hover:border-[#8cb9aa] hover:shadow-[0_12px_25px_-22px_rgba(22,55,49,.5)]" data-testid={`card-guide-${guide.id}`}>
          <div className="flex items-start justify-between gap-3"><span className="rounded-full bg-[#edf4ef] px-2.5 py-1 text-[10px] font-extrabold text-[#467469]">{names[guide.tool]}</span><Pencil className="h-3.5 w-3.5 text-[#9baba4] group-hover:text-[#167e73]" /></div>
          <h3 className="mt-3 font-display text-base font-bold leading-5 text-[#25413c]">{guide.title}</h3><p className="mt-1.5 text-xs leading-5 text-[#74837e]">{guide.summary}</p><p className="mt-3 line-clamp-2 text-xs leading-5 text-[#627570]">{guide.body}</p>
        </button>)}</div>}
    </section>
  );
}

export function ScenarioAnalysis({ events, onAdd, onClear }: { events: ScenarioEvent[]; onAdd: (tool: ExploreToolId) => void; onClear: () => void }) {
  const [toolFilter, setToolFilter] = useState<ExploreToolId | "all">("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const metrics = useMemo(() => calculateScenario(events), [events]);
  const filtered = events.filter((event) => (toolFilter === "all" || event.tool === toolFilter) && (actionFilter === "all" || event.action === actionFilter));
  const pageSize = 10;
  const pageView = useMemo(() => paginate(filtered, page, pageSize), [filtered, page]);
  const visible = pageView.rows;
  const actions: Record<ScenarioEvent["action"], string> = { open: "Mở công cụ", search: "Tìm kiếm", compare: "So sánh", map: "Xem bản đồ" };
  return (
    <section className="ew-enter space-y-5" data-testid="section-scenario-analysis">
      <div className="rounded-[22px] border border-[#eadfce] bg-[#fbf5e9] p-4 sm:p-5">
        <div className="flex gap-3"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#a4763d]" /><div><p className="text-xs font-extrabold text-[#705632]">Tình huống minh họa — không phải lượt truy cập thật</p><p className="mt-1 text-xs leading-5 text-[#7f6d52]">Dữ liệu mẫu được lưu và tính toán tại trình duyệt. Không kết nối đo lường người dùng, không báo trạng thái API hay sức khỏe dịch vụ.</p></div></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Phiên tình huống", metrics.sessions, "Mã phiên không gắn với người dùng"],
          ["Sự kiện mẫu", metrics.events, "Được tính từ danh sách bên dưới"],
          ["Ý định tiếp tục", metrics.byTool.reduce((sum, row) => sum + row.intent, 0), "So sánh hoặc mở bản đồ"],
        ].map(([label, value, note]) => <article key={String(label)} className="rounded-2xl border border-[#dce7e2] bg-[#fffefa] p-4"><p className="text-xs font-bold text-[#71817d]">{label}</p><p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#183335]" data-testid={`metric-scenario-${String(label).replaceAll(" ", "-")}`}>{value}</p><p className="mt-1 text-[10px] text-[#87938e]">{note}</p></article>)}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(260px,.8fr)_minmax(0,1.5fr)]">
        <section className="rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-[#78908a]">Theo công cụ</p><h3 className="mt-1 font-display text-base font-bold text-[#183335]">Dấu hiệu trong kịch bản</h3></div><MapPin className="h-4 w-4 text-[#789d8f]" /></div>
          <div className="mt-3 divide-y divide-[#e8eee9]">{metrics.byTool.map((row) => <div key={row.id} className="flex items-center justify-between gap-3 py-3" data-testid={`scenario-tool-${row.id}`}><div><p className="text-xs font-bold text-[#38534e]">{names[row.id]}</p><p className="mt-1 text-[10px] text-[#82918c]">{row.sessions} phiên tình huống</p></div><div className="text-right"><p className="text-sm font-extrabold text-[#1b6e63]">{row.events}</p><p className="text-[10px] text-[#82918c]">sự kiện mẫu</p></div></div>)}</div>
          <div className="mt-4 space-y-2">{(Object.keys(names) as ExploreToolId[]).map((id) => <button type="button" key={id} onClick={() => onAdd(id)} className="flex w-full items-center justify-between rounded-xl border border-[#e1eae4] bg-white px-3 py-2.5 text-left text-[11px] font-bold text-[#55716a] hover:border-[#a7c5b8] hover:bg-[#f7faf6]" data-testid={`button-add-scenario-${id}`}>Thêm tình huống · {names[id]}<Plus className="h-3.5 w-3.5" /></button>)}</div>
          <button type="button" onClick={onClear} disabled={!events.length} className="mt-3 w-full rounded-xl border border-[#eadbd3] px-3 py-2.5 text-[11px] font-bold text-[#9b5e4c] hover:bg-[#fff7f2] disabled:opacity-40" data-testid="button-clear-scenario">Xóa dữ liệu tình huống</button>
        </section>
        <section className="overflow-hidden rounded-[22px] border border-[#dce7e2] bg-[#fffefa]">
          <header className="flex flex-col gap-3 border-b border-[#e5ede7] p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5"><div><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-[#78908a]">Sổ sự kiện tình huống</p><h3 className="mt-1 font-display text-base font-bold text-[#183335]">Dữ liệu cục bộ</h3></div><div className="flex gap-2">
            <label className="sr-only" htmlFor="scenario-tool-filter">Lọc theo công cụ</label><select id="scenario-tool-filter" value={toolFilter} onChange={(event) => { setToolFilter(event.target.value as ExploreToolId | "all"); setPage(1); }} className="min-w-0 rounded-lg border border-[#dce7e2] bg-white px-2.5 py-2 text-[11px] text-[#48625c]" data-testid="select-scenario-tool"><option value="all">Mọi công cụ</option>{Object.entries(names).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
            <label className="sr-only" htmlFor="scenario-action-filter">Lọc theo thao tác</label><select id="scenario-action-filter" value={actionFilter} onChange={(event) => { setActionFilter(event.target.value); setPage(1); }} className="min-w-0 rounded-lg border border-[#dce7e2] bg-white px-2.5 py-2 text-[11px] text-[#48625c]" data-testid="select-scenario-action"><option value="all">Mọi thao tác</option>{Object.entries(actions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
          </div></header>
          <div className="overflow-x-auto"><table className="w-full min-w-[500px] text-left" data-testid="table-scenario-events">
            <thead className="bg-[#f5f8f4]"><tr>{["Phiên", "Công cụ", "Thao tác", "Ngày mẫu"].map((heading) => <th key={heading} className="px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-wider text-[#71857e]">{heading}</th>)}</tr></thead>
            <tbody>{visible.map((event) => <tr key={event.id} className="border-b border-[#edf1ed] last:border-0"><td className={`${cell} font-mono text-[#637873]`}>{event.session}</td><td className={`${cell} font-semibold text-[#395650]`}>{names[event.tool]}</td><td className={cell}><span className="rounded-full bg-[#eef4ef] px-2 py-1 text-[10px] font-bold text-[#517268]">{actions[event.action]}</span></td><td className={`${cell} text-[#758680]`}>{event.day}</td></tr>)}</tbody>
          </table></div>
          {!visible.length && <div className="px-5 py-12 text-center"><Search className="mx-auto h-6 w-6 text-[#9aaba3]" /><p className="mt-2 text-sm font-bold text-[#4b635d]">Không có tình huống khớp bộ lọc</p></div>}
          <footer className="flex items-center justify-between border-t border-[#e5ede7] px-4 py-3"><span className="text-[10px] text-[#82918c]">{pageView.start}–{pageView.end} / {pageView.total}</span><div className="flex items-center gap-2"><span className="text-[10px] font-bold text-[#60776f]">{pageView.currentPage} / {pageView.totalPages}</span><button type="button" disabled={pageView.currentPage <= 1} onClick={() => setPage(pageView.currentPage - 1)} className="rounded-lg border border-[#dce7e2] px-3 py-1.5 text-[10px] font-bold text-[#55716a] disabled:opacity-40" data-testid="button-scenario-prev">Trước</button><button type="button" disabled={pageView.currentPage >= pageView.totalPages} onClick={() => setPage(pageView.currentPage + 1)} className="rounded-lg border border-[#dce7e2] px-3 py-1.5 text-[10px] font-bold text-[#55716a] disabled:opacity-40" data-testid="button-scenario-next">Sau</button></div></footer>
        </section>
      </div>
    </section>
  );
}