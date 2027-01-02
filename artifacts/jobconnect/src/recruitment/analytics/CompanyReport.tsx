/** Reports on the postings of one company or school, or on one posting when `source.jobId` is set. Used by the employer and by platform admins. */
import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ErrorNote, Field, PageTitle, STATUS_LABEL, Spinner, inputClass } from "../shared";
import {
  COST_LABEL, RATE_INFO, day, exportWorkbook, jobSheet, num, pct, today, useCostActions, useReport, vnd,
  type Conversion, type Cost, type Efficiency, type Filters, type Funnel, type Head, type JobRow, type DimensionChoices, type Dimension, type Overview, type RateKey, type Source, type SourceRow, type Withdrawal,
} from "./data";
import { CrossView, DimensionSelects, DimensionView, PerformanceCards } from "./DimensionReport";
import { BrandingTab, ServiceSection, TargetsTab } from "./growth";
import CompanyDashboard from "./CompanyDashboard";
import InteractiveReport from "./InteractiveReport";
import { CandidateSurvey, PostingReturns } from "./customers";
import { MarketTab, RecruitersTab, SavedReports, TalentSection } from "./market";
import { CompanyDiscussion } from "./PartnerReport";
import { BasisSwitch, Card, DataTable, EventLog, FilterBar, FunnelChart, JobsTable, MonthsTable, NoData, RateGrid, RatesChart, SourcesChart, SourcesTable, Stats, Tabs, TrackingNote, TrendChart, WithdrawalsTable, useFilters } from "./parts";

type Options = { company: { id: number; name: string }; departments: { id: number; name: string }[]; jobs: { job_id: string; title: string }[]; can_edit: boolean; /** The reader is limited to some departments. */ limited?: boolean } & Partial<DimensionChoices>;

const OWN_DIMENSIONS: Dimension[] = ["function_group", "function", "level", "job_province", "region", "job_industry"];

/** Loading, error and "still showing the previous filter" states around one report. */
export function Loaded<T>({ query, children }: { query: { data: T | undefined; isError: boolean; error: unknown; isPlaceholderData: boolean; refetch: () => unknown }; children: (data: T) => ReactNode }) {
  if (query.isError) return <ErrorNote error={query.error} onRetry={() => query.refetch()} />;
  if (!query.data) return <Spinner />;
  return <div aria-busy={query.isPlaceholderData} className={`space-y-4 transition-opacity ${query.isPlaceholderData ? "opacity-60" : ""}`}>{children(query.data)}</div>;
}

export default function CompanyReport({ source, optionsRoot = source.root, base, back, role }: { source: Source; /** Of the reader in their company; picks the dashboard that opens first. */ role?: string; /** Where the filter choices come from. */ optionsRoot?: string; base: string; back?: { href: string; label: string } }) {
  const state = useFilters();
  const { filters, set, periodQuery } = state;
  const options = useReport<Options>({ ...source, root: optionsRoot, jobId: undefined }, "filters", {});
  const single = !!source.jobId;
  // Only platform admins compare a company with the others.
  const partnerId = /^\/admin\/analytics\/company\/(\d+)$/.exec(source.root)?.[1];
  const school = source.root.includes("/school/");
  // Costs belong to the whole company, so someone limited to departments does not see them.
  const costs = !school && !options.data?.limited;
  const tabs: [string, string][] = [...(single ? [] : [["vai-tro", "Dành cho bạn"]] as [string, string][]), ["tong-quan", "Tổng quan"], ...(partnerId && !single ? [["trao-doi", "Báo cáo trao đổi"]] as [string, string][] : []), ["pheu", "Phễu và tỷ lệ"], ...(single ? [] : [["tuong-tac", "Báo cáo tương tác"], ["tin", "Theo tin"], ["theo-chieu", "Vị trí, địa điểm"], ["ket-hop", "Phân tích kết hợp"]] as [string, string][]), ["nguon", "Nguồn ứng viên"], ["hieu-qua", costs ? "Hiệu quả và chi phí" : "Hiệu quả"], ...(single || school ? [] : [["thuong-hieu", "Thương hiệu"], ["nguoi-tuyen-dung", "Người tuyển dụng"], ["thi-truong", "Thị trường"], ...(options.data?.limited ? [] : [["muc-tieu", "Mục tiêu"]])] as [string, string][]), ["nhat-ky", "Đối soát"]];
  const tab = tabs.some(([key]) => key === state.tab) ? state.tab! : tabs[0]![0];
  const title = single ? options.data?.jobs.find((j) => j.job_id === source.jobId)?.title ?? "Thống kê tin tuyển dụng" : source.root.startsWith("/admin") ? options.data?.company.name ?? "Thống kê doanh nghiệp" : "Thống kê tuyển dụng";
  const byDimension = tab === "theo-chieu" || tab === "ket-hop", market = tab === "thi-truong";
  const mine = { ...filters, ...state.about, company: undefined };
  const { toast } = useToast();
  const jobs = useReport<Head & { items: JobRow[] }>(source, "jobs", filters, tab === "tin");
  const overview = useReport<Overview>(source, "overview", { ...filters, basis: undefined });

  async function download() {
    if (!overview.data) return;
    const o = overview.data;
    try {
      const items = jobs.data && !jobs.isPlaceholderData ? jobs.data.items : (await jobs.refetch()).data?.items ?? [];
      await exportWorkbook(`thong-ke-tuyen-dung_${filters.from}_${filters.to}`, [
        { name: "Tổng quan", columns: ["Chỉ tiêu", "Kỳ này", "Kỳ trước"], rows: overviewRows(o).map(([label, value, before]) => [label, value, before]) },
        { name: "Tỷ lệ (%)", columns: ["Tỷ lệ", "Kỳ này", "Cách tính"], rows: (Object.keys(RATE_INFO) as RateKey[]).map((k) => [RATE_INFO[k][0], o.conversion[k], RATE_INFO[k][1]]) },
        jobSheet(items),
      ]);
    } catch (e) { toast({ title: "Không xuất được tệp", description: e instanceof Error ? e.message : undefined, variant: "destructive" }); }
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      {back && <Link href={`${back.href}${back.href.includes("?") ? "&" : "?"}${periodQuery}`} className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-slate-600 print:hidden hover:text-slate-900"><ArrowLeft className="h-4 w-4" />{back.label}</Link>}
      <PageTitle title={title} subtitle={single ? options.data?.company.name : "Tính trực tiếp từ sự kiện trên tin và lịch sử xử lý hồ sơ, theo giờ Việt Nam."}
        actions={<Button variant="outline" size="sm" className="print:hidden" onClick={() => void download()} disabled={!overview.data}><Download className="mr-1.5 h-4 w-4" />Xuất Excel</Button>} />
      {market ? <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden" role="group" aria-label="Bộ lọc">{options.data?.functions && <DimensionSelects state={state} choices={options.data as DimensionChoices} functions={false} />}<SavedReports source={source} /></div> : <FilterBar state={state} byKind={!single && tab !== "tuong-tac"} bySource={tab !== "tuong-tac"}>
        {byDimension && options.data?.functions && <DimensionSelects state={state} choices={options.data as DimensionChoices} />}
        {!single && <select aria-label="Tin tuyển dụng" className={`${inputClass} !w-auto max-w-[220px]`} value={filters.job_id ?? ""} onChange={(e) => set({ tin: e.target.value })}>
          <option value="">Tất cả tin</option>{options.data?.jobs.map((j) => <option key={j.job_id} value={j.job_id}>{j.title}</option>)}</select>}
        {!single && !!options.data?.departments.length && <select aria-label="Phòng ban" className={`${inputClass} !w-auto max-w-[220px]`} value={filters.department_id ?? ""} onChange={(e) => set({ phong: e.target.value })}>
          <option value="">Mọi phòng ban</option>{options.data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}
        {!single && !school && <SavedReports source={source} />}
      </FilterBar>}
      {options.data?.limited && <p role="note" className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Bạn đang xem số liệu của phòng ban được phân quyền: {options.data.departments.map((d) => d.name).join(", ")}.</p>}
      <Tabs tabs={tabs} value={tab} onChange={(key) => set({ muc: key === tabs[0]![0] ? undefined : key, trang: undefined, loc: undefined })} />
      {tab === "vai-tro" && <CompanyDashboard source={source} filters={filters} state={state} role={role} base={base} costs={costs} name={source.root === "/company/analytics" && options.data && !options.data.limited ? options.data.company.name : undefined} />}
      {tab === "tuong-tac" && <InteractiveReport source={source} state={state} filters={{ ...filters, source: undefined, kind: undefined }} />}
      {tab === "theo-chieu" && <DimensionView source={source} filters={mine} state={state} options={OWN_DIMENSIONS} />}
      {tab === "ket-hop" && <CrossView source={source} filters={mine} state={state} options={OWN_DIMENSIONS} />}
      {tab === "tong-quan" && <OverviewTab query={overview} source={source} filters={filters} single={single} onOpenFunnel={() => set({ muc: "pheu" })} />}
      {tab === "trao-doi" && partnerId && <CompanyDiscussion source={source} filters={filters} partnerId={partnerId} />}
      {tab === "pheu" && <FunnelTab source={source} filters={filters} basis={<BasisSwitch state={state} />} />}
      {tab === "tin" && <Loaded query={jobs}>{(d) => <><TrackingNote head={d} /><Card title="Hiệu quả từng tin" hint="Bấm vào tên tin để xem phễu, nguồn và nhật ký của riêng tin đó.">
        <JobsTable jobs={d.items} link={(j, text) => <Link href={`${base}/jobs/${j.job_id}?${periodQuery}`} className="hover:underline">{text}</Link>} /></Card></>}</Loaded>}
      {tab === "nguon" && <div className="space-y-4"><SourcesTab source={source} filters={filters} /><TalentSection source={source} filters={filters} /></div>}
      {tab === "hieu-qua" && <div className="space-y-4"><ServiceSection source={source} filters={filters} link={(j) => (single ? null : `${base}/jobs/${j.job_id}?${periodQuery}`)} /><EfficiencyTab source={source} filters={filters} options={options.data} costs={costs} />{costs && !single && <PostingReturns source={source} filters={filters} canEdit={!!options.data?.can_edit} />}{!single && !school && <CandidateSurvey source={source} filters={filters} />}</div>}
      {tab === "thuong-hieu" && <BrandingTab source={source} filters={filters} />}
      {tab === "nguoi-tuyen-dung" && <RecruitersTab source={source} filters={filters} />}
      {market && <MarketTab source={source} about={state.about} state={state} />}
      {tab === "muc-tieu" && <TargetsTab source={source} />}
      {tab === "nhat-ky" && <EventLog source={source} filters={filters} />}
    </div>
  );
}

const overviewRows = (d: Overview): [string, number, number][] => ([
  ["Lượt hiển thị tin", "impressions"], ["Người xem", "unique_viewers"], ["Lượt xem", "total_views"], ["Click vào tin", "clicks"], ["Lưu tin", "saved_count"], ["Chia sẻ", "shared_count"], ["Bấm ứng tuyển", "apply_clicks"],
  ["Hồ sơ ứng tuyển", "total_applications"], ["Người ứng tuyển", "unique_applicants"], ["CV đạt yêu cầu", "valid_applications"], ["Hồ sơ bị loại", "rejected_applications"], ["Đã liên hệ", "contacted_candidates"], ["Qua vòng lọc", "shortlisted"],
  ["Được mời phỏng vấn", "interview_invited"], ["Đã phỏng vấn", "interview_attended"], ["Đạt phỏng vấn", "interview_passed"], ["Offer đã gửi", "offers_sent"], ["Offer được nhận", "offers_accepted"],
  ["Được tuyển", "hired"], ["Đã đi làm", "started"], ["Hoàn thành thử việc", "probation_passed"],
] as const).map(([label, key]) => [label, d.overview[key], d.previous[key]]);
const BEHAVIOUR = 7;

export function PeriodStats({ data }: { data: Overview }) {
  // The period before tracking started has no views to compare with.
  const comparable = !!data.tracking.since && data.previous_period.from >= data.tracking.since;
  const rows = overviewRows(data).map(([label, value, before], i) => ({ label, value, before: i < BEHAVIOUR && !comparable ? undefined : before }));
  return (
    <>
      <Card title="Hồ sơ và tuyển dụng trong kỳ" hint={`Phát sinh từ ${day(data.period.from)} đến ${day(data.period.to)}; kỳ trước là ${day(data.previous_period.from)} – ${day(data.previous_period.to)}.`}><Stats items={rows.slice(BEHAVIOUR)} /></Card>
      <Card title="Mức độ quan tâm tới tin trong kỳ" hint="Không tính bot, tải lại trang và lượt xem của chính doanh nghiệp."><Stats items={rows.slice(0, BEHAVIOUR)} /></Card>
    </>
  );
}

function OverviewTab({ query, source, filters, single, onOpenFunnel }: { query: ReturnType<typeof useReport<Overview>>; source: Source; filters: Filters; single: boolean; onOpenFunnel: () => void }) {
  const funnel = useReport<Funnel>(source, "funnel", { ...filters, basis: undefined });
  return (
    <Loaded query={query}>{(d) => <>
      <TrackingNote head={d} />
      <Card title="Phễu tuyển dụng" hint="Đếm việc xảy ra trong kỳ, kể cả của hồ sơ nộp từ trước, nên bước sau có thể nhiều hơn bước trước." action={<button type="button" onClick={onOpenFunnel} className="text-xs font-semibold text-[#bd1e46] hover:underline">Xem tỷ lệ từng bước</button>}>{funnel.data ? <FunnelChart steps={funnel.data.steps} /> : <Spinner />}</Card>
      <PeriodStats data={d} />
      <div className="grid gap-4 lg:grid-cols-2"><TrendChart title="Lượt xem tin" points={d.series.points} unit={d.series.unit} field="total_views" /><TrendChart title="Hồ sơ ứng tuyển" points={d.series.points} unit={d.series.unit} field="total_applications" /><TrendChart title="Lượt phỏng vấn" points={d.series.points} unit={d.series.unit} field="interview_attended" /><TrendChart title="Người được tuyển" points={d.series.points} unit={d.series.unit} field="hired" /></div>
      <Card title="Tình trạng hiện tại" hint="Tính đến lúc này, không phụ thuộc kỳ đang chọn.">
        {!single && <Stats columns="sm:grid-cols-5" items={[["Tổng số tin", d.current.total_jobs], ["Đang hiển thị", d.current.active_jobs], ["Chờ duyệt", d.current.pending_jobs], ["Hết hạn", d.current.expired_jobs], ["Đã đóng", d.current.closed_jobs]].map(([label, value]) => ({ label: label as string, value: value as number }))} />}
        <StatusList counts={d.current.applications_by_status} />
      </Card>
    </>}</Loaded>
  );
}

function StatusList({ counts }: { counts: Record<string, number> }) {
  const rows = Object.keys(STATUS_LABEL).filter((s) => counts[s]);
  if (!rows.length) return <p className="mt-3"><NoData>Chưa có hồ sơ nào</NoData></p>;
  return <ul className="mt-3 flex flex-wrap gap-2 text-sm">{rows.map((s) => <li key={s} className="rounded-lg border border-slate-200 px-3 py-1.5"><strong className="text-slate-900">{num(counts[s])}</strong> <span className="text-slate-600">{STATUS_LABEL[s as keyof typeof STATUS_LABEL]}</span></li>)}</ul>;
}

function FunnelTab({ source, filters, basis }: { source: Source; filters: Filters; basis: ReactNode }) {
  const funnel = useReport<Funnel>(source, "funnel", filters);
  const conversion = useReport<Conversion>(source, "conversion", filters);
  return (
    <div className="space-y-4">
      {basis}
      <Loaded query={funnel}>{(d) => <><TrackingNote head={d} /><Card title="Phễu tuyển dụng"><FunnelChart steps={d.steps} /></Card></>}</Loaded>
      <Loaded query={conversion}>{(d) => <><Card title="Tỷ lệ chuyển đổi" hint="Chưa có mẫu số thì ghi “Chưa có dữ liệu”, không ghi 0%."><RateGrid rates={d.conversion} previous={d.previous} /></Card>
        <RatesChart months={d.by_month} />
        <Card title="So sánh 6 tháng gần nhất" hint={`Đến ${day(filters.to)}`}><MonthsTable months={d.by_month} /></Card></>}</Loaded>
      <PerformanceCards source={source} filters={filters} />
      {funnel.data && <Card title="Ứng viên tự bỏ cuộc theo bước"><WithdrawalsTable rows={funnel.data.withdrawals} /></Card>}
    </div>
  );
}

function SourcesTab({ source, filters }: { source: Source; filters: Filters }) {
  const query = useReport<Head & { by_source: SourceRow[] }>(source, "candidates", { ...filters, basis: undefined });
  return <Loaded query={query}>{(d) => <><TrackingNote head={d} /><SourcesChart rows={d.by_source} /><Card title="Chi tiết theo nguồn" hint="Theo liên kết mà ứng viên bấm vào để đến C-Co. Hồ sơ nộp trước khi có tính năng này ghi là chưa xác định."><SourcesTable rows={d.by_source} /></Card></>}</Loaded>;
}

export function EfficiencyStats({ e, costs = true }: { e: Efficiency; costs?: boolean }) {
  const days = (n: number | null) => (n == null ? undefined : `${num(n)} ngày`);
  return (
    <>
      <Card title="Hiệu quả tuyển dụng"><Stats columns="sm:grid-cols-3" items={[
        { label: "Thời gian tuyển trung bình", value: e.average_time_to_hire, text: days(e.average_time_to_hire), note: "từ lúc nộp hồ sơ đến lúc được tuyển" },
        { label: "Thời gian lấp đầy vị trí", value: e.average_time_to_fill, text: days(e.average_time_to_fill), note: "từ lúc đăng tin đến lúc tuyển đủ" },
        { label: "Đáp ứng nhu cầu tuyển", value: e.job_fulfillment_rate, text: pct(e.job_fulfillment_rate), note: "đã tuyển ÷ số cần của các tin hiển thị trong kỳ, tin tuyển vượt không bù cho tin thiếu" },
        { label: "Tin hiển thị trong kỳ", value: e.jobs_in_period }, { label: "Hồ sơ mỗi tin", value: e.applications_per_job }, { label: "Người được tuyển mỗi tin", value: e.hired_per_job },
      ]} /></Card>
      {costs && <Card title="Chi phí tuyển dụng" hint="Tổng chi trong kỳ chia cho số lượng phát sinh trong cùng kỳ. Không tính được khi lọc theo nguồn hoặc phòng ban."><Stats columns="sm:grid-cols-3" items={([
        ["Tổng chi phí", e.total_cost], ["Mỗi lượt bấm vào tin (chi phí quảng cáo)", e.cost_per_click], ["Mỗi hồ sơ", e.cost_per_application], ["Mỗi CV đạt", e.cost_per_valid_application], ["Mỗi lượt phỏng vấn", e.cost_per_interview], ["Mỗi người được tuyển", e.cost_per_hire],
      ] as const).map(([label, value]) => ({ label, value, text: vnd(value) }))} /></Card>}
    </>
  );
}

function EfficiencyTab({ source, filters, options, costs }: { source: Source; filters: Filters; options: Options | undefined; costs: boolean }) {
  const query = useReport<Head & { efficiency: Efficiency; withdrawals: Withdrawal[] }>(source, "efficiency", { ...filters, basis: undefined });
  return <Loaded query={query}>{(d) => <><EfficiencyStats e={d.efficiency} costs={costs} />{costs && <Costs source={source} filters={filters} options={options} />}</>}</Loaded>;
}

function Costs({ source, filters, options }: { source: Source; filters: Filters; options: Options | undefined }) {
  const costs = useReport<{ items: Cost[] }>({ ...source, jobId: undefined }, "costs", { from: filters.from, to: filters.to });
  const actions = useCostActions(source);
  const { toast } = useToast();
  const blank = { category: "advertising", amount: "", spent_on: today(), job: source.jobId ?? "", note: "" };
  const [form, setForm] = useState(blank);
  const only = source.jobId ?? filters.job_id;
  const items = (costs.data?.items ?? []).filter((c) => !only || c.job_id === only);
  const fail = (e: Error) => toast({ title: "Không lưu được", description: e.message, variant: "destructive" });
  function add(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(form.amount.replace(/\D/g, ""));
    if (!amount) { toast({ title: "Nhập số tiền", variant: "destructive" }); return; }
    actions.add.mutate({ category: form.category, amount, spent_on: form.spent_on, job_id: form.job || null, note: form.note.trim() || null }, { onSuccess: () => { setForm(blank); toast({ title: "Đã ghi khoản chi" }); }, onError: fail });
  }
  return (
    <Card title="Các khoản chi trong kỳ" hint="Doanh nghiệp tự nhập. Chi phí chung không gắn với tin nào sẽ không tính vào thống kê của từng tin.">
      {options?.can_edit && (
        <form onSubmit={add} className="mb-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-6">
          <Field label="Loại chi phí"><select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{Object.entries(COST_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Số tiền (đồng)" required><input inputMode="numeric" className={inputClass} value={form.amount} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "").slice(0, 12)); setForm({ ...form, amount: n ? num(n) : "" }); }} /></Field>
          <Field label="Ngày chi" required><input type="date" required max={today()} className={inputClass} value={form.spent_on} onChange={(e) => setForm({ ...form, spent_on: e.target.value })} /></Field>
          <Field label="Cho tin"><select className={inputClass} disabled={!!source.jobId} value={form.job} onChange={(e) => setForm({ ...form, job: e.target.value })}><option value="">Chi phí chung</option>{options.jobs.map((j) => <option key={j.job_id} value={j.job_id}>{j.title}</option>)}</select></Field>
          <Field label="Ghi chú"><input className={inputClass} maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
          <div className="flex items-end"><Button type="submit" className="w-full" disabled={actions.add.isPending}>Ghi khoản chi</Button></div>
        </form>
      )}
      <DataTable rows={items} rowKey={(c) => c.id} empty="Chưa nhập khoản chi nào trong kỳ này" columns={[
        { label: "Loại chi phí", value: (c) => <><span className="font-medium text-slate-900">{COST_LABEL[c.category] ?? c.category}</span>{c.note && <span className="block text-xs text-slate-500">{c.note}</span>}</> },
        { label: "Ngày chi", left: true, value: (c) => day(c.spent_on) }, { label: "Cho tin", left: true, value: (c) => c.job_title ?? "Chi phí chung" }, { label: "Số tiền", value: (c) => vnd(c.amount) },
        ...(options?.can_edit ? [{ label: "Xóa", value: (c: Cost) => <button type="button" aria-label={`Xóa khoản chi ${vnd(c.amount)}`} className="text-slate-500 hover:text-red-600" onClick={() => window.confirm("Xóa khoản chi này?") && actions.remove.mutate(c.id, { onError: fail })}><Trash2 className="ml-auto h-4 w-4" /></button> }] : []),
      ]} />
    </Card>
  );
}
