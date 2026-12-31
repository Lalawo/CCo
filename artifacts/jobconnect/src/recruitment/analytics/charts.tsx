/** Chart forms of the role dashboards. Every one has its numbers in a table too, and no chart has two scales. */
import { useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { num, pct, today } from "./data";
import { INK, Card, DataTable, NoData, bucketLabel } from "./parts";

/** Fixed order, checked for colour blindness. A sixth group is folded into the grey "Khác". */
export const COLORS = [INK, "#1baf7a", "#f2a600", "#6a4ce2", "#bd1e46"], REST = "#98a2b3";
/** One hue, light to dark: the darker, the longer the wait. */
const AGE_COLORS = ["#e48fa4", "#cf4d6c", "#9a1737", "#560a1d"];
export type Series = { key: string; label: string };
type Row = { label: string } & Record<string, string | number | null>;
export const AXIS = { fontSize: 11, fill: "#667085" };
export const axisX = { tick: AXIS, tickLine: false, axisLine: { stroke: "#d0d5dd" } } as const, axisY = { tick: AXIS, tickLine: false, axisLine: false, width: 44 } as const;

const Legend = ({ items, line }: { items: { label: string; color: string }[]; line?: boolean }) => (
  <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">{items.map((i) => <li key={i.label} className="inline-flex items-center gap-1.5"><span aria-hidden className={line ? "h-0.5 w-4 rounded" : "h-2.5 w-2.5 rounded-sm"} style={{ background: i.color }} />{i.label}</li>)}</ul>
);
export function ChartCard({ title, hint, table, empty, control, className, children }: { className?: string; title: string; hint?: ReactNode; table: ReactNode; empty: string | false; /** What the chart measures. */ control?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Card title={title} hint={hint} className={className} action={<div className="flex items-center gap-3 print:hidden">{control}{!empty && <button type="button" className="text-xs font-semibold text-slate-600 underline" onClick={() => setOpen(!open)}>{open ? "Xem biểu đồ" : "Xem bảng số"}</button>}</div>}>
      {empty ? <p className="grid min-h-40 place-items-center text-center"><NoData>{empty}</NoData></p> : open ? table : children}
    </Card>
  );
}
export const Tip = ({ title, rows }: { title: string; rows: [string, string][] }) => (
  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"><p className="text-slate-500">{title}</p>{rows.map(([label, value]) => <p key={label} className="text-slate-900">{label}: <b>{value}</b></p>)}</div>
);
const rowTable = (rows: Row[], first: string, series: Series[], text: (v: number | null) => string = num) => (
  <DataTable rows={rows} rowKey={(r) => r.label} columns={[{ label: first, value: (r) => r.label }, ...series.map((s) => ({ label: s.label, value: (r: Row) => text(r[s.key] as number | null) }))]} />
);
/** The month under way is not over, so it is marked: otherwise every chart seems to end in a drop. */
const running = (month: string) => month === today().slice(0, 7);
const months = <T extends { month: string }>(points: T[]): Row[] => points.map((p) => ({ ...p, label: `${bucketLabel(p.month)}${running(p.month) ? "*" : ""}` }));
const withNote = (hint: ReactNode, points: { month: string }[]) => (points.some((p) => running(p.month)) ? <>{hint} * Tháng chưa hết.</> : hint);
type Unit = "%" | "ngày" | "điểm";
const NONE = "Chưa có dữ liệu trong 6 tháng này";

/** Clustered columns: up to three counts of the same unit, month by month. */
export function MonthColumns<T extends { month: string }>({ title, hint = "6 tháng gần nhất.", points, series }: { title: string; hint?: ReactNode; points: T[]; series: Series[] }) {
  const rows = months(points);
  return (
    <ChartCard title={title} hint={withNote(hint, points)} empty={!rows.some((r) => series.some((s) => r[s.key])) && NONE} table={rowTable(rows, "Tháng", series)}>
      <Legend items={series.map((s, i) => ({ label: s.label, color: COLORS[i]! }))} />
      <Columns rows={rows} series={series} height="h-52" label={title} />
    </ChartCard>
  );
}
function Columns({ rows, series, height, label, sync, axis = true }: { rows: Row[]; series: Series[]; height: string; label: string; sync?: string; axis?: boolean }) {
  return (
    <div className={height} role="img" aria-label={label}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="22%" syncId={sync}>
        <CartesianGrid vertical={false} stroke="#e8eaef" />
        <XAxis dataKey="label" {...axisX} hide={!axis} /><YAxis {...axisY} allowDecimals={false} tickFormatter={(v: number) => num(v)} />
        <Tooltip cursor={{ fill: "#f2f4f7" }} content={({ active, payload, label: at }) => active && payload?.length ? <Tip title={String(at)} rows={series.map((s) => [s.label, num((payload[0]!.payload as Row)[s.key] as number)])} /> : null} />
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key} fill={COLORS[i]} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />)}
      </BarChart>
    </ResponsiveContainer></div>
  );
}
function Curve({ rows, series, unit, height, sync }: { rows: Row[]; series: Series; unit: Unit; height: string; sync?: string }) {
  const text = (v: number | null) => (v == null ? "Chưa có dữ liệu" : unit === "%" ? pct(v) : `${num(v)} ${unit}`);
  return (
    <div className={height} role="img" aria-label={series.label}><ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} syncId={sync}>
        <CartesianGrid vertical={false} stroke="#e8eaef" />
        <XAxis dataKey="label" {...axisX} /><YAxis {...axisY} domain={[0, unit === "%" ? 100 : unit === "điểm" ? 5 : "auto"]} ticks={unit === "%" ? [0, 50, 100] : unit === "điểm" ? [0, 1, 2, 3, 4, 5] : undefined} tickFormatter={(v: number) => (unit === "%" ? `${v}%` : num(v))} />
        <Tooltip content={({ active, payload, label }) => active && payload?.length ? <Tip title={String(label)} rows={[[series.label, text((payload.at(-1)!.payload as Row)[series.key] as number | null)]]} /> : null} />
        {/* An empty bar puts the points at the middle of each month, in line with the columns above. */}
        <Bar dataKey="none" legendType="none" isAnimationActive={false} />
        <Line dataKey={series.key} stroke={INK} strokeWidth={2} dot={{ r: 4, fill: INK, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} connectNulls={false} />
      </ComposedChart>
    </ResponsiveContainer></div>
  );
}
/** One measure over six months. A month without a figure leaves a gap instead of dropping to zero. */
export function MonthLine<T extends { month: string }>({ title, hint = "6 tháng gần nhất.", points, series, unit }: { title: string; hint?: ReactNode; points: T[]; series: Series; unit: Unit }) {
  const rows = months(points);
  return <ChartCard title={title} hint={withNote(hint, points)} empty={!rows.some((r) => r[series.key] != null) && NONE} table={rowTable(rows, "Tháng", [series], (v) => (v == null ? "–" : unit === "%" ? pct(v) : num(v)))}><Curve rows={rows} series={series} unit={unit} height="h-56" /></ChartCard>;
}
/** Volume above, its rate below, on the same months. Two panels instead of one chart with two scales. */
export function ColumnsAndRate<T extends { month: string }>({ title, hint = "6 tháng gần nhất.", points, series, rate }: { title: string; hint?: ReactNode; points: T[]; series: Series[]; rate: Series }) {
  const rows = months(points);
  return (
    <ChartCard title={title} hint={withNote(hint, points)} empty={!rows.some((r) => series.some((s) => r[s.key])) && NONE} table={<DataTable rows={rows} rowKey={(r) => r.label} columns={[{ label: "Tháng", value: (r) => r.label }, ...series.map((s) => ({ label: s.label, value: (r: Row) => num(r[s.key] as number) })), { label: rate.label, value: (r) => pct(r[rate.key] as number | null) }]} />}>
      <Legend items={series.map((s, i) => ({ label: s.label, color: COLORS[i]! }))} />
      <Columns rows={rows} series={series} height="h-32" label={title} sync={title} axis={false} />
      <p className="mb-1 mt-3 text-xs text-slate-700">{rate.label}</p>
      <Curve rows={rows} series={rate} unit="%" height="h-28" sync={title} />
    </ChartCard>
  );
}

/** Up to five groups over the same months, one unit, one scale. */
export function MonthLines({ title, hint, points, series, control, empty = "Chưa có dữ liệu trong 12 tháng này" }: { title: string; hint?: ReactNode; points: ({ month: string } & Record<string, string | number | null>)[]; series: Series[]; control?: ReactNode; empty?: string }) {
  const rows = months(points);
  return (
    <ChartCard title={title} hint={withNote(hint, points)} control={control} empty={!rows.some((r) => series.some((s) => r[s.key])) && empty} table={rowTable(rows, "Tháng", series)}>
      <Legend line items={series.map((s, i) => ({ label: s.label, color: COLORS[i]! }))} />
      <div className="h-60" role="img" aria-label={title}><ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#e8eaef" />
          <XAxis dataKey="label" {...axisX} padding={{ left: 12, right: 12 }} minTickGap={16} /><YAxis {...axisY} allowDecimals={false} tickFormatter={(v: number) => num(v)} />
          <Tooltip content={({ active, payload, label }) => active && payload?.length ? <Tip title={String(label)} rows={series.map((s) => [s.label, num((payload[0]!.payload as Row)[s.key] as number)])} /> : null} />
          {series.map((s, i) => <Line key={s.key} dataKey={s.key} stroke={COLORS[i]} strokeWidth={2} dot={{ r: 4, fill: COLORS[i], stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer></div>
    </ChartCard>
  );
}

export type Range = { key: string; label: string; min: number; median: number; max: number; note?: string };
/** From lowest to highest with the middle marked: a light bar, and a dark mark at the median. */
export function RangeBars({ title, hint, rows, first, text, limit = 10, empty = "Chưa có dữ liệu trong kỳ này" }: { title: string; hint?: ReactNode; rows: Range[]; first: string; text: (n: number) => string; limit?: number; empty?: string }) {
  const shown = rows.slice(0, limit), max = Math.max(1, ...shown.map((r) => r.max)), at = (n: number) => `${(n / max) * 100}%`;
  return (
    <ChartCard title={title} hint={hint} empty={!rows.length && empty} table={<DataTable rows={rows} rowKey={(r) => r.key} columns={[{ label: first, value: (r) => r.label }, { label: "Thấp nhất", value: (r) => text(r.min) }, { label: "Trung vị", value: (r) => text(r.median) }, { label: "Cao nhất", value: (r) => text(r.max) }]} />}>
      <ul className="mb-2 flex gap-4 text-xs text-slate-700"><li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-5 rounded" style={{ background: AGE_COLORS[0] }} />Từ thấp nhất đến cao nhất</li><li className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3.5 w-1.5 rounded" style={{ background: AGE_COLORS[3] }} />Trung vị</li></ul>
      <ul className="space-y-1.5 text-sm">{shown.map((r) => (
        <li key={r.key} title={`${r.label}: ${text(r.min)} đến ${text(r.max)}, trung vị ${text(r.median)}`} className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-x-3 rounded-lg px-1 py-1 hover:bg-slate-50 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_4.5rem]">
          <span className="min-w-0 break-words font-medium leading-5 text-slate-800">{r.label}{r.note && <span className="block text-xs font-normal text-slate-500">{r.note}</span>}</span>
          <span aria-hidden className="relative order-last col-span-2 h-4 sm:order-none sm:col-span-1"><span className="absolute top-1 h-2 rounded" style={{ left: at(r.min), width: at(Math.max(r.max - r.min, max * 0.005)), background: AGE_COLORS[0] }} /><span className="absolute top-0 h-4 w-1.5 -translate-x-1/2 rounded ring-2 ring-white" style={{ left: at(r.median), background: AGE_COLORS[3] }} /></span>
          <span className="text-right font-bold tabular-nums text-slate-900">{text(r.median)}</span>
        </li>))}</ul>
      {rows.length > limit && <p className="mt-2 text-xs text-slate-500">Và {num(rows.length - limit)} mục khác trong bảng số.</p>}
    </ChartCard>
  );
}

/** Clustered bars: two or three counts of one unit for each group. The values are written next to the bars. */
export function GroupBars({ title, hint, rows, series, first, note, limit = 8, empty = "Chưa có dữ liệu trong kỳ này" }: { title: string; hint?: ReactNode; rows: Row[]; series: Series[]; first: string; note?: (row: Row) => string | null; limit?: number; empty?: string }) {
  const some = rows.filter((r) => series.some((s) => r[s.key])), shown = some.slice(0, limit);
  const max = Math.max(1, ...shown.flatMap((r) => series.map((s) => Number(r[s.key] ?? 0))));
  return (
    <ChartCard title={title} hint={hint} empty={!shown.length && empty} table={rowTable(some, first, series)}>
      <Legend items={series.map((s, i) => ({ label: s.label, color: COLORS[i]! }))} />
      <ul className="space-y-3 text-sm">{shown.map((r) => (
        <li key={r.label} className="grid gap-x-3 gap-y-1 rounded-lg px-1 hover:bg-slate-50 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" title={`${r.label}: ${series.map((s) => `${s.label} ${num(r[s.key] as number)}`).join(", ")}`}>
          <span className="min-w-0 break-words font-medium leading-5 text-slate-800">{r.label}{note?.(r) && <span className="block text-xs font-normal text-slate-500">{note(r)}</span>}</span>
          <span className="space-y-0.5 self-center">{series.map((s, i) => <span key={s.key} className="grid grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-2"><span aria-hidden className="h-3"><span className="block h-full rounded-r" style={{ width: `${(Number(r[s.key] ?? 0) / max) * 100}%`, minWidth: r[s.key] ? 2 : 0, background: COLORS[i] }} /></span><span className="text-right text-xs tabular-nums text-slate-900"><span className="sr-only">{s.label} </span>{num(r[s.key] as number)}</span></span>)}</span>
        </li>))}</ul>
      {some.length > limit && <p className="mt-2 text-xs text-slate-500">Và {num(some.length - limit)} mục khác trong bảng số.</p>}
    </ChartCard>
  );
}

export type Slice = { key: string; label: string; value: number; note?: string };
/** Parts of a whole, at most six. The list beside it carries the names and numbers. */
export function Donut({ title, hint, slices, unit, keepOrder, empty = "Chưa có dữ liệu trong kỳ này" }: { title: string; hint?: ReactNode; slices: Slice[]; unit: string; /** For steps that follow each other. */ keepOrder?: boolean; empty?: string }) {
  // Up to five known groups keep their colour when a filter empties one of them.
  const some = slices.map((s, i) => ({ ...s, color: slices.length <= COLORS.length ? COLORS[i]! : "" })).filter((s) => s.value > 0);
  if (!keepOrder) some.sort((a, b) => b.value - a.value);
  const kept = some.length > 6 ? some.slice(0, 5) : some, rest = some.slice(kept.length);
  const parts = [...kept, ...(rest.length ? [{ key: "rest", label: "Các mục còn lại", value: rest.reduce((n, s) => n + s.value, 0), color: REST } as (typeof some)[number]] : [])].map((s, i) => ({ ...s, color: s.color || (COLORS[i] ?? REST) }));
  const total = parts.reduce((n, s) => n + s.value, 0), share = (n: number) => pct(Math.round((n / total) * 1000) / 10);
  return (
    <ChartCard title={title} hint={hint} empty={!total && empty} table={<DataTable rows={some} rowKey={(s) => s.key} columns={[{ label: "Nhóm", value: (s) => s.label }, { label: "Số lượng", value: (s) => num(s.value) }, { label: "Tỷ trọng", value: (s) => share(s.value) }]} />}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="relative mx-auto h-44 w-44 shrink-0" role="img" aria-label={`${title}: ${parts.map((s) => `${s.label} ${num(s.value)}`).join(", ")}`}>
          <PieChart width={176} height={176}>
            <Pie data={parts} dataKey="value" nameKey="label" innerRadius={56} outerRadius={84} startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2} isAnimationActive={false}>{parts.map((s) => <Cell key={s.key} fill={s.color} />)}</Pie>
            <Tooltip wrapperStyle={{ zIndex: 1 }} content={({ active, payload }) => { const s = payload?.[0]?.payload as Slice | undefined; return active && s ? <Tip title={s.label} rows={[["Số lượng", num(s.value)], ["Tỷ trọng", share(s.value)]]} /> : null; }} />
          </PieChart>
          <p className="pointer-events-none absolute inset-0 grid place-content-center text-center"><span className="text-2xl font-extrabold leading-7 text-slate-900">{num(total)}</span><span className="text-xs text-slate-500">{unit}</span></p>
        </div>
        <ul className="min-w-[180px] flex-1 space-y-1.5 text-sm">{parts.map((s) => (
          <li key={s.key} className="grid grid-cols-[0.75rem_minmax(0,1fr)_auto_3.5rem] items-baseline gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} /><span className="text-slate-800">{s.label}{s.note && <span className="block text-xs text-slate-500">{s.note}</span>}</span><b className="tabular-nums text-slate-900">{num(s.value)}</b><span className="text-right tabular-nums text-slate-600">{share(s.value)}</span></li>))}</ul>
      </div>
    </ChartCard>
  );
}

export type Ages = Record<"0_3" | "4_7" | "8_14" | "15_plus", number>;
const AGES: [keyof Ages, string][] = [["0_3", "Dưới 4 ngày"], ["4_7", "4 đến 7 ngày"], ["8_14", "8 đến 14 ngày"], ["15_plus", "Từ 15 ngày"]];
const sumAges = (a: Ages) => AGES.reduce((n, [key]) => n + a[key], 0);
/** What is waiting now, split by how long it has waited. */
export function AgeBars({ title, hint, rows, unit, empty }: { title: string; hint?: ReactNode; rows: (Ages & { label: string })[]; unit: string; empty: string }) {
  const max = Math.max(1, ...rows.map(sumAges));
  return (
    <ChartCard title={title} hint={hint} empty={!rows.some((r) => sumAges(r)) && empty} table={rowTable(rows as unknown as Row[], "Đang ở", AGES.map(([key, label]) => ({ key, label })))}>
      {rows.length === 1 ? <OneAge ages={rows[0]!} unit={unit} /> : <><Legend items={AGES.map(([, label], i) => ({ label, color: AGE_COLORS[i]! }))} />
      <ul className="space-y-3 text-sm">{rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_4rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[9rem_minmax(0,1fr)_4rem]" title={`${r.label}: ${AGES.map(([key, label]) => `${label.toLowerCase()} ${num(r[key])}`).join(", ")}`}>
          <span className="font-medium text-slate-800">{r.label}</span>
          <span aria-hidden className="order-last col-span-2 flex h-5 gap-0.5 sm:order-none sm:col-span-1">{AGES.map(([key], i) => r[key] > 0 && <span key={key} className="h-full last:rounded-r" style={{ width: `${(r[key] / max) * 100}%`, minWidth: 2, background: AGE_COLORS[i] }} />)}</span>
          <span className="text-right"><b className="tabular-nums text-slate-900">{num(sumAges(r))}</b><span className="block text-xs text-slate-500">{unit}</span></span>
        </li>))}</ul></>}
    </ChartCard>
  );
}
/** With nothing to compare against, each length of wait gets its own bar. */
function OneAge({ ages, unit }: { ages: Ages; unit: string }) {
  const max = Math.max(1, ...AGES.map(([key]) => ages[key]));
  return (
    <ul className="space-y-3 text-sm">{AGES.map(([key, label], i) => (
      <li key={key} title={`${label}: ${num(ages[key])} ${unit}`} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2.5rem] items-center gap-3"><span className="font-medium text-slate-800">{label}</span>
        <span aria-hidden className="h-5"><span className="block h-full rounded-r" style={{ width: `${(ages[key] / max) * 100}%`, minWidth: ages[key] ? 2 : 0, background: AGE_COLORS[i] }} /></span><b className="text-right tabular-nums text-slate-900">{num(ages[key])}</b></li>))}</ul>
  );
}
