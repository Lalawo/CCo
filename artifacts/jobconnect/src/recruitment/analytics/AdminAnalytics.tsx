/** Thống kê toàn hệ thống, with drill-down to one company or school and one of its postings. */
import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { Download } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { PageTitle, inputClass } from "../shared";
import { exportWorkbook, jobSheet, num, pct, useReport, type AdminOverview, type CompanyKpis, type CompanyRow, type Conversion, type Efficiency, type Filters, type FunnelStep, type Head, type JobKpis, type JobRow, type SourceRow, type Withdrawal } from "./data";
import CompanyReport, { EfficiencyStats, Loaded, PeriodStats } from "./CompanyReport";
import SchoolReport, { type SchoolRow } from "./SchoolReport";
import { BasisSwitch, Card, DataTable, FilterBar, FunnelChart, JobsTable, MonthsTable, RateGrid, SourcesTable, Stats, Tabs, TrackingNote, TrendChart, WithdrawalsTable, useFilters } from "./parts";

const ROOT = { root: "/admin/analytics" };
const BASE = "/super-admin/analytics";
const TABS: [string, string][] = [["tong-quan", "Tổng quan"], ["doanh-nghiep", "Doanh nghiệp"], ["truong", "Trường học"], ["tin", "Tin tuyển dụng"], ["ung-tuyen", "Ứng tuyển"], ["doanh-thu", "Doanh thu"]];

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
  const tab = TABS.some(([key]) => key === state.tab) ? state.tab! : "tong-quan";
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Thống kê toàn hệ thống" subtitle="Không tính doanh nghiệp và tin mẫu. Theo giờ Việt Nam." />
      <FilterBar state={state} bySource={tab !== "truong" && tab !== "doanh-thu"} />
      <Tabs tabs={TABS} value={tab} onChange={(key) => state.set({ muc: key === "tong-quan" ? undefined : key })} />
      {tab === "tong-quan" && <OverviewTab filters={state.filters} />}
      {tab === "doanh-nghiep" && <CompaniesTab filters={state.filters} periodQuery={state.periodQuery} />}
      {tab === "truong" && <SchoolsTab filters={state.filters} periodQuery={state.periodQuery} />}
      {tab === "tin" && <JobsTab filters={state.filters} periodQuery={state.periodQuery} />}
      {tab === "ung-tuyen" && <div className="space-y-4"><BasisSwitch state={state} /><RecruitmentTab filters={state.filters} /></div>}
      {tab === "doanh-thu" && <RevenueTab filters={state.filters} />}
    </div>
  );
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

function OverviewTab({ filters }: { filters: Filters }) {
  const query = useReport<AdminOverview>(ROOT, "overview", { ...filters, basis: undefined });
  return (
    <Loaded query={query}>{(d) => <>
      <TrackingNote head={d} />
      <Card title="Doanh nghiệp"><CompanyCards k={d.companies} /></Card>
      <JobCards k={d.jobs} />
      <Card title="Ứng viên"><Stats columns="sm:grid-cols-3" items={[{ label: "Tổng ứng viên", value: d.candidates.total_candidates }, { label: "Mới trong kỳ", value: d.candidates.new_candidates }, { label: "Có hoạt động trong kỳ", value: d.candidates.active_candidates }]} /></Card>
      <PeriodStats data={d} />
      <div className="grid gap-4 lg:grid-cols-2"><TrendChart title="Lượt xem tin" points={d.series.points} unit={d.series.unit} field="total_views" /><TrendChart title="Hồ sơ ứng tuyển" points={d.series.points} unit={d.series.unit} field="total_applications" /></div>
    </>}</Loaded>
  );
}

function CompaniesTab({ filters, periodQuery }: { filters: Filters; periodQuery: string }) {
  const [q, setQ] = useState("");
  const query = useReport<Head & { companies: CompanyKpis; previous: Partial<CompanyKpis>; items: CompanyRow[] }>(ROOT, "companies", { ...filters, basis: undefined, q });
  return (
    <Loaded query={query}>{(d) => <>
      <Card title="Doanh nghiệp"><CompanyCards k={d.companies} previous={d.previous} /></Card>
      <Card title="Kết quả theo doanh nghiệp" hint="Tối đa 100 doanh nghiệp có nhiều hồ sơ nhất trong kỳ. Bấm vào tên để xem chi tiết."
        action={<SearchBox label="Tìm doanh nghiệp" onSearch={setQ} />}>
        <DataTable rows={d.items} rowKey={(c) => c.company_id} empty="Không tìm thấy doanh nghiệp" columns={[
          { label: "Doanh nghiệp", value: (c) => <><Link href={`${BASE}/companies/${c.company_id}?${periodQuery}`} className="font-semibold text-slate-900 hover:underline">{c.name}</Link><span className="block text-xs text-slate-500">{[c.status === "active" ? "Đã xác minh" : "Chưa xác minh", !c.registered && "Chưa có người quản lý", c.province].filter(Boolean).join(" · ")}</span></> },
          { label: "Tin đang hiển thị", value: (c) => num(c.active_jobs) }, { label: "Người xem", value: (c) => num(c.metrics.unique_viewers) }, { label: "Hồ sơ", value: (c) => num(c.metrics.total_applications) }, { label: "CV đạt", value: (c) => num(c.metrics.valid_applications) },
          { label: "Đã phỏng vấn", value: (c) => num(c.metrics.interview_attended) }, { label: "Được tuyển", value: (c) => num(c.metrics.hired) }, { label: "Đã đi làm", value: (c) => num(c.metrics.started) },
          { label: "Xem → ứng tuyển", value: (c) => pct(c.conversion.view_to_apply_rate) }, { label: "Tuyển thành công", value: (c) => pct(c.conversion.hire_rate) },
        ]} /></Card>
    </>}</Loaded>
  );
}

function SearchBox({ label, onSearch }: { label: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState("");
  return <form onSubmit={(e) => { e.preventDefault(); onSearch(text.trim()); }} className="flex gap-2"><input aria-label={label} placeholder="Tìm theo tên" className={`${inputClass} !w-48`} value={text} onChange={(e) => setText(e.target.value)} /><Button type="submit" size="sm" variant="outline">Tìm</Button></form>;
}

function SchoolsTab({ filters, periodQuery }: { filters: Filters; periodQuery: string }) {
  const [q, setQ] = useState("");
  const query = useReport<{ items: SchoolRow[] }>(ROOT, "schools", { from: filters.from, to: filters.to, q });
  return (
    <Loaded query={query}>{(d) => (
      <Card title="Kết quả theo trường" hint="Tối đa 60 trường có người quản trị hoặc có sinh viên trên hệ thống. Bấm vào tên để xem chi tiết." action={<SearchBox label="Tìm trường" onSearch={setQ} />}>
        <DataTable rows={d.items} rowKey={(s) => s.school_id} empty="Không tìm thấy trường" columns={[
          { label: "Trường", value: (s) => <><Link href={`${BASE}/schools/${s.school_id}?${periodQuery}`} className="font-semibold text-slate-900 hover:underline">{s.name}</Link><span className="block text-xs text-slate-500">{[!s.managed && "Chưa có người quản trị", s.province].filter(Boolean).join(" · ")}</span></> },
          { label: "Sinh viên có hồ sơ", value: (s) => num(s.students.students_with_profile) }, { label: "Đăng ký thực tập", value: (s) => num(s.internships.registered) }, { label: "Có nơi thực tập", value: (s) => num(s.internships.confirmed) }, { label: "Tỷ lệ có nơi", value: (s) => pct(s.internships.placement_rate) },
          { label: "Sinh viên ứng tuyển", value: (s) => num(s.careers.applied) }, { label: "Được tuyển", value: (s) => num(s.careers.hired) }, { label: "Câu hỏi tuyển sinh", value: (s) => num(s.admissions.inquiries) }, { label: "Nhập học", value: (s) => num(s.admissions.enrolled) },
        ]} />
      </Card>)}</Loaded>
  );
}

function JobsTab({ filters, periodQuery }: { filters: Filters; periodQuery: string }) {
  const query = useReport<Head & { jobs: JobKpis; items: JobRow[] }>(ROOT, "jobs", { ...filters, basis: undefined });
  return (
    <Loaded query={query}>{(d) => <>
      <TrackingNote head={d} /><JobCards k={d.jobs} />
      <Card title="Hiệu quả từng tin" hint="Tối đa 200 tin có nhiều hồ sơ nhất trong kỳ." action={<Button size="sm" variant="outline" onClick={() => void exportWorkbook(`thong-ke-tin_${filters.from}_${filters.to}`, [jobSheet(d.items)])}><Download className="mr-1.5 h-4 w-4" />Xuất Excel</Button>}>
        <JobsTable jobs={d.items} link={(j, text) => <>{j.company_id ? <Link href={`${BASE}/companies/${j.company_id}/jobs/${j.job_id}?${periodQuery}`} className="hover:underline">{text}</Link> : text}<span className="block text-xs text-slate-600">{j.owner_name}</span></>} /></Card>
    </>}</Loaded>
  );
}

function RecruitmentTab({ filters }: { filters: Filters }) {
  const query = useReport<Conversion & { steps: FunnelStep[]; withdrawals: Withdrawal[]; by_source: SourceRow[]; efficiency: Efficiency }>(ROOT, "recruitment", filters);
  return (
    <Loaded query={query}>{(d) => <>
      <TrackingNote head={d} />
      <Card title="Phễu tuyển dụng"><FunnelChart steps={d.steps} /></Card>
      <Card title="Tỷ lệ chuyển đổi" hint="Chưa có mẫu số thì ghi “Chưa có dữ liệu”, không ghi 0%."><RateGrid rates={d.conversion} previous={d.previous} /></Card>
      <Card title="Ứng viên đến từ đâu"><SourcesTable rows={d.by_source} /></Card>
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
