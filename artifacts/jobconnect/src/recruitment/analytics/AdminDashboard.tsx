/** Bảng điều khiển toàn hệ thống theo vai trò: ban giám đốc, kinh doanh, vận hành. */
import { Link } from "wouter";
import { BASE, BreakdownChart, type AdminFilters } from "./AdminAnalytics";
import { Loaded } from "./CompanyReport";
import { AttentionJobs, Backlog, Demand, HireSources, HiresAndOffers, Pair, Readings, SourceQuality, StepTimes, TimeToHire } from "./CompanyDashboard";
import { IndexCards } from "./market";
import { ConnectionsCard, CustomersCard, HealthCard, ServiceSection, TargetsNow } from "./growth";
import { AgeBars, Donut, MonthColumns } from "./charts";
import { day, num, pct, useReport, type AccountState, type Accounts, type AdminOverview, type Dashboard, type Growth, type Operations } from "./data";
import { Card, DataTable, FunnelChart, LensPicker, Stats, TrackingNote, TrendChart, useFilters, type Lens } from "./parts";

const ROOT = { root: "/admin/analytics" };
const LENSES: Lens[] = [
  { key: "giam-doc", label: "Ban giám đốc", question: "Nền tảng có lớn lên không, và có thật sự giúp người ta được tuyển không?" },
  { key: "kinh-doanh", label: "Kinh doanh", question: "Nên gọi cho doanh nghiệp nào trước, và nói với họ điều gì?" },
  { key: "van-hanh", label: "Vận hành", question: "Tin nào chờ duyệt lâu, và doanh nghiệp nào đang để ứng viên chờ?" },
];
type Props = { filters: AdminFilters; periodQuery: string; openTargets: () => void };

export default function AdminDashboard({ filters, state }: { filters: AdminFilters; state: ReturnType<typeof useFilters> }) {
  const lens = LENSES.find((l) => l.key === state.lens) ?? LENSES[0]!;
  const View = lens.key === "kinh-doanh" ? Sales : lens.key === "van-hanh" ? Operating : Board;
  return <div className="space-y-4"><LensPicker lenses={LENSES} value={lens} state={state} /><View filters={{ ...filters, basis: undefined }} periodQuery={state.periodQuery} openTargets={() => state.set({ muc: "muc-tieu" })} /></div>;
}
const companyLink = (id: number, periodQuery: string, tab = "") => `${BASE}/companies/${id}?${tab}${periodQuery}`;

function Board({ filters, openTargets }: Props) {
  const grouped = !!(filters.owner || filters.industry_id || filters.province_id || filters.kind);
  const overview = useReport<AdminOverview & { growth: Growth }>(ROOT, "overview", filters), dashboard = useReport<Dashboard>(ROOT, "dashboard", filters);
  return (
    <>
      {!grouped && <><ConnectionsCard root={ROOT} filters={filters} /><TargetsNow source={ROOT} onOpen={openTargets} /><IndexCards root={ROOT} filters={filters} /></>}
      <Loaded query={overview}>{(d) => <><p className="text-xs text-slate-500">Kỳ trước để so sánh: {day(d.previous_period.from)} – {day(d.previous_period.to)}.</p>
        <Stats items={[
          { label: "Người được tuyển", value: d.overview.hired, before: d.previous.hired }, { label: "Hồ sơ ứng tuyển", value: d.overview.total_applications, before: d.previous.total_applications },
          { label: "Doanh nghiệp có hoạt động", value: d.companies.active_companies, note: `${num(d.companies.registered_companies)} doanh nghiệp có người quản lý` }, { label: "Tin đang hiển thị", value: d.jobs.current.published_jobs, note: "tính đến lúc này" },
          { label: "Doanh nghiệp mới", value: d.companies.new_companies }, { label: "Tin mới đăng", value: d.jobs.period.new_jobs }, ...(grouped ? [] : [{ label: "Ứng viên mới", value: d.candidates.new_candidates }, { label: "Ứng viên có hoạt động", value: d.candidates.active_candidates }]),
        ]} />
        <Pair><TrendChart title="Tin mới đăng" points={d.growth.points} unit={d.growth.unit} field="new_jobs" />{grouped ? <TrendChart title="Hồ sơ ứng tuyển" points={d.series.points} unit={d.series.unit} field="total_applications" /> : <TrendChart title="Ứng viên mới" points={d.growth.points} unit={d.growth.unit} field="new_candidates" />}</Pair></>}</Loaded>
      <Loaded query={dashboard}>{(d) => <><Readings d={d} platform /><Pair><HiresAndOffers d={d} /><TimeToHire d={d} /></Pair><Pair><HireSources d={d} /><Demand d={d} by="level" platform /></Pair><Card title="Phễu tuyển dụng" hint="Đếm việc xảy ra trong kỳ, kể cả của hồ sơ nộp từ trước."><TrackingNote head={d} /><FunnelChart steps={d.steps} /></Card></>}</Loaded>
    </>
  );
}

const STATE: Record<AccountState, [label: string, advice: string]> = {
  no_applications: ["Có tin, chưa có hồ sơ", "Xem lại tiêu đề, mức lương và yêu cầu trong tin"], falling: ["Hồ sơ giảm từ một nửa", "Hỏi nhu cầu tuyển, gợi ý làm mới tin"], no_jobs: ["Không có tin nào đang mở", "Hỏi kế hoạch tuyển sắp tới"],
  steady: ["Có hồ sơ, chưa tuyển được", "Trao đổi về tốc độ xử lý hồ sơ"], hiring: ["Có người được tuyển", "Giữ liên lạc, xin nhận xét"],
};
function Sales({ filters, periodQuery }: Props) {
  const accounts = useReport<Accounts>(ROOT, "accounts", { ...filters, owner: undefined });
  const companies = { ...filters, owner: "company" };
  return (
    <>
      <Loaded query={accounts}>{(d) => { const of = (s: AccountState) => d.by_state.find((x) => x.state === s)?.companies ?? 0; return <>
        <Stats columns="sm:grid-cols-4" items={[{ label: "Doanh nghiệp có người quản lý", value: d.total }, { label: "Có tin, chưa có hồ sơ", value: of("no_applications") }, { label: "Hồ sơ giảm từ một nửa", value: of("falling") }, { label: "Không có tin đang mở", value: of("no_jobs") }]} />
        <Donut title="Tình trạng doanh nghiệp" hint="So hồ sơ trong kỳ với kỳ liền trước. Mỗi doanh nghiệp nằm ở một nhóm." unit="doanh nghiệp" keepOrder slices={d.by_state.map((s) => ({ key: s.state, label: STATE[s.state][0], value: s.companies }))} />
        <Card title="Nên liên hệ trước" hint={`Tối đa 30 doanh nghiệp, nhóm cần hỗ trợ đứng trước. Bấm vào tên để mở báo cáo trao đổi.`}><DataTable rows={d.items} rowKey={(c) => c.company_id} empty="Chưa có doanh nghiệp nào có người quản lý" columns={[
          { label: "Doanh nghiệp", value: (c) => <><Link href={companyLink(c.company_id, periodQuery, "muc=trao-doi&")} className="font-semibold text-slate-900 hover:underline">{c.name}</Link><span className="block text-xs text-slate-500">{c.province}</span></> },
          { label: "Tình trạng và gợi ý", left: true, value: (c) => <><span className="font-medium text-slate-900">{STATE[c.state][0]}</span><span className="block text-xs text-slate-500">{STATE[c.state][1]}</span></> },
          { label: "Tin đang mở", value: (c) => num(c.active_jobs) }, { label: "Hết hạn trong 7 ngày", value: (c) => num(c.expiring_jobs) }, { label: "Hồ sơ", value: (c) => num(c.applications) }, { label: "Kỳ trước", value: (c) => num(c.previous_applications) }, { label: "Được tuyển", value: (c) => num(c.hired) },
        ]} /></Card></>; }}</Loaded>
      <CustomersCard root={ROOT} filters={{ ...filters, owner: undefined } as AdminFilters} />
      <Pair><BreakdownChart by="industry" title="Theo ngành của doanh nghiệp" filters={companies} /><BreakdownChart by="province" title="Theo tỉnh thành của doanh nghiệp" filters={companies} /></Pair>
    </>
  );
}

function Operating({ filters, periodQuery }: Props) {
  const operations = useReport<Operations>(ROOT, "operations", filters), dashboard = useReport<Dashboard>(ROOT, "dashboard", filters);
  return (
    <>
      <Loaded query={operations}>{(d) => { const pending = Object.values(d.pending_jobs).reduce((a, b) => a + b, 0); return <>
        <Stats columns="sm:grid-cols-4" items={[
          { label: "Tin chờ duyệt", value: pending, note: "tính đến lúc này" }, { label: "Thời gian duyệt tin", value: d.review.median_hours, text: d.review.median_hours == null ? undefined : `${num(d.review.median_hours)} giờ`, note: d.review.decided ? `mức giữa của ${num(d.review.decided)} tin đã xét` : undefined },
          { label: "Tin bị từ chối", value: d.review.rejection_rate, text: pct(d.review.rejection_rate), note: "trên số tin đã xét trong kỳ" }, { label: `Doanh nghiệp để hồ sơ quá ${d.late_after_days} ngày`, value: d.slow_companies.length, note: d.slow_companies.length === 10 ? "10 nơi nhiều nhất" : undefined },
        ]} />
        <Pair>
          <AgeBars title="Tin chờ duyệt đã bao lâu" hint="Tính đến lúc này." unit="tin" empty="Không còn tin nào chờ duyệt" rows={[{ label: "Chờ duyệt", ...d.pending_jobs }]} />
          <Card title="Doanh nghiệp để ứng viên chờ" hint={`Hồ sơ chưa mở quá ${d.late_after_days} ngày, tính đến lúc này.`}><DataTable rows={d.slow_companies} rowKey={(c) => c.company_id} empty="Mọi hồ sơ đều đã được mở đúng hạn" columns={[
            { label: "Doanh nghiệp", value: (c) => <Link href={companyLink(c.company_id, periodQuery)} className="font-semibold text-slate-900 hover:underline">{c.name}</Link> }, { label: "Hồ sơ quá hạn", value: (c) => num(c.unread_late) }, { label: "Chờ lâu nhất", value: (c) => `${num(c.oldest_days)} ngày` },
          ]} /></Card>
        </Pair></>; }}</Loaded>
      <Loaded query={dashboard}>{(d) => <><Pair><Backlog d={d} /><StepTimes d={d} /></Pair>
        <ServiceSection source={ROOT} filters={filters} owner link={(j) => (j.company_id ? `${BASE}/companies/${j.company_id}/jobs/${j.job_id}?${periodQuery}` : null)} />
        <HealthCard root={ROOT} filters={filters} />
        <AttentionJobs d={d} owner link={(j) => (j.company_id ? `${BASE}/companies/${j.company_id}/jobs/${j.job_id}?${periodQuery}` : null)} />
        <Pair><SourceQuality d={d} /><MonthColumns title="Hồ sơ, phỏng vấn và tuyển được" points={d.by_month} series={[{ key: "applications", label: "Hồ sơ" }, { key: "interview_attended", label: "Đã phỏng vấn" }, { key: "hired", label: "Được tuyển" }]} /></Pair></>}</Loaded>
    </>
  );
}
