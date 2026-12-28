/** Thống kê theo chiều: ngành, vị trí, địa điểm, doanh nghiệp; so sánh hai nhóm; hai chiều kết hợp. Used by the platform and by one company for its own postings. */
import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { Download, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LEVEL_LABEL, inputClass } from "../shared";
import { GroupBars, MonthLines, RangeBars } from "./charts";
import { day, exportCsv, exportWorkbook, num, pct, useReport, type Cross, type CrossCell, type Dimension, type DimensionChoices, type DimensionData, type Figure, type Filters, type Group, type Performance, type Sheet, type Signal, type Source, type TrendPoint } from "./data";
import { Loaded } from "./CompanyReport";
import { Card, DataTable, NoData, RankedChart, Stats, TrackingNote, type FilterState, type Measure } from "./parts";

export const REGION_LABEL: Record<string, string> = { north: "Miền Bắc", "north-central": "Bắc Trung Bộ", "south-central": "Nam Trung Bộ", "central-highlands": "Tây Nguyên", southeast: "Đông Nam Bộ", mekong: "Đồng bằng sông Cửu Long" };
export const DIMENSION_LABEL: Record<Dimension, string> = { job_industry: "Ngành nghề", function_group: "Nhóm vị trí", function: "Vị trí cụ thể", level: "Cấp bậc", job_province: "Tỉnh thành", region: "Vùng", company: "Doanh nghiệp" };
type Named = { key: string | null; name: string | null };
export const dimensionName = (by: Dimension, g: Named) => g.name ?? (by === "level" ? LEVEL_LABEL[g.key as keyof typeof LEVEL_LABEL] : by === "region" ? REGION_LABEL[g.key ?? ""] : undefined) ?? (by === "job_province" || by === "region" ? "Chưa ghi địa điểm" : "Chưa phân loại");
const noteOf = (by: Dimension, g: Group) => (by === "job_province" ? REGION_LABEL[g.parent ?? ""] : g.parent) ?? undefined;

/** Triệu đồng mỗi tháng. */
export const million = (n: number | null | undefined) => (n == null ? "–" : `${(Math.round(n / 100_000) / 10).toLocaleString("vi-VN")} tr`);
const days = (n: number | null) => (n == null ? "–" : `${num(n)} ngày`);
const change = (n: number | null) => (n == null ? "–" : `${n > 0 ? "+" : ""}${pct(n)}`);
type Filled = Partial<Filters> & Record<string, string | undefined>;

// ── Bảng số và xuất tệp ──
type FigureColumn = [label: string, value: (f: Figure) => number | null, text: (n: number | null) => string, /** Shown on screen as well as in the file. */ screen?: boolean];
const COLUMNS: FigureColumn[] = [
  ["Doanh nghiệp", (f) => f.companies, num, true], ["Tin hiển thị trong kỳ", (f) => f.jobs, num, true], ["Tin mới", (f) => f.new_jobs, num, true], ["Tin đang hiển thị", (f) => f.active_jobs, num], ["Số cần tuyển", (f) => f.openings, num, true],
  ["Số cần tuyển của tin mới", (f) => f.new_openings, num], ["Lượt hiển thị", (f) => f.metrics.impressions, num], ["Lượt xem", (f) => f.metrics.total_views, num], ["Người xem", (f) => f.metrics.unique_viewers, num, true], ["Hồ sơ", (f) => f.metrics.total_applications, num, true], ["Người ứng tuyển", (f) => f.metrics.unique_applicants, num, true],
  ["CV đạt", (f) => f.metrics.valid_applications, num], ["Qua lọc", (f) => f.metrics.shortlisted, num], ["Đã phỏng vấn", (f) => f.metrics.interview_attended, num, true], ["Offer đã gửi", (f) => f.metrics.offers_sent, num], ["Offer được nhận", (f) => f.metrics.offers_accepted, num], ["Được tuyển", (f) => f.metrics.hired, num, true], ["Đã đi làm", (f) => f.metrics.started, num, true],
  ["Xem → ứng tuyển (%)", (f) => f.conversion.view_to_apply_rate, pct, true], ["CV đạt (%)", (f) => f.conversion.valid_cv_rate, pct], ["Chấp nhận offer (%)", (f) => f.conversion.offer_acceptance_rate, pct], ["Tuyển thành công (%)", (f) => f.conversion.hire_rate, pct, true],
  ["Hồ sơ mỗi tin", (f) => f.applications_per_job, num], ["Người được tuyển mỗi tin", (f) => f.hired_per_job, num], ["Người ứng tuyển mỗi chỗ", (f) => f.applicants_per_opening, num],
  ["Thời gian tuyển (ngày)", (f) => f.average_time_to_hire, days, true], ["Thời gian lấp đầy (ngày)", (f) => f.average_time_to_fill, days],
  ["Lương thấp nhất", (f) => f.salary_min, million], ["Lương trung vị", (f) => f.salary_median, million, true], ["Lương trung bình", (f) => f.salary_average, million], ["Lương cao nhất", (f) => f.salary_max, million],
  ["Tăng trưởng nhu cầu (%)", (f) => f.growth.openings, change, true], ["Tăng trưởng tin mới (%)", (f) => f.growth.jobs, change], ["Tăng trưởng ứng viên (%)", (f) => f.growth.applicants, change, true],
];
/** One company next to itself says nothing, so that count only shows where several can be in a group. */
const onScreen = (by: Dimension, platform: boolean) => COLUMNS.filter(([label, , , screen]) => screen && (label !== "Doanh nghiệp" || (platform && by !== "company")));
export const dimensionSheet = (by: Dimension, items: Group[]): Sheet => ({ name: DIMENSION_LABEL[by], columns: [DIMENSION_LABEL[by], ...COLUMNS.map(([label]) => label)], rows: items.map((g) => [dimensionName(by, g), ...COLUMNS.map(([, value]) => value(g))]) });
export const totalSheet = (f: Figure): Sheet => ({ name: "Tổng hợp", columns: ["Chỉ tiêu", "Giá trị"], rows: COLUMNS.map(([label, value]) => [label, value(f)]) });

export function ExportButtons({ name, sheet, extra = [] }: { name: string; sheet: Sheet; extra?: Sheet[] }) {
  const { toast } = useToast();
  return (
    <div className="flex gap-2 print:hidden">
      <Button size="sm" variant="outline" onClick={() => void exportWorkbook(name, [...extra, sheet]).catch((e: Error) => toast({ title: "Không xuất được tệp", description: e.message, variant: "destructive" }))}><Download className="mr-1.5 h-4 w-4" />Excel</Button>
      <Button size="sm" variant="outline" onClick={() => exportCsv(name, sheet)}><Download className="mr-1.5 h-4 w-4" />CSV</Button>
    </div>
  );
}

/** The answers asked for every combination of filters, in one row of figures. */
export function SummaryStats({ f, platform }: { f: Omit<Figure, "signals">; platform: boolean }) {
  return <Stats columns="sm:grid-cols-3 lg:grid-cols-5" items={[
    ...(platform ? [{ label: "Doanh nghiệp đang tuyển", value: f.companies }] : []), { label: "Tin hiển thị trong kỳ", value: f.jobs, note: `${num(f.new_jobs)} tin mới` }, { label: "Số cần tuyển", value: f.openings, note: `ở ${num(f.positions)} vị trí` },
    { label: "Người xem", value: f.metrics.unique_viewers, note: `${num(f.metrics.total_views)} lượt xem` }, { label: "Người ứng tuyển", value: f.metrics.unique_applicants, before: f.previous.unique_applicants, note: `${num(f.metrics.total_applications)} hồ sơ` },
    { label: "Đã phỏng vấn", value: f.metrics.interview_attended }, { label: "Được tuyển", value: f.metrics.hired, before: f.previous.hired }, { label: "Đã đi làm", value: f.metrics.started },
    { label: "Lương trung vị", value: f.salary_median, text: f.salary_median == null ? undefined : `${million(f.salary_median)}iệu`, note: `mỗi tháng, từ ${num(f.salary_jobs)} tin có lương` }, { label: "Thời gian tuyển trung bình", value: f.average_time_to_hire, text: f.average_time_to_hire == null ? undefined : days(f.average_time_to_hire) },
    ...(platform ? [] : [{ label: "Xem → ứng tuyển", value: f.conversion.view_to_apply_rate, text: pct(f.conversion.view_to_apply_rate) }]),
  ]} />;
}

// ── Xếp hạng ──
const FEW = { viewers: 20, applications: 5, offers: 3, salaries: 3 };
const enough = (n: number, least: number, value: number | null) => (n >= least ? value ?? 0 : 0);
const MEASURES: Measure<Group>[] = [
  { key: "openings", label: "Số cần tuyển", unit: "chỗ", value: (g) => g.openings }, { key: "jobs", label: "Tin hiển thị", unit: "tin", value: (g) => g.jobs }, { key: "new_jobs", label: "Tin mới", unit: "tin mới", value: (g) => g.new_jobs },
  { key: "companies", label: "Doanh nghiệp đang tuyển", unit: "doanh nghiệp", format: num, value: (g) => g.companies }, { key: "viewers", label: "Người xem", unit: "người xem", format: num, value: (g) => g.metrics.unique_viewers }, { key: "applicants", label: "Người ứng tuyển", unit: "người ứng tuyển", format: num, value: (g) => g.metrics.unique_applicants },
  { key: "hired", label: "Được tuyển", unit: "người được tuyển", value: (g) => g.metrics.hired },
  { key: "growth", label: "Nhu cầu tăng nhanh", unit: "so với kỳ trước", format: change, value: (g) => g.growth.openings ?? 0, note: (g) => `${num(g.previous.new_openings)} → ${num(g.new_openings)} chỗ của tin mới` },
  { key: "growth_applicants", label: "Ứng viên tăng nhanh", unit: "so với kỳ trước", format: change, value: (g) => g.growth.applicants ?? 0, note: (g) => `${num(g.previous.unique_applicants)} → ${num(g.metrics.unique_applicants)} người ứng tuyển` },
  { key: "per_job", label: "Hồ sơ mỗi tin", unit: "hồ sơ mỗi tin", format: num, value: (g) => g.applications_per_job ?? 0 },
  { key: "apply_rate", label: "Tỷ lệ xem → ứng tuyển", unit: "người xem đã ứng tuyển", format: pct, value: (g) => enough(g.metrics.unique_viewers, FEW.viewers, g.conversion.view_to_apply_rate), note: (g) => `${num(g.metrics.unique_viewers)} người xem` },
  { key: "hire_rate", label: "Tỷ lệ tuyển thành công", unit: "hồ sơ được tuyển", format: pct, value: (g) => enough(g.metrics.total_applications, FEW.applications, g.conversion.hire_rate), note: (g) => `${num(g.metrics.total_applications)} hồ sơ` },
  { key: "accept_rate", label: "Tỷ lệ chấp nhận offer", unit: "offer được nhận", format: pct, value: (g) => enough(g.metrics.offers_sent, FEW.offers, g.conversion.offer_acceptance_rate), note: (g) => `${num(g.metrics.offers_sent)} offer` },
  { key: "time", label: "Thời gian tuyển lâu nhất", unit: "từ lúc nộp hồ sơ", format: days, value: (g) => g.average_time_to_hire ?? 0, note: (g) => `${num(g.metrics.hired)} người được tuyển` },
  { key: "salary", label: "Lương trung vị", unit: "mỗi tháng", format: million, value: (g) => enough(g.salary_jobs, FEW.salaries, g.salary_median), note: (g) => `${num(g.salary_jobs)} tin có lương` },
];

const SIGNAL: Record<Signal, { title: string; advice: string; detail: (g: Group) => string }> = {
  low_apply: { title: "Nhiều người xem, ít người ứng tuyển", advice: "Xem lại mức lương, nội dung, yêu cầu và độ hấp dẫn của tin.", detail: (g) => `${num(g.metrics.unique_viewers)} người xem, ${pct(g.conversion.view_to_apply_rate)} ứng tuyển` },
  low_hire: { title: "Nhiều hồ sơ, ít người được tuyển", advice: "Kiểm tra độ phù hợp của ứng viên và tiêu chí sàng lọc.", detail: (g) => `${num(g.metrics.total_applications)} hồ sơ, ${num(g.metrics.hired)} người được tuyển` },
  slow_hiring: { title: "Thời gian tuyển dài", advice: "Tìm bước đang chậm ở mục Hiệu quả tuyển dụng.", detail: (g) => `trung bình ${days(g.average_time_to_hire)}` },
  shortage: { title: "Thiếu ứng viên", advice: "Chưa đủ một người ứng tuyển cho mỗi chỗ cần tuyển.", detail: (g) => `${num(g.openings)} chỗ, ${num(g.metrics.unique_applicants)} người ứng tuyển` },
  demand_ahead: { title: "Nhu cầu tăng nhanh hơn nguồn ứng viên", advice: "Cần thêm nguồn ứng viên cho nhóm này.", detail: (g) => `nhu cầu ${change(g.growth.openings)}, ứng viên ${g.growth.applicants == null ? "kỳ trước chưa có" : change(g.growth.applicants)}` },
};
function Signals({ d, by }: { d: DimensionData; by: Dimension }) {
  const r = d.rules, found = (Object.keys(SIGNAL) as Signal[]).map((s) => ({ s, groups: d.items.filter((g) => g.key && g.signals.includes(s)) })).filter((x) => x.groups.length);
  return (
    <Card title="Điểm cần chú ý" hint={`Chỉ xét nhóm đủ lớn: từ ${r.min_viewers} người xem, ${r.min_applications} hồ sơ, ${r.min_hires} người được tuyển hoặc ${r.min_openings} chỗ cần tuyển.`}>
      {!found.length ? <p className="text-sm text-slate-600">Chưa có nhóm nào vượt ngưỡng cảnh báo trong kỳ này.</p> : <div className="grid gap-3 md:grid-cols-2">{found.map(({ s, groups }) => (
        <div key={s} className="rounded-xl border border-slate-200 p-3.5"><h3 className="flex items-start gap-1.5 text-sm font-bold text-slate-900"><TriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />{SIGNAL[s].title}</h3><p className="text-xs text-slate-500">{SIGNAL[s].advice}</p>
          <ul className="mt-2 space-y-1 text-sm">{groups.slice(0, 5).map((g) => <li key={g.key}><span className="font-medium text-slate-800">{dimensionName(by, g)}</span>: <span className="text-slate-600">{SIGNAL[s].detail(g)}</span></li>)}</ul>{groups.length > 5 && <p className="mt-1 text-xs text-slate-500">Và {num(groups.length - 5)} nhóm khác.</p>}</div>))}</div>}
    </Card>
  );
}

const TRENDS: [keyof TrendPoint, string][] = [["new_openings", "Số cần tuyển của tin mới"], ["new_jobs", "Tin mới đăng"], ["applications", "Hồ sơ ứng tuyển"], ["hired", "Người được tuyển"]];
function Trend({ d, by }: { d: DimensionData; by: Dimension }) {
  const [measure, setMeasure] = useState<keyof TrendPoint>("new_openings");
  const series = d.trend.keys.map((key) => ({ key, label: dimensionName(by, d.items.find((g) => g.key === key) ?? { key, name: null }) }));
  return <MonthLines title="Xu hướng 12 tháng" hint={`${series.length} nhóm có nhu cầu mới cao nhất trong kỳ. Hồ sơ và người được tuyển chỉ có từ khi hệ thống ghi nhận.`} series={series} points={d.trend.months.map((m) => ({ month: m.month, ...Object.fromEntries(d.trend.keys.map((k) => [k, m.groups[k]![measure]])) }))}
    control={<select aria-label="Chỉ tiêu của xu hướng" className={`${inputClass} !w-auto !py-1.5 text-xs`} value={measure} onChange={(e) => setMeasure(e.target.value as keyof TrendPoint)}>{TRENDS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>} />;
}

/** Two groups of the same kind over the same period. */
function Compare({ d, by, platform }: { d: DimensionData; by: Dimension; platform: boolean }) {
  const choices = d.items.filter((g) => g.key);
  const [picked, setPicked] = useState<[string?, string?]>([]);
  if (choices.length < 2) return null;
  const known = (key: string | undefined, fallback: Group) => choices.find((g) => g.key === key) ?? fallback;
  const a = known(picked[0], choices[0]!), b = known(picked[1], choices.find((g) => g.key !== a.key)!);
  const pick = (value: string, set: (key: string) => void, label: string, other: Group) => <select aria-label={label} className={inputClass} value={value} onChange={(e) => set(e.target.value)}>{choices.map((g) => <option key={g.key} value={g.key!} disabled={g.key === other.key}>{dimensionName(by, g)}</option>)}</select>;
  return (
    <Card title="So sánh hai nhóm" hint={`Cùng kỳ ${day(d.period.from)} – ${day(d.period.to)} và cùng bộ lọc.`}>
      <div className="mb-3 grid gap-2 sm:grid-cols-2">{pick(a.key!, (key) => setPicked([key, b.key!]), "Nhóm thứ nhất", b)}{pick(b.key!, (key) => setPicked([a.key!, key]), "Nhóm thứ hai", a)}</div>
      <DataTable rows={onScreen(by, platform)} rowKey={([label]) => label} columns={[{ label: "Chỉ tiêu", value: ([label]) => label.replace(/ \((%|ngày)\)$/, "") }, ...[a, b].map((g, i) => ({ label: dimensionName(by, g) + (dimensionName(by, a) === dimensionName(by, b) ? ` (${i + 1})` : ""), value: ([, value, text]: FigureColumn) => { const v = value(g); return v == null ? <NoData /> : <b className="text-slate-900">{text(v)}</b>; } }))]} />
    </Card>
  );
}

/** Provinces grouped by region: the darker, the larger the share. A table of tiles, not a map: the system holds no borders. */
function ProvinceTiles({ items, onPick }: { items: Group[]; onPick?: (key: string) => void }) {
  const [measure, setMeasure] = useState("openings");
  const m = MEASURES.find((x) => x.key === measure)!, max = Math.max(1, ...items.map(m.value));
  const regions = Object.keys(REGION_LABEL).map((region) => ({ region, provinces: items.filter((g) => g.parent === region && m.value(g) > 0).sort((a, b) => m.value(b) - m.value(a)) })).filter((r) => r.provinces.length);
  return (
    <Card title="Mật độ theo tỉnh thành" hint="Ô càng đậm thì số càng lớn. Bấm vào một tỉnh để lọc." action={<select aria-label="Chỉ tiêu của mật độ" className={`${inputClass} !w-auto !py-1.5 text-xs print:hidden`} value={measure} onChange={(e) => setMeasure(e.target.value)}>{MEASURES.filter((x) => ["openings", "jobs", "applicants", "salary", "hired"].includes(x.key)).map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>}>
      {!regions.length ? <p className="py-6 text-center"><NoData>Chưa có dữ liệu trong kỳ này</NoData></p> : <div className="space-y-3">{regions.map(({ region, provinces }) => (
        <div key={region} className="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)]"><h3 className="text-sm font-medium text-slate-700">{REGION_LABEL[region]}</h3><ul className="flex flex-wrap gap-1">{provinces.map((g) => { const v = m.value(g); return (
          <li key={g.key}><button type="button" disabled={!onPick} onClick={() => onPick?.(g.key!)} title={`${dimensionName("job_province", g)}: ${m.format ? m.format(v) : num(v)} ${m.unit}`} className="rounded-lg px-2.5 py-1.5 text-left text-xs enabled:hover:ring-2 enabled:hover:ring-slate-400" style={heat(v / max)}><span className="block font-medium">{dimensionName("job_province", g)}</span><b className="text-sm tabular-nums">{m.format ? m.format(v) : num(v)}</b></button></li>); })}</ul></div>))}</div>}
    </Card>
  );
}
/** One hue, light to dark, with ink that stays readable on each step. */
const HEAT = [["#fdf0f3", "#1d2939"], ["#f6cdd7", "#1d2939"], ["#eaa0b2", "#1d2939"], ["#cf4d6c", "#ffffff"], ["#9a1737", "#ffffff"]] as const;
const heat = (share: number) => { const [background, color] = HEAT[Math.min(HEAT.length - 1, Math.floor(share * HEAT.length))]!; return { background, color }; };

function Coverage({ d }: { d: DimensionData }) {
  const c = d.coverage;
  if (!c.jobs) return null;
  const share = (n: number) => `${num(n)}/${num(c.jobs)}`;
  return <p className="text-xs text-slate-500">Dữ liệu chuẩn của {num(c.jobs)} tin hiển thị trong kỳ: {share(c.industry)} tin có ngành{c.industry_inferred > 0 && ` (${num(c.industry_inferred)} tin lấy theo ngành của doanh nghiệp)`}, {share(c.function)} có vị trí, {share(c.province)} có tỉnh thành, {share(c.level)} có cấp bậc, {share(c.openings)} ghi số lượng tuyển, {share(c.salary)} công khai lương. Tin thiếu thông tin nằm ở nhóm chưa phân loại.</p>;
}

/** Choices between the kinds of group one tab offers, e.g. positions by family, by title or by level. */
export function DimensionPicker({ options, value, onChange }: { options: readonly Dimension[]; value: Dimension; onChange: (by: Dimension) => void }) {
  if (options.length < 2) return null;
  return <div className="inline-flex max-w-full flex-wrap rounded-lg border border-slate-200 bg-white p-0.5 text-xs print:hidden" role="group" aria-label="Xem theo">{options.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)} className={`rounded-md px-3 py-1.5 font-semibold ${o === value ? "bg-[#141d2f] text-white" : "text-slate-600"}`}>{DIMENSION_LABEL[o]}</button>)}</div>;
}
export const chosen = (state: FilterState, options: readonly Dimension[]) => options.find((o) => o === state.get("theo")) ?? options[0]!;

/** Everything about one dimension. `link` opens a group, `platform` is false when a company looks at its own postings. */
export function DimensionView({ source, filters, state, options, platform = false, table = true, link, before }: { source: Source; filters: Filled; state: FilterState; options: readonly Dimension[]; platform?: boolean; table?: boolean; link?: (g: Group) => string | undefined; before?: ReactNode }) {
  const by = chosen(state, options), what = DIMENSION_LABEL[by].toLowerCase();
  const query = useReport<DimensionData>(source, `dimensions/${by}`, { ...filters, basis: undefined });
  return (
    <div className="space-y-4">
      <DimensionPicker options={options} value={by} onChange={(o) => state.set({ theo: o === options[0] ? undefined : o })} />
      {before}
      <Loaded query={query}>{(d) => {
        // The previous dimension stays on screen while the next one loads, under its own names.
        const shown = d.by, name = (g: Group) => dimensionName(shown, g), item = (g: Group) => ({ key: g.key ?? "", label: name(g), note: noteOf(shown, g), href: link?.(g) });
        const paid = d.items.filter((g) => g.key && g.salary_jobs >= FEW.salaries).sort((a, b) => b.salary_median! - a.salary_median!);
        return <>
          <TrackingNote head={d} />
          <Card title="Tổng hợp theo bộ lọc" hint={`Kỳ trước để so sánh: ${day(d.previous_period.from)} – ${day(d.previous_period.to)}.`}><SummaryStats f={d.total} platform={platform} /></Card>
          <Signals d={d} by={shown} />
          {shown === "job_province" && <ProvinceTiles items={d.items} onPick={(key) => state.set({ tinh: key })} />}
          <div className="grid gap-4 lg:grid-cols-2">
            <RankedChart title={`Xếp hạng theo ${what}`} hint="Chọn chỉ tiêu để đổi thứ tự. Tỷ lệ và lương chỉ xếp hạng nhóm có đủ số lượng." rows={d.items} measures={platform ? MEASURES : MEASURES.filter((m) => m.key !== "companies")} item={item} />
            <GroupBars title="Nhu cầu và nguồn ứng viên" hint="Số chỗ cần tuyển đặt cạnh số người ứng tuyển trong kỳ." first={DIMENSION_LABEL[shown]} rows={d.items.map((g) => ({ label: name(g), openings: g.openings, applicants: g.metrics.unique_applicants }))} series={[{ key: "openings", label: "Chỗ cần tuyển" }, { key: "applicants", label: "Người ứng tuyển" }]} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Trend d={d} by={shown} />
            <RangeBars title={`Mức lương theo ${what}`} hint={`Triệu đồng mỗi tháng, theo lương ghi trên tin. Chỉ hiện nhóm có từ ${FEW.salaries} tin công khai lương.`} first={DIMENSION_LABEL[shown]} text={million} empty={`Chưa có nhóm nào đủ ${FEW.salaries} tin công khai lương`} rows={paid.map((g) => ({ key: g.key!, label: name(g), min: g.salary_min!, median: g.salary_median!, max: g.salary_max!, note: `${num(g.salary_jobs)} tin có lương` }))} />
          </div>
          <Compare key={shown} d={d} by={shown} platform={platform} />
          <Card title={`Bảng số theo ${what}`} hint={`${num(d.groups)} nhóm${d.groups > d.items.length ? `, hiện ${num(d.items.length)} nhóm đầu` : ""}. Người xem và người ứng tuyển được đếm một lần trong mỗi nhóm, nên không cộng các dòng lại với nhau.`}
            action={<ExportButtons name={`thong-ke-${shown.replace("_", "-")}_${d.period.from}_${d.period.to}`} sheet={dimensionSheet(shown, d.items)} extra={[totalSheet(d.total)]} />}>{table && <FigureTable by={shown} items={d.items} link={link} platform={platform} />}</Card>
          <Coverage d={d} />
        </>;
      }}</Loaded>
    </div>
  );
}
export function FigureTable({ by, items, link, platform, limit = 100 }: { by: Dimension; platform: boolean; items: Group[]; link?: (g: Group) => string | undefined; limit?: number }) {
  return <>
    <DataTable rows={items.slice(0, limit)} rowKey={(g) => g.key ?? ""} columns={[{ label: DIMENSION_LABEL[by], value: (g) => { const href = link?.(g); return <><span className="font-semibold text-slate-900">{href ? <Link href={href} className="hover:underline">{dimensionName(by, g)}</Link> : dimensionName(by, g)}</span>{noteOf(by, g) && <span className="block text-xs text-slate-500">{noteOf(by, g)}</span>}</>; } },
      ...onScreen(by, platform).map(([label, value, text]) => ({ label: label.replace(/ \((%|ngày)\)$/, ""), value: (g: Group) => <span className="whitespace-nowrap">{text(value(g))}</span> }))]} />
    {items.length > limit && <p className="mt-2 text-xs text-slate-500 print:hidden">Hiện {num(limit)} dòng đầu. Tệp Excel và CSV có đủ {num(items.length)} dòng.</p>}
  </>;
}

// ── Hai chiều kết hợp ──
type CellKey = Exclude<keyof CrossCell, "row" | "column">;
const CELLS: [CellKey, string, (n: number | null) => string][] = [
  ["openings", "Số cần tuyển", num], ["jobs", "Tin hiển thị", num], ["companies", "Doanh nghiệp", num], ["unique_viewers", "Người xem", num], ["total_applications", "Hồ sơ", num], ["interview_attended", "Đã phỏng vấn", num], ["hired", "Được tuyển", num],
  ["salary_median", "Lương trung vị", million], ["average_time_to_hire", "Thời gian tuyển", days], ["view_to_apply_rate", "Xem → ứng tuyển", pct],
];
const ROWS = 15, COLS = 8;
export function CrossView({ source, filters, state, options, platform = false }: { source: Source; filters: Filled; state: FilterState; options: readonly Dimension[]; platform?: boolean }) {
  const pick = (name: string, fallback: Dimension, other?: Dimension) => { const v = options.find((o) => o === state.get(name)); return v && v !== other ? v : fallback !== other ? fallback : options.find((o) => o !== other)!; };
  const row = pick("hang", "function_group"), column = pick("cot", "job_province", row);
  const [key, setKey] = useState<CellKey>("openings");
  const query = useReport<Cross>(source, "cross", { ...filters, basis: undefined, row, column });
  const [, label, text] = CELLS.find(([k]) => k === key)!;
  const select = `${inputClass} !w-auto max-w-full`;
  return (
    <Loaded query={query}>{(d) => {
      const byRow = d.row, byColumn = d.column, at = new Map(d.cells.map((c) => [`${c.row}|${c.column}`, c]));
      const weight = (side: "row" | "column") => { const out = new Map<string, number>(); for (const c of d.cells) out.set(c[side], (out.get(c[side]) ?? 0) + c.openings + c.jobs + c.total_applications); return out; };
      const order = (list: Cross["rows"], sums: Map<string, number>) => [...list].sort((a, b) => (sums.get(b.key) ?? 0) - (sums.get(a.key) ?? 0));
      const rows = order(d.rows, weight("row")), columns = order(d.columns, weight("column")), top = rows.slice(0, ROWS), across = columns.slice(0, COLS);
      const max = Math.max(1, ...top.flatMap((r) => across.map((c) => at.get(`${r.key}|${c.key}`)?.[key] ?? 0)));
      const name = (by: Dimension, g: { key: string; name: string | null }) => dimensionName(by, { key: g.key || null, name: g.name });
      const names = [new Map(d.rows.map((r) => [r.key, name(byRow, r)])), new Map(d.columns.map((c) => [c.key, name(byColumn, c)]))] as const;
      const sheet: Sheet = { name: "Phân tích kết hợp", columns: [DIMENSION_LABEL[byRow], DIMENSION_LABEL[byColumn], ...CELLS.map(([, l]) => l)], rows: d.cells.map((c) => [names[0].get(c.row) ?? "", names[1].get(c.column) ?? "", ...CELLS.map(([k]) => c[k])]) };
      return <>
        <TrackingNote head={d} />
        <Card title="Tổng hợp theo bộ lọc" hint="Kết hợp ngành, vị trí, cấp bậc, địa điểm và thời gian ở hàng bộ lọc phía trên."><SummaryStats f={d.total} platform={platform} /></Card>
        <Card title={`${DIMENSION_LABEL[byRow]} và ${DIMENSION_LABEL[byColumn].toLowerCase()}`} hint="Ô càng đậm thì số càng lớn. Ô trống là chưa có dữ liệu. Muốn thêm chiều thứ ba, hãy chọn ở bộ lọc." action={<ExportButtons name={`phan-tich-ket-hop_${d.period.from}_${d.period.to}`} sheet={sheet} />}>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-600 print:hidden">
            <label className="inline-flex max-w-full items-center gap-1.5">Hàng <select className={select} value={row} onChange={(e) => state.set({ hang: e.target.value })}>{options.map((o) => <option key={o} value={o} disabled={o === column}>{DIMENSION_LABEL[o]}</option>)}</select></label>
            <label className="inline-flex max-w-full items-center gap-1.5">Cột <select className={select} value={column} onChange={(e) => state.set({ cot: e.target.value })}>{options.filter((o) => o !== "company").map((o) => <option key={o} value={o} disabled={o === row}>{DIMENSION_LABEL[o]}</option>)}</select></label>
            <label className="inline-flex max-w-full items-center gap-1.5">Chỉ tiêu <select className={select} value={key} onChange={(e) => setKey(e.target.value as CellKey)}>{CELLS.filter(([k]) => platform || k !== "companies").map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          </div>
          {!d.cells.length ? <p className="py-6 text-center"><NoData>Chưa có dữ liệu trong kỳ này</NoData></p> : (
            <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5"><table className="w-full border-separate border-spacing-0.5 text-sm">
              <caption className="sr-only">{label} theo {DIMENSION_LABEL[byRow].toLowerCase()} và {DIMENSION_LABEL[byColumn].toLowerCase()}</caption>
              <thead><tr><th scope="col" className="min-w-[150px] px-1 text-left text-xs font-medium text-slate-500">{label}</th>{across.map((c) => <th key={c.key} scope="col" className="min-w-[76px] px-1 pb-1 text-center align-bottom text-xs font-medium text-slate-600">{name(byColumn, c)}</th>)}</tr></thead>
              <tbody>{top.map((r) => <tr key={r.key}><th scope="row" className="px-1 py-1 text-left font-medium leading-5 text-slate-800">{name(byRow, r)}</th>{across.map((c) => { const v = at.get(`${r.key}|${c.key}`)?.[key]; return (
                <td key={c.key} title={v == null ? undefined : `${name(byRow, r)}, ${name(byColumn, c)}: ${text(v)}`} className={`rounded px-1 py-1.5 text-center tabular-nums ${v ? "" : "bg-slate-50 text-slate-400"}`} style={v ? heat(v / max) : undefined}>{v == null ? "" : text(v)}</td>); })}</tr>)}</tbody>
            </table></div>)}
          {(rows.length > ROWS || columns.length > COLS) && <p className="mt-2 text-xs text-slate-500">Hiện {num(top.length)}/{num(rows.length)} hàng và {num(across.length)}/{num(columns.length)} cột có nhiều tin nhất. Tệp xuất có đủ {d.truncated ? "các cặp lớn nhất" : "mọi cặp"}.</p>}
        </Card>
      </>;
    }}</Loaded>
  );
}

// ── Bộ lọc ──
export function DimensionSelects({ state, choices, functions = true }: { state: FilterState; choices: DimensionChoices | undefined; /** Candidates are not sorted by position, so the market leaves it out. */ functions?: boolean }) {
  const { about, set } = state, select = `${inputClass} !w-auto max-w-[220px]`;
  const groups = choices?.functions.filter((f) => !f.parent_id) ?? [];
  return <>
    <select aria-label="Ngành nghề của tin" className={select} value={about.job_industry_id ?? ""} onChange={(e) => set({ nganh: e.target.value })}><option value="">Mọi ngành nghề</option>{choices?.industries.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
    {functions && <select aria-label="Vị trí tuyển" className={select} value={about.function_id ?? ""} onChange={(e) => set({ vt: e.target.value })}><option value="">Mọi vị trí</option>{groups.map((g) => <optgroup key={g.id} label={g.name}><option value={g.id}>Cả nhóm {g.name}</option>{choices!.functions.filter((f) => f.parent_id === g.id).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>)}</select>}
    <select aria-label="Cấp bậc" className={select} value={about.level ?? ""} onChange={(e) => set({ cap: e.target.value })}><option value="">Mọi cấp bậc</option>{Object.entries(LEVEL_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
    <select aria-label="Địa điểm làm việc" className={select} value={about.region ? `r:${about.region}` : about.job_province_id ?? ""} onChange={(e) => set(e.target.value.startsWith("r:") ? { vung: e.target.value.slice(2), tinh: undefined } : { tinh: e.target.value, vung: undefined })}><option value="">Mọi địa điểm</option>
      <optgroup label="Theo vùng">{Object.entries(REGION_LABEL).map(([key, label]) => <option key={key} value={`r:${key}`}>{label}</option>)}</optgroup><optgroup label="Theo tỉnh thành">{choices?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup></select>
  </>;
}

// ── Thời gian và việc đang dở của phễu ──
const TIMES: Record<Performance["times"][number]["step"], [string, string]> = { to_apply: ["Đến lúc ứng tuyển", "từ lần xem tin đầu tiên"], to_screen: ["Đến lúc được xem hồ sơ", "từ lúc nộp hồ sơ"], to_interview: ["Đến lúc phỏng vấn", "từ lúc nộp hồ sơ"], to_offer: ["Đến lúc nhận offer", "từ lúc nộp hồ sơ"], to_hire: ["Đến lúc được tuyển", "từ lúc nộp hồ sơ"] };
export function PerformanceCards({ source, filters }: { source: Source; filters: Filled }) {
  const query = useReport<Performance>(source, "performance", filters);
  return <Loaded query={query}>{(d) => <>
    {d.low_apply && <p role="note" className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-slate-800"><TriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />Có {num(d.low_apply.unique_viewers)} người xem nhưng chỉ {num(d.low_apply.unique_applicants)} người ứng tuyển ({pct(d.low_apply.rate)}). Nên kiểm tra mức lương, nội dung tin, yêu cầu tuyển và độ hấp dẫn của tin.</p>}
    <Card title="Mất bao lâu để đi tới từng bước" hint="Trung vị số ngày, nên vài hồ sơ quá lâu không kéo lệch kết quả."><Stats columns="sm:grid-cols-5" items={d.times.map((t) => ({ label: TIMES[t.step][0], value: t.median_days, text: days(t.median_days), note: `${TIMES[t.step][1]}, ${num(t.applications)} hồ sơ` }))} /></Card>
    <Card title="Đang dở dang" hint="Ba ô đầu tính đến lúc này. Vắng phỏng vấn tính trên các buổi hẹn trong kỳ."><Stats items={[
      { label: "Offer chờ trả lời", value: d.now.offers_pending }, { label: "Chờ ngày đi làm", value: d.now.waiting_to_start }, { label: "Đang thử việc", value: d.now.in_probation }, { label: "Vắng mặt phỏng vấn", value: d.no_show.rate, text: pct(d.no_show.rate), note: `${num(d.no_show.missed)}/${num(d.no_show.planned)} buổi đã diễn ra` },
    ]} /></Card>
  </>}</Loaded>;
}
