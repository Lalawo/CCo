import { useMemo, useState } from "react";
import { BookOpen, Check, ChevronLeft, ChevronRight, CircleHelp, Clock3, Compass, ExternalLink, FileCheck2, Filter, Layers3, MapPin, PencilRuler, RotateCcw, Search, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { Link } from "wouter";
import AdminDesignFrame from "../AdminDesignFrame";
import { useAdminDesignState } from "../useAdminDesignState";
import LegacyPage from "../DiscoveryManagement/ExploreTools";
import ToolConfigDialog from "./ToolConfigDialog";
import GuideEditorDialog from "./GuideEditorDialog";
import { GuideLibrary, ScenarioAnalysis, ToolReadiness } from "./ExploreWorkspaceSections";
import {
  calculateScenario,
  filterExploreTools,
  isValidGuide,
  isExploreWorkspaceState,
  makeInitialExploreState,
  paginate,
  previewToolDescription,
  TOOL_META,
  type ExploreToolConfig,
  type ExploreToolId,
  type ExploreWorkspaceState,
  type Guide,
} from "./explore-workspace-state";
import "./explore-workspace.css";

type Tab = "overview" | "tools" | "guides" | "analysis" | "history";
const TOOL_NAMES: Record<ExploreToolId, string> = { schools: "So sánh trường", majors: "So sánh ngành", programs: "So sánh chương trình", map: "Bản đồ trường" };
const TOOL_PATHS: Record<ExploreToolId, string> = { schools: "/so-sanh/truong-hoc", majors: "/so-sanh/nganh", programs: "/so-sanh/chuong-trinh", map: "/ban-do" };
const tabs: Array<{ id: Tab; label: string; icon: typeof Compass }> = [
  { id: "overview", label: "Tổng quan", icon: Compass },
  { id: "tools", label: "Công cụ", icon: Layers3 },
  { id: "guides", label: "Hướng dẫn", icon: BookOpen },
  { id: "analysis", label: "Tình huống", icon: Sparkles },
  { id: "history", label: "Thay đổi", icon: Clock3 },
];
const shortDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
};

export default function ExploreWorkspace() {
  const { state, setState, reset, storageError } = useAdminDesignState<ExploreWorkspaceState>("explore", makeInitialExploreState, isExploreWorkspaceState);
  const [tab, setTab] = useState<Tab>("overview");
  const [selectedTool, setSelectedTool] = useState<ExploreToolId>("schools");
  const [editingTool, setEditingTool] = useState<ExploreToolConfig | null>(null);
  const [guideDraft, setGuideDraft] = useState<Guide | null | undefined>(undefined);
  const [guideFilter, setGuideFilter] = useState<ExploreToolId | "all">("all");
  const [search, setSearch] = useState("");
  const [toolFilter, setToolFilter] = useState<"all" | "shown" | "hidden">("all");
  const [listPage, setListPage] = useState(1);

  const tools = useMemo(() => [...state.tools].sort((a, b) => a.order - b.order), [state.tools]);
  const selected = state.tools.find((tool) => tool.id === selectedTool) ?? state.tools[0];
  const scenario = useMemo(() => calculateScenario(state.events), [state.events]);
  const coverageItems = Object.values(TOOL_META).flatMap((item) => item.coverage);
  const confirmedCoverage = coverageItems.filter((item) => item.state === "Có").length;
  const gaps = coverageItems.filter((item) => item.state === "Chưa có").length;
  const visibleTools = useMemo(() => filterExploreTools(tools, search, toolFilter), [tools, search, toolFilter]);
  const listPageSize = 3;
  const toolPage = useMemo(() => paginate(visibleTools, listPage, listPageSize), [visibleTools, listPage]);
  const pageTools = toolPage.rows;

  const appendHistory = (summary: string, toolId?: ExploreToolId) => ({
    id: `change-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    summary,
    toolId,
  });
  const saveTool = (draft: ExploreToolConfig) => {
    setState((current) => {
      const occupied = current.tools.find((tool) => tool.id !== draft.id && tool.order === draft.order);
      const toolsNext = current.tools.map((tool) => {
        if (tool.id === draft.id) return draft;
        if (occupied && tool.id === occupied.id) return { ...tool, order: current.tools.find((row) => row.id === draft.id)?.order ?? tool.order };
        return tool;
      });
      return { ...current, tools: toolsNext, history: [...current.history, appendHistory(`Cập nhật bản xem trước “${draft.title}”.`, draft.id)].slice(-200) };
    });
    setSelectedTool(draft.id);
    setEditingTool(null);
  };
  const toggleTool = (id: ExploreToolId) => setState((current) => {
    const target = current.tools.find((tool) => tool.id === id);
    if (!target) return current;
    const available = !target.available;
    return {
      ...current,
      tools: current.tools.map((tool) => tool.id === id ? { ...tool, available } : tool),
      history: [...current.history, appendHistory(`${available ? "Hiện" : "Ẩn"} “${target.title}” trong bản xem trước.`, id)].slice(-200),
    };
  });
  const saveGuide = (guide: Guide) => {
    if (!isValidGuide(guide)) return;
    setState((current) => {
      const exists = current.guides.some((item) => item.id === guide.id);
      return {
        ...current,
        guides: exists ? current.guides.map((item) => item.id === guide.id ? guide : item) : [...current.guides, guide],
        history: [...current.history, appendHistory(`${exists ? "Sửa" : "Thêm"} hướng dẫn “${guide.title}”.`, guide.tool)].slice(-200),
      };
    });
    setGuideDraft(undefined);
  };
  const deleteGuide = (guide: Guide) => {
    if (!window.confirm(`Xóa hướng dẫn “${guide.title}” khỏi bản xem trước trên trình duyệt này?`)) return;
    setState((current) => ({
      ...current,
      guides: current.guides.filter((item) => item.id !== guide.id),
      history: [...current.history, appendHistory(`Xóa hướng dẫn “${guide.title}”.`, guide.tool)].slice(-200),
    }));
    setGuideDraft(undefined);
  };
  const addScenario = (id: ExploreToolId) => setState((current) => {
    const nextNumber = current.events.length + 1;
    const now = new Date();
    const event = {
      id: `local-${Date.now()}-${nextNumber}`,
      tool: id,
      action: id === "map" ? "map" as const : "compare" as const,
      session: `Phiên thử ${String(nextNumber).padStart(2, "0")}`,
      day: now.toISOString().slice(0, 10),
    };
    return { ...current, events: [...current.events, event].slice(-300), history: [...current.history, appendHistory(`Thêm một tình huống minh họa cho “${TOOL_NAMES[id]}”.`, id)].slice(-200) };
  });
  const clearScenario = () => {
    if (!state.events.length || !window.confirm("Xóa toàn bộ sự kiện tình huống minh họa đã lưu trên trình duyệt này?")) return;
    setState((current) => ({ ...current, events: [], history: [...current.history, appendHistory("Xóa toàn bộ dữ liệu tình huống minh họa.")].slice(-200) }));
  };
  const restoreDefaults = () => {
    if (window.confirm("Khôi phục toàn bộ công cụ, hướng dẫn và tình huống mẫu? Các chỉnh sửa bản thiết kế hiện tại trên trình duyệt sẽ mất.")) reset();
  };
  const updateToolStatusInHistory = (toolId: ExploreToolId) => {
    setSelectedTool(toolId);
  };

  return (
    <AdminDesignFrame
      moduleId="explore"
      title="Công cụ khám phá"
      description="Theo dõi những trang khám phá đang có, độ phủ dữ liệu và nội dung hướng dẫn — trong một không gian thao tác cục bộ."
      legacyPage={<LegacyPage />}
      children={
        <div className="explore-workspace ew-enter">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d7e6dc] bg-[#f2f7f3] px-3 py-1.5 text-[10px] font-bold text-[#557169]" data-testid="status-explore-scope"><span className="h-1.5 w-1.5 rounded-full bg-[#4c987c]" />Bản thiết kế • thao tác minh họa trên trình duyệt</p>
            <button type="button" onClick={restoreDefaults} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-[#71817d] transition hover:bg-white hover:text-[#a24f42]" data-testid="button-reset-explore-workspace"><RotateCcw className="h-3.5 w-3.5" />Khôi phục mẫu</button>
          </div>

          {storageError && <div role="alert" className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#e9c9ba] bg-[#fff4ed] p-4 sm:flex-row sm:items-center sm:justify-between" data-testid="alert-explore-storage"><p className="text-xs leading-5 text-[#875543]">{storageError}</p><button type="button" onClick={restoreDefaults} className="shrink-0 rounded-lg border border-[#dfb6a4] bg-white px-3 py-2 text-xs font-bold text-[#92543f]" data-testid="button-recover-explore-storage">Khôi phục mẫu ban đầu</button></div>}

          <section className="relative overflow-hidden rounded-[26px] border border-[#cbded3] bg-[#eaf3ed] px-5 py-5 sm:px-7 sm:py-6">
            <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full border-[32px] border-[#dcebe1]/90" />
            <div className="pointer-events-none absolute right-20 top-8 h-20 w-20 rounded-full border border-[#b8d3c4]" />
            <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-[#398174]"><PencilRuler className="h-3.5 w-3.5" />Bảng điều khiển · Khám phá</div>
                <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-.045em] text-[#183335] sm:text-[34px]">Bốn lối vào.<br className="sm:hidden" /> Một bức tranh rõ ràng.</h2>
                <p className="mt-2 max-w-xl text-xs leading-5 text-[#5e746d] sm:text-sm sm:leading-6">Rà soát công cụ so sánh và bản đồ trường, biết dữ liệu nào đang hiện diện — và phần nào cần được bổ sung.</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:min-w-[410px]">
                {[
                  ["Công cụ", state.tools.length, "đường dẫn hiện có"],
                  ["Độ phủ đầy đủ", confirmedCoverage, "trường dữ liệu"],
                  ["Khoảng trống", gaps, "cần lưu ý"],
                  ["Phiên mẫu", scenario.sessions, "tình huống cục bộ"],
                ].map(([label, value, note]) => <div key={String(label)} className="rounded-2xl border border-white/70 bg-white/65 px-3 py-3 backdrop-blur-sm"><p className="text-[10px] font-bold text-[#72857d]">{label}</p><p className="mt-1 font-display text-2xl font-extrabold leading-none text-[#254a43]" data-testid={`metric-explore-${String(label).replaceAll(" ", "-")}`}>{value}</p><p className="mt-1 text-[9px] text-[#8b9a94]">{note}</p></div>)}
              </div>
            </div>
          </section>

          <div className="mt-5 flex gap-1 overflow-x-auto border-b border-[#dce7e2] pb-0.5" role="tablist" aria-label="Khu vực quản lý">
            {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-xs font-bold transition sm:px-4 ${tab === id ? "border-[#167e73] text-[#167e73]" : "border-transparent text-[#768680] hover:text-[#36544e]"}`} data-testid={`tab-explore-${id}`}><Icon className="h-3.5 w-3.5" />{label}{id === "guides" && <span className="rounded-full bg-[#edf4ef] px-1.5 py-0.5 text-[9px] text-[#5d7c71]">{state.guides.length}</span>}</button>)}
          </div>

          <main className="mt-5">
            {tab === "overview" && <div className="space-y-5">
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(270px,.75fr)]">
                <section className="rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 shadow-[0_12px_40px_-33px_rgba(22,55,49,.45)] sm:p-5">
                  <div className="flex items-end justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#78908a]">Danh mục</p><h3 className="mt-1 font-display text-lg font-extrabold text-[#183335]">Các công cụ đang vận hành</h3></div><button type="button" onClick={() => setTab("tools")} className="text-[11px] font-bold text-[#167e73] hover:underline" data-testid="button-view-all-tools">Xem toàn bộ</button></div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {tools.map((tool, index) => <button key={tool.id} type="button" onClick={() => { setSelectedTool(tool.id); setTab("tools"); }} className={`group flex min-w-0 items-start gap-3 rounded-2xl border p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_12px_25px_-22px_rgba(22,55,49,.55)] ${selectedTool === tool.id ? "border-[#97bdae] bg-[#f1f7f2]" : "border-[#e3ebe5] bg-white hover:border-[#b8d1c3]"}`} data-testid={`card-explore-tool-${tool.id}`}>
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tool.id === "map" ? "bg-[#f7efdf] text-[#a2783c]" : "bg-[#e9f3ed] text-[#438272]"}`}>{tool.id === "map" ? <MapPin className="h-4 w-4" /> : tool.id === "schools" ? <ShieldCheck className="h-4 w-4" /> : <Layers3 className="h-4 w-4" />}</span>
                      <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate text-xs font-extrabold text-[#36534d]">{tool.title}</span><span className="shrink-0 text-[9px] font-mono text-[#91a09a]">0{index + 1}</span></span><span className="mt-1 line-clamp-2 block text-[10px] leading-4 text-[#80908a]">{previewToolDescription(tool)}</span><span className="mt-2 block truncate text-[9px] font-mono text-[#658078]">{TOOL_META[tool.id].path}</span></span>
                      <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${tool.available ? "bg-[#55a17f]" : "bg-[#c48b62]"}`} aria-label={tool.available ? "Hiện trong bản xem trước" : "Ẩn trong bản xem trước"} />
                    </button>)}
                  </div>
                </section>
                <section className="rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 sm:p-5" data-testid="panel-source-quality">
                  <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#78908a]">Chất lượng dữ liệu</p><h3 className="mt-1 font-display text-lg font-extrabold text-[#183335]">Phần cần để ý</h3></div><FileCheck2 className="h-4 w-4 text-[#7ba090]" /></div>
                  <div className="mt-4 space-y-2.5">
                    {state.tools.map((tool) => {
                      const missing = TOOL_META[tool.id].coverage.filter((item) => item.state === "Chưa có");
                      return <button type="button" key={tool.id} onClick={() => { setSelectedTool(tool.id); setTab("tools"); }} className="flex w-full items-center gap-3 rounded-xl bg-[#f7f8f3] px-3 py-2.5 text-left hover:bg-[#f0f5ef]" data-testid={`button-quality-${tool.id}`}><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-[#4d645e]">{tool.title}</span><span className="mt-0.5 block text-[10px] leading-4 text-[#87948f]">{missing[0]?.label ?? "Không có khoảng trống đã ghi nhận"}</span></span><span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-extrabold ${missing.length ? "bg-[#f5eadc] text-[#986e40]" : "bg-[#e4f1e9] text-[#427960]"}`}>{missing.length ? `${missing.length} mục` : "Đủ"}</span></button>;
                    })}
                  </div>
                  <p className="mt-3 text-[10px] leading-4 text-[#87948f]">Các khoảng trống được đối chiếu với cách trang công khai hiện xử lý dữ liệu, không phải báo lỗi hệ thống.</p>
                </section>
              </div>
              <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
                <button type="button" onClick={() => setTab("analysis")} className="group rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 text-left transition hover:border-[#a7c5b8] sm:p-5" data-testid="card-open-scenarios">
                  <div className="flex items-start justify-between"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#78908a]">Kịch bản cục bộ</p><h3 className="mt-1 font-display text-lg font-extrabold text-[#183335]">Lối đi qua bốn công cụ</h3></div><Sparkles className="h-4 w-4 text-[#a4763d]" /></div>
                  <p className="mt-2 text-xs leading-5 text-[#788984]">Tình huống minh họa được tách riêng khỏi lượt truy cập thật.</p>
                  <div className="mt-4 flex items-end justify-between"><div><span className="font-display text-3xl font-extrabold text-[#236e63]">{scenario.events}</span><span className="ml-2 text-[10px] text-[#84928d]">sự kiện mẫu</span></div><span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#167e73]">Mở phân tích <ChevronRight className="h-3 w-3 transition group-hover:translate-x-1" /></span></div>
                </button>
                <section className="rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 sm:p-5">
                  <div className="flex items-center justify-between"><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-[#78908a]">Nội dung trợ giúp</p><h3 className="mt-1 font-display text-lg font-extrabold text-[#183335]">Hướng dẫn đang có</h3></div><button type="button" onClick={() => setTab("guides")} className="text-[10px] font-bold text-[#167e73] hover:underline" data-testid="button-view-guides">Mở thư viện</button></div>
                  <div className="mt-3 space-y-2">{state.guides.slice(0, 3).map((guide) => <button type="button" key={guide.id} onClick={() => setGuideDraft(guide)} className="flex w-full items-center gap-3 rounded-xl border border-[#e7eee8] p-3 text-left transition hover:bg-[#f6f9f5]" data-testid={`button-open-guide-${guide.id}`}><CircleHelp className="h-4 w-4 shrink-0 text-[#73a08f]" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold text-[#405b54]">{guide.title}</span><span className="mt-0.5 block text-[10px] text-[#84928d]">{TOOL_NAMES[guide.tool]}</span></span><ChevronRight className="h-3.5 w-3.5 text-[#a6b1ab]" /></button>)}</div>
                </section>
              </div>
            </div>}

            {tab === "tools" && <div className="space-y-4">
              <div className="grid gap-3 rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 sm:grid-cols-[minmax(0,1fr)_190px_auto] sm:items-end sm:p-5">
                <label className="block text-[10px] font-extrabold uppercase tracking-[.13em] text-[#78908a]">Tìm trong danh mục
                  <span className="relative mt-1.5 block"><Search className="absolute left-3 top-2.5 h-4 w-4 text-[#90a19a]" /><input value={search} onChange={(event) => { setSearch(event.target.value); setListPage(1); }} placeholder="Tên, mô tả hoặc nguồn" className="h-10 w-full rounded-xl border border-[#dce7e2] bg-white pl-9 pr-3 text-xs font-medium normal-case tracking-normal text-[#35514b] outline-none focus:border-[#167e73]" data-testid="input-search-explore-tools" /></span>
                </label>
                <label className="block text-[10px] font-extrabold uppercase tracking-[.13em] text-[#78908a]">Trạng thái
                  <span className="relative mt-1.5 block"><Filter className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#90a19a]" /><select value={toolFilter} onChange={(event) => { setToolFilter(event.target.value as typeof toolFilter); setListPage(1); }} className="h-10 w-full rounded-xl border border-[#dce7e2] bg-white pl-9 pr-3 text-xs font-medium normal-case tracking-normal text-[#35514b] outline-none focus:border-[#167e73]" data-testid="select-tool-availability"><option value="all">Mọi trạng thái</option><option value="shown">Hiện trong bản xem trước</option><option value="hidden">Đang ẩn</option></select></span>
                </label>
                <div className="text-[11px] font-semibold text-[#778781]">{visibleTools.length} / {state.tools.length} công cụ</div>
              </div>
              <div className="space-y-3">{pageTools.map((tool) => <article key={tool.id} className={`rounded-[22px] border bg-[#fffefa] p-4 transition sm:p-5 ${selectedTool === tool.id ? "border-[#a8cbbc] shadow-[0_14px_32px_-28px_rgba(22,55,49,.55)]" : "border-[#dce7e2]"}`} data-testid={`row-explore-tool-${tool.id}`}>
                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                  <button type="button" onClick={() => updateToolStatusInHistory(tool.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left" data-testid={`button-select-tool-${tool.id}`}><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf3ed] text-[#4d8b78]"><Layers3 className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="text-sm font-extrabold text-[#34534c]">{tool.title}</span><span className="rounded-full bg-[#f1f5f1] px-2 py-0.5 text-[9px] font-mono text-[#73867e]">{TOOL_META[tool.id].path}</span></span><span className="mt-1 block text-xs leading-5 text-[#74847e]">{previewToolDescription(tool)}</span><span className="mt-1.5 block text-[10px] text-[#8a9791]">{TOOL_META[tool.id].sourceLabel} · vị trí {tool.order} · giới hạn {tool.compareLimit}</span></span><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${tool.available ? "bg-[#55a17f]" : "bg-[#c48b62]"}`} /></button>
                  <div className="flex flex-wrap gap-2 md:justify-end">
                    <Link href={TOOL_PATHS[tool.id]} target="_blank" className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7e2] bg-white px-3 py-2 text-[10px] font-bold text-[#527067] hover:border-[#9fbdae]" data-testid={`link-tool-public-${tool.id}`}>Trang thật <ExternalLink className="h-3 w-3" /></Link>
                    <button type="button" onClick={() => toggleTool(tool.id)} className="rounded-lg border border-[#e6dbd3] px-3 py-2 text-[10px] font-bold text-[#94644f] hover:bg-[#fff5ef]" data-testid={`button-tool-list-toggle-${tool.id}`}>{tool.available ? "Ẩn thử" : "Hiện thử"}</button>
                    <button type="button" onClick={() => setEditingTool(tool)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#183f3b] px-3 py-2 text-[10px] font-bold text-white hover:bg-[#116c63]" data-testid={`button-tool-list-edit-${tool.id}`}><SlidersHorizontal className="h-3 w-3" />Thiết lập</button>
                  </div>
                </div>
              </article>)}
              {!pageTools.length && <div className="rounded-[22px] border border-dashed border-[#cddfd4] bg-[#f8faf6] px-5 py-14 text-center"><Search className="mx-auto h-7 w-7 text-[#8ba49a]" /><p className="mt-3 text-sm font-bold text-[#4a645c]">Không có công cụ phù hợp</p><p className="mt-1 text-xs text-[#82908a]">Hãy xóa từ khóa hoặc đổi bộ lọc.</p><button type="button" onClick={() => { setSearch(""); setToolFilter("all"); setListPage(1); }} className="mt-3 text-xs font-bold text-[#167e73] underline" data-testid="button-clear-tool-filters">Xóa bộ lọc</button></div>}
              </div>
              <footer className="flex items-center justify-between rounded-xl border border-[#dce7e2] bg-[#fffefa] px-4 py-3"><span className="text-[10px] text-[#80908a]">{toolPage.start}–{toolPage.end} / {toolPage.total}</span><div className="flex gap-2"><button type="button" disabled={toolPage.currentPage <= 1} onClick={() => setListPage(toolPage.currentPage - 1)} className="rounded-lg border border-[#dce7e2] p-2 text-[#55716a] disabled:opacity-40" data-testid="button-tool-list-prev"><ChevronLeft className="h-3.5 w-3.5" /></button><span className="px-2 py-2 text-[10px] font-bold text-[#60776f]">{toolPage.currentPage} / {toolPage.totalPages}</span><button type="button" disabled={toolPage.currentPage >= toolPage.totalPages} onClick={() => setListPage(toolPage.currentPage + 1)} className="rounded-lg border border-[#dce7e2] p-2 text-[#55716f] disabled:opacity-40" data-testid="button-tool-list-next"><ChevronRight className="h-3.5 w-3.5" /></button></div></footer>
              {selected && <ToolReadiness tool={selected} onEdit={() => setEditingTool(selected)} onToggle={() => toggleTool(selected.id)} />}
            </div>}

            {tab === "guides" && <GuideLibrary guides={state.guides} filter={guideFilter} onFilter={setGuideFilter} onEdit={setGuideDraft} onAdd={() => setGuideDraft(null)} />}
            {tab === "analysis" && <ScenarioAnalysis events={state.events} onAdd={addScenario} onClear={clearScenario} />}
            {tab === "history" && <section className="ew-enter rounded-[22px] border border-[#dce7e2] bg-[#fffefa] p-4 shadow-[0_12px_40px_-33px_rgba(22,55,49,.45)] sm:p-6" data-testid="section-change-history">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#78908a]">Nhật ký cục bộ</p><h2 className="mt-1 font-display text-xl font-extrabold text-[#183335]">Các thay đổi trong bản thiết kế</h2><p className="mt-1 text-xs text-[#71817d]">Lưu ở trình duyệt này, không phải nhật ký hệ thống.</p></div><span className="rounded-full bg-[#eef4ef] px-3 py-1.5 text-[10px] font-extrabold text-[#617a70]">{state.history.length} thay đổi</span></div>
              {!state.history.length ? <div className="mt-5 rounded-2xl border border-dashed border-[#d7e5dc] px-5 py-12 text-center"><Clock3 className="mx-auto h-7 w-7 text-[#91aaa0]" /><p className="mt-3 text-sm font-bold text-[#4d665f]">Chưa có thay đổi nào</p><p className="mt-1 text-xs text-[#82908a]">Các thao tác chỉnh công cụ và hướng dẫn sẽ xuất hiện tại đây.</p></div>
                : <ol className="mt-5 divide-y divide-[#e7eee8]">{[...state.history].reverse().map((entry, index) => <li key={entry.id} className="flex gap-3 py-4" data-testid={`row-history-${entry.id}`}><span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#edf4ef] text-[#578675]"><Check className="h-3.5 w-3.5" /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold leading-5 text-[#3f5b54]">{entry.summary}</p><div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#84918b]"><span>{shortDate(entry.at)}</span>{entry.toolId && <button type="button" onClick={() => { setSelectedTool(entry.toolId!); setTab("tools"); }} className="font-bold text-[#167e73] hover:underline" data-testid={`button-history-tool-${entry.id}`}>{TOOL_NAMES[entry.toolId]}</button>}{index === 0 && <span className="rounded-full bg-[#e4f1e9] px-1.5 py-0.5 font-bold text-[#4b8068]">Mới nhất</span>}</div></div></li>)}</ol>}
            </section>}
          </main>

          <footer className="mt-6 flex flex-col gap-2 border-t border-[#dce7e2] py-4 text-[10px] leading-5 text-[#87938e] sm:flex-row sm:items-center sm:justify-between"><span>Hướng dẫn và cấu hình chỉ lưu trong trình duyệt hiện tại.</span><Link href="/so-sanh/truong-hoc" className="inline-flex items-center gap-1 font-bold text-[#658279] hover:text-[#167e73]" data-testid="link-explore-public">Xem điểm bắt đầu công khai <ExternalLink className="h-3 w-3" /></Link></footer>

          {editingTool && <ToolConfigDialog tool={editingTool} onClose={() => setEditingTool(null)} onSave={saveTool} />}
          {guideDraft !== undefined && <GuideEditorDialog guide={guideDraft} initialTool={selectedTool} onClose={() => setGuideDraft(undefined)} onSave={saveGuide} onDelete={deleteGuide} />}
        </div>
      }
    />
  );
}