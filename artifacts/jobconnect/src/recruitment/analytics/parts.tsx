/** Building blocks shared by the company and the platform reports. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useSearch } from "wouter";
import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { inputClass } from "../shared";
import {
  EVENT_NAME, PRESETS, RATE_INFO, SOURCE_LABEL, STEP_LABEL, day, num, pct, presetSpan, useReport,
  type Conversion, type Filters, type FunnelStep, type Head, type JobRow, type LogItem, type RateKey, type Rates, type SeriesPoint, type Source, type SourceRow, type Withdrawal,
} from "./data";

const BRAND = "#bd1e46";

export function Card({ title, hint, action, children, className = "" }: { title?: string; hint?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 ${className}`}>
      {title && <div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-bold text-slate-900">{title}</h2>{hint && <p className="text-xs text-slate-500">{hint}</p>}</div>{action}</div>}
      {children}
    </section>
  );
}

export const NoData = ({ children = "Chưa có dữ liệu" }: { children?: ReactNode }) => <span className="text-sm font-medium text-slate-500">{children}</span>;

/** Change against the previous period. Without a base there is no percentage to show. */
function Delta({ now, before }: { now: number; before: number | undefined }) {
  if (before === undefined) return null;
  if (before === 0) return <span className="text-xs text-slate-500">{now === 0 ? "Kỳ trước: 0" : "Kỳ trước chưa có"}</span>;
  const change = Math.round(((now - before) / before) * 1000) / 10;
  const Icon = change < 0 ? ArrowDownRight : ArrowUpRight;
  return <span className="inline-flex items-center gap-0.5 text-xs text-slate-600">{change !== 0 && <Icon className="h-3.5 w-3.5" aria-hidden />}{change > 0 ? "+" : ""}{pct(change)} so với kỳ trước</span>;
}

export type StatItem = { label: string; value: number | null; before?: number; note?: ReactNode; text?: string };
export function Stats({ items, columns = "sm:grid-cols-3 lg:grid-cols-4" }: { items: StatItem[]; columns?: string }) {
  return (
    <dl className={`grid grid-cols-2 gap-3 ${columns}`}>
      {items.map((s) => (
        <div key={s.label} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5">
          <dt className="text-xs text-slate-600">{s.label}</dt>
          <dd className="mt-1">
            {s.value == null ? <NoData /> : <span className={`block break-words font-extrabold leading-7 text-slate-900 ${s.text?.endsWith("đ") ? "text-base lg:text-lg" : "text-2xl"}`}>{s.text ?? num(s.value)}</span>}
            {s.value != null && <Delta now={s.value} before={s.before} />}
            {s.note && <span className="block text-xs text-slate-500">{s.note}</span>}
          </dd>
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
  const filters: Filters = { ...span, job_id: get("tin"), department_id: get("phong"), source: get("nguon"), basis: get("cach") };
  const set = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(changes)) if (value) next.set(key, value); else next.delete(key);
    navigate(`${path}${next.size ? `?${next}` : ""}`, { replace: true });
  };
  const periodQuery = new URLSearchParams(preset === "custom" ? { ky: preset, ...span } : { ky: preset }).toString();
  return { filters, preset, tab: get("muc"), set, periodQuery };
}
type FilterState = ReturnType<typeof useFilters>;

export function FilterBar({ state, bySource = true, children }: { state: FilterState; bySource?: boolean; children?: ReactNode }) {
  const { filters, preset, set } = state;
  const [draft, setDraft] = useState({ from: filters.from, to: filters.to });
  useEffect(() => setDraft({ from: filters.from, to: filters.to }), [filters.from, filters.to]);
  const select = `${inputClass} !w-auto max-w-[220px]`;
  const apply = (next: typeof draft) => { setDraft(next); if (next.from && next.to && next.from <= next.to) set({ ky: "custom", ...next }); };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Bộ lọc">
      <select aria-label="Kỳ thống kê" className={select} value={preset} onChange={(e) => (e.target.value === "custom" ? set({ ky: "custom", ...draft }) : set({ ky: e.target.value, from: undefined, to: undefined }))}>
        {PRESETS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      {preset === "custom"
        ? <><input type="date" aria-label="Từ ngày" className={select} value={draft.from} max={draft.to} onChange={(e) => apply({ ...draft, from: e.target.value })} />
          <input type="date" aria-label="Đến ngày" className={select} value={draft.to} min={draft.from} onChange={(e) => apply({ ...draft, to: e.target.value })} /></>
        : <span className="text-sm text-slate-600">{day(filters.from)} – {day(filters.to)}</span>}
      {children}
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
    <div ref={row} className="-mx-1 mb-4 flex gap-1 overflow-x-auto border-b border-slate-200 px-1" role="tablist">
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

export function FunnelChart({ steps: raw, labels = STEP_LABEL, base = "người xem", title = "Phễu tuyển dụng" }: { steps: FunnelStep[]; labels?: Record<string, string>; base?: string; title?: string }) {
  const steps = raw.map((s) => ({ ...s, share: s.percent_of_viewers ?? s.percent_of_first ?? null }));
  const max = Math.max(1, ...steps.map((s) => s.count));
  return (
    <div role="table" aria-label={title} className="text-sm">
      <div role="row" className="mb-1 grid grid-cols-[minmax(0,1fr)_3.5rem_4.5rem] gap-x-3 text-xs text-slate-500 sm:grid-cols-[10rem_minmax(0,1fr)_4rem_5.5rem_6.5rem]">
        <span role="columnheader">Bước</span><span className="hidden sm:block" aria-hidden /><span role="columnheader" className="text-right">Số lượng</span><span role="columnheader" className="text-right">So với {base}</span><span role="columnheader" className="hidden text-right sm:block">Rơi so với bước trước</span>
      </div>
      {steps.map((s) => (
        <div role="row" key={s.step} title={`${labels[s.step]}: ${num(s.count)} · ${s.share == null ? `chưa có ${base} để so sánh` : `${pct(s.share)} so với ${base}`}${s.percent_of_previous == null ? "" : ` · ${pct(s.percent_of_previous)} bước trước`}`}
          className="grid grid-cols-[minmax(0,1fr)_3.5rem_4.5rem] items-center gap-x-3 rounded-lg py-1.5 hover:bg-slate-50 sm:grid-cols-[10rem_minmax(0,1fr)_4rem_5.5rem_6.5rem]">
          <span role="cell" className="font-medium text-slate-800">{labels[s.step] ?? s.step}</span>
          <span aria-hidden className="order-last col-span-3 mt-1 h-3 sm:order-none sm:col-span-1 sm:mt-0 sm:h-5"><span className="block h-full rounded-r bg-[#bd1e46]" style={{ width: `${(s.count / max) * 100}%`, minWidth: s.count ? 2 : 0 }} /></span>
          <span role="cell" className="text-right font-bold tabular-nums text-slate-900">{num(s.count)}</span>
          <span role="cell" className="text-right tabular-nums text-slate-700">{pct(s.share)}</span>
          <span role="cell" className="hidden text-right tabular-nums text-slate-600 sm:block">{pct(s.drop_off_rate)}</span>
        </div>
      ))}
    </div>
  );
}

const bucketLabel = (b: string) => (b.length === 7 ? `${b.slice(5)}/${b.slice(0, 4)}` : `${b.slice(8)}/${b.slice(5, 7)}`);
/** One measure over time. Views and applications differ by orders of magnitude, so each gets its own chart and axis. */
export function TrendChart({ title, points, field, unit }: { title: string; points: SeriesPoint[]; field: Exclude<keyof SeriesPoint, "bucket">; unit: "day" | "month" }) {
  const total = points.reduce((sum, p) => sum + p[field], 0);
  const [table, setTable] = useState(false);
  const label = title.toLowerCase();
  return (
    <Card title={title} hint={unit === "day" ? "Theo ngày" : "Theo tháng"} action={total > 0 && <button type="button" className="text-xs font-semibold text-slate-600 underline" onClick={() => setTable(!table)}>{table ? "Xem biểu đồ" : "Xem bảng số"}</button>}>
      {total === 0 ? <div className="grid h-48 place-items-center"><NoData>Chưa có {label} trong kỳ này</NoData></div> : table ? (
        <div className="h-48 overflow-y-auto"><table className="w-full text-sm"><tbody>{points.map((p) => <tr key={p.bucket} className="border-b border-slate-100"><td className="py-1 text-slate-600">{bucketLabel(p.bucket)}</td><td className="py-1 text-right tabular-nums text-slate-900">{num(p[field])}</td></tr>)}</tbody></table></div>
      ) : (
        <div className="h-48" role="img" aria-label={`${title}: tổng ${num(total)}`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap={2}>
              <CartesianGrid vertical={false} stroke="#e8eaef" />
              <XAxis dataKey="bucket" tickFormatter={bucketLabel} tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={{ stroke: "#d0d5dd" }} minTickGap={24} />
              <YAxis allowDecimals={false} width={40} tick={{ fontSize: 11, fill: "#667085" }} tickLine={false} axisLine={false} tickFormatter={(v: number) => num(v)} />
              <Tooltip cursor={{ fill: "#f2f4f7" }} content={({ active, payload }) => active && payload?.[0] ? (
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"><p className="text-slate-500">{bucketLabel((payload[0].payload as SeriesPoint).bucket)}</p><p className="font-bold text-slate-900">{num(payload[0].value as number)} {label}</p></div>) : null} />
              <Bar dataKey={field} fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            </BarChart>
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
