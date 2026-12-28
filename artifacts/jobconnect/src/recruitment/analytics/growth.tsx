/** Kết nối thành công, người dùng, thương hiệu, mức phản hồi, mục tiêu, uptime: các khối dùng chung cho cổng quản trị, doanh nghiệp và trường. */
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { CheckCircle2, CircleDashed, Clock, Trash2, TriangleAlert, XCircle, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Field, inputClass } from "../shared";
import { Loaded } from "./CompanyReport";
import { ChartCard, Donut, MonthColumns, MonthLine } from "./charts";
import { SOURCE_LABEL, day, num, pct, presetSpan, useReport, type Filters, type Source } from "./data";
import {
  GRADE, JOB_AGE, USER_TYPE, basisOf, inUnit, useTargetAction, type Branding, type Connections, type Customers, type Definition, type GradedJob, type Health, type PageViews, type Rate, type Recorded, type Retention, type Service, type Target, type TargetState, type UserActivity, type UserType,
} from "./growth-data";
import { IndustryPeers } from "./peers";
import { BarList, Card, DataTable, NoData, RankedChart, Stats, TrendChart, bucketLabel, type StatItem } from "./parts";

export const Two = ({ children }: { children: ReactNode }) => <div className="grid gap-4 lg:grid-cols-2 [&>section]:h-full">{children}</div>;
const span = (f: Filters) => ({ from: f.from, to: f.to });
export const rateItem = (label: string, r: Rate, unit: string): StatItem => ({ label, value: r.value, text: pct(r.value), note: basisOf(r, unit) });
export const SinceNote = ({ recorded, what }: { recorded: Recorded; what: string }) => recorded.complete ? null
  : <p role="note" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{what} được ghi từ ngày {day(recorded.since)}. Phần trước ngày đó của kỳ đang chọn không có số liệu.</p>;

// ── Kết nối thành công ──
export function ConnectionsCard({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<Connections>(root, "connections", span(filters));
  return <Loaded query={query}>{(d) => <>
    <Card title="Kết nối thành công" hint="Chỉ số chính của C-Co: người được tuyển vào tin việc làm và sinh viên có nơi thực tập được ba bên xác nhận. Mỗi người đếm một lần, nên tổng có thể nhỏ hơn hai phần cộng lại.">
      <Stats columns="sm:grid-cols-3" items={[{ label: "Tổng số người", value: d.total, before: d.previous.total }, { label: "Được tuyển vào làm", value: d.hired, before: d.previous.hired }, { label: "Có nơi thực tập", value: d.interns, before: d.previous.interns }]} />
    </Card>
    <MonthColumns title="Kết nối thành công theo tháng" hint="12 tháng gần nhất." points={d.by_month} series={[{ key: "hired", label: "Được tuyển vào làm" }, { key: "interns", label: "Có nơi thực tập" }]} />
  </>}</Loaded>;
}

// ── Người dùng ──
const TYPES = Object.keys(USER_TYPE) as UserType[];
export function UsersTab({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<UserActivity>(root, "users/activity", span(filters)), retention = useReport<Retention>(root, "users/retention", span(filters));
  return (
    <div className="space-y-4">
      <Loaded query={query}>{(d) => <>
        <SinceNote recorded={d.recorded} what="Ngày hoạt động của tài khoản" />
        <Card title="Tài khoản" hint="Không tính quản trị nền tảng và tài khoản đã xóa."><Stats columns="sm:grid-cols-4" items={[
          { label: "Tổng người dùng", value: d.accounts.total, note: "tính đến lúc này" }, { label: "Người dùng mới trong kỳ", value: d.new_users.total, before: d.new_users.previous },
          rateItem("Hồ sơ hoàn thiện từ 80%", d.profiles.complete, "hồ sơ"), rateItem("Đang tích cực tìm việc", d.profiles.actively_looking, "hồ sơ"),
        ]} /></Card>
        <Card title="Người dùng hoạt động" hint={`Có ít nhất một lần dùng C-Co khi đã đăng nhập, tính đến ngày ${day(d.as_of)}.`}><Stats columns="sm:grid-cols-4" items={[
          { label: "Trong ngày", value: d.active.daily.total }, { label: "Trong 7 ngày", value: d.active.weekly.total }, { label: "Trong 30 ngày", value: d.active.monthly.total, note: d.active.monthly_complete ? undefined : "chưa ghi đủ 30 ngày" },
          { label: "Độ gắn bó", value: d.active.stickiness, text: pct(d.active.stickiness), note: d.active.monthly_complete ? "trung bình mỗi ngày ÷ 30 ngày" : "cần đủ 30 ngày ghi nhận" },
        ]} /></Card>
        <Two>
          <TrendChart title="Người dùng hoạt động mỗi ngày" points={d.active.series} unit="day" field="active_users" />
          <Donut title="Người dùng theo loại" hint="Tính đến lúc này." unit="tài khoản" keepOrder slices={TYPES.map((t) => ({ key: t, label: USER_TYPE[t], value: d.accounts.by_type[t] }))} />
        </Two>
        <Card title="Theo loại tài khoản"><DataTable rows={TYPES} rowKey={(t) => t} columns={[
          { label: "Loại tài khoản", value: (t) => <span className="font-medium text-slate-900">{USER_TYPE[t]}</span> }, { label: "Tổng", value: (t) => num(d.accounts.by_type[t]) }, { label: "Mới trong kỳ", value: (t) => num(d.new_users.by_type[t]) },
          { label: "Hoạt động trong ngày", value: (t) => num(d.active.daily.by_type[t]) }, { label: "Trong 7 ngày", value: (t) => num(d.active.weekly.by_type[t]) }, { label: "Trong 30 ngày", value: (t) => num(d.active.monthly.by_type[t]) },
        ]} /></Card>
      </>}</Loaded>
      <Loaded query={retention}>{(d) => <RetentionCard d={d} />}</Loaded>
    </div>
  );
}
/** Light to dark in one hue. The dark end carries white text. */
const tint = (value: number) => (value >= 60 ? { background: "#9a1737", color: "#fff" } : value >= 40 ? { background: "#cf4d6c", color: "#fff" } : value >= 20 ? { background: "#f0b6c3" } : { background: "#fbe9ed" });
function RetentionCard({ d }: { d: Retention }) {
  const cell = (r: Rate) => r.value == null ? <span className="text-xs text-slate-500">Chưa đủ ngày</span>
    : <span className="block rounded-md px-2 py-1 text-center" style={tint(r.value)} title={`${num(r.part)} trên ${num(r.whole)} người`}><b className="tabular-nums">{pct(r.value)}</b><span className="block text-xs">{num(r.part)}/{num(r.whole)}</span></span>;
  const rows = [...d.cohorts.map((c) => ({ ...c, label: `Tháng ${bucketLabel(c.month)}` })), { ...d.total, month: "all", label: "Cả 6 tháng" }];
  return (
    <Card title="Tỷ lệ quay lại theo tháng đăng ký" hint={`Trong số người đăng ký mỗi tháng, bao nhiêu người quay lại. Chỉ tính người đã qua đủ khoảng ngày đó, và người đăng ký từ ngày ${day(d.since)}.`}>
      {!d.total.users ? <p className="grid min-h-24 place-items-center text-center"><NoData>Chưa có người đăng ký nào từ ngày bắt đầu ghi nhận</NoData></p>
        : <DataTable rows={rows} rowKey={(r) => r.month} columns={[{ label: "Tháng đăng ký", value: (r) => <span className="font-medium text-slate-900">{r.label}</span> }, { label: "Người đăng ký", value: (r) => num(r.users) }, { label: "Ngày 1 đến 7", value: (r) => cell(r.d7) }, { label: "Ngày 8 đến 30", value: (r) => cell(r.d30) }, { label: "Ngày 31 đến 90", value: (r) => cell(r.d90) }]} />}
    </Card>
  );
}

// ── Trang và thương hiệu ──
const pageItems = (p: PageViews): StatItem[] => [{ label: "Lượt xem trang", value: p.views, before: p.previous_views }, { label: "Người xem trang", value: p.viewers, note: p.viewers == null ? "chỉ đếm được trong 90 ngày gần đây" : undefined }];
const PageSources = ({ p }: { p: PageViews }) => <Card title="Người xem trang đến từ đâu"><BarList items={p.by_source.map((s) => ({ key: s.source, label: SOURCE_LABEL[s.source] ?? s.source, value: s.views }))} unit="lượt xem" /></Card>;
export function BrandingTab({ source, filters, link }: { source: Source; filters: Partial<Filters> & Record<string, string | undefined>; /** Platform admins open one company from the table. */ link?: (id: number) => string }) {
  const query = useReport<Branding>(source, "branding", { ...filters, basis: undefined, source: undefined, kind: undefined, job_id: undefined, department_id: undefined });
  const star = (n: number | null) => (n == null ? "–" : `${num(n)}/5`);
  return (
    <Loaded query={query}>{(d) => <>
      <SinceNote recorded={d.page.recorded} what="Lượt xem trang doanh nghiệp" />
      <Card title="Trang doanh nghiệp" hint="Không tính bot, tải lại trang và người của chính doanh nghiệp."><Stats columns="sm:grid-cols-4" items={[
        ...pageItems(d.page), { label: "Người theo dõi", value: d.followers.now, note: "tính đến lúc này" },
        { label: "Theo dõi tăng thêm trong kỳ", value: d.followers.gained, text: `${d.followers.gained > 0 ? "+" : ""}${num(d.followers.gained)}`, note: `${num(d.followers.followed)} theo dõi, ${num(d.followers.unfollowed)} bỏ theo dõi` },
      ]} /></Card>
      <Two><TrendChart title="Lượt xem trang doanh nghiệp" points={d.page.points} unit={d.page.unit} field="page_views" /><PageSources p={d.page} /></Two>
      <Card title="Từ xem trang đến ứng tuyển" hint={`Người xem trang doanh nghiệp rồi ứng tuyển vào chính doanh nghiệp đó trong ${d.apply.within_days} ngày.`}>{d.apply.conversion ? <Stats columns="sm:grid-cols-2" items={[rateItem("Xem trang rồi ứng tuyển", d.apply.conversion, "người xem"), { label: "Người đã ứng tuyển", value: d.apply.conversion.part, note: d.apply.running ? "kỳ này chưa qua đủ 30 ngày nên còn có thể tăng" : undefined }]} /> : <p className="text-sm text-slate-600">Chỉ tính được cho 90 ngày gần đây. Hãy chọn kỳ ngắn hơn.</p>}</Card>
      {d.compared && <IndustryPeers d={d.compared} />}
      <Card title="Đánh giá của người lao động" hint="Chỉ tính đánh giá đã duyệt."><Stats columns="sm:grid-cols-4" items={[
        { label: "Điểm trung bình", value: d.reviews.average, text: star(d.reviews.average), note: d.reviews.average == null ? `cần ít nhất ${d.reviews.min_reviews} đánh giá` : undefined }, { label: "Số đánh giá", value: d.reviews.total, note: `${num(d.reviews.in_period)} trong kỳ` },
        rateItem("Sẵn sàng giới thiệu", d.reviews.recommend, "câu trả lời"), { label: "Đánh giá chờ duyệt", value: d.reviews.waiting, note: "tính đến lúc này" },
      ]} /></Card>
      <Two>
        <MonthLine title="Điểm đánh giá theo tháng" points={d.by_month} series={{ key: "average_rating", label: "Điểm trung bình" }} unit="điểm" />
        <MonthColumns title="Số đánh giá theo tháng" points={d.by_month} series={[{ key: "reviews", label: "Đánh giá đã duyệt" }]} />
      </Two>
      {d.companies && link && <>
        <RankedChart title="Doanh nghiệp được quan tâm" hint="10 doanh nghiệp đứng đầu theo chỉ tiêu đang chọn." rows={d.companies} item={(c) => ({ key: String(c.company_id), label: c.name, href: link(c.company_id) })} measures={[
          { key: "views", label: "Lượt xem trang", unit: "lượt xem", value: (c) => c.views }, { key: "followers", label: "Người theo dõi", unit: "người theo dõi", value: (c) => c.followers }, { key: "reviews", label: "Số đánh giá", unit: "đánh giá", value: (c) => c.reviews }]} />
        <Card title="Thương hiệu từng doanh nghiệp" hint="Tối đa 50 doanh nghiệp có nhiều lượt xem nhất trong kỳ."><DataTable rows={d.companies} rowKey={(c) => c.company_id} empty="Chưa có doanh nghiệp nào có lượt xem, người theo dõi hoặc đánh giá" columns={[
          { label: "Doanh nghiệp", value: (c) => <><Link href={link(c.company_id)} className="font-semibold text-slate-900 hover:underline">{c.name}</Link><span className="block text-xs text-slate-500">{c.province}</span></> },
          { label: "Lượt xem trang", value: (c) => num(c.views) }, { label: "Theo dõi", value: (c) => num(c.followers) }, { label: "Tăng trong kỳ", value: (c) => num(c.gained) }, { label: "Đánh giá", value: (c) => num(c.reviews) }, { label: "Điểm", value: (c) => star(c.average) },
        ]} /></Card></>}
    </>}</Loaded>
  );
}
export function SchoolPageViews({ source, filters }: { source: Source; filters: Filters }) {
  const query = useReport<PageViews>(source, "page-views", span(filters));
  return <Loaded query={query}>{(p) => <><SinceNote recorded={p.recorded} what="Lượt xem trang của trường" /><Card title="Trang của trường" hint="Trang giới thiệu và trang tuyển sinh trên C-Co. Không tính bot, tải lại trang và người của trường."><Stats columns="sm:grid-cols-2" items={pageItems(p)} /></Card>
    <Two><TrendChart title="Lượt xem trang của trường" points={p.points} unit={p.unit} field="page_views" /><PageSources p={p} /></Two></>}</Loaded>;
}

// ── Mức phản hồi, tuổi tin, xếp loại tin ──
const serviceItems = (d: Service): StatItem[] => [
  rateItem(`Phản hồi trong ${d.response.days} ngày`, d.response, "hồ sơ"), rateItem(`Ứng viên được phản hồi trong ${d.reply.days} ngày`, d.reply, "hồ sơ"), rateItem(`Có kết quả sau ${d.result.days} ngày`, d.result, "hồ sơ"),
  { label: "Hồ sơ mỗi người ứng tuyển", value: d.applications_per_applicant, note: d.applicants ? `${num(d.applicants)} người` : undefined }, rateItem("Hồ sơ chưa rõ nguồn", d.unknown_source, "hồ sơ"),
];
const useService = (source: Source, filters: Partial<Filters>) => useReport<Service>(source, "service", { ...filters, basis: undefined });
/** Only the answers to applicants, for a dashboard that has its own figures on postings. */
export function ServiceStats({ source, filters }: { source: Source; filters: Partial<Filters> }) {
  const query = useService(source, filters);
  return <Loaded query={query}>{(d) => <Card title="Trả lời ứng viên" hint="Theo hồ sơ nộp trong kỳ. Hồ sơ chưa đủ số ngày thì chưa xét."><Stats columns="sm:grid-cols-3" items={serviceItems(d).slice(0, 3)} /></Card>}</Loaded>;
}
export function ServiceSection({ source, filters, link, owner }: { source: Source; filters: Partial<Filters>; link: (j: GradedJob) => string | null; owner?: boolean }) {
  const query = useService(source, filters);
  return (
    <Loaded query={query}>{(d) => { const g = d.job_grades, total = d.job_ages.reduce((n, a) => n + a.jobs, 0); return <>
      <Card title="Trả lời ứng viên" hint="Theo hồ sơ nộp trong kỳ. Hồ sơ chưa đủ số ngày thì chưa xét."><Stats columns="sm:grid-cols-3 lg:grid-cols-5" items={serviceItems(d)} /></Card>
      <Two>
        <AgeColumns rows={d.job_ages} total={total} />
        <Donut title="Tin so với tin tương tự" hint={`So số hồ sơ trong kỳ với mức giữa của tin cùng nhóm vị trí và vùng: dưới một nửa là thấp, từ gấp rưỡi là cao. Cần ít nhất ${g.rules.min_jobs} tin của ${g.rules.min_owners} đơn vị, mỗi tin đã đăng từ ${g.rules.min_days_shown} ngày.`} unit="tin" keepOrder slices={g.counts.map((c) => ({ key: c.grade, label: GRADE[c.grade], value: c.jobs }))} />
      </Two>
      {!!(g.low.length + g.high.length) && <Two>{([["Tin cần xem lại", g.low, "Không có tin nào ở mức thấp"], ["Tin hiệu quả cao", g.high, "Chưa có tin nào ở mức cao"]] as const).map(([title, rows, empty]) => (
        <Card key={title} title={title} hint="Tối đa 10 tin."><DataTable rows={rows} rowKey={(j) => j.job_id} empty={empty} columns={[
          { label: "Tin tuyển dụng", value: (j) => { const href = link(j); return <>{href ? <Link href={href} className="font-semibold text-slate-900 hover:underline">{j.title}</Link> : <span className="font-semibold text-slate-900">{j.title}</span>}{owner && <span className="block text-xs text-slate-600">{j.owner_name}</span>}</>; } },
          { label: "Hồ sơ", value: (j) => num(j.applications) }, ...(owner ? [{ label: "Mức giữa của nhóm", value: (j: GradedJob) => `${num(j.middle)}${j.compared_with === "country" ? " (cả nước)" : ""}` }] : []),
        ]} /></Card>))}</Two>}
    </>; }}</Loaded>
  );
}
/** The bands follow each other, so they keep their order instead of being ranked. */
function AgeColumns({ rows, total }: { rows: Service["job_ages"]; total: number }) {
  const max = Math.max(1, ...rows.map((r) => r.jobs));
  return (
    <ChartCard title="Tuổi của tin đang hiển thị" hint="Tính đến lúc này, từ ngày đăng." empty={!total && "Không có tin nào đang hiển thị"} table={<DataTable rows={rows} rowKey={(r) => r.key} columns={[{ label: "Đã đăng", value: (r) => JOB_AGE[r.key] }, { label: "Số tin", value: (r) => num(r.jobs) }, { label: "Tỷ trọng", value: (r) => pct(Math.round((r.jobs / total) * 1000) / 10) }]} />}>
      <ul className="space-y-3 text-sm">{rows.map((r) => (
        <li key={r.key} title={`${JOB_AGE[r.key]}: ${num(r.jobs)} tin`} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2.5rem] items-center gap-3"><span className="font-medium text-slate-800">{JOB_AGE[r.key]}</span>
          <span aria-hidden className="h-5"><span className="block h-full rounded-r bg-[#2a78d6]" style={{ width: `${(r.jobs / max) * 100}%`, minWidth: r.jobs ? 2 : 0 }} /></span><b className="text-right tabular-nums text-slate-900">{num(r.jobs)}</b></li>))}</ul>
    </ChartCard>
  );
}

// ── Khách hàng và vận hành ──
export function CustomersCard({ root, filters }: { root: Source; filters: Partial<Filters> }) {
  const query = useReport<Customers>(root, "customers", { ...filters, basis: undefined, source: undefined, kind: undefined });
  return <Loaded query={query}>{(d) => <Card title="Doanh nghiệp ở lại với C-Co" hint={`Kỳ trước: ${day(d.previous_period.from)} – ${day(d.previous_period.to)}.`}><Stats columns="sm:grid-cols-2" items={[
    { ...rateItem("Giữ chân doanh nghiệp", d.retention, "doanh nghiệp"), note: d.retention.whole ? `${num(d.retention.part)} trong ${num(d.retention.whole)} doanh nghiệp hoạt động ở kỳ trước vẫn hoạt động ở kỳ này${d.retention.small_sample ? " (mẫu còn nhỏ)" : ""}` : "kỳ trước chưa có doanh nghiệp nào hoạt động" },
    { label: "Số ngày đến tin đầu tiên", value: d.first_posting.median_days, text: inUnit(d.first_posting.median_days, "days"), note: d.first_posting.companies ? `mức giữa của ${num(d.first_posting.companies)} doanh nghiệp có tin đầu tiên trong kỳ` : undefined },
  ]} /></Card>}</Loaded>;
}
const ms = (n: number | null) => (n == null ? "–" : n >= 1000 ? `${num(n / 1000)} giây` : `${num(n)} ms`);
const minutes = (n: number) => (n < 60 ? `${num(n)} phút` : `${num(Math.round(n / 6) / 10)} giờ`);
export function HealthCard({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<Health>(root, "health", span(filters));
  return <Loaded query={query}>{(d) => { const bad = d.by_day.filter((x) => x.down_minutes > 0).sort((a, b) => b.down_minutes - a.down_minutes).slice(0, 5); return (
    <><Card title="Website hoạt động" hint={`Máy chủ tự kiểm tra mỗi phút, ghi theo từng khoảng ${d.slot_minutes} phút từ ngày ${day(d.recorded.since)}. Chưa thấy được lỗi đường truyền từ phía người dùng.`}>
      <Stats columns="sm:grid-cols-3" items={[{ label: "Thời gian hoạt động", value: d.uptime, text: pct(d.uptime) }, { label: "Thời gian gián đoạn", value: d.uptime == null ? null : d.down_minutes, text: minutes(d.down_minutes) }, { label: "Trang kiểm tra trả lời trung bình", value: d.average_latency_ms, text: `${num(d.average_latency_ms)} ms`, note: "đo từ chính máy chủ" }]} />
      {!!bad.length && <p className="mt-3 text-sm text-slate-700">Gián đoạn nhiều nhất: {bad.map((x) => `${day(x.day)} (${minutes(x.down_minutes)})`).join(", ")}.</p>}
    </Card>
    <Card title="Tốc độ và lỗi của máy chủ" hint="Đo mọi yêu cầu tới máy chủ, theo giờ. Chưa gồm thời gian truyền tới người dùng."><Stats columns="sm:grid-cols-4" items={[
      { label: "95% câu trả lời nhanh hơn", value: d.api.p95_ms, text: ms(d.api.p95_ms) }, { label: "Một nửa câu trả lời nhanh hơn", value: d.api.p50_ms, text: ms(d.api.p50_ms) },
      { label: "Tỷ lệ lỗi", value: d.api.error_rate, text: pct(d.api.error_rate), note: d.api.requests ? `${num(d.api.errors)} lỗi trong ${num(d.api.requests)} yêu cầu` : undefined }, { ...rateItem("Thu thập tin thành công", d.crawler.success, "lần chạy"), note: d.crawler.success.whole ? `${num(d.crawler.success.part)}/${num(d.crawler.success.whole)} lần chạy, ${num(d.crawler.imported)} tin mới` : "chưa có lần chạy nào trong kỳ" },
    ]} />
      {d.api.by_day.some((x) => x.errors > 0) && <p className="mt-3 text-sm text-slate-700">Nhiều lỗi nhất: {[...d.api.by_day].filter((x) => x.errors > 0).sort((a, b) => (b.error_rate ?? 0) - (a.error_rate ?? 0)).slice(0, 3).map((x) => `${day(x.day)} (${pct(x.error_rate)})`).join(", ")}.</p>}
    </Card></>); }}</Loaded>;
}

// ── Mục tiêu ──
const STATE: Record<TargetState, [label: string, icon: LucideIcon, color: string]> = {
  reached: ["Đã đạt", CheckCircle2, "text-emerald-700"], on_track: ["Đúng tiến độ", CheckCircle2, "text-emerald-700"], behind: ["Chậm tiến độ", TriangleAlert, "text-amber-700"], missed: ["Không đạt", XCircle, "text-red-700"], no_data: ["Chưa có dữ liệu", CircleDashed, "text-slate-600"], not_started: ["Chưa bắt đầu", Clock, "text-slate-600"],
};
type Targets = { can_set: boolean; items: Target[] };
function TargetRow({ t, onRemove }: { t: Target; onRemove?: () => void }) {
  const [label, Icon, color] = STATE[t.state];
  return (
    <li className="rounded-xl border border-slate-200 p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="font-semibold text-slate-900">{t.name}</p><p className="text-xs text-slate-500">{day(t.period_start)} – {day(t.period_end)}</p></div>
        <div className="flex shrink-0 items-center gap-2"><span className={`inline-flex items-center gap-1 text-xs font-semibold ${color}`}><Icon aria-hidden className="h-4 w-4" />{label}</span>
          {onRemove && <button type="button" aria-label={`Bỏ mục tiêu ${t.name}`} className="text-slate-500 hover:text-red-600 print:hidden" onClick={onRemove}><Trash2 className="h-4 w-4" /></button>}</div>
      </div>
      <p className="mt-2 text-sm text-slate-700"><b className="text-lg text-slate-900">{inUnit(t.actual, t.unit)}</b> trên mục tiêu {t.better === "lower" ? "tối đa " : ""}{inUnit(t.target, t.unit)}{t.achievement != null && t.better === "higher" && <> · đạt {pct(t.achievement)}</>}</p>
      {t.better === "higher" && <div className="relative mt-2 h-2.5 rounded bg-slate-100" role="img" aria-label={`Đạt ${pct(t.achievement)}, đã qua ${pct(t.elapsed_rate)} thời gian`}>
        <span className="absolute inset-y-0 left-0 rounded bg-[#2a78d6]" style={{ width: `${Math.min(100, t.achievement ?? 0)}%` }} />
        {t.unit === "count" && t.elapsed_rate > 0 && t.elapsed_rate < 100 && <span className="absolute -inset-y-0.5 w-0.5 bg-slate-800" style={{ left: `${t.elapsed_rate}%` }} title={`Đã qua ${pct(t.elapsed_rate)} thời gian`} />}
      </div>}
      {t.unit === "count" && t.elapsed_rate > 0 && t.elapsed_rate < 100 && <p className="mt-1 text-xs text-slate-500">Vạch đen: đã qua {pct(t.elapsed_rate)} thời gian của kỳ.</p>}
    </li>
  );
}
/** The targets still running, for the first screen a reader opens. Shows nothing until somebody sets one. */
export function TargetsNow({ source, onOpen }: { source: Source; onOpen: () => void }) {
  const query = useReport<Targets>(source, "targets", {});
  const running = query.data?.items.filter((t) => t.state !== "not_started" && t.elapsed_rate > 0 && presetSpan("month").to <= t.period_end) ?? [];
  if (!query.data || (!running.length && !query.data.can_set)) return null;
  const open = <button type="button" onClick={onOpen} className="text-xs font-semibold text-[#bd1e46] hover:underline print:hidden">{query.data.can_set ? "Đặt mục tiêu" : "Xem tất cả"}</button>;
  return <Card title="Mục tiêu đang chạy" action={open}>{running.length ? <ul className="grid gap-3 sm:grid-cols-2">{running.slice(0, 6).map((t) => <TargetRow key={`${t.code}:${t.period_start}:${t.period_end}`} t={t} />)}</ul> : <NoData>Chưa đặt mục tiêu nào cho kỳ này</NoData>}</Card>;
}
/** Months and quarters around now, which is what targets are set for. */
function periods() {
  const now = presetSpan("month").from, first = (offset: number) => new Date(Date.UTC(Number(now.slice(0, 4)), Number(now.slice(5, 7)) - 1 + offset, 1)), iso = (d: Date) => d.toISOString().slice(0, 10);
  const of = (from: number, months: number, label: string) => ({ label, from: iso(first(from)), to: iso(new Date(first(from + months).getTime() - 86_400_000)) });
  const q = -((Number(now.slice(5, 7)) - 1) % 3), named = (n: number) => { const d = first(n); return `${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; }, quarter = (n: number) => { const d = first(n); return `${d.getUTCMonth() / 3 + 1}/${d.getUTCFullYear()}`; };
  const year = Number(now.slice(0, 4));
  return [of(0, 1, `Tháng ${named(0)}`), of(1, 1, `Tháng ${named(1)}`), of(q, 3, `Quý ${quarter(q)}`), of(q + 3, 3, `Quý ${quarter(q + 3)}`), { label: `Năm ${year}`, from: `${year}-01-01`, to: `${year}-12-31` }, { label: `Năm ${year + 1}`, from: `${year + 1}-01-01`, to: `${year + 1}-12-31` }];
}
export function TargetsTab({ source }: { source: Source }) {
  const targets = useReport<Targets>(source, "targets", {}), definitions = useReport<{ items: Definition[] }>(source, "definitions", {});
  const save = useTargetAction(source);
  const { toast } = useToast();
  const choices = periods();
  const [form, setForm] = useState({ code: "", period: "0", target: "" });
  const kpis = definitions.data?.items.filter((d) => d.can_target) ?? [], kpi = kpis.find((d) => d.code === form.code) ?? kpis[0];
  const fail = (e: Error) => toast({ title: "Không lưu được mục tiêu", description: e.message, variant: "destructive" });
  function submit(e: FormEvent) {
    e.preventDefault();
    const target = Number(form.target.trim().replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")), period = choices[Number(form.period)]!;
    if (!kpi || !(target > 0)) { toast({ title: "Nhập mục tiêu lớn hơn 0", variant: "destructive" }); return; }
    save.mutate({ kpi_code: kpi.code, period_start: period.from, period_end: period.to, target }, { onSuccess: () => { setForm({ ...form, target: "" }); toast({ title: "Đã lưu mục tiêu" }); }, onError: fail });
  }
  return (
    <div className="space-y-4">
      <Loaded query={targets}>{(d) => (
        <Card title="Mục tiêu theo kỳ" hint="Số thực tế lấy từ cùng công thức với các báo cáo khác. Chỉ tiêu dạng số lượng được so với phần thời gian đã qua của kỳ.">
          {d.can_set && <form onSubmit={submit} className="mb-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-[2fr_1.2fr_1fr_auto]">
            <Field label="Chỉ tiêu"><select className={inputClass} value={kpi?.code ?? ""} onChange={(e) => setForm({ ...form, code: e.target.value })}>{kpis.map((k) => <option key={k.code} value={k.code}>{k.name}</option>)}</select></Field>
            <Field label="Kỳ"><select className={inputClass} value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })}>{choices.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}</select></Field>
            <Field label={`Mục tiêu${kpi?.unit === "percent" ? " (%)" : kpi?.unit === "days" ? " (ngày, tối đa)" : ""}`} required><input inputMode="decimal" className={inputClass} maxLength={14} value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} /></Field>
            <div className="flex items-end"><Button type="submit" className="w-full" disabled={save.isPending || !kpi}>Lưu mục tiêu</Button></div>
          </form>}
          {d.items.length ? <ul className="grid gap-3 sm:grid-cols-2">{d.items.map((t) => <TargetRow key={`${t.code}:${t.period_start}:${t.period_end}`} t={t} onRemove={d.can_set ? () => { if (window.confirm(`Bỏ mục tiêu “${t.name}” của kỳ này?`)) save.mutate({ kpi_code: t.code, period_start: t.period_start, period_end: t.period_end, target: null }, { onError: fail }); } : undefined} />)}</ul>
            : <p className="grid min-h-24 place-items-center"><NoData>Chưa đặt mục tiêu nào</NoData></p>}
        </Card>)}</Loaded>
      <Loaded query={definitions}>{(d) => <Card title="Cách tính từng chỉ tiêu"><DataTable rows={d.items} rowKey={(k) => k.code} columns={[{ label: "Chỉ tiêu", value: (k) => <><span className="font-medium text-slate-900">{k.name}</span><span className="block text-xs text-slate-500">{k.code}</span></> }, { label: "Công thức", left: true, value: (k) => k.formula }]} /></Card>}</Loaded>
    </div>
  );
}
