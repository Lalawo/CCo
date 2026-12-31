/** Building blocks shared by the company and the platform reports. */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowDownRight, ArrowUpRight, Banknote, Briefcase, Building2, CalendarCheck, CircleCheck, CircleX, Clock, Eye, FileText, GraduationCap, Handshake, Info, MessageCircle, Percent, Search, Send, Star, Users, type LucideIcon } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { inputClass } from "../shared";
import {
  EVENT_NAME, KIND_LABEL, PRESETS, RATE_INFO, SOURCE_LABEL, STEP_LABEL, day, num, pct, presetSpan, useReport,
  type Benchmark, type Conversion, type Counts, type DimensionFilters, type Filters, type FunnelStep, type GroupFilters, type Head, type JobRow, type LogItem, type RateKey, type Rates, type Source, type SourceRow, type Withdrawal,
} from "./data";

/** What bars, lines and areas are drawn in. The brand red stays out of the charts, where red means "worse". */
export const INK = "#2a78d6";
export const GOOD = "#0f7a55", BAD = "#c0262d";

export function Card({ title, hint, action, children, className = "" }: { title?: string; hint?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,.06)] sm:p-5 print:break-inside-avoid ${className}`}>
      {title && <div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1 basis-40"><h2 className="font-bold text-slate-900">{title}</h2>{hint && <p className="text-xs text-slate-500">{hint}</p>}</div>{action}</div>}
      {children}
    </section>
  );
}

export const NoData = ({ children = "Chưa có dữ liệu" }: { children?: ReactNode }) => <span className="text-sm font-medium text-slate-500">{children}</span>;

/** From 1 to 11 is not "+1.000%" in any useful sense: a small base is written out instead. */
const SMALL_BASE = 10;
/** Change against the previous period. Without a base there is no percentage to show. */
export function Delta({ now, before, lower }: { now: number; before: number | null | undefined; /** Less is better: costs, days. */ lower?: boolean }) {
  if (before == null) return null;
  if (before === 0) return <span className="text-xs text-slate-500">{now === 0 ? "Kỳ trước: 0" : "Kỳ trước chưa có"}</span>;
  if (Number.isInteger(before) && Number.isInteger(now) && before < SMALL_BASE) return <span className="text-xs text-slate-500">Kỳ trước: {num(before)}</span>;
  const change = Math.round(((now - before) / before) * 1000) / 10;
  const Icon = change < 0 ? ArrowDownRight : ArrowUpRight, color = change === 0 ? undefined : change > 0 === !lower ? GOOD : BAD;
  return <span className="flex flex-wrap items-center gap-x-1 text-xs text-slate-500"><span className="inline-flex items-center gap-0.5 font-semibold" style={{ color }}>{change !== 0 && <Icon className="h-3.5 w-3.5" aria-hidden />}{change > 0 ? "+" : ""}{pct(change)}</span> so với kỳ trước</span>;
}

/** A picture for each kind of figure, so a wall of tiles can be scanned. The first pattern that fits the label wins. */
const LOOKS: [RegExp, LucideIcon, string][] = [
  [/chi phí|lương|doanh thu|tiền|giá trị|mrr|arpa|ltv|cac/i, Banknote, "#b45309"], [/từ chối|không|dừng|bỏ|hủy|quá|chưa|hết hạn/i, CircleX, "#b42318"], [/thời gian|giờ|ngày|chờ/i, Clock, "#b45309"], [/phỏng vấn|sự kiện|lịch/i, CalendarCheck, "#6a4ce2"],
  [/được tuyển|kết nối|offer|đi làm|nhận việc/i, Handshake, "#0f7a55"], [/tỷ lệ|đáp ứng|trên lượt|phản hồi/i, Percent, "#0f7a55"], [/tìm việc/i, Search, "#0e7490"], [/chỗ (đang )?tuyển/i, Briefcase, "#b45309"], [/xem|hiển thị/i, Eye, "#2a78d6"], [/doanh nghiệp|công ty/i, Building2, "#6a4ce2"], [/sinh viên|thực tập|trường|nhập học/i, GraduationCap, "#0e7490"],
  [/hồ sơ|cv/i, FileText, "#2a78d6"], [/đánh giá|điểm/i, Star, "#b45309"], [/câu hỏi|hỗ trợ|yêu cầu|trả lời/i, MessageCircle, "#0e7490"], [/tin/i, Briefcase, "#b45309"], [/ứng tuyển|đăng ký|gửi/i, Send, "#2a78d6"], [/ứng viên|người|tài khoản|theo dõi/i, Users, "#0e7490"],
];
export function TileIcon({ label, className = "h-9 w-9" }: { label: string; className?: string }) {
  const [, Icon, color] = LOOKS.find(([pattern]) => pattern.test(label)) ?? [null, CircleCheck, "#475467"];
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-full ${className}`} style={{ color, background: `${color}1a` }}><Icon className="h-1/2 w-1/2" /></span>;
}

export type StatItem = { label: string; value: number | null; before?: number | null; lower?: boolean; note?: ReactNode; text?: string };
export function Stats({ items, columns = "sm:grid-cols-3 lg:grid-cols-4" }: { items: StatItem[]; columns?: string }) {
  return (
    <dl className={`grid grid-cols-2 gap-3 ${columns}`}>
      {items.map((s) => (
        <div key={s.label} className="flex min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <span className="hidden sm:block"><TileIcon label={s.label} /></span>
          <div className="min-w-0">
          <dt className="text-xs text-slate-600">{s.label}</dt>
          <dd className="mt-1">
            {s.value == null ? <NoData /> : <span className={`block break-words font-extrabold leading-7 text-slate-900 ${s.text?.endsWith("đ") ? "text-base lg:text-lg" : "text-2xl"}`}>{s.text ?? num(s.value)}</span>}
            {s.value != null && <Delta now={s.value} before={s.before} lower={s.lower} />}
            {s.note && <span className="block text-xs text-slate-500">{s.note}</span>}
          </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

/** Filters live in the address, so a report can be bookmarked, shared with a colleague, and carried into a drill-down. */
export function useFilters() {
  const search = useSearch();
  const [path, navigate] = useLocation();
  const q = new URLSearchParams(search);
  const preset = q.get("ky") ?? "month";
  const span = preset === "custom" && q.get("from") && q.get("to") ? { from: q.get("from")!, to: q.get("to")! } : presetSpan(preset);
  const get = (key: string) => q.get(key) || undefined;
  const filters: Filters = { ...span, job_id: get("tin"), department_id: get("phong"), source: get("nguon"), kind: get("loai"), basis: get("cach") };
  const group: GroupFilters = { owner: get("donvi"), industry_id: get("nganh"), province_id: get("tinh") };
  /** The same address fields as `group`, read as what the postings are about rather than who posts them. */
  const about: DimensionFilters = { job_industry_id: get("nganh"), function_id: get("vt"), level: get("cap"), job_province_id: get("tinh"), region: get("vung"), company: get("dn") };
  const set = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(changes)) if (value) next.set(key, value); else next.delete(key);
    navigate(`${path}${next.size ? `?${next}` : ""}`, { replace: true });
  };
  const periodQuery = new URLSearchParams(preset === "custom" ? { ky: preset, ...span } : { ky: preset }).toString();
  return { filters, group, about, get, preset, tab: get("muc"), lens: get("vai"), set, periodQuery };
}
export type FilterState = ReturnType<typeof useFilters>;

export function FilterBar({ state, bySource = true, byKind = false, children }: { state: FilterState; bySource?: boolean; byKind?: boolean; children?: ReactNode }) {
  const { filters, preset, set } = state;
  const [draft, setDraft] = useState({ from: filters.from, to: filters.to });
  useEffect(() => setDraft({ from: filters.from, to: filters.to }), [filters.from, filters.to]);
  const select = `${inputClass} !w-auto max-w-[220px]`;
  const apply = (next: typeof draft) => { setDraft(next); if (next.from && next.to && next.from <= next.to) set({ ky: "custom", ...next }); };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden" role="group" aria-label="Bộ lọc">
      <select aria-label="Kỳ thống kê" className={select} value={preset} onChange={(e) => (e.target.value === "custom" ? set({ ky: "custom", ...draft }) : set({ ky: e.target.value, from: undefined, to: undefined }))}>
        {PRESETS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      {preset === "custom"
        ? <><input type="date" aria-label="Từ ngày" className={select} value={draft.from} max={draft.to} onChange={(e) => apply({ ...draft, from: e.target.value })} />
          <input type="date" aria-label="Đến ngày" className={select} value={draft.to} min={draft.from} onChange={(e) => apply({ ...draft, to: e.target.value })} /></>
        : <span className="text-sm text-slate-600">{day(filters.from)} – {day(filters.to)}</span>}
      {children}
      {byKind && <select aria-label="Loại tin" className={select} value={filters.kind ?? ""} onChange={(e) => set({ loai: e.target.value })}>
        <option value="">Việc làm và thực tập</option>{Object.entries(KIND_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>}
      {bySource && <select aria-label="Nguồn ứng viên" className={select} value={filters.source ?? ""} onChange={(e) => set({ nguon: e.target.value })}>
        <option value="">Mọi nguồn</option>
        {Object.entries(SOURCE_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (key: string) => void }) {
  // On a phone the open tab may sit outside the visible part of the row.
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const open = row.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (open && row.current) row.current.scrollLeft = open.offsetLeft - row.current.offsetLeft - (row.current.clientWidth - open.offsetWidth) / 2;
  }, [value]);
  return (
    <div ref={row} className="-mx-1 mb-4 flex gap-1 overflow-x-auto print:hidden border-b border-slate-200 px-1" role="tablist">
      {tabs.map(([key, label]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)}
          className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold ${value === key ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{label}</button>
      ))}
    </div>
  );
}

/** Behaviour on postings was not recorded before this feature went live; earlier periods must not look like zero interest. */
export function TrackingNote({ head }: { head: Head }) {
  if (head.tracking.complete || !head.tracking.since) return null;
  return (
    <p role="note" className="mb-4 flex gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"><Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
      Lượt hiển thị, người xem, click và chia sẻ được ghi nhận từ ngày {day(head.tracking.since)}. Kỳ này bắt đầu trước ngày đó, nên các tỷ lệ tính trên lượt xem chưa đầy đủ. Số hồ sơ, offer và tuyển dụng không bị ảnh hưởng.</p>
  );
}

export type Lens = { key: string; label: string; question: string };
/** Who is reading. The choice stays in the address; it changes what is shown, never what the person may see. */
export function LensPicker({ lenses, value, state }: { lenses: Lens[]; value: Lens; state: FilterState }) {
  return (
    <div>
      {lenses.length > 1 && <div className="flex flex-wrap gap-1.5 print:hidden" role="group" aria-label="Xem theo vai trò">{lenses.map((l) => (
        <button key={l.key} type="button" aria-pressed={l.key === value.key} onClick={() => state.set({ vai: l.key })}
          className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${l.key === value.key ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-500"}`}>{l.label}</button>))}</div>}
      <p className="mt-2 text-sm text-slate-600">{value.question}</p>
    </div>
  );
}

export function BasisSwitch({ state }: { state: FilterState }) {
  const cohort = state.filters.basis === "cohort";
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Cách tính">
        {([["period", "Phát sinh trong kỳ"], ["cohort", "Hồ sơ nộp trong kỳ"]] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={cohort === (key === "cohort")} onClick={() => state.set({ cach: key === "cohort" ? "cohort" : undefined })}
            className={`rounded-md px-3 py-1.5 font-semibold ${cohort === (key === "cohort") ? "bg-[#141d2f] text-white" : "text-slate-600"}`}>{label}</button>
        ))}
      </div>
      <span>{cohort ? "Theo dõi các hồ sơ nộp trong kỳ đã đi tới bước nào đến hôm nay." : "Đếm mọi việc xảy ra trong kỳ, kể cả của hồ sơ nộp từ trước."}</span>
    </div>
  );
}

/** One band of the funnel: as wide as its own step at the top, as wide as the next one at the bottom. */
function FunnelBand({ from, to, shade }: { from: number; to: number; shade: number }) {
  const l = (w: number) => 50 - w / 2, r = (w: number) => 50 + w / 2;
  return (
    <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className="block h-full w-full" fill={INK} fillOpacity={1 - shade * 0.5}>
      <path d={`M${l(from)} 0H${r(from)}C${r(from)} 22 ${r(to)} 18 ${r(to)} 40H${l(to)}C${l(to)} 18 ${l(from)} 22 ${l(from)} 0Z`} />
    </svg>
  );
}
export function FunnelChart({ steps: raw, labels = STEP_LABEL, base = "người xem", title = "Phễu tuyển dụng", narrow }: { /** In half a page: without the drop between steps. */ narrow?: boolean; steps: FunnelStep[]; labels?: Record<string, string>; base?: string; title?: string }) {
  const steps = raw.map((s) => ({ ...s, share: s.percent_of_viewers ?? s.percent_of_first ?? null }));
  const max = Math.max(1, ...steps.map((s) => s.count)), width = (n: number) => (n ? Math.max(1, (n / max) * 100) : 0);
  const columns = `grid grid-cols-[5.75rem_minmax(0,1fr)_2.75rem_3.75rem] gap-x-2 ${narrow ? "" : "sm:gap-x-3 sm:grid-cols-[9.5rem_minmax(0,1fr)_4rem_5rem_6rem]"}`, last = narrow ? "hidden" : "hidden text-right sm:block";
  return (
    <div role="table" aria-label={title} className="text-sm">
      <div role="row" className={`mb-1 items-end text-xs text-slate-500 ${columns}`}>
        <span role="columnheader">Bước</span><span aria-hidden /><span role="columnheader" className="text-right">Số lượng</span><span role="columnheader" className="text-right">So với {base}</span><span role="columnheader" className={last}>Rơi so với bước trước</span>
      </div>
      {steps.map((s, i) => (
        <div role="row" key={s.step} title={`${labels[s.step]}: ${num(s.count)} · ${s.share == null ? `chưa có ${base} để so sánh` : `${pct(s.share)} so với ${base}`}${s.percent_of_previous == null ? "" : ` · ${pct(s.percent_of_previous)} bước trước`}`}
          className={`h-10 items-center border-b border-dashed border-slate-200 last:border-0 hover:bg-slate-50 ${columns}`}>
          <span role="cell" className="text-[13px] font-medium leading-4 text-slate-800">{labels[s.step] ?? s.step}</span>
          <span aria-hidden className="h-10">{s.count > 0 && <FunnelBand from={width(s.count)} to={width(steps[i + 1]?.count ?? s.count)} shade={i / Math.max(1, steps.length - 1)} />}</span>
          <span role="cell" className="text-right font-bold tabular-nums text-slate-900">{num(s.count)}</span>
          <span role="cell" className="text-right tabular-nums text-slate-700">{pct(s.share)}</span>
          <span role="cell" className={`tabular-nums text-slate-600 ${last}`}>{pct(s.drop_off_rate)}</span>
        </div>
      ))}
    </div>
  );
}

export const bucketLabel = (b: string) => (b.length === 7 ? `${b.slice(5)}/${b.slice(0, 4)}` : `${b.slice(8)}/${b.slice(5, 7)}`);
/** One measure over time. Views and applications differ by orders of magnitude, so each gets its own chart and axis. */
export function TrendChart<K extends string>({ title, points: raw, field, unit, control, height = "h-48" }: { title: string; control?: ReactNode; height?: string; points: ({ bucket: string } & Record<K, number | null>)[]; field: K; unit: "day" | "month" }) {
  const points = raw.map((p) => ({ bucket: p.bucket, value: p[field] ?? 0 }));
  const total = points.reduce((sum, p) => sum + p.value, 0), fill = useId();
  const [table, setTable] = useState(false);
  const label = title.toLowerCase();
  return (
    <Card title={title} hint={unit === "day" ? "Theo ngày" : "Theo tháng"} action={<div className="flex items-center gap-3 print:hidden">{control}{total > 0 && <button type="button" className="text-xs font-semibold text-slate-600 underline" onClick={() => setTable(!table)}>{table ? "Xem biểu đồ" : "Xem bảng số"}</button>}</div>}>
      {total === 0 ? <div className={`grid ${height} place-items-center`}><NoData>Chưa có {label} trong kỳ này</NoData></div> : table ? (
        <div className={`${height} overflow-y-auto`}><table className="w-full text-sm"><tbody>{points.map((p) => <tr key={p.bucket} className="border-b border-slate-100"><td className="py-1 text-slate-600">{bucketLabel(p.bucket)}</td><td className="py-1 text-right tabular-nums text-slate-900">{num(p.value)}</td></tr>)}</tbody></table></div>
      ) : (
        <div className={height} role="img" aria-label={`${title}: tổng ${num(total)}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs><linearGradient id={fill} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={INK} stopOpacity={0.28} /><stop offset="1" stopColor={INK} stopOpacity={0.02} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="#e8eaef" />
              <XAxis dataKey="bucket" tickFormatter={bucketLabel} tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={{ stroke: "#d0d5dd" }} minTickGap={24} />
              <YAxis allowDecimals={false} width={40} tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={false} tickFormatter={(v: number) => num(v)} />
              <Tooltip cursor={{ stroke: "#98a2b3" }} content={({ active, payload }) => active && payload?.[0] ? (
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"><p className="text-slate-500">{bucketLabel((payload[0].payload as { bucket: string }).bucket)}</p><p className="font-bold text-slate-900">{num(payload[0].value as number)} {label}</p></div>) : null} />
              <Area dataKey="value" stroke={INK} strokeWidth={2} fill={`url(#${fill})`} dot={points.length <= 12 && { r: 3, fill: INK, stroke: "#fff", strokeWidth: 1.5 }} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function RateGrid({ rates, previous }: { rates: Rates; previous?: Rates }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {(Object.keys(RATE_INFO) as RateKey[]).map((key) => {
        const now = rates[key], before = previous?.[key];
        const change = now != null && before != null ? Math.round((now - before) * 100) / 100 : null;
        return (
          <div key={key} className="rounded-xl border border-slate-200 p-3.5">
            <dt className="text-sm font-medium text-slate-800">{RATE_INFO[key][0]}</dt>
            <dd>
              {now == null ? <NoData /> : <span className="text-2xl font-extrabold text-slate-900">{pct(now)}</span>}
              {change != null && <span className="ml-2 text-xs text-slate-600">{change > 0 ? "+" : ""}{num(change)} điểm % so với kỳ trước</span>}
              <span className="block text-xs text-slate-500">= {RATE_INFO[key][1]}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export type BarItem = { key: string; label: string; value: number; note?: string; href?: string };
/** Ranked horizontal bars of one measure. The value is written next to every bar, so it reads without colour or hover. */
export function BarList({ items, unit, empty = "Chưa có dữ liệu trong kỳ này", limit = 10, format, keepOrder }: { items: BarItem[]; unit: string; empty?: string; limit?: number; /** For scales and steps: every row stays, in the order given. */ keepOrder?: boolean; /** For figures that do not add up to a whole: rates, salaries, people counted once per group. */ format?: (n: number) => string }) {
  const some = items.some((i) => i.value > 0), shown = !some ? [] : keepOrder ? items : items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...shown.map((i) => i.value)), total = shown.reduce((n, i) => n + i.value, 0);
  if (!shown.length) return <p className="grid min-h-24 place-items-center"><NoData>{empty}</NoData></p>;
  return (
    <ol className="space-y-1 text-sm">
      {shown.slice(0, limit).map((i) => (
        <li key={i.key} title={`${i.label}: ${format ? format(i.value) : num(i.value)} ${unit}${format ? "" : `, ${pct(Math.round((i.value / total) * 1000) / 10)} tổng số`}${i.note ? ` · ${i.note}` : ""}`} className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-x-3 rounded-lg px-1 py-1 hover:bg-slate-50 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_4.5rem]">
          <span className="min-w-0 break-words font-medium leading-5 text-slate-800">{i.href ? <Link href={i.href} className="hover:underline">{i.label}</Link> : i.label}{i.note && <span className="block text-xs font-normal text-slate-500">{i.note}</span>}</span>
          <span aria-hidden className="order-last col-span-2 h-3 sm:order-none sm:col-span-1 sm:h-4"><span className="block h-full rounded-r bg-[#2a78d6]" style={{ width: `${(i.value / max) * 100}%`, minWidth: i.value ? 2 : 0 }} /></span>
          <span className="text-right font-bold tabular-nums text-slate-900">{format ? format(i.value) : num(i.value)}</span>
        </li>
      ))}
      {shown.length > limit && <li className="px-1 pt-1 text-xs text-slate-500">Và {num(shown.length - limit)} mục khác.</li>}
    </ol>
  );
}

export type Measure<T> = { key: string; label: string; unit: string; value: (row: T) => number; format?: (n: number) => string; note?: (row: T) => string | undefined };
/** Bars with a choice of what to measure. Each measure keeps its own scale instead of sharing one chart. */
export function RankedChart<T>({ title, hint, rows, measures, item, empty }: { title: string; hint?: ReactNode; rows: T[]; measures: Measure<NoInfer<T>>[]; item: (row: NoInfer<T>) => Omit<BarItem, "value">; empty?: string }) {
  const [key, setKey] = useState(measures[0]!.key);
  const measure = measures.find((m) => m.key === key) ?? measures[0]!;
  return (
    <Card title={title} hint={hint} action={measures.length > 1 && <select aria-label={`Chỉ tiêu của biểu đồ ${title}`} className={`${inputClass} !w-auto !py-1.5 text-xs print:hidden`} value={key} onChange={(e) => setKey(e.target.value)}>{measures.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>}>
      <BarList items={rows.map((row) => ({ ...item(row), ...(measure.note ? { note: measure.note(row) } : {}), value: measure.value(row) }))} unit={measure.unit} format={measure.format} empty={empty} />
    </Card>
  );
}
type Counted = { metrics: Counts };
export const RECRUITMENT_MEASURES: Measure<Counted>[] = [
  { key: "applications", label: "Hồ sơ", unit: "hồ sơ", value: (r) => r.metrics.total_applications }, { key: "viewers", label: "Người xem", unit: "người xem", value: (r) => r.metrics.unique_viewers },
  { key: "interviews", label: "Đã phỏng vấn", unit: "lượt phỏng vấn", value: (r) => r.metrics.interview_attended }, { key: "hired", label: "Được tuyển", unit: "người được tuyển", value: (r) => r.metrics.hired },
];
export const SourcesChart = ({ rows }: { rows: SourceRow[] }) => <RankedChart title="Ứng viên đến từ đâu" rows={rows} measures={RECRUITMENT_MEASURES} item={(r) => ({ key: r.source, label: SOURCE_LABEL[r.source] ?? r.source })} />;

const RATE_LINES = [["view_to_apply_rate", "Xem tin → ứng tuyển", "#2a78d6"], ["valid_cv_rate", "CV đạt yêu cầu", "#b45309"], ["hire_rate", "Tuyển thành công", "#1baf7a"]] as const;
/** Three rates over six months on one percentage axis. A month without a denominator leaves a gap. */
export function RatesChart({ months }: { months: Conversion["by_month"] }) {
  const points = months.map((m) => ({ month: m.month, ...m.conversion }));
  const [table, setTable] = useState(false);
  const any = points.some((p) => RATE_LINES.some(([key]) => p[key] != null));
  return (
    <Card title="Tỷ lệ chuyển đổi qua các tháng" hint={`6 tháng gần nhất, đến ${bucketLabel(months.at(-1)?.month ?? "")}.`} action={any && <button type="button" className="text-xs font-semibold text-slate-600 underline print:hidden" onClick={() => setTable(!table)}>{table ? "Xem biểu đồ" : "Xem bảng số"}</button>}>
      {!table && <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">{RATE_LINES.map(([key, label, color]) => <li key={key} className="inline-flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded" style={{ background: color }} />{label}</li>)}</ul>}
      {table ? <DataTable rows={points} rowKey={(p) => p.month} columns={[{ label: "Tháng", value: (p) => bucketLabel(p.month) }, ...RATE_LINES.map(([key, label]) => ({ label, value: (p: (typeof points)[number]) => pct(p[key]) }))]} /> : !any ? <div className="grid h-56 place-items-center"><NoData /></div> : (
        <div className="h-56" role="img" aria-label="Ba tỷ lệ chuyển đổi trong 6 tháng gần nhất"><ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#e8eaef" />
            <XAxis dataKey="month" tickFormatter={bucketLabel} tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={{ stroke: "#d0d5dd" }} padding={{ left: 12, right: 12 }} />
            <YAxis width={44} tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${num(v)}%`} />
            <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"><p className="text-slate-500">{bucketLabel(String(label))}</p>{RATE_LINES.map(([key, name]) => <p key={key} className="text-slate-900">{name}: <b>{pct((payload[0]!.payload as Record<string, number | null>)[key])}</b></p>)}</div>) : null} />
            {RATE_LINES.map(([key, label, color]) => <Line key={key} dataKey={key} name={label} stroke={color} strokeWidth={2} dot={{ r: 4, fill: color, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} connectNulls={false} />)}
          </LineChart>
        </ResponsiveContainer></div>
      )}
    </Card>
  );
}

type Unit = "%" | "ngày" | "giờ" | "";
/** [label, unit, lower is better] */
const COMPARED: Record<string, [string, Unit, boolean?]> = {
  view_to_apply_rate: ["Xem tin → ứng tuyển", "%"], valid_cv_rate: ["CV đạt yêu cầu", "%"], interview_rate: ["Tham gia phỏng vấn", "%"], interview_pass_rate: ["Đạt phỏng vấn", "%"], offer_acceptance_rate: ["Chấp nhận offer", "%"],
  hire_rate: ["Tuyển thành công", "%"], joining_rate: ["Đi làm thực tế", "%"], job_fulfillment_rate: ["Đáp ứng nhu cầu tuyển", "%"], applications_per_job: ["Hồ sơ mỗi tin", ""], average_time_to_hire: ["Thời gian tuyển", "ngày", true], average_time_to_fill: ["Thời gian lấp đầy vị trí", "ngày", true],
  activation_rate: ["Sinh viên kích hoạt tài khoản", "%"], placement_rate: ["Có nơi thực tập", "%"], completion_rate: ["Hoàn thành thực tập", "%"], student_hire_rate: ["Sinh viên ứng tuyển được tuyển", "%"],
  contact_rate: ["Câu hỏi tuyển sinh được liên hệ", "%"], application_rate: ["Người hỏi nộp hồ sơ", "%"], enrollment_rate: ["Người hỏi nhập học", "%"], average_days_to_place: ["Thời gian tìm nơi thực tập", "ngày", true], average_reply_hours: ["Thời gian trả lời thí sinh", "giờ", true],
};
/** One partner next to the pooled figures of the others, and which figures are ahead or behind. */
export function BenchmarkCard({ data, partner }: { data: Benchmark; partner: "doanh nghiệp" | "trường" }) {
  const text = (v: number | null, unit: Unit) => (v == null ? "Chưa có dữ liệu" : unit === "%" ? pct(v) : `${num(v)}${unit && ` ${unit}`}`);
  const items = data.items.flatMap((i) => (COMPARED[i.key] ? [{ ...i, label: COMPARED[i.key]![0], unit: COMPARED[i.key]![1], lower: !!COMPARED[i.key]![2] }] : []));
  const both = items.filter((i) => i.own != null && i.peer != null);
  if (!both.length) return <Card title="So với mặt bằng chung"><p className="text-sm text-slate-600">Chưa đủ số liệu để so sánh. Cần ít nhất {data.min_peers} {partner} khác có số liệu trong kỳ, để không lộ số của riêng một đơn vị. Hãy thử kỳ dài hơn.</p></Card>;
  // A tenth apart or more, so noise is not presented as a strength or a weakness.
  const gap = (i: (typeof both)[number]) => { const d = (i.own! - i.peer!) / Math.max(Math.abs(i.peer!), 0.01); return i.lower ? -d : d; };
  const ahead = both.filter((i) => gap(i) >= 0.1).sort((a, b) => gap(b) - gap(a)), behind = both.filter((i) => gap(i) <= -0.1).sort((a, b) => gap(a) - gap(b));
  const list = (title: string, rows: typeof both, none: string) => (
    <div className="rounded-xl border border-slate-200 p-3.5"><h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {rows.length ? <ul className="mt-1 space-y-0.5 text-sm text-slate-700">{rows.slice(0, 4).map((i) => <li key={i.key}>{i.label}: <b>{text(i.own, i.unit)}</b>, mặt bằng {text(i.peer, i.unit)}</li>)}</ul> : <p className="mt-1 text-sm text-slate-500">{none}</p>}</div>
  );
  return (
    <Card title="So với mặt bằng chung" hint={data.group === "industry" ? `Mặt bằng là số gộp của ${num(data.peers)} doanh nghiệp khác cùng ngành ${data.industry} có hồ sơ trong kỳ.`
      : partner === "trường" ? `Mặt bằng là số gộp của các trường khác có số liệu trong kỳ, ít nhất ${data.min_peers} trường cho mỗi chỉ tiêu.` : `Mặt bằng là số gộp của ${num(data.peers)} doanh nghiệp khác trên C-Co có hồ sơ trong kỳ, vì chưa đủ ${data.min_peers} doanh nghiệp cùng ngành.`}>
      <p className="-mt-2 mb-3 text-xs text-slate-500">Khi số lượng còn ít, một vài hồ sơ cũng làm tỷ lệ thay đổi nhiều. Hãy xem cùng số lượng ở phễu phía trên.</p>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 print:grid-cols-2">{list("Tốt hơn mặt bằng", ahead, "Chưa có chỉ tiêu nào vượt rõ rệt.")}{list("Nên trao đổi để cải thiện", behind, "Không có chỉ tiêu nào thấp hơn rõ rệt.")}</div>
      <ul className="mb-2 flex gap-4 text-xs text-slate-700"><li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-[#2a78d6]" />{partner === "trường" ? "Trường này" : "Doanh nghiệp này"}</li><li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-[#98a2b3]" />Mặt bằng chung</li></ul>
      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
        {both.map((i) => { const max = Math.max(i.own!, i.peer!, 0.01); return (
          <div key={i.key} className="text-sm" title={`${i.label}: ${text(i.own, i.unit)}, mặt bằng ${text(i.peer, i.unit)}`}><p className="font-medium text-slate-800">{i.label}{i.lower && <span className="text-xs font-normal text-slate-500"> (thấp hơn là tốt hơn)</span>}</p>
            {([[i.own!, INK, "font-bold text-slate-900"], [i.peer!, "#98a2b3", "text-slate-600"]] as const).map(([v, color, style], n) => (
              <div key={n} className="mt-0.5 grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2"><span aria-hidden className="h-3"><span className="block h-full rounded-r" style={{ width: `${(v / max) * 100}%`, minWidth: v ? 2 : 0, background: color }} /></span><span className={`text-right tabular-nums ${style}`}>{text(v, i.unit)}</span></div>))}
          </div>); })}
      </div>
    </Card>
  );
}

type Column<T> = { label: string; value: (row: T) => ReactNode; left?: boolean };
export function DataTable<T>({ rows, columns, rowKey, empty = "Chưa có dữ liệu trong kỳ này" }: { rows: T[]; columns: Column<NoInfer<T>>[]; rowKey: (row: NoInfer<T>) => string | number; empty?: string }) {
  if (!rows.length) return <p className="py-6 text-center"><NoData>{empty}</NoData></p>;
  return (
    <div className="-mx-4 overflow-x-auto sm:-mx-5">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-slate-200 text-xs text-slate-500">{columns.map((c, i) => <th key={c.label} scope="col" className={`px-3 py-2 align-bottom font-medium first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5 ${c.left || i === 0 ? "text-left" : "text-right"}`}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={rowKey(row)} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">{columns.map((c, i) => <td key={c.label} className={`px-3 py-2.5 align-top first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5 ${i === 0 ? "min-w-[200px] text-left" : c.left ? "text-left text-slate-700" : "text-right tabular-nums text-slate-800"}`}>{c.value(row)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export const JOB_STATUS: Record<string, string> = { draft: "Nháp", pending_review: "Chờ duyệt", published: "Đang hiển thị", paused: "Tạm ẩn", closed: "Đã đóng", expired: "Hết hạn", rejected: "Không duyệt" };
export function JobsTable({ jobs, link }: { jobs: JobRow[]; link: (job: JobRow, title: ReactNode) => ReactNode }) {
  return (
    <DataTable rows={jobs} rowKey={(j) => j.job_id} empty="Không có tin nào hiển thị hoặc phát sinh hoạt động trong kỳ này" columns={[
      { label: "Tin tuyển dụng", value: (j) => <>{link(j, <span className="font-semibold text-slate-900">{j.title}</span>)}<span className="block text-xs text-slate-500">{[JOB_STATUS[j.status] ?? j.status, j.department, j.featured && "Nổi bật"].filter(Boolean).join(" · ")}</span></> },
      { label: "Hiển thị", value: (j) => num(j.metrics.impressions) }, { label: "Người xem", value: (j) => num(j.metrics.unique_viewers) }, { label: "Lượt xem", value: (j) => num(j.metrics.total_views) },
      { label: "Hồ sơ", value: (j) => num(j.metrics.total_applications) }, { label: "CV đạt", value: (j) => num(j.metrics.valid_applications) }, { label: "Đã phỏng vấn", value: (j) => num(j.metrics.interview_attended) },
      { label: "Offer", value: (j) => num(j.metrics.offers_sent) }, { label: "Được tuyển", value: (j) => <>{num(j.metrics.hired)}{j.headcount ? <span className="text-slate-500">/{j.headcount}</span> : null}</> }, { label: "Đã đi làm", value: (j) => num(j.metrics.started) },
      { label: "Xem → ứng tuyển", value: (j) => pct(j.conversion.view_to_apply_rate) }, { label: "Tuyển thành công", value: (j) => pct(j.conversion.hire_rate) },
    ]} />
  );
}

export function SourcesTable({ rows }: { rows: SourceRow[] }) {
  return (
    <DataTable rows={rows} rowKey={(r) => r.source} columns={[
      { label: "Nguồn", value: (r) => <span className="font-semibold text-slate-900">{SOURCE_LABEL[r.source] ?? r.source}</span> },
      { label: "Người xem", value: (r) => num(r.metrics.unique_viewers) }, { label: "Hồ sơ", value: (r) => num(r.metrics.total_applications) }, { label: "CV đạt", value: (r) => num(r.metrics.valid_applications) },
      { label: "Đã phỏng vấn", value: (r) => num(r.metrics.interview_attended) }, { label: "Được tuyển", value: (r) => num(r.metrics.hired) }, { label: "Đã đi làm", value: (r) => num(r.metrics.started) },
      { label: "Xem → ứng tuyển", value: (r) => pct(r.conversion.view_to_apply_rate) }, { label: "CV đạt (%)", value: (r) => pct(r.conversion.valid_cv_rate) }, { label: "Tuyển thành công", value: (r) => pct(r.conversion.hire_rate) },
    ]} />
  );
}

export function MonthsTable({ months }: { months: Conversion["by_month"] }) {
  return (
    <DataTable rows={months} rowKey={(m) => m.month} columns={[
      { label: "Tháng", value: (m) => <span className="font-semibold text-slate-900">{bucketLabel(m.month)}</span> },
      { label: "Người xem", value: (m) => num(m.metrics.unique_viewers) }, { label: "Hồ sơ", value: (m) => num(m.metrics.total_applications) }, { label: "Đã phỏng vấn", value: (m) => num(m.metrics.interview_attended) },
      { label: "Được tuyển", value: (m) => num(m.metrics.hired) }, { label: "Đã đi làm", value: (m) => num(m.metrics.started) }, { label: "Xem → ứng tuyển", value: (m) => pct(m.conversion.view_to_apply_rate) },
      { label: "CV đạt (%)", value: (m) => pct(m.conversion.valid_cv_rate) }, { label: "Tuyển thành công", value: (m) => pct(m.conversion.hire_rate) },
    ]} />
  );
}

const STAGE: Record<string, string> = { new: "Mới nộp", screening: "Sàng lọc", interview: "Phỏng vấn", offer: "Offer" };
export function WithdrawalsTable({ rows }: { rows: Withdrawal[] }) {
  return (
    <DataTable rows={rows} rowKey={(r) => r.stage} columns={[
      { label: "Bước", value: (r) => <span className="font-semibold text-slate-900">{STAGE[r.stage] ?? r.stage}</span> },
      { label: "Hồ sơ vào bước này", value: (r) => num(r.reached) }, { label: "Tự rút hoặc từ chối offer", value: (r) => num(r.withdrawn) }, { label: "Tỷ lệ bỏ cuộc", value: (r) => pct(r.candidate_drop_off_rate) },
    ]} />
  );
}

/** Every event behind the figures, so a number can be checked line by line. */
export function EventLog({ source, filters }: { source: Source; filters: Filters }) {
  const [name, setName] = useState("application_submitted");
  const [page, setPage] = useState(1);
  const key = JSON.stringify(filters);
  useEffect(() => setPage(1), [key, name]);
  const log = useReport<Head & { items: LogItem[]; total: number; page_size: number }>(source, "events", { ...filters, basis: undefined, event_name: name || undefined, page });
  const pages = Math.max(1, Math.ceil((log.data?.total ?? 0) / (log.data?.page_size ?? 50)));
  return (
    <Card title="Nhật ký sự kiện" hint="Mỗi dòng là một lần được tính vào số liệu. Người xem tin luôn ẩn danh."
      action={<select aria-label="Loại sự kiện" className={`${inputClass} !w-auto`} value={name} onChange={(e) => setName(e.target.value)}><option value="">Mọi sự kiện</option>{Object.entries(EVENT_NAME).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select>}>
      {log.isError ? <p className="text-sm text-red-700" role="alert">{log.error.message}</p> : (
        <div className={log.isPlaceholderData || log.isLoading ? "opacity-60" : ""}>
          <p className="mb-2 text-sm text-slate-600">{num(log.data?.total ?? 0)} sự kiện</p>
          <DataTable rows={log.data?.items ?? []} rowKey={(e) => e.event_id} columns={[
            { label: "Sự kiện", value: (e) => <><span className="font-medium text-slate-900">{EVENT_NAME[e.event_name] ?? e.event_name}</span>{e.inferred && <span className="block text-xs text-slate-500">Suy ra từ bước sau</span>}</> },
            { label: "Thời gian", left: true, value: (e) => <span className="whitespace-nowrap">{new Date(e.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" })}</span> },
            { label: "Ứng viên", left: true, value: (e) => e.candidate_name ?? (e.signed_in ? "Người xem có tài khoản" : "Khách") },
            { label: "Tin", left: true, value: (e) => e.job_title }, { label: "Nguồn", left: true, value: (e) => SOURCE_LABEL[e.source] ?? e.source },
          ]} />
          {pages > 1 && <div className="mt-3 flex items-center justify-center gap-3 text-sm"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page} / {pages}</span><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</Button></div>}
        </div>
      )}
    </Card>
  );
}
