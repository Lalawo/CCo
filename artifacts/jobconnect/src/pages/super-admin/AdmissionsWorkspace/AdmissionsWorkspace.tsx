import { useMemo, useState } from "react";
import {
  AlertCircle, ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown,
  ClipboardCheck, FileText, Filter, GraduationCap, MessageSquare, Search,
  Sparkles, UsersRound,
} from "lucide-react";
import { admissionsDemoUniversities } from "@/data/admissions-demo";
import AdminDesignFrame from "../AdminDesignFrame";
import LegacyPage from "../DiscoveryManagement/AdmissionsDiscovery";
import { useAdminDesignState } from "../useAdminDesignState";
import { SchoolDetail } from "./SchoolDetail";
import { SchoolRow } from "./SchoolRow";
import {
  editWorkspaceRow,
  initialAdmissionsWorkspaceState,
  isAdmissionsWorkspaceState,
  paginate,
  reviewWorkspaceRow,
  selectSchools,
  toggleWorkspacePublication,
  workspaceMetrics,
  type AdmissionsWorkspaceState,
  type ReviewState,
  type WorkspaceFilter,
} from "./admissions-workspace-state";

const FILTERS: { value: WorkspaceFilter; label: string }[] = [
  { value: "all", label: "Tất cả hồ sơ" },
  { value: "pending", label: "Chờ xem xét" },
  { value: "approved", label: "Đã duyệt" },
  { value: "changes", label: "Cần bổ sung" },
  { value: "rejected", label: "Từ chối" },
  { value: "published", label: "Đang hiển thị" },
  { value: "follow-up", label: "Cần liên hệ" },
];

const number = (value: number) => new Intl.NumberFormat("vi-VN").format(value);
const relativeTime = (value: string | null) => {
  if (!value) return "Chưa có hoạt động";
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
};

function Metric({ label, value, detail, tone, icon: Icon, onClick, testId }: {
  label: string; value: number | string; detail: string; tone: string; icon: typeof UsersRound; onClick?: () => void; testId: string;
}) {
  const content = <div className={`rounded-xl border border-[#e4e0d5] bg-[#fffefa] p-4 sm:p-5 ${onClick ? "transition hover:-translate-y-0.5 hover:border-[#b9c6b7] hover:shadow-sm" : ""}`}>
    <div className="flex items-start justify-between gap-3">
      <div><p className="text-xs font-semibold text-[#777b71]">{label}</p><p data-testid={testId} className="mt-2 font-serif text-3xl tracking-tight text-[#203d2f]">{value}</p></div>
      <span className={`rounded-lg p-2.5 ${tone}`}><Icon className="h-4 w-4" /></span>
    </div><p className="mt-2 text-xs leading-5 text-[#81837a]">{detail}</p>
  </div>;
  return onClick ? <button type="button" onClick={onClick} className="text-left">{content}</button> : content;
}

export default function AdmissionsWorkspace() {
  const { state, setState, reset, storageError } = useAdminDesignState<AdmissionsWorkspaceState>(
    "admissions", initialAdmissionsWorkspaceState, isAdmissionsWorkspaceState,
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<WorkspaceFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [showResetDialog, setShowResetDialog] = useState(false);
  const metrics = useMemo(() => workspaceMetrics(state), [state]);
  const filtered = useMemo(() => selectSchools(query, filter, state), [query, filter, state]);
  const paged = useMemo(() => paginate(filtered, page, 10), [filtered, page]);
  const activeSchool = activeId ? admissionsDemoUniversities.find((school) => school.id === activeId) : undefined;
  const activeRow = activeId ? state.schools[activeId] : undefined;
  const updatedSchools = useMemo(() => admissionsDemoUniversities
    .filter((school) => state.schools[school.id].updatedAt)
    .sort((a, b) => (state.schools[b.id].updatedAt ?? "").localeCompare(state.schools[a.id].updatedAt ?? ""))
    .slice(0, 4), [state]);
  const regionSummary = useMemo(() => {
    const grouped = new Map<string, { total: number; pending: number; approved: number }>();
    admissionsDemoUniversities.forEach((school) => {
      const values = grouped.get(school.region) ?? { total: 0, pending: 0, approved: 0 };
      values.total += 1;
      if (state.schools[school.id].review === "pending") values.pending += 1;
      if (state.schools[school.id].review === "approved") values.approved += 1;
      grouped.set(school.region, values);
    });
    return [...grouped.entries()].map(([region, values]) => ({ region, ...values })).sort((a, b) => b.total - a.total);
  }, [state]);

  const updateRow = (id: string, updater: (row: AdmissionsWorkspaceState["schools"][string]) => AdmissionsWorkspaceState["schools"][string]) => {
    setState((current) => ({ ...current, schools: { ...current.schools, [id]: updater(current.schools[id]) } }));
  };
  const review = (id: string, decision: ReviewState) => {
    updateRow(id, (row) => reviewWorkspaceRow(row, decision));
    setNotice(decision === "approved" ? "Đã ghi nhận duyệt minh họa trong bản thiết kế." : decision === "changes" ? "Đã ghi nhận yêu cầu bổ sung minh họa." : decision === "rejected" ? "Đã ghi nhận từ chối minh họa." : "Hồ sơ đã trở về trạng thái chờ xem xét.");
  };
  const togglePublication = (id: string) => {
    updateRow(id, (row) => toggleWorkspacePublication(row));
    setNotice("Đã cập nhật trạng thái hiển thị minh họa trên trình duyệt.");
  };
  const runBulkReview = (decision: "approved" | "changes" | "rejected") => {
    const applicable = [...selectedIds].filter((id) => state.schools[id]?.review === "pending");
    if (!applicable.length) {
      setNotice("Chỉ hồ sơ đang chờ xem xét mới được xử lý trong lượt này.");
      return;
    }
    const now = new Date().toISOString();
    setState((current) => ({
      ...current,
      schools: Object.fromEntries(Object.entries(current.schools).map(([id, row]) => [
        id, applicable.includes(id) ? reviewWorkspaceRow(row, decision, now) : row,
      ])),
    }));
    setSelectedIds(new Set());
    setNotice(`Đã cập nhật ${applicable.length} hồ sơ chờ xem xét trong bản thiết kế.`);
  };
  const resetWorkspace = () => {
    reset();
    setShowResetDialog(false);
    setSelectedIds(new Set());
    setNotice("Đã khôi phục 50 hồ sơ về dữ liệu minh họa ban đầu.");
  };
  const setSearch = (value: string) => { setQuery(value); setPage(1); };
  const setView = (value: WorkspaceFilter) => { setFilter(value); setPage(1); setSelectedIds(new Set()); };

  return (
    <AdminDesignFrame
      moduleId="admissions"
      title="Tuyển sinh"
      description="Theo dõi hồ sơ trường, rà soát thông tin đầu vào và mức độ sẵn sàng của dữ liệu tuyển sinh."
      legacyPage={<LegacyPage />}
    >
      <div className="min-h-[100dvh] bg-[#f5f4ee] text-[#263d31]">
        <div className="mx-auto max-w-[1500px] px-4 pb-12 pt-5 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-end gap-3">
            <button type="button" onClick={() => setShowResetDialog(true)} data-testid="button-reset-workspace" className="rounded-lg px-3 py-2 text-xs font-semibold text-[#6c7168] hover:bg-[#eae8df]">Khôi phục dữ liệu ban đầu</button>
          </div>
          {storageError && <div role="alert" data-testid="status-storage-error" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e0bcb0] bg-[#fff3ef] px-4 py-3 text-sm text-[#814f42]">
            <span><strong>Không thể đọc hoặc lưu bản thiết kế.</strong> {storageError}</span>
            <button type="button" onClick={() => setShowResetDialog(true)} className="rounded-md bg-white px-3 py-2 text-xs font-bold text-[#814f42]">Khôi phục bản ban đầu</button>
          </div>}
          <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.17em] text-[#9b7b43]"><GraduationCap className="h-4 w-4" />Mùa tuyển sinh 2026 · khu vực điều phối</div>
              <h1 className="font-serif text-[2rem] font-medium leading-tight tracking-[-.035em] text-[#18382a] sm:text-[2.65rem]">Hồ sơ tuyển sinh, <span className="text-[#8c794d]">rõ từng trường.</span></h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#73776e]">Một bàn làm việc để xem đầy đủ thông tin, rà soát trạng thái và theo dõi trường cần được làm rõ — không nhầm dữ liệu minh họa với thông báo chính thức.</p>
            </div>
            <div className="flex items-center gap-2 self-start rounded-xl border border-[#e3dfd4] bg-[#fffefa] px-3.5 py-3 lg:self-auto">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e9eee7] text-[#487056]"><BookOpen className="h-4 w-4" /></span>
              <div><p className="text-xs font-semibold text-[#788077]">Bộ dữ liệu tham chiếu</p><p className="mt-0.5 text-sm font-bold text-[#354d3d]">50 trường · dữ liệu giả định</p></div>
            </div>
          </div>

          <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Chờ xem xét" value={metrics.pending} detail="Hồ sơ cần được rà soát trong bản thiết kế này" tone="bg-[#f8f0dc] text-[#87692f]" icon={ClipboardCheck} testId="metric-pending" onClick={() => setView("pending")} />
            <Metric label="Được duyệt" value={metrics.approved} detail={`${metrics.ready} hồ sơ đã duyệt, chưa hiển thị minh họa`} tone="bg-[#e7f0e8] text-[#4d7558]" icon={Check} testId="metric-approved" onClick={() => setView("approved")} />
            <Metric label="Đang hiển thị" value={metrics.published} detail="Chỉ là trạng thái hiển thị giả lập tại trình duyệt" tone="bg-[#e8eeeb] text-[#526e62]" icon={FileText} testId="metric-published" onClick={() => setView("published")} />
            <Metric label="Cần làm rõ" value={metrics.needsFollowUp} detail={`${metrics.complete} trường đã đánh dấu hoàn tất làm rõ`} tone="bg-[#f2e9de] text-[#93613c]" icon={MessageSquare} testId="metric-follow-up" onClick={() => setView("follow-up")} />
          </div>

          <div className="mb-7 grid gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(280px,.85fr)]">
            <section className="rounded-2xl border border-[#e4e0d5] bg-[#fffefa] p-4 sm:p-5" aria-labelledby="overview-title">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#9b7b43]">Tổng quan tiếp nhận</p><h2 id="overview-title" className="mt-1 text-lg font-semibold text-[#263d31]">Mức độ sẵn sàng hồ sơ</h2></div>
                <span data-testid="text-review-rate" className="rounded-lg bg-[#f4f2ea] px-3 py-2 text-xs font-semibold text-[#657066]">Đã rà soát {metrics.reviewRate}%</span>
              </div>
              <div className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-3">
                <div><p className="text-xs text-[#85867d]">Tổng hồ sơ trường</p><p data-testid="metric-total" className="mt-1 text-2xl font-semibold text-[#263d31]">{number(metrics.total)}</p></div>
                <div><p className="text-xs text-[#85867d]">Thông tin cần bổ sung</p><p data-testid="metric-changes" className="mt-1 text-2xl font-semibold text-[#93613c]">{number(Object.values(state.schools).filter((row) => row.review === "changes").length)}</p></div>
                <div><p className="text-xs text-[#85867d]">Có ghi nhận mới</p><p data-testid="metric-edited" className="mt-1 text-2xl font-semibold text-[#526e62]">{number(Object.values(state.schools).filter((row) => row.edited).length)}</p></div>
              </div>
              <div className="mt-5 border-t border-[#eeece5] pt-4">
                <div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold text-[#72786f]">Phân bổ theo khu vực</p><span className="text-[11px] text-[#96968d]">Tổng hợp từ hồ sơ đang hiển thị</span></div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {regionSummary.map((item) => <div key={item.region} className="rounded-lg bg-[#f7f6f1] px-3 py-2.5" data-testid={`region-summary-${item.region}`}>
                    <p className="truncate text-xs font-semibold text-[#59685d]">{item.region}</p><p className="mt-1 text-sm font-bold text-[#334b3b]">{item.total} trường</p><p className="text-[10px] text-[#8c8e84]">{item.pending} chờ · {item.approved} duyệt</p>
                  </div>)}
                </div>
              </div>
            </section>
            <section className="rounded-2xl border border-[#e4e0d5] bg-[#f0f1e9] p-4 sm:p-5" aria-labelledby="focus-title">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#8b7747]">Điểm cần chú ý</p><h2 id="focus-title" className="mt-1 text-lg font-semibold text-[#263d31]">Việc tiếp theo</h2></div>
                <Sparkles className="h-5 w-5 text-[#9b8351]" />
              </div>
              <div className="mt-4 space-y-2.5">
                <button type="button" onClick={() => setView("pending")} data-testid="button-focus-pending" className="flex w-full items-center gap-3 rounded-xl border border-[#e5dfd0] bg-[#fffefa] p-3 text-left hover:border-[#bdc5b7]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f8f0dc] text-[#85672d]"><AlertCircle className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#475648]">{metrics.pending} hồ sơ đang chờ</span><span className="mt-0.5 block text-xs text-[#898a80]">Mở hàng đợi để xem nội dung từng trường</span></span><ArrowRight className="h-4 w-4 text-[#8b927f]" />
                </button>
                <button type="button" onClick={() => setView("follow-up")} data-testid="button-focus-follow-up" className="flex w-full items-center gap-3 rounded-xl border border-[#e5dfd0] bg-[#fffefa] p-3 text-left hover:border-[#bdc5b7]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f3eadd] text-[#93613c]"><MessageSquare className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#475648]">{metrics.needsFollowUp} trường cần liên hệ</span><span className="mt-0.5 block text-xs text-[#898a80]">Ghi chú và theo dõi từng đầu mối</span></span><ArrowRight className="h-4 w-4 text-[#8b927f]" />
                </button>
              </div>
              <div className="mt-4 rounded-lg border border-[#deded2] bg-[#f8f8f2] px-3 py-2.5 text-xs leading-5 text-[#73776d]"><strong className="text-[#5b665a]">Lưu ý dữ liệu:</strong> 50 hồ sơ và toàn bộ số liệu tuyển sinh là ví dụ giả định trong mã nguồn; không có xác nhận hay nguồn chính thức.</div>
            </section>
          </div>

          <section className="overflow-hidden rounded-2xl border border-[#e4e0d5] bg-[#fffefa]" aria-labelledby="school-list-title">
            <div className="flex flex-col gap-4 border-b border-[#e9e6dc] px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#9b7b43]">Danh sách trường</p><h2 id="school-list-title" className="mt-1 text-lg font-semibold text-[#263d31]">Theo dõi hồ sơ tuyển sinh</h2></div>
                <span data-testid="text-result-count" className="text-xs text-[#777b71]">Hiển thị {paged.rows.length} / {filtered.length} trường</span>
              </div>
              <div className="grid gap-2 md:grid-cols-[minmax(240px,1fr)_220px_auto]">
                <label className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8d83]" />
                  <input value={query} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên trường, tỉnh thành, mã…" data-testid="input-search-schools" className="w-full rounded-lg border border-[#dfddd4] bg-[#fffefa] py-2.5 pl-9 pr-3 text-sm text-[#31463a] outline-none placeholder:text-[#a0a197] focus:border-[#839a86]" />
                </label>
                <label className="relative">
                  <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8d83]" />
                  <select value={filter} onChange={(event) => setView(event.target.value as WorkspaceFilter)} data-testid="select-school-filter" className="w-full appearance-none rounded-lg border border-[#dfddd4] bg-[#fffefa] py-2.5 pl-9 pr-8 text-sm text-[#46574b] outline-none focus:border-[#839a86]">
                    {FILTERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8d83]" />
                </label>
                {selectedIds.size > 0 && <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#edf1e9] px-2 py-1.5" data-testid="bulk-review-controls">
                  <span className="px-1 text-xs font-semibold text-[#526256]">{selectedIds.size} chọn</span>
                  <button type="button" onClick={() => runBulkReview("approved")} data-testid="button-bulk-approve" className="rounded-md bg-[#24533e] px-2.5 py-1.5 text-xs font-bold text-white">Duyệt</button>
                  <button type="button" onClick={() => runBulkReview("changes")} data-testid="button-bulk-request-changes" className="rounded-md bg-white px-2.5 py-1.5 text-xs font-bold text-[#795c2d]">Bổ sung</button>
                  <button type="button" onClick={() => runBulkReview("rejected")} data-testid="button-bulk-reject" className="rounded-md bg-white px-2.5 py-1.5 text-xs font-bold text-[#8b4b3c]">Từ chối</button>
                </div>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {FILTERS.map((option) => <button type="button" key={option.value} onClick={() => setView(option.value)} data-testid={`button-filter-${option.value}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${filter === option.value ? "bg-[#284f3b] text-white" : "bg-[#f2f1eb] text-[#687168] hover:bg-[#e8e9df]"}`}>{option.label}{option.value === "pending" ? ` · ${metrics.pending}` : option.value === "follow-up" ? ` · ${metrics.needsFollowUp}` : ""}</button>)}
                </div>
                <button type="button" onClick={() => setSelectedIds((current) => current.size === paged.rows.length ? new Set() : new Set(paged.rows.map((school) => school.id)))} data-testid="button-select-visible" className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-[#657066] hover:bg-[#f0efe8]">
                  {paged.rows.length > 0 && paged.rows.every((school) => selectedIds.has(school.id)) ? "Bỏ chọn trang" : "Chọn trang"}<ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {notice && <div role="status" data-testid="status-workspace-notice" className="flex items-center justify-between gap-3 border-b border-[#dce6d9] bg-[#eef4ec] px-4 py-2.5 text-xs font-medium text-[#456449]">
              <span>{notice}</span><button type="button" aria-label="Đóng thông báo" onClick={() => setNotice("")} className="rounded px-2 py-1 hover:bg-white">Đóng</button>
            </div>}
            {paged.rows.length ? <div>
              <div className="hidden grid-cols-[auto_minmax(0,1fr)_160px_160px_auto] gap-3 bg-[#f8f7f1] px-5 py-2 text-[10px] font-bold uppercase tracking-[.12em] text-[#92938a] sm:grid"><span /><span>Trường · địa điểm</span><span>Rà soát</span><span>Theo dõi</span><span /></div>
              {paged.rows.map((school) => <SchoolRow key={school.id} school={school} row={state.schools[school.id]} selected={selectedIds.has(school.id)} onSelect={() => setSelectedIds((current) => {
                const next = new Set(current);
                if (next.has(school.id)) next.delete(school.id); else next.add(school.id);
                return next;
              })} onOpen={() => setActiveId(school.id)} />)}
            </div> : <div className="px-6 py-14 text-center" data-testid="empty-school-results">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f0e9] text-[#798274]"><Search className="h-5 w-5" /></span>
              <h3 className="mt-3 text-base font-semibold text-[#354b3d]">Không có hồ sơ phù hợp</h3><p className="mt-1 text-sm text-[#82847b]">Thử từ khóa hoặc trạng thái khác trong danh sách.</p>
              <button type="button" onClick={() => { setSearch(""); setView("all"); }} data-testid="button-clear-filters" className="mt-3 rounded-lg px-3 py-2 text-sm font-semibold text-[#315b40] hover:bg-[#f1f0e9]">Xóa bộ lọc</button>
            </div>}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9e6dc] px-4 py-3 sm:px-5">
              <p className="text-xs text-[#888a81]">Trang {paged.page} / {paged.pages} · mỗi trang 10 trường</p>
              <div className="flex gap-2">
                <button type="button" disabled={paged.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} data-testid="button-previous-page" className="inline-flex items-center gap-1 rounded-lg border border-[#dfddd4] bg-white px-3 py-2 text-xs font-semibold text-[#5e6b60] hover:bg-[#f4f3ed] disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5" />Trước</button>
                <button type="button" disabled={paged.page >= paged.pages} onClick={() => setPage((current) => Math.min(paged.pages, current + 1))} data-testid="button-next-page" className="inline-flex items-center gap-1 rounded-lg border border-[#dfddd4] bg-white px-3 py-2 text-xs font-semibold text-[#5e6b60] hover:bg-[#f4f3ed] disabled:opacity-40">Tiếp<ArrowRight className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          </section>

          <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
            <section className="rounded-xl border border-[#e4e0d5] bg-[#fffefa] p-4 sm:p-5">
              <div className="flex items-center gap-2"><UsersRound className="h-4 w-4 text-[#8c794d]" /><h2 className="text-sm font-semibold text-[#394b3d]">Hoạt động gần đây</h2></div>
              {updatedSchools.length ? <ul className="mt-3 divide-y divide-[#eeece5]">
                {updatedSchools.map((school) => <li key={school.id} className="flex items-center justify-between gap-3 py-2.5" data-testid={`activity-${school.id}`}>
                  <div className="min-w-0"><p className="truncate text-sm font-medium text-[#506052]">{school.name}</p><p className="text-xs text-[#898a80]">{state.schools[school.id].published ? "Cập nhật hiển thị" : state.schools[school.id].edited ? "Chỉnh sửa nội dung" : `Cập nhật trạng thái: ${state.schools[school.id].review === "approved" ? "đã duyệt" : state.schools[school.id].review === "changes" ? "cần bổ sung" : state.schools[school.id].review === "rejected" ? "từ chối" : "chờ xem xét"}`}</p></div>
                  <time className="shrink-0 text-xs text-[#898a80]">{relativeTime(state.schools[school.id].updatedAt)}</time>
                </li>)}
              </ul> : <p className="mt-3 rounded-lg bg-[#f7f6f1] p-3 text-sm text-[#85877e]" data-testid="empty-activity">Chưa có thao tác trong bản thiết kế này. Mọi thay đổi sẽ hiện tại đây.</p>}
            </section>
            <section className="rounded-xl border border-[#e4e0d5] bg-[#f7f6f0] p-4 sm:p-5">
              <div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e6ebdf] text-[#4b6b50]"><GraduationCap className="h-4 w-4" /></span><div><h2 className="text-sm font-semibold text-[#394b3d]">Phạm vi của bản thiết kế</h2><p className="mt-1 text-xs leading-5 text-[#777b71]">Các thao tác duyệt, yêu cầu bổ sung và hiển thị chỉ thay đổi trạng thái lưu trên trình duyệt. Không gửi tin lên website, không xác minh nguồn và không tác động hồ sơ phía máy chủ.</p><p className="mt-2 text-xs leading-5 text-[#777b71]">Tên trường được dùng để minh họa; mọi chương trình, điểm, học phí, lịch, học bổng và bài viết đều là dữ liệu giả định, không phải thông tin chính thức.</p></div></div>
            </section>
          </div>
        </div>
        {activeSchool && activeRow && <SchoolDetail
          key={activeSchool.id}
          school={activeSchool}
          row={activeRow}
          onClose={() => setActiveId(null)}
          onReview={(decision) => review(activeSchool.id, decision)}
          onPublish={() => togglePublication(activeSchool.id)}
          onFollowUp={(followUp) => updateRow(activeSchool.id, (row) => ({ ...row, followUp, updatedAt: new Date().toISOString() }))}
          onNote={(note) => updateRow(activeSchool.id, (row) => ({ ...row, note, updatedAt: new Date().toISOString() }))}
          onEdit={(title, summary) => {
            if (!title || !summary) return;
            updateRow(activeSchool.id, (row) => editWorkspaceRow(row, { title, summary }));
            setNotice("Đã lưu chỉnh sửa minh họa. Hồ sơ được đưa về chờ xem xét và ẩn trạng thái hiển thị.");
          }}
        />}
        {showResetDialog && <div role="presentation" className="fixed inset-0 z-[70] flex items-center justify-center bg-[#102820]/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowResetDialog(false); }}>
          <section role="alertdialog" aria-modal="true" aria-labelledby="reset-title" className="w-full max-w-md rounded-2xl border border-[#e4e0d5] bg-[#fffefa] p-5 shadow-2xl">
            <h2 id="reset-title" className="text-lg font-semibold text-[#263d31]">Khôi phục dữ liệu ban đầu?</h2>
            <p className="mt-2 text-sm leading-6 text-[#72776e]">Thao tác này xóa các thay đổi trong bản thiết kế trên trình duyệt: quyết định rà soát, ghi chú, chỉnh sửa và trạng thái hiển thị minh họa. 50 hồ sơ sẽ trở về chờ xem xét.</p>
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setShowResetDialog(false)} data-testid="button-cancel-reset" className="rounded-lg border border-[#dfddd4] px-3 py-2 text-sm font-semibold text-[#5d685f] hover:bg-[#f5f4ee]">Giữ thay đổi</button><button type="button" onClick={resetWorkspace} data-testid="button-confirm-reset" className="rounded-lg bg-[#8a4d3d] px-3 py-2 text-sm font-semibold text-white hover:bg-[#753d30]">Khôi phục</button></div>
          </section>
        </div>}
      </div>
    </AdminDesignFrame>
  );
}