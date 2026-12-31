/** Toàn cảnh, góc nhìn ban giám đốc: kết quả và việc gấp trước, rồi tăng trưởng, nguyên nhân, chất lượng phục vụ, chi tiết. */
import { useState, type ReactNode } from "react";
import { BASE, type AdminFilters } from "./AdminAnalytics";
import { Loaded } from "./CompanyReport";
import { Followed, HireSources, readings } from "./CompanyDashboard";
import { DIMENSION_LABEL, dimensionName } from "./DimensionReport";
import { MonthColumns } from "./charts";
import { day, num, pct, today, useReport, type AdminOverview, type Dashboard, type Dimension, type DimensionData, type Growth, type Operations, type Unclaimed } from "./data";
import { TargetsNow } from "./growth";
import { basisOf, type Connections, type Target, type Health, type Retention, type Service } from "./growth-data";
import { MATCH_BAND, type Talent } from "./market-data";
import { ShareButton } from "./Share";
import { countFact, known, wholeMonths, type ShareCard } from "./share-card";
import { Chapter, Hero, type Side } from "./story";
import { Card, NoData, RankedChart, TrackingNote, TrendChart, type FilterState } from "./parts";
import { Spinner, inputClass } from "../shared";
import { Alerts, BandColumns, CohortTable, Gauge, Gauges, HeatTable, KpiSummary, KpiTiles, ProvinceMap, Sankey, type Alert, type Flow, type FlowNode } from "./visuals";

const ROOT = { root: "/admin/analytics" };
type Pathways = { total: number; items: { degree: string; industry: string | null; result: "hired" | "rejected" | "withdrawn" | "open"; applications: number }[] };
const TRENDS = [["total_applications", "Hồ sơ ứng tuyển"], ["total_views", "Lượt xem tin"], ["interview_attended", "Lượt phỏng vấn"], ["hired", "Người được tuyển"], ["new_jobs", "Tin mới đăng"], ["new_candidates", "Ứng viên mới"]] as const;
type Trend = (typeof TRENDS)[number][0];
const select = `${inputClass} !w-auto !py-1.5 text-xs`;
const cell = "min-w-0 [&>div]:h-full [&>div>section]:h-full [&>section]:h-full";

export default function Executive({ filters: all, state }: { filters: AdminFilters; state: FilterState }) {
  const filters = { ...all, basis: undefined }, grouped = !!(filters.owner || filters.industry_id || filters.province_id || filters.kind || filters.source);
  const to = (muc: string, extra = "") => `${BASE}?muc=${muc}&${extra}${state.periodQuery}`;
  const overview = useReport<AdminOverview & { growth: Growth }>(ROOT, "overview", filters), dashboard = useReport<Dashboard>(ROOT, "dashboard", filters);
  const operations = useReport<Operations>(ROOT, "operations", filters), provinces = useReport<DimensionData>(ROOT, "dimensions/job_province", { ...filters, trend: "0" });
  const industries = useReport<DimensionData>(ROOT, "dimensions/job_industry", { ...filters, trend: "0" }), connections = useReport<Connections>(ROOT, "connections", { from: filters.from, to: filters.to }, !grouped);
  const unclaimed = useReport<Unclaimed>(ROOT, "unclaimed", filters, filters.owner !== "school");
  // What a reader sees first is computed first; the chapters further down wait for it instead of competing with it.
  const next = !overview.isPending && !dashboard.isPending;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-12">
        <div className={`xl:col-span-8 ${cell}`}>{grouped
          ? <Loaded query={dashboard}>{(d) => <Hero label="Người được tuyển trong phạm vi đang lọc" value={d.metrics.hired} before={d.previous.hired} months={d.by_month.map((m) => ({ month: m.month, value: m.hired }))} monthsLabel="Người được tuyển" sentence={`Từ ${num(d.metrics.total_applications)} hồ sơ và ${num(d.metrics.interview_attended)} lượt phỏng vấn trong kỳ.`} sides={hiringSides(d)} />}</Loaded>
          : <Loaded query={connections}>{(c) => <Hero label="Kết nối thành công" value={c.total} before={c.previous.total} months={c.by_month.map((m) => ({ month: m.month, value: m.total }))} action={<ShareButton card={platformCard(c, filters, overview.data)} />}
            sentence={`${num(c.hired)} người được tuyển vào làm và ${num(c.interns)} sinh viên có nơi thực tập. Mỗi người đếm một lần.`} sides={dashboard.data ? hiringSides(dashboard.data) : []} />}</Loaded>}</div>
        <div className={`xl:col-span-4 ${cell}`}><Loaded query={dashboard}>{(d) => <Warnings d={d} operations={operations.data} unclaimed={unclaimed.data} to={to} />}</Loaded></div>
      </div>
      {overview.data && <p className="text-xs text-slate-500">So với kỳ trước: {day(overview.data.previous_period.from)} – {day(overview.data.previous_period.to)}. Bấm vào một thẻ để xem chi tiết.</p>}

      <Chapter n={1} title="Nền tảng đang lớn lên ở đâu?" lead="Mỗi đường nhỏ là chính chỉ số trên thẻ, theo ngày hoặc tháng trong kỳ.">
        <Loaded query={overview}>{(d) => { const daily = (key: "total_applications" | "interview_attended") => d.series.points.map((p) => p[key]), grown = (key: "new_jobs" | "new_candidates" | "new_companies") => d.growth.points.map((p) => p[key]); return <>
          <TrackingNote head={d} />
          <KpiTiles items={[
            { label: "Hồ sơ ứng tuyển", value: d.overview.total_applications, before: d.previous.total_applications, trend: daily("total_applications"), href: to("ung-tuyen") }, { label: "Lượt phỏng vấn", value: d.overview.interview_attended, before: d.previous.interview_attended, trend: daily("interview_attended"), href: to("ung-tuyen") },
            { label: "Tin mới đăng", value: d.jobs.period.new_jobs, note: `${num(d.jobs.current.published_jobs)} tin đang hiển thị, ${num(d.jobs.current.managed_jobs)} có người quản lý`, trend: grown("new_jobs"), href: to("tin") },
            ...(filters.owner === "school" ? [] : [{ label: "Doanh nghiệp mới", value: d.companies.new_companies, note: `${num(d.companies.active_companies)} doanh nghiệp có hoạt động`, trend: grown("new_companies"), href: to("doanh-nghiep") }]),
            ...(d.growth.points[0]?.new_candidates == null ? [{ label: "Người ứng tuyển", value: d.overview.unique_applicants, before: d.previous.unique_applicants }] : [{ label: "Ứng viên mới", value: d.candidates.new_candidates, note: `${num(d.candidates.active_candidates)} ứng viên có hoạt động`, trend: grown("new_candidates"), href: to("nguoi-dung") }]),
          ]} />
        </>; }}</Loaded>
        <div className="grid gap-4 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-4 xl:col-span-8">
            <Loaded query={overview}>{(d) => <MainTrend d={d} grouped={d.growth.points[0]?.new_candidates == null} />}</Loaded>
            <div className="grid flex-1 gap-4 lg:grid-cols-2">
              <div className={cell}><Loaded query={industries}>{(d) => <RankedChart title="Ngành dẫn đầu" rows={d.items.filter((g) => g.key)} item={(g) => ({ key: g.key!, label: g.name ?? "" })} measures={[
                { key: "openings", label: "Số cần tuyển", unit: "chỗ", value: (g) => g.openings }, { key: "applications", label: "Hồ sơ", unit: "hồ sơ", value: (g) => g.metrics.total_applications }, { key: "hired", label: "Được tuyển", unit: "người", value: (g) => g.metrics.hired }]} />}</Loaded></div>
              <div className={cell}><Loaded query={dashboard}>{(d) => <MonthColumns title="Hồ sơ, phỏng vấn và tuyển được" points={d.by_month} series={[{ key: "applications", label: "Hồ sơ" }, { key: "interview_attended", label: "Đã phỏng vấn" }, { key: "hired", label: "Được tuyển" }]} />}</Loaded></div>
            </div>
          </div>
          <div className={`xl:col-span-4 ${cell}`}><Loaded query={provinces}>{(d) => <ProvinceMap title="Bản đồ tuyển dụng" hint="Theo nơi làm việc ghi trong tin." onPick={(key) => state.set({ muc: "dia-diem", tinh: key, vai: undefined })} places={placesOf(d)} measures={PLACE_MEASURES} />}</Loaded></div>
        </div>
      </Chapter>

      <Chapter n={2} title="Vì sao người ta được tuyển, hoặc không?" lead="Theo dõi đúng những hồ sơ nộp trong kỳ, nên tỷ lệ không bao giờ quá 100%.">
        <div className="grid gap-4 xl:grid-cols-12">
          <div className={`xl:col-span-7 ${cell}`}><Loaded query={dashboard}>{(d) => <Followed d={d} platform />}</Loaded></div>
          <div className={`xl:col-span-5 ${cell}`}><Loaded query={dashboard}>{(d) => <Reach d={d} />}</Loaded></div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className={cell}><Loaded query={dashboard}>{(d) => <HireSources d={d} />}</Loaded></div>
          <div className={cell}><Loaded query={dashboard}>{(d) => <Summary d={d} />}</Loaded></div>
          <div className={`${cell} md:col-span-2 xl:col-span-1`}>{next ? <Scores filters={filters} /> : <Spinner />}</div>
        </div>
        {next ? <Comparison filters={filters} /> : <Spinner />}
      </Chapter>

      <Chapter n={3} title="Có phục vụ đúng hẹn không?">
        {next ? <ServiceGauges filters={filters} platform={!grouped} /> : <Spinner />}
        {next && !grouped && <TargetsNow source={ROOT} onOpen={() => state.set({ muc: "muc-tieu" })} />}
      </Chapter>

      <Chapter n={4} title="Xem sâu hơn">
        <div className="grid gap-4 xl:grid-cols-2">
          <div className={cell}>{next ? <Paths filters={filters} /> : <Spinner />}</div>
          {next && !grouped && <div className={cell}><Cohorts filters={filters} /></div>}
        </div>
      </Chapter>
    </div>
  );
}
const hiringSides = (d: Dashboard): Side[] => [
  { label: "Đáp ứng nhu cầu tuyển", value: pct(d.efficiency.job_fulfillment_rate), note: "chỗ cần đã có người" }, { label: "Hồ sơ nộp trong kỳ đã được tuyển", value: pct(d.cohort.conversion.hire_rate), note: "còn tăng khi xử lý tiếp" },
  { label: "Thời gian tuyển trung bình", value: d.efficiency.average_time_to_hire == null ? "–" : `${num(d.efficiency.average_time_to_hire)} ngày`, note: "từ lúc nộp hồ sơ" }, { label: "Offer được nhận", value: pct(d.offers.rate), note: d.offers.sent ? `${num(d.offers.accepted)}/${num(d.offers.sent)} offer` : undefined },
];
/** What the platform may post about itself. */
function platformCard(c: Connections, p: { from: string; to: string }, o?: AdminOverview): ShareCard | null {
  const headline = countFact(c.total, num(c.total), "người tìm được việc hoặc nơi thực tập");
  return headline && { owner: "CareerConnect.vn", period: `${day(p.from)} – ${day(p.to)}`, headline, path: "/", months: wholeMonths(c.by_month.slice(-7), (m) => m.total, today()),
    facts: known([countFact(c.hired, num(c.hired), "người được tuyển vào làm"), countFact(c.interns, num(c.interns), "sinh viên có nơi thực tập"), o ? countFact(o.overview.total_applications, num(o.overview.total_applications), "hồ sơ ứng tuyển") : null]) };
}
/** People who read a posting against people who applied: the step before the applications, kept apart because it counts people, not applications. */
function Reach({ d }: { d: Dashboard }) {
  const { metrics: m, conversion: c } = d, max = Math.max(1, m.unique_viewers, m.unique_applicants), found = readings(d).slice(0, 3);
  return <Card title="Từ người xem đến người ứng tuyển" hint="Mỗi người đếm một lần trong kỳ, gồm cả tin thu thập từ website khác.">
    {!m.unique_viewers ? <NoData>Chưa ghi nhận người xem nào trong kỳ này</NoData> : <ul className="space-y-2.5 text-sm">{([["Người xem tin", m.unique_viewers], ["Người ứng tuyển", m.unique_applicants]] as const).map(([label, value]) => (
      <li key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)_3.5rem] items-center gap-3"><span className="font-medium text-slate-800">{label}</span><span aria-hidden className="h-5"><span className="block h-full rounded-r bg-[#2a78d6]" style={{ width: `${(value / max) * 100}%`, minWidth: value ? 2 : 0 }} /></span><b className="text-right tabular-nums text-slate-900">{num(value)}</b></li>))}</ul>}
    {d.tracking.complete && c.view_to_apply_rate != null && c.view_to_apply_rate <= 100 && <p className="mt-2 text-sm text-slate-700">Cứ 100 người xem có khoảng <b>{num(Math.round(c.view_to_apply_rate))}</b> người ứng tuyển.</p>}
    {!!found.length && <div className="mt-4 border-t border-slate-200 pt-3"><h3 className="text-sm font-bold text-slate-900">Điểm đáng chú ý</h3><ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-sm text-slate-800">{found.map((r) => <li key={r.found}>{r.found}</li>)}</ul></div>}
  </Card>;
}

export const PLACE_MEASURES = [{ key: "active", label: "Tin đang hiển thị", unit: "tin" }, { key: "openings", label: "Số cần tuyển", unit: "chỗ" }, { key: "applicants", label: "Người ứng tuyển", unit: "người", people: true }, { key: "hired", label: "Được tuyển", unit: "người" }];
export const placesOf = (d: DimensionData) => d.items.map((g) => ({ name: g.name, key: g.key, values: { active: g.active_jobs, openings: g.openings, applicants: g.metrics.unique_applicants, hired: g.metrics.hired } }));

function MainTrend({ d, grouped }: { d: AdminOverview & { growth: Growth }; grouped: boolean }) {
  const [field, setField] = useState<Trend>("total_applications");
  const options = TRENDS.filter(([key]) => key !== "new_candidates" || !grouped), key = options.some(([k]) => k === field) ? field : "total_applications";
  const control = <select aria-label="Chỉ tiêu của biểu đồ xu hướng" className={select} value={key} onChange={(e) => setField(e.target.value as Trend)}>{options.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>;
  const title = TRENDS.find(([k]) => k === key)![1];
  return key === "new_jobs" || key === "new_candidates" ? <TrendChart title={title} height="h-60" control={control} points={d.growth.points} unit={d.growth.unit} field={key} /> : <TrendChart title={title} height="h-60" control={control} points={d.series.points} unit={d.series.unit} field={key} />;
}

function Summary({ d }: { d: Dashboard }) {
  const { metrics: m, previous: p, efficiency: e, previous_efficiency: pe, by_month: months } = d, days = (n: number | null) => (n == null ? "–" : `${num(n)} ngày`);
  return <KpiSummary rows={[
    { label: "CV đạt yêu cầu", now: m.valid_applications, before: p.valid_applications, text: num, trend: months.map((x) => x.valid_applications) }, { label: "Đã phỏng vấn", now: m.interview_attended, before: p.interview_attended, text: num, trend: months.map((x) => x.interview_attended) },
    { label: "Offer đã gửi", now: m.offers_sent, before: p.offers_sent, text: num, trend: months.map((x) => x.offers_sent) }, { label: "Được tuyển", now: m.hired, before: p.hired, text: num, trend: months.map((x) => x.hired) },
    { label: "Offer được nhận", now: d.offers.rate, before: d.previous_offers.rate, text: pct, trend: months.map((x) => x.offer_acceptance_rate) },
    { label: "Thời gian tuyển", now: e.average_time_to_hire, before: pe.average_time_to_hire, text: days, trend: months.map((x) => x.average_time_to_hire), lower: true },
  ]} />;
}

function Warnings({ d, operations, unclaimed, to }: { d: Dashboard; operations?: Operations; unclaimed?: Unclaimed; to: (muc: string, extra?: string) => string }) {
  const { now, jobs } = d.workload, items: Alert[] = [], ops = to("toan-canh", "vai=van-hanh&");
  const late = operations ? operations.pending_jobs["4_7"] + operations.pending_jobs["8_14"] + operations.pending_jobs["15_plus"] : 0;
  if (late) items.push({ text: `${num(late)} tin chờ duyệt từ 4 ngày trở lên`, href: ops });
  if (now.unread_late) items.push({ text: `${num(now.unread_late)} hồ sơ chưa được mở sau hơn ${now.late_after_days} ngày`, href: ops });
  if (operations?.slow_companies.length) items.push({ text: `${num(operations.slow_companies.length)}${operations.slow_companies.length === 10 ? " doanh nghiệp trở lên" : " doanh nghiệp"} để ứng viên chờ quá hạn`, href: ops });
  if (unclaimed?.waiting) items.push({ text: `${num(unclaimed.waiting)} hồ sơ gửi tới ${num(unclaimed.companies)} doanh nghiệp chưa có tài khoản, không ai mở được`, href: to("toan-canh", "vai=kinh-doanh&") });
  const of = (reason: "expiring" | "no_applications") => jobs.items.filter((j) => j.reasons.includes(reason)).length;
  if (of("expiring")) items.push({ text: `${num(of("expiring"))} tin gấp sắp hết hạn mà chưa tuyển đủ`, href: ops });
  if (of("no_applications")) items.push({ text: `${num(of("no_applications"))} tin gấp 14 ngày qua không có hồ sơ mới`, href: ops });
  if (now.offers_waiting) items.push({ text: `${num(now.offers_waiting)} offer đang chờ ứng viên trả lời`, href: to("ung-tuyen") });
  return <Alerts items={items} />;
}

function Scores({ filters }: { filters: AdminFilters }) {
  const query = useReport<Talent>(ROOT, "talent", filters);
  return <Loaded query={query}>{(d) => <BandColumns title="Phân bố điểm phù hợp" hint={`Điểm máy chấm hồ sơ với tin, chốt lúc nộp.${d.match_scores.scored < d.match_scores.applications ? ` ${num(d.match_scores.applications - d.match_scores.scored)} hồ sơ chưa có điểm.` : ""}`} unit="hồ sơ" empty="Chưa có hồ sơ nào được chấm điểm trong kỳ"
    bands={[...d.match_scores.bands].reverse().map((b) => ({ label: MATCH_BAND[b.key]!, value: b.applications }))} />}</Loaded>;
}

const COMPARED: Dimension[] = ["job_industry", "function_group", "level", "region", "company"];
function Comparison({ filters }: { filters: AdminFilters }) {
  const [by, setBy] = useState<Dimension>("job_industry"), query = useReport<DimensionData>(ROOT, `dimensions/${by}`, { ...filters, basis: "cohort", managed: "1", trend: "0" });
  const days = (n: number | null) => (n == null ? "–" : `${num(n)} ngày`), change = (n: number | null) => (n == null ? "–" : `${n > 0 ? "+" : ""}${pct(n)}`);
  return <Loaded query={query}>{(d) => { const t = d.total; return <HeatTable title={`Hiệu quả theo ${DIMENSION_LABEL[d.by].toLowerCase()}`} hint="Tám nhóm có nhu cầu tuyển nhiều nhất. Theo hồ sơ nộp trong kỳ đến hôm nay, chỉ gồm tin có người quản lý." first={DIMENSION_LABEL[d.by]} rows={d.items.filter((g) => g.key)} rowKey={(g) => g.key!} name={(g) => dimensionName(d.by, g)}
    control={<select aria-label="So sánh theo" className={`${select} print:hidden`} value={by} onChange={(e) => setBy(e.target.value as Dimension)}>{COMPARED.map((k) => <option key={k} value={k}>{DIMENSION_LABEL[k]}</option>)}</select>}
    columns={[
      { label: "Tin", value: (g) => g.jobs, text: num }, { label: "Hồ sơ", value: (g) => g.metrics.total_applications, text: num }, { label: "Được tuyển", value: (g) => g.metrics.hired, text: num }, { label: "Ứng viên so kỳ trước", value: (g) => g.growth.applicants, text: change },
      { label: "Hồ sơ mỗi tin", value: (g) => g.applications_per_job, text: num, middle: t.applications_per_job, cases: (g) => g.metrics.total_applications }, { label: "Xem → ứng tuyển", value: (g) => g.conversion.view_to_apply_rate, text: pct, middle: t.conversion.view_to_apply_rate, cases: (g) => g.metrics.unique_viewers },
      { label: "CV đạt", value: (g) => g.conversion.valid_cv_rate, text: pct, middle: t.conversion.valid_cv_rate, cases: (g) => g.metrics.total_applications }, { label: "Tuyển thành công", value: (g) => g.conversion.hire_rate, text: pct, middle: t.conversion.hire_rate, cases: (g) => g.metrics.total_applications },
      { label: "Thời gian tuyển", value: (g) => g.average_time_to_hire, text: days, middle: t.average_time_to_hire, lower: true, cases: (g) => g.metrics.hired },
    ]} />; }}</Loaded>;
}

/** Highest to lowest, darker for higher. */
const DEGREE_GROUPS: (FlowNode & { of: string[] })[] = [
  { key: "post", label: "Sau đại học", color: "#3b2a96", of: ["Tiến sĩ", "Thạc sĩ"] }, { key: "university", label: "Đại học", color: "#6a4ce2", of: ["Kỹ sư", "Cử nhân"] }, { key: "college", label: "Cao đẳng", color: "#9a86ee", of: ["Cao đẳng"] },
  { key: "other", label: "Trung cấp, chứng chỉ, khác", color: "#c3b7f5", of: ["Trung cấp", "Chứng chỉ", "other"] }, { key: "unknown", label: "Chưa ghi học vấn", color: "#98a2b3", of: ["unknown"] },
];
const RESULTS: FlowNode[] = [{ key: "hired", label: "Được tuyển", color: "#1baf7a" }, { key: "open", label: "Đang xử lý", color: "#2a78d6" }, { key: "withdrawn", label: "Ứng viên rút", color: "#f2a600" }, { key: "rejected", label: "Không đạt", color: "#98a2b3" }];
function Paths({ filters }: { filters: AdminFilters }) {
  const query = useReport<Pathways>(ROOT, "pathways", filters);
  return <Loaded query={query}>{(d) => {
    const sizes = new Map<string, number>();
    for (const i of d.items) if (i.industry) sizes.set(i.industry, (sizes.get(i.industry) ?? 0) + i.applications);
    const ranked = [...sizes].sort((a, b) => b[1] - a[1]).map(([name]) => name), top = ranked.length > 6 ? ranked.slice(0, 5) : ranked;
    const middle: FlowNode[] = [...top.map((name) => ({ key: name, label: name, color: "#475467" })), { key: "~other", label: "Ngành khác", color: "#98a2b3" }, { key: "~none", label: "Tin chưa ghi ngành", color: "#98a2b3" }];
    const flows: Flow[] = d.items.map((i) => ({ from: DEGREE_GROUPS.find((g) => g.of.includes(i.degree))!.key, via: !i.industry ? "~none" : top.includes(i.industry) ? i.industry : "~other", to: i.result, value: i.applications }));
    return <Sankey title="Từ học vấn đến việc làm" hint="Hồ sơ nộp trong kỳ: bằng cấp cao nhất, ngành ứng tuyển và kết quả đến lúc này." flows={flows} left={DEGREE_GROUPS} middle={middle} right={RESULTS} unit="hồ sơ" />;
  }}</Loaded>;
}
const Cohorts = ({ filters }: { filters: AdminFilters }): ReactNode => { const query = useReport<Retention>(ROOT, "users/retention", { from: filters.from, to: filters.to }); return <Loaded query={query}>{(d) => <CohortTable rows={d.monthly} since={day(d.since)} />}</Loaded>; };

function ServiceGauges({ filters, platform }: { filters: AdminFilters; platform: boolean }) {
  const service = useReport<Service>(ROOT, "service", filters), health = useReport<Health>(ROOT, "health", { from: filters.from, to: filters.to }, platform), targets = useReport<{ items: Target[] }>(ROOT, "targets", {}, platform);
  const goal = (code: string) => targets.data?.items.find((t) => t.code === code && t.period_start <= filters.to && t.period_end >= filters.from)?.target;
  return <Loaded query={service}>{(d) => <Gauges title="Hiệu quả vận hành" hint="Theo hồ sơ nộp trong kỳ đã đủ số ngày để xét, chỉ gồm tin có người quản lý. Vạch đen là mục tiêu, nếu đã đặt.">
    <Gauge label={`Phản hồi trong ${d.response.days} ngày`} value={d.response.value} text={pct(d.response.value)} target={goal("EMP-07")} note={basisOf(d.response, "hồ sơ")} /><Gauge label={`Có kết quả sau ${d.result.days} ngày`} value={d.result.value} text={pct(d.result.value)} target={goal("EMP-09")} note={basisOf(d.result, "hồ sơ")} />
    {platform ? <Gauge label="Hệ thống hoạt động" value={health.data?.uptime ?? null} text={pct(health.data?.uptime)} note={health.data ? `${num(health.data.down_minutes)} phút gián đoạn` : undefined} /> : <Gauge label={`Ứng viên được trả lời trong ${d.reply.days} ngày`} value={d.reply.value} text={pct(d.reply.value)} note={basisOf(d.reply, "hồ sơ")} />}
  </Gauges>}</Loaded>;
}
