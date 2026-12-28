/** Bảng điều khiển tuyển dụng theo vai trò: lãnh đạo, nhân viên tuyển dụng, trưởng bộ phận. Each answers the questions of one reader. */
import type { ReactNode } from "react";
import { Link } from "wouter";
import { LEVEL_LABEL, STAGE_LABEL } from "../shared";
import type { Level } from "../api";
import { Loaded } from "./CompanyReport";
import { ServiceStats, TargetsNow } from "./growth";
import { AgeBars, ColumnsAndRate, Donut, GroupBars, MonthColumns, MonthLine } from "./charts";
import { SOURCE_LABEL, STEP_LABEL, day, num, pct, useReport, vnd, type AttentionJob, type Dashboard, type Filters, type Source } from "./data";
import { Card, DataTable, FunnelChart, LensPicker, NoData, Stats, TrackingNote, useFilters, type Lens, type StatItem } from "./parts";

const LENSES: Lens[] = [
  { key: "lanh-dao", label: "Lãnh đạo", question: "Tuyển có đủ, đúng hạn, hợp chi phí, và người mới có ở lại không?" },
  { key: "tuyen-dung", label: "Nhân viên tuyển dụng", question: "Hôm nay cần xử lý gì trước, và hồ sơ đang tắc ở bước nào?" },
  { key: "bo-phan", label: "Trưởng bộ phận", question: "Vị trí của bộ phận đã tuyển đến đâu, và khi nào có người?" },
];
const lensOfRole = (role: string | undefined) => (role === "RECRUITER" ? "tuyen-dung" : role === "HIRING_MANAGER" ? "bo-phan" : "lanh-dao");

const inDays = (n: number | null) => (n == null ? undefined : `${num(n)} ngày`);
/** A rate moves in points, not in percent of itself, so its previous value is written out. */
const rate = (label: string, now: number | null, before: number | null, note?: string): StatItem => ({ label, value: now, text: pct(now), note: before == null ? note : `Kỳ trước ${pct(before)}` });
const span = (label: string, now: number | null, before: number | null, note?: string): StatItem => ({ label, value: now, text: inDays(now), note: before == null ? note : `Kỳ trước ${num(before)} ngày` });
export const levelName = (level: string | null) => (level ? LEVEL_LABEL[level as Level] ?? level : "Chưa ghi cấp bậc");
const STEP_TIME: Record<string, string> = { to_view: "Nộp hồ sơ đến lúc được xem", to_shortlist: "Nộp hồ sơ đến lúc qua vòng lọc", to_interview: "Qua vòng lọc đến phỏng vấn", to_offer: "Phỏng vấn đến gửi offer", to_answer: "Gửi offer đến khi nhận lời" };

export const HiresAndOffers = ({ d }: { d: Dashboard }) => <ColumnsAndRate title="Offer gửi đi và được nhận" points={d.by_month} series={[{ key: "offers_sent", label: "Offer đã gửi" }, { key: "offers_accepted", label: "Offer được nhận" }]} rate={{ key: "offer_acceptance_rate", label: "Tỷ lệ chấp nhận offer" }} />;
export const TimeToHire = ({ d }: { d: Dashboard }) => <MonthLine title="Thời gian tuyển trung bình" hint="Số ngày từ lúc nộp hồ sơ đến lúc được tuyển, theo tháng tuyển." points={d.by_month} series={{ key: "average_time_to_hire", label: "Thời gian tuyển" }} unit="ngày" />;
export const HireSources = ({ d }: { d: Dashboard }) => <Donut title="Người được tuyển đến từ đâu" unit="người" empty="Chưa tuyển được ai trong kỳ này" slices={d.by_source.map((s) => ({ key: s.source, label: SOURCE_LABEL[s.source] ?? s.source, value: s.metrics.hired, note: s.metrics.total_applications ? `${pct(s.conversion.hire_rate)} trên ${num(s.metrics.total_applications)} hồ sơ` : undefined }))} />;
export const SourceQuality = ({ d }: { d: Dashboard }) => <GroupBars title="Chất lượng hồ sơ theo nguồn" hint="Nguồn đông chưa chắc là nguồn tốt: so số hồ sơ với số đạt yêu cầu và số đã phỏng vấn." first="Nguồn" rows={d.by_source.map((s) => ({ label: SOURCE_LABEL[s.source] ?? s.source, applications: s.metrics.total_applications, valid: s.metrics.valid_applications, interviewed: s.metrics.interview_attended }))} series={[{ key: "applications", label: "Hồ sơ" }, { key: "valid", label: "CV đạt" }, { key: "interviewed", label: "Đã phỏng vấn" }]} />;
const NEED = [{ key: "needed", label: "Cần tuyển" }, { key: "hired", label: "Đã tuyển" }];
/** Split by department or by level, whichever the postings actually state. Departments of different companies are never pooled. */
export function Demand({ d, by, platform }: { d: Dashboard; by: "department" | "level"; platform?: boolean }) {
  const known = { department: d.demand.by_department.some((g) => g.name), level: d.demand.by_level.some((g) => g.name) };
  const use = platform ? "level" : known[by] ? by : by === "level" && known.department ? "department" : "level";
  return <GroupBars title={`Cần tuyển và đã tuyển theo ${use === "level" ? "cấp bậc" : "phòng ban"}`} hint="Các tin hiển thị trong kỳ có ghi số lượng." first={use === "level" ? "Cấp bậc" : "Phòng ban"} series={NEED} note={(r) => `Đạt ${pct(r.rate as number | null)}`}
    rows={d.demand[`by_${use}`].map((g) => ({ label: use === "level" ? levelName(g.name) : g.name ?? "Chưa gắn phòng ban", needed: g.needed, hired: g.hired, rate: g.fulfillment_rate }))} />;
}
/** One or two applications say nothing about how long a step takes. */
const FEW = 3;
export function StepTimes({ d }: { d: Dashboard }) {
  const rows = d.step_times.filter((s) => s.median_days != null && s.applications >= FEW), max = Math.max(1, ...rows.map((s) => s.median_days!));
  return (
    <Card title="Mỗi bước mất bao lâu" hint="Số ngày ở giữa: một nửa số hồ sơ nhanh hơn, một nửa chậm hơn. Bước có dưới 3 hồ sơ không hiện.">
      {!rows.length ? <p className="grid min-h-24 place-items-center"><NoData>Chưa có dữ liệu trong kỳ này</NoData></p> : <ul className="space-y-2.5 text-sm">{rows.map((s) => (
        <li key={s.step} title={`${STEP_TIME[s.step]}: ${num(s.median_days)} ngày, tính trên ${num(s.applications)} hồ sơ`} className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_4.5rem]">
          <span className="font-medium leading-5 text-slate-800">{STEP_TIME[s.step]}<span className="block text-xs font-normal text-slate-500">{num(s.applications)} hồ sơ</span></span>
          <span aria-hidden className="order-last col-span-2 h-3 sm:order-none sm:col-span-1 sm:h-4"><span className="block h-full rounded-r bg-[#2a78d6]" style={{ width: `${(s.median_days! / max) * 100}%`, minWidth: s.median_days ? 2 : 0 }} /></span>
          <b className="text-right tabular-nums text-slate-900">{num(s.median_days)} ngày</b>
        </li>))}</ul>}
    </Card>
  );
}
export const Backlog = ({ d }: { d: Dashboard }) => <AgeBars title="Hồ sơ đang chờ xử lý" hint="Tính đến lúc này, theo số ngày hồ sơ nằm ở trạng thái hiện tại." unit="hồ sơ" empty="Không còn hồ sơ nào đang chờ" rows={d.workload.backlog.map((b) => ({ ...b, label: STAGE_LABEL[b.stage] }))} />;

const REASON: Record<AttentionJob["reasons"][number], (j: AttentionJob, late: number) => string> = {
  unread: (j, late) => `${num(j.unread_late)} hồ sơ chưa xem quá ${late} ngày`, expiring: (j) => (j.days_left! <= 0 ? "Hết hạn hôm nay" : `Còn ${j.days_left} ngày là hết hạn`), no_applications: () => "14 ngày qua không có hồ sơ mới",
};
export function AttentionJobs({ d, link, owner }: { d: Dashboard; link: (j: AttentionJob) => string | null; owner?: boolean }) {
  const { items, total } = d.workload.jobs;
  return (
    <Card title="Tin cần chú ý" hint={total > items.length ? `${items.length} tin gấp nhất${total < 100 ? ` trong ${total} tin` : ""}.` : "Tin đang hiển thị, chưa tuyển đủ và có việc cần làm."}>
      <DataTable rows={items} rowKey={(j) => j.job_id} empty="Không có tin nào cần xử lý gấp" columns={[
        { label: "Tin tuyển dụng", value: (j) => { const href = link(j); return <>{href ? <Link href={href} className="font-semibold text-slate-900 hover:underline">{j.title}</Link> : <span className="font-semibold text-slate-900">{j.title}</span>}{owner && <span className="block text-xs text-slate-600">{j.owner_name}</span>}</>; } },
        { label: "Việc cần làm", left: true, value: (j) => <ul>{j.reasons.map((r) => <li key={r}>{REASON[r](j, d.workload.now.late_after_days)}</li>)}</ul> },
        { label: "Đã tuyển", value: (j) => (j.needed ? `${num(j.hired)}/${num(j.needed)}` : num(j.hired)) },
      ]} />
    </Card>
  );
}

/** Plain readings of the figures. Each needs enough cases behind it, so two or three applications never become advice. */
export function readings(d: Dashboard): { found: string; todo: string }[] {
  const out: { found: string; todo: string }[] = [], { now } = d.workload, m = d.metrics;
  if (now.unread_late) out.push({ found: `${num(now.unread_late)} hồ sơ chưa được mở sau hơn ${now.late_after_days} ngày.`, todo: "Xem các hồ sơ này trước, ứng viên chờ lâu thường nhận nơi khác." });
  if (m.offers_sent >= 5 && d.conversion.offer_acceptance_rate != null && d.conversion.offer_acceptance_rate < 60) out.push({ found: `Chỉ ${pct(d.conversion.offer_acceptance_rate)} offer được nhận (${num(m.offers_accepted)}/${num(m.offers_sent)}).`, todo: "Trao đổi lương và ngày đi làm với ứng viên trước khi gửi offer." });
  const good = d.by_source.filter((s) => s.source !== "unknown" && s.metrics.total_applications >= 10), biggest = good[0];
  const best = [...good].sort((a, b) => (b.conversion.hire_rate ?? 0) - (a.conversion.hire_rate ?? 0))[0];
  if (best && biggest && best !== biggest && best.metrics.hired >= 2 && (best.conversion.hire_rate ?? 0) >= 1.5 * (biggest.conversion.hire_rate ?? 0))
    out.push({ found: `${SOURCE_LABEL[best.source]} tuyển được ${pct(best.conversion.hire_rate)} số hồ sơ, còn nguồn đông nhất là ${SOURCE_LABEL[biggest.source]} chỉ ${pct(biggest.conversion.hire_rate)}.`, todo: `Cân nhắc dành thêm công sức cho ${SOURCE_LABEL[best.source]}.` });
  const slow = d.step_times.filter((s) => s.applications >= 5 && s.median_days != null).sort((a, b) => b.median_days! - a.median_days!)[0];
  if (slow && slow.median_days! >= 5) out.push({ found: `Bước lâu nhất là “${STEP_TIME[slow.step]!.toLowerCase()}”, khoảng ${num(slow.median_days)} ngày.`, todo: "Rút ngắn bước này sẽ giảm thời gian tuyển nhiều nhất." });
  const drop = d.steps.filter((s, i) => i >= 2 && !["offers_accepted", "started"].includes(s.step) && s.drop_off_rate != null && d.steps[i - 1]!.count >= 20).sort((a, b) => b.drop_off_rate! - a.drop_off_rate!)[0];
  if (drop && drop.drop_off_rate! >= 50) out.push({ found: `Hồ sơ rơi nhiều nhất trước bước “${STEP_LABEL[drop.step]?.toLowerCase()}”: ${pct(drop.drop_off_rate)}.`, todo: "Xem lại yêu cầu trong tin và tiêu chí ở bước đó có khớp nhau không." });
  return out.slice(0, 4);
}
export function Readings({ d, platform }: { d: Dashboard; /** The advice is for an employer; a platform reader only gets the findings. */ platform?: boolean }) {
  const list = readings(d);
  if (!list.length) return null;
  return <Card title="Điểm đáng chú ý" hint="Rút ra tự động từ số liệu trong kỳ, chỉ khi đủ số lượng để nhận xét."><ul className="grid gap-3 sm:grid-cols-2">{list.map((r) => <li key={r.found} className="rounded-xl border border-slate-200 p-3.5 text-sm"><p className="font-semibold text-slate-900">{r.found}</p>{!platform && <p className="mt-1 text-slate-600">{r.todo}</p>}</li>)}</ul></Card>;
}
export const Pair = ({ children }: { children: ReactNode }) => <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2 [&>div>section:only-child]:h-full">{children}</div>;

export default function CompanyDashboard({ source, filters, state, role, base, costs }: { source: Source; filters: Filters; state: ReturnType<typeof useFilters>; role?: string; base: string; /** Schools record no costs. */ costs: boolean }) {
  const query = useReport<Dashboard>(source, "dashboard", { ...filters, basis: undefined });
  const wanted = state.lens ?? lensOfRole(role), lens = LENSES.find((l) => l.key === wanted) ?? LENSES[0]!;
  const link = (j: { job_id: string }) => `${base}/jobs/${j.job_id}?${state.periodQuery}`;
  return (
    <div className="space-y-4">
      <LensPicker lenses={LENSES} value={lens} state={state} />
      {lens.key === "lanh-dao" && costs && <TargetsNow source={source} onOpen={() => state.set({ muc: "muc-tieu" })} />}
      {lens.key === "tuyen-dung" && <ServiceStats source={source} filters={filters} />}
      <Loaded query={query}>{(d) => <>
        {lens.key !== "tuyen-dung" && <p className="text-xs text-slate-500">Kỳ trước để so sánh: {day(d.previous_period.from)} – {day(d.previous_period.to)}.</p>}
        {lens.key === "lanh-dao" ? <Leader d={d} costs={costs} /> : lens.key === "tuyen-dung" ? <Recruiter d={d} link={link} /> : <Manager d={d} link={link} />}
      </>}</Loaded>
    </div>
  );
}

function Leader({ d, costs }: { d: Dashboard; costs: boolean }) {
  const { metrics: m, previous: p, efficiency: e, previous_efficiency: pe, conversion: c, previous_conversion: pc } = d;
  return (
    <>
      <Stats items={[
        { label: "Người được tuyển", value: m.hired, before: p.hired }, rate("Đáp ứng nhu cầu tuyển", e.job_fulfillment_rate, pe.job_fulfillment_rate), span("Thời gian tuyển trung bình", e.average_time_to_hire, pe.average_time_to_hire), rate("Chấp nhận offer", c.offer_acceptance_rate, pc.offer_acceptance_rate),
        { label: "Hồ sơ ứng tuyển", value: m.total_applications, before: p.total_applications }, { label: "Người mới đã đi làm", value: m.started, before: p.started }, rate("Hoàn thành thử việc", c.probation_success_rate, pc.probation_success_rate, "trên số người đã kết thúc thử việc"),
        ...(costs ? [{ label: "Chi phí mỗi người được tuyển", value: e.cost_per_hire, text: vnd(e.cost_per_hire), before: pe.cost_per_hire, lower: true }] : [{ label: "Tin hiển thị trong kỳ", value: e.jobs_in_period }]),
      ]} />
      <Readings d={d} />
      <Pair><HiresAndOffers d={d} /><TimeToHire d={d} /></Pair>
      <Pair>
        <Demand d={d} by="department" />
        <HireSources d={d} />
      </Pair>
      <Card title="Phễu tuyển dụng" hint="Đếm việc xảy ra trong kỳ, kể cả của hồ sơ nộp từ trước."><TrackingNote head={d} /><FunnelChart steps={d.steps} /></Card>
    </>
  );
}

function Recruiter({ d, link }: { d: Dashboard; link: (j: { job_id: string }) => string }) {
  const { now } = d.workload;
  return (
    <>
      <Stats columns="sm:grid-cols-4" items={[
        { label: "Hồ sơ chưa xem", value: now.unread, note: "tính đến lúc này" }, { label: `Chưa xem quá ${now.late_after_days} ngày`, value: now.unread_late, note: "nên xử lý trước" },
        { label: "Phỏng vấn trong 7 ngày tới", value: now.interviews_next_7_days }, { label: "Offer chờ trả lời", value: now.offers_waiting },
      ]} />
      <Pair><Backlog d={d} /><StepTimes d={d} /></Pair>
      <AttentionJobs d={d} link={link} />
      <Pair><SourceQuality d={d} /><MonthColumns title="Hồ sơ, phỏng vấn và tuyển được" points={d.by_month} series={[{ key: "applications", label: "Hồ sơ" }, { key: "interview_attended", label: "Đã phỏng vấn" }, { key: "hired", label: "Được tuyển" }]} /></Pair>
      <Card title="Phễu tuyển dụng" hint="Đếm việc xảy ra trong kỳ, kể cả của hồ sơ nộp từ trước."><TrackingNote head={d} /><FunnelChart steps={d.steps} /></Card>
    </>
  );
}

function Manager({ d, link }: { d: Dashboard; link: (j: { job_id: string }) => string }) {
  const { metrics: m, previous: p, efficiency: e, previous_efficiency: pe, conversion: c, previous_conversion: pc } = d;
  const waiting = Math.max(0, m.interview_attended - m.interview_passed - m.interview_failed);
  const open = d.workload.backlog.find((b) => b.stage === "interview")!;
  return (
    <>
      <p className="text-sm text-slate-600">Chọn phòng ban hoặc tin ở bộ lọc phía trên để chỉ xem phần của bộ phận bạn.</p>
      <Stats columns="sm:grid-cols-4" items={[
        { label: "Đang ở vòng phỏng vấn", value: open["0_3"] + open["4_7"] + open["8_14"] + open["15_plus"], note: "tính đến lúc này" }, { label: "Phỏng vấn trong 7 ngày tới", value: d.workload.now.interviews_next_7_days },
        { label: "Người được tuyển", value: m.hired, before: p.hired }, { label: "Người mới đã đi làm", value: m.started, before: p.started },
        rate("Đáp ứng nhu cầu tuyển", e.job_fulfillment_rate, pe.job_fulfillment_rate), rate("Đạt phỏng vấn", c.interview_pass_rate, pc.interview_pass_rate), span("Thời gian lấp đầy vị trí", e.average_time_to_fill, pe.average_time_to_fill, "từ lúc đăng tin đến lúc tuyển đủ"), rate("Hoàn thành thử việc", c.probation_success_rate, pc.probation_success_rate),
      ]} />
      <GroupBars title="Từng vị trí đã tuyển đến đâu" hint="Các tin hiển thị trong kỳ có ghi số lượng, nhiều chỉ tiêu nhất trước." first="Vị trí" limit={12} rows={uniqueTitles(d.demand.by_job).map((j) => ({ label: j.label, needed: j.needed, hired: j.hired, level: [j.department, j.level && levelName(j.level)].filter(Boolean).join(" · ") }))} series={NEED} note={(r) => r.level as string} />
      <Pair>
        <Donut title="Kết quả phỏng vấn" hint="Các buổi đã phỏng vấn trong kỳ." unit="lượt" keepOrder slices={[{ key: "passed", label: "Đạt", value: m.interview_passed }, { key: "failed", label: "Không đạt", value: m.interview_failed }, { key: "waiting", label: "Chưa có kết quả", value: waiting }]} />
        <Demand d={d} by="level" />
      </Pair>
      <Pair><TimeToHire d={d} /><StepTimes d={d} /></Pair>
      <AttentionJobs d={d} link={link} />
    </>
  );
}
/** Two postings may share a title; the chart needs a name for each. */
function uniqueTitles<T extends { title: string }>(jobs: T[]) {
  const seen = new Map<string, number>();
  return jobs.map((j) => { const n = (seen.get(j.title) ?? 0) + 1; seen.set(j.title, n); return { ...j, label: n > 1 ? `${j.title} (${n})` : j.title }; });
}
