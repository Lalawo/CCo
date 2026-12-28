/** Thống kê toàn hệ thống, with drill-down to one company or school and one of its postings. */
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "wouter";
import { Download, Search, X } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { LEVEL_LABEL, PageTitle, inputClass } from "../shared";
import { KIND_LABEL, SOURCE_LABEL, exportWorkbook, jobSheet, num, pct, useReport, type AdminOverview, type BreakdownRow, type Growth, type GroupFilters, type Dimension, type DimensionChoices, type DimensionFilters, type CompanyKpis, type CompanyRow, type Conversion, type Efficiency, type Filters, type FunnelStep, type Head, type JobKpis, type JobRow, type SourceRow, type Withdrawal } from "./data";
import CompanyReport, { EfficiencyStats, Loaded, PeriodStats } from "./CompanyReport";
import { CompanyMoves, AdminReport } from "./AdminReport";
import { CrossView, DimensionSelects, REGION_LABEL, DimensionView, PerformanceCards } from "./DimensionReport";
import AdminDashboard from "./AdminDashboard";
import { BrandingTab, TargetsTab, UsersTab } from "./growth";
import { MarketTab, MarketingTab, SavedReports, TalentSection } from "./market";
import SchoolReport, { type SchoolRow } from "./SchoolReport";
import { BasisSwitch, Card, RankedChart, RatesChart, RECRUITMENT_MEASURES, SourcesChart, DataTable, FilterBar, FunnelChart, JobsTable, MonthsTable, RateGrid, SourcesTable, Stats, Tabs, TrackingNote, TrendChart, WithdrawalsTable, useFilters, type FilterState } from "./parts";

const ROOT = { root: "/admin/analytics" };
export const BASE = "/super-admin/analytics";
const TABS: [string, string][] = [["vai-tro", "Theo vai trò"], ["tong-quan", "Tổng quan"], ["muc-tieu", "Mục tiêu"], ["nguoi-dung", "Người dùng"], ["doanh-nghiep", "Doanh nghiệp"], ["thuong-hieu", "Thương hiệu"], ["thi-truong", "Thị trường"], ["nganh", "Ngành nghề"], ["vi-tri", "Vị trí"], ["dia-diem", "Địa điểm"], ["ung-tuyen", "Hiệu quả tuyển dụng"], ["phan-tich", "Phân tích kết hợp"], ["tin", "Tin tuyển dụng"], ["truong", "Trường học"], ["marketing", "Marketing"], ["doanh-thu", "Doanh thu"], ["bao-cao", "Báo cáo"]];
/** Tabs whose filters are about the postings themselves: their industry, position and place of work. */
const ABOUT_POSTINGS = ["nganh", "vi-tri", "dia-diem", "ung-tuyen", "phan-tich", "bao-cao"];
/** Tabs that are not about postings, so the filters on who posts and where from say nothing there. */
const NOT_POSTINGS = ["truong", "doanh-thu", "marketing", "nguoi-dung", "muc-tieu"];
/** Tabs about companies, whatever kind of owner was picked elsewhere. */
const ABOUT_COMPANIES = ["doanh-nghiep", "thuong-hieu"];
const CROSSED: Dimension[] = ["job_industry", "function_group", "function", "level", "job_province", "region", "company"];

export default function AdminAnalytics() {
  return <SuperAdminLayout><System /></SuperAdminLayout>;
}
export function AdminCompanyAnalytics() {
  const { companyId = "", jobId } = useParams<{ companyId: string; jobId?: string }>();
  const own = `${BASE}/companies/${companyId}`;
  return (
    <SuperAdminLayout>
      <CompanyReport key={`${companyId}:${jobId ?? ""}`} source={{ root: `/admin/analytics/company/${encodeURIComponent(companyId)}`, jobId }} base={own}
        back={jobId ? { href: `${own}?muc=tin`, label: "Tất cả tin của doanh nghiệp" } : { href: `${BASE}?muc=doanh-nghiep`, label: "Tất cả doanh nghiệp" }} />
    </SuperAdminLayout>
  );
}

export function AdminSchoolAnalytics() {
  const { schoolId = "", jobId } = useParams<{ schoolId: string; jobId?: string }>();
  const own = `${BASE}/schools/${schoolId}`, root = `/admin/analytics/school/${encodeURIComponent(schoolId)}`;
  const [path] = useLocation();
  return (
    <SuperAdminLayout>
      {path.includes("/jobs") ? <CompanyReport key={path} source={{ root: `${root}/recruitment`, jobId }} optionsRoot={root} base={own} back={{ href: `${own}?muc=tin`, label: "Thống kê của trường" }} />
        : <SchoolReport key={path} source={{ root }} base={own} back={{ href: `${BASE}?muc=truong`, label: "Tất cả trường" }} />}
    </SuperAdminLayout>
  );
}

function System() {
  const state = useFilters();
  const { group, about, set } = state;
  const choices = useReport<DimensionChoices>(ROOT, "filters", {});
  const tab = TABS.some(([key]) => key === state.tab) ? state.tab! : TABS[0]![0];
  const postings = ABOUT_POSTINGS.includes(tab);
  const recruiting = !NOT_POSTINGS.includes(tab), companiesOnly = ABOUT_COMPANIES.includes(tab), narrowed = tab === "truong" || recruiting;
  // The companies tab is about companies whatever was picked elsewhere.
  const filters: AdminFilters = postings ? { ...state.filters, ...about } : { ...state.filters, ...group, ...(companiesOnly ? { owner: undefined } : {}) };
  const select = `${inputClass} !w-auto max-w-[220px]`;
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Thống kê toàn hệ thống" subtitle="Không tính doanh nghiệp và tin mẫu. Theo giờ Việt Nam." actions={<PartnerSearch periodQuery={state.periodQuery} />} />
      {tab === "thi-truong" && <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden" role="group" aria-label="Bộ lọc"><DimensionSelects state={state} choices={choices.data} functions={false} /><SavedReports source={ROOT} /></div>}
      {tab !== "muc-tieu" && tab !== "thi-truong" && <FilterBar state={state} bySource={recruiting && tab !== "thuong-hieu"} byKind={recruiting && tab !== "thuong-hieu"}>
        {postings ? <><DimensionSelects state={state} choices={choices.data} /><CompanyFilter state={state} /></> : <>
        {recruiting && !companiesOnly && <select aria-label="Đơn vị đăng tin" className={select} value={group.owner ?? ""} onChange={(e) => set({ donvi: e.target.value, ...(e.target.value === "school" ? { nganh: undefined } : {}) })}>
          <option value="">Doanh nghiệp và trường</option><option value="company">Chỉ doanh nghiệp</option><option value="school">Chỉ trường</option></select>}
        {recruiting && filters.owner !== "school" && <select aria-label="Ngành của doanh nghiệp" className={select} value={group.industry_id ?? ""} onChange={(e) => set({ nganh: e.target.value })}>
          <option value="">Mọi ngành</option>{choices.data?.industries.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>}
        {narrowed && <select aria-label="Tỉnh thành của đơn vị" className={select} value={group.province_id ?? ""} onChange={(e) => set({ tinh: e.target.value })}>
          <option value="">Mọi tỉnh thành</option>{choices.data?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}</>}
        {narrowed && (Object.values(postings ? about : group).some(Boolean) || state.filters.kind || state.filters.source) && <Button size="sm" variant="ghost" onClick={() => set({ donvi: undefined, nganh: undefined, tinh: undefined, vt: undefined, cap: undefined, vung: undefined, dn: undefined, loai: undefined, nguon: undefined })}>Xóa bộ lọc</Button>}
        <SavedReports source={ROOT} />
      </FilterBar>}
      <Tabs tabs={TABS} value={tab} onChange={(key) => state.set({ muc: key === TABS[0]![0] ? undefined : key })} />
      {tab === "vai-tro" && <AdminDashboard filters={filters} state={state} />}
      {tab === "tong-quan" && <OverviewTab filters={filters} />}
      {tab === "doanh-nghiep" && <CompaniesTab filters={filters} state={state} />}
      {tab === "muc-tieu" && <TargetsTab source={ROOT} />}
      {tab === "nguoi-dung" && <UsersTab root={ROOT} filters={state.filters} />}
      {tab === "thuong-hieu" && <BrandingTab source={ROOT} filters={filters} link={(id) => `${BASE}/companies/${id}?muc=thuong-hieu&${state.periodQuery}`} />}
      {tab === "thi-truong" && <MarketTab source={ROOT} about={about} state={state} />}
      {tab === "marketing" && <MarketingTab root={ROOT} filters={state.filters} />}
      {tab === "nganh" && <DimensionView key={tab} platform source={ROOT} filters={filters} state={state} options={["job_industry"]} />}
      {tab === "vi-tri" && <DimensionView key={tab} platform source={ROOT} filters={filters} state={state} options={["function_group", "function", "level"]} />}
      {tab === "dia-diem" && <DimensionView key={tab} platform source={ROOT} filters={filters} state={state} options={["job_province", "region"]} />}
      {tab === "phan-tich" && <CrossView platform source={ROOT} filters={filters} state={state} options={CROSSED} />}
      {tab === "bao-cao" && <AdminReport filters={filters} state={state} scope={[
        choices.data?.industries.find((i) => String(i.id) === about.job_industry_id)?.name, choices.data?.functions.find((f) => String(f.id) === about.function_id)?.name, LEVEL_LABEL[about.level as keyof typeof LEVEL_LABEL], REGION_LABEL[about.region ?? ""],
        choices.data?.provinces.find((p) => String(p.id) === about.job_province_id)?.name, about.company && "một doanh nghiệp, tên ở bảng Theo doanh nghiệp", KIND_LABEL[state.filters.kind ?? ""], SOURCE_LABEL[state.filters.source ?? ""]].filter(Boolean).join(", ")} />}
      {tab === "truong" && <SchoolsTab filters={filters} periodQuery={state.periodQuery} />}
      {tab === "tin" && <JobsTab filters={filters} periodQuery={state.periodQuery} />}
      {tab === "ung-tuyen" && <div className="space-y-4"><BasisSwitch state={state} /><PerformanceCards source={ROOT} filters={filters} /><RecruitmentTab filters={filters} /><TalentSection source={ROOT} filters={filters} /></div>}
      {tab === "doanh-thu" && <RevenueTab filters={state.filters} />}
    </div>
  );
}

export type AdminFilters = Filters & GroupFilters & DimensionFilters;
type Partner = { type: "company" | "school"; id: number; name: string; province: string | null };
/** Goes straight to the report of one company or school, for the period already chosen. */
function PartnerSearch({ periodQuery }: { periodQuery: string }) {
  return <UnitSearch label="Mở báo cáo của một doanh nghiệp hoặc trường" placeholder="Mở báo cáo doanh nghiệp, trường" className="w-[calc(100vw-2rem)] max-w-md print:hidden sm:w-80"
    entry={(p, body, className) => <Link href={`${BASE}/${p.type === "company" ? "companies" : "schools"}/${p.id}?muc=trao-doi&${periodQuery}`} className={className}>{body}</Link>} />;
}
/** Narrows the figures to the postings of one company, next to the other filters. */
function CompanyFilter({ state }: { state: FilterState }) {
  const id = state.about.company;
  const company = useReport<{ company: { name: string } }>({ root: `/admin/analytics/company/${encodeURIComponent(id ?? "")}` }, "filters", {}, !!id);
  if (id) return <button type="button" onClick={() => state.set({ dn: undefined })} className="inline-flex max-w-[260px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800"><span className="truncate">{company.data?.company.name ?? "Một doanh nghiệp"}</span><X className="h-4 w-4 shrink-0" aria-label="Bỏ lọc doanh nghiệp" /></button>;
  return <UnitSearch only="company" label="Lọc theo doanh nghiệp" placeholder="Mọi doanh nghiệp" className="w-[220px]" entry={(p, body, className, done) => <button type="button" className={`${className} w-full text-left`} onClick={() => { done(); state.set({ dn: String(p.id) }); }}>{body}</button>} />;
}
function UnitSearch({ label, placeholder, className, only, entry }: { label: string; placeholder: string; className: string; only?: Partner["type"]; entry: (p: Partner, body: ReactNode, className: string, done: () => void) => ReactNode }) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => { const wait = window.setTimeout(() => setQ(text.trim()), 300); return () => window.clearTimeout(wait); }, [text]);
  const found = useReport<{ items: Partner[] }>(ROOT, "partners", { q }, q.length >= 2);
  const items = found.data?.items.filter((p) => !only || p.type === only);
  const open = text.trim().length >= 2 && q.length >= 2;
  return (
    <div className={`relative ${className}`} onKeyDown={(e) => e.key === "Escape" && setText("")}>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <input type="search" aria-label={label} placeholder={placeholder} className={`${inputClass} !pl-9`} value={text} onChange={(e) => setText(e.target.value)} />
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-lg">
          {found.isError ? <p className="p-3 text-red-700" role="alert">{found.error.message}</p> : !items ? <p className="p-3 text-slate-500">Đang tìm…</p> : !items.length ? <p className="p-3 text-slate-500">Không tìm thấy đơn vị nào.</p> : <ul>
            {items.map((p) => <li key={`${p.type}:${p.id}`}>{entry(p, <>
              <span className="block font-semibold text-slate-900">{p.name}</span><span className="block text-xs text-slate-500">{[p.type === "company" ? "Doanh nghiệp" : "Trường", p.province].filter(Boolean).join(" · ")}</span></>, "block rounded-lg px-3 py-2 hover:bg-slate-50 focus:bg-slate-50", () => setText(""))}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}

export function BreakdownChart({ by, title, filters }: { by: "industry" | "province" | "kind"; title: string; filters: AdminFilters }) {
  const query = useReport<{ items: BreakdownRow[] }>(ROOT, "breakdown", { ...filters, basis: undefined, by });
  const unknown = by === "industry" ? (filters.owner === "company" ? "Chưa rõ ngành" : "Trường hoặc chưa rõ ngành") : "Chưa rõ";
  return <Loaded query={query}>{(d) => <RankedChart title={title} rows={d.items} measures={RECRUITMENT_MEASURES} item={(r) => ({ key: r.key ?? "", label: r.name ?? KIND_LABEL[r.key ?? ""] ?? unknown })} />}</Loaded>;
}

function CompanyCards({ k, previous }: { k: CompanyKpis; previous?: Partial<CompanyKpis> }) {
  return <Stats items={[
    { label: "Tổng doanh nghiệp", value: k.total_companies, note: `${num(k.registered_companies)} có người quản lý tài khoản` }, { label: "Mới trong kỳ", value: k.new_companies, before: previous?.new_companies },
    { label: "Có hoạt động trong kỳ", value: k.active_companies, before: previous?.active_companies, note: "đăng tin, xử lý hồ sơ hoặc mở sự kiện" }, { label: "Không hoạt động trong kỳ", value: k.inactive_companies },
    { label: "Đã xác minh", value: k.verified_companies }, { label: "Chưa xác minh", value: k.unverified_companies }, { label: "Dùng gói trả phí", value: k.paid_companies }, { label: "Dùng miễn phí", value: k.free_companies },
    { label: "Gia hạn dịch vụ", value: k.renewed_companies }, { label: "Dừng dịch vụ", value: k.churned_companies },
  ]} />;
}
function JobCards({ k }: { k: JobKpis }) {
  return (
    <>
      <Card title="Tin hiện có" hint="Tính đến lúc này."><Stats columns="sm:grid-cols-5" items={[
        { label: "Tổng số tin", value: k.current.total_jobs }, { label: "Đang hiển thị", value: k.current.published_jobs }, { label: "Chờ duyệt", value: k.current.pending_jobs }, { label: "Tin nổi bật", value: k.current.featured_jobs },
        { label: "Tin mỗi doanh nghiệp", value: k.current.average_jobs_per_company },
      ]} /></Card>
      <Card title="Biến động trong kỳ"><Stats columns="sm:grid-cols-3" items={[
        { label: "Tin mới đăng", value: k.period.new_jobs }, { label: "Được duyệt", value: k.period.approved_jobs }, { label: "Bị từ chối", value: k.period.rejected_jobs }, { label: "Hết hạn", value: k.period.expired_jobs },
        { label: "Đã đóng", value: k.period.closed_jobs }, { label: "Bị báo cáo", value: k.period.reported_jobs },
      ]} /></Card>
    </>
  );
}

function OverviewTab({ filters }: { filters: AdminFilters }) {
  const grouped = !!(filters.owner || filters.industry_id || filters.province_id || filters.kind);
  const query = useReport<AdminOverview & { growth: Growth }>(ROOT, "overview", { ...filters, basis: undefined });
  return (
    <Loaded query={query}>{(d) => <>
      <TrackingNote head={d} />
      <div className="grid gap-4 lg:grid-cols-2">
        <TrendChart title="Lượt xem tin" points={d.series.points} unit={d.series.unit} field="total_views" /><TrendChart title="Hồ sơ ứng tuyển" points={d.series.points} unit={d.series.unit} field="total_applications" />
        <TrendChart title="Lượt phỏng vấn" points={d.series.points} unit={d.series.unit} field="interview_attended" /><TrendChart title="Người được tuyển" points={d.series.points} unit={d.series.unit} field="hired" />
        <TrendChart title="Tin mới đăng" points={d.growth.points} unit={d.growth.unit} field="new_jobs" />{!grouped && <TrendChart title="Ứng viên mới" points={d.growth.points} unit={d.growth.unit} field="new_candidates" />}
      </div>
      {filters.owner !== "school" && <Card title="Doanh nghiệp"><CompanyCards k={d.companies} /></Card>}
      <JobCards k={d.jobs} />
      {!grouped && <Card title="Ứng viên"><Stats columns="sm:grid-cols-3" items={[{ label: "Tổng ứng viên", value: d.candidates.total_candidates }, { label: "Mới trong kỳ", value: d.candidates.new_candidates }, { label: "Có hoạt động trong kỳ", value: d.candidates.active_candidates }]} /></Card>}
      <PeriodStats data={d} />
    </>}</Loaded>
  );
}

function CompaniesTab({ filters, state }: { filters: AdminFilters; state: FilterState }) {
  const { periodQuery } = state;
  const [q, setQ] = useState("");
  const query = useReport<Head & { companies: CompanyKpis; previous: Partial<CompanyKpis>; items: CompanyRow[] }>(ROOT, "companies", { ...filters, basis: undefined, q });
  return (
    <div className="space-y-4"><Loaded query={query}>{(d) => <>
      <Card title="Doanh nghiệp"><CompanyCards k={d.companies} previous={d.previous} /></Card>
      <CompanyMoves filters={filters} periodQuery={periodQuery} />
      <div className="grid gap-4 lg:grid-cols-2"><BreakdownChart by="industry" title="Theo ngành của doanh nghiệp" filters={{ ...filters, owner: "company" }} /><BreakdownChart by="province" title="Theo tỉnh thành của doanh nghiệp" filters={{ ...filters, owner: "company" }} /></div>
      <Card title="Kết quả theo doanh nghiệp" hint="Tối đa 100 doanh nghiệp có nhiều hồ sơ nhất trong kỳ. Bấm vào tên để xem chi tiết."
        action={<SearchBox label="Tìm doanh nghiệp" onSearch={setQ} />}>
        <DataTable rows={d.items} rowKey={(c) => c.company_id} empty="Không tìm thấy doanh nghiệp" columns={[
          { label: "Doanh nghiệp", value: (c) => <><Link href={`${BASE}/companies/${c.company_id}?${periodQuery}`} className="font-semibold text-slate-900 hover:underline">{c.name}</Link><span className="block text-xs text-slate-500">{[c.status === "active" ? "Đã xác minh" : "Chưa xác minh", !c.registered && "Chưa có người quản lý", c.province].filter(Boolean).join(" · ")}</span></> },
          { label: "Tin đang hiển thị", value: (c) => num(c.active_jobs) }, { label: "Người xem", value: (c) => num(c.metrics.unique_viewers) }, { label: "Hồ sơ", value: (c) => num(c.metrics.total_applications) }, { label: "CV đạt", value: (c) => num(c.metrics.valid_applications) },
          { label: "Đã phỏng vấn", value: (c) => num(c.metrics.interview_attended) }, { label: "Được tuyển", value: (c) => num(c.metrics.hired) }, { label: "Đã đi làm", value: (c) => num(c.metrics.started) },
          { label: "Xem → ứng tuyển", value: (c) => pct(c.conversion.view_to_apply_rate) }, { label: "Tuyển thành công", value: (c) => pct(c.conversion.hire_rate) },
        ]} /></Card>
    </>}</Loaded>
    <DimensionView platform table={false} source={ROOT} filters={{ ...filters, owner: "company" }} state={state} options={["company"]} link={(g) => `${BASE}/companies/${g.key}?${periodQuery}`} /></div>
  );
}

function SearchBox({ label, onSearch }: { label: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState("");
  return <form onSubmit={(e) => { e.preventDefault(); onSearch(text.trim()); }} className="flex gap-2"><input aria-label={label} placeholder="Tìm theo tên" className={`${inputClass} !w-48`} value={text} onChange={(e) => setText(e.target.value)} /><Button type="submit" size="sm" variant="outline">Tìm</Button></form>;
}

function SchoolsTab({ filters, periodQuery }: { filters: AdminFilters; periodQuery: string }) {
  const [q, setQ] = useState("");
  const query = useReport<{ items: SchoolRow[] }>(ROOT, "schools", { from: filters.from, to: filters.to, province_id: filters.province_id, q });
  const item = (s: SchoolRow) => ({ key: String(s.school_id), label: s.name, href: `${BASE}/schools/${s.school_id}?${periodQuery}` });
  return (
    <Loaded query={query}>{(d) => <>
      <div className="grid gap-4 lg:grid-cols-2">
        <RankedChart title="Thực tập" rows={d.items} item={item} measures={[{ key: "registered", label: "Đăng ký", unit: "đăng ký", value: (s) => s.internships.registered }, { key: "confirmed", label: "Có nơi, đã xác nhận", unit: "sinh viên có nơi", value: (s) => s.internships.confirmed }, { key: "completed", label: "Hoàn thành", unit: "sinh viên hoàn thành", value: (s) => s.internships.completed }]} />
        <RankedChart title="Việc làm sinh viên" rows={d.items} item={item} measures={[{ key: "applied", label: "Sinh viên ứng tuyển", unit: "sinh viên ứng tuyển", value: (s) => s.careers.applied }, { key: "hired", label: "Được tuyển", unit: "sinh viên được tuyển", value: (s) => s.careers.hired }]} />
        <RankedChart title="Tuyển sinh" rows={d.items} item={item} measures={[{ key: "inquiries", label: "Câu hỏi", unit: "câu hỏi", value: (s) => s.admissions.inquiries }, { key: "applied", label: "Nộp hồ sơ", unit: "người nộp hồ sơ", value: (s) => s.admissions.applied }, { key: "enrolled", label: "Nhập học", unit: "người nhập học", value: (s) => s.admissions.enrolled }]} />
        <RankedChart title="Sinh viên trên C-Co" hint="Tính đến lúc này." rows={d.items} item={item} measures={[{ key: "profile", label: "Có hồ sơ", unit: "sinh viên có hồ sơ", value: (s) => s.students.students_with_profile }, { key: "activated", label: "Đã kích hoạt", unit: "sinh viên đã kích hoạt", value: (s) => s.students.activated_students }]} />
      </div>
      <Card title="Kết quả theo trường" hint="Tối đa 60 trường có người quản trị hoặc có sinh viên trên hệ thống. Bấm vào tên để xem chi tiết." action={<SearchBox label="Tìm trường" onSearch={setQ} />}>
        <DataTable rows={d.items} rowKey={(s) => s.school_id} empty="Không tìm thấy trường" columns={[
          { label: "Trường", value: (s) => <><Link href={`${BASE}/schools/${s.school_id}?${periodQuery}`} className="font-semibold text-slate-900 hover:underline">{s.name}</Link><span className="block text-xs text-slate-500">{[!s.managed && "Chưa có người quản trị", s.province].filter(Boolean).join(" · ")}</span></> },
          { label: "Sinh viên có hồ sơ", value: (s) => num(s.students.students_with_profile) }, { label: "Đăng ký thực tập", value: (s) => num(s.internships.registered) }, { label: "Có nơi thực tập", value: (s) => num(s.internships.confirmed) }, { label: "Tỷ lệ có nơi", value: (s) => pct(s.internships.placement_rate) },
          { label: "Sinh viên ứng tuyển", value: (s) => num(s.careers.applied) }, { label: "Được tuyển", value: (s) => num(s.careers.hired) }, { label: "Câu hỏi tuyển sinh", value: (s) => num(s.admissions.inquiries) }, { label: "Nhập học", value: (s) => num(s.admissions.enrolled) },
        ]} />
      </Card></>}</Loaded>
  );
}

function JobsTab({ filters, periodQuery }: { filters: AdminFilters; periodQuery: string }) {
  const query = useReport<Head & { jobs: JobKpis; items: JobRow[] }>(ROOT, "jobs", { ...filters, basis: undefined });
  return (
    <Loaded query={query}>{(d) => <>
      <TrackingNote head={d} /><JobCards k={d.jobs} />
      <RankedChart title="Tin dẫn đầu" hint="10 tin đứng đầu theo chỉ tiêu đang chọn." rows={d.items} measures={RECRUITMENT_MEASURES} item={(j) => ({ key: j.job_id, label: j.title, note: j.owner_name ?? undefined, href: j.company_id ? `${BASE}/companies/${j.company_id}/jobs/${j.job_id}?${periodQuery}` : undefined })} />
      <div className="grid gap-4 lg:grid-cols-2"><BreakdownChart by="industry" title="Theo ngành của doanh nghiệp" filters={filters} /><BreakdownChart by="kind" title="Theo loại tin" filters={filters} /></div>
      <Card title="Hiệu quả từng tin" hint="Tối đa 200 tin có nhiều hồ sơ nhất trong kỳ." action={<Button size="sm" variant="outline" onClick={() => void exportWorkbook(`thong-ke-tin_${filters.from}_${filters.to}`, [jobSheet(d.items)])}><Download className="mr-1.5 h-4 w-4" />Xuất Excel</Button>}>
        <JobsTable jobs={d.items} link={(j, text) => <>{j.company_id ? <Link href={`${BASE}/companies/${j.company_id}/jobs/${j.job_id}?${periodQuery}`} className="hover:underline">{text}</Link> : text}<span className="block text-xs text-slate-600">{j.owner_name}</span></>} /></Card>
    </>}</Loaded>
  );
}

function RecruitmentTab({ filters }: { filters: AdminFilters }) {
  const query = useReport<Conversion & { steps: FunnelStep[]; withdrawals: Withdrawal[]; by_source: SourceRow[]; efficiency: Efficiency }>(ROOT, "recruitment", filters);
  return (
    <Loaded query={query}>{(d) => <>
      <TrackingNote head={d} />
      <Card title="Phễu tuyển dụng"><FunnelChart steps={d.steps} /></Card>
      <Card title="Tỷ lệ chuyển đổi" hint="Chưa có mẫu số thì ghi “Chưa có dữ liệu”, không ghi 0%."><RateGrid rates={d.conversion} previous={d.previous} /></Card>
      <RatesChart months={d.by_month} />
      <SourcesChart rows={d.by_source} />
      <Card title="Chi tiết theo nguồn"><SourcesTable rows={d.by_source} /></Card>
      <Card title="So sánh 6 tháng gần nhất"><MonthsTable months={d.by_month} /></Card>
      <Card title="Ứng viên tự bỏ cuộc theo bước"><WithdrawalsTable rows={d.withdrawals} /></Card>
      <EfficiencyStats e={d.efficiency} />
    </>}</Loaded>
  );
}

function RevenueTab({ filters }: { filters: Filters }) {
  const query = useReport<{ available: boolean; reason: string; revenue: Record<string, number | null> }>(ROOT, "revenue", { from: filters.from, to: filters.to });
  const labels: [string, string][] = [["total_revenue", "Tổng doanh thu"], ["job_posting_revenue", "Đăng tin"], ["vip_revenue", "Tin VIP"], ["subscription_revenue", "Gói dịch vụ"], ["advertising_revenue", "Quảng cáo"], ["total_orders", "Tổng đơn hàng"],
    ["paid_orders", "Đơn đã thanh toán"], ["pending_payments", "Chờ thanh toán"], ["refunded_amount", "Đã hoàn tiền"], ["average_revenue_per_company", "Doanh thu mỗi doanh nghiệp"]];
  return <Loaded query={query}>{(d) => <Card title="Doanh thu" hint={d.available ? undefined : `${d.reason} Các ô sẽ có số khi phần bán gói dịch vụ đi vào hoạt động.`}><Stats columns="sm:grid-cols-5" items={labels.map(([key, label]) => ({ label, value: d.revenue[key] ?? null }))} /></Card>}</Loaded>;
}
