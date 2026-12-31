/** Biểu đồ của báo cáo tương tác. Every mark is a filter: a click narrows the page, and a chart shows its own choice by drawing the rest paler. */
import { useState, type MouseEvent, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell as Mark, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FilterX } from "lucide-react";
import { inputClass } from "../shared";
import { COLORS, ChartCard, Tip, axisX, axisY } from "./charts";
import { num, pct } from "./data";
import { DataTable, INK, bucketLabel } from "./parts";
import type { Dim, Selection } from "./model";

export type Pick = (dim: Dim, values: string[], add: boolean) => void;
/** What a chart needs from the page. */
export type Board = { selection: Selection; pick: Pick; /** Several dimensions with one click. */ pickAll: (choices: [Dim, string[]][], add: boolean) => void; nameOf: (dim: Dim, key: string) => string; /** Said on a chart whose data does not follow a choice in use. */ unaffected: (table: "applications" | "engagement" | "postings" | "demand" | "searches" | "supply") => string | null };
export const adding = (e: { ctrlKey: boolean; metaKey: boolean }) => e.ctrlKey || e.metaKey;
/** true: chosen, false: something else is, null: nothing is. */
export const stateOf = (selection: Selection, dim: Dim, key: string) => (selection[dim]?.length ? selection[dim]!.includes(key) : null);
export const Unaffected = ({ children }: { children: string | null }) => (children ? <span className="mt-0.5 flex items-center gap-1 text-slate-600"><FilterX aria-hidden className="h-3 w-3 shrink-0" />{children}</span> : null);

export type Item = { key: string; value: number; /** Beside the name. */ note?: string };
/** Bars of one measure, longest first. `text` writes the value. */
export function PickBars({ title, hint, dim, items, unit, board, table, limit = 8, keepOrder, control, empty = "Không có dữ liệu trong phạm vi đang chọn" }: { title: string; hint?: ReactNode; dim: Dim; items: Item[]; unit: string; board: Board; table: Parameters<Board["unaffected"]>[0]; limit?: number; /** For levels and salary bands, which have an order of their own. */ keepOrder?: boolean; control?: ReactNode; empty?: string }) {
  const [all, setAll] = useState(false), some = items.filter((i) => i.value > 0 || stateOf(board.selection, dim, i.key));
  if (!keepOrder) some.sort((a, b) => b.value - a.value);
  const shown = all ? some : some.slice(0, limit), max = Math.max(1, ...some.map((i) => i.value));
  return (
    <ChartCard title={title} hint={<>{hint}<Unaffected>{board.unaffected(table)}</Unaffected></>} control={control} empty={!some.length && empty} className="h-full"
      table={<DataTable rows={some} rowKey={(i) => i.key} columns={[{ label: "Nhóm", value: (i) => board.nameOf(dim, i.key) }, { label: unit, value: (i) => num(i.value) }, ...(some.some((i) => i.note) ? [{ label: "Ghi chú", value: (i: Item) => i.note ?? "" }] : [])]} />}>
      <ul className={`space-y-0.5 text-sm ${all ? "max-h-[26rem] overflow-y-auto" : ""}`}>{shown.map((i) => { const on = stateOf(board.selection, dim, i.key), name = board.nameOf(dim, i.key); return (
        <li key={i.key}><button type="button" aria-pressed={on === true} title={`${name}: ${num(i.value)} ${unit}${i.note ? `, ${i.note}` : ""}`} onClick={(e) => board.pick(dim, [i.key], adding(e))}
          className={`block w-full rounded-md px-1.5 py-1.5 text-left hover:bg-slate-100 max-lg:min-h-11 ${on ? "bg-slate-100" : ""}`}>
          <span className="flex items-baseline gap-2 leading-5"><span className={`min-w-0 truncate ${on ? "font-bold text-slate-900" : "font-medium text-slate-800"}`}>{name}</span><b className="ml-auto shrink-0 tabular-nums text-slate-900">{num(i.value)}</b></span>
          <span aria-hidden className="block h-2"><span className="block h-full rounded-r" style={{ width: `${(i.value / max) * 100}%`, minWidth: i.value ? 2 : 0, background: INK, opacity: on === false ? 0.35 : 1 }} /></span>
          {i.note && <span className="mt-0.5 block text-xs text-slate-500">{i.note}</span>}</button></li>); })}</ul>
      {some.length > limit && <button type="button" className="mt-2 text-xs font-semibold text-slate-600 underline print:hidden" onClick={() => setAll(!all)}>{all ? "Thu gọn" : `Xem cả ${num(some.length)} mục`}</button>}
    </ChartCard>
  );
}

export type PairItem = { key: string; a: number; b: number; note?: string };
/** Two measures of one unit for every group, on one scale. */
export function PickPairs({ title, hint, dim, items, labels, text = num, board, note, limit = 8, empty = "Không có dữ liệu trong phạm vi đang chọn" }: { title: string; hint?: ReactNode; dim: Dim; items: PairItem[]; labels: [string, string]; text?: (n: number) => string; board: Board; note?: string | null; limit?: number; empty?: string }) {
  const [all, setAll] = useState(false), some = items.filter((i) => i.a > 0 || i.b > 0), shown = all ? some : some.slice(0, limit), max = Math.max(1e-9, ...some.flatMap((i) => [i.a, i.b]));
  return (
    <ChartCard title={title} hint={<>{hint}<Unaffected>{note ?? null}</Unaffected></>} empty={!some.length && empty} className="h-full"
      table={<DataTable rows={some} rowKey={(i) => i.key} columns={[{ label: "Nhóm", value: (i) => board.nameOf(dim, i.key) }, { label: labels[0], value: (i) => text(i.a) }, { label: labels[1], value: (i) => text(i.b) }, ...(some.some((i) => i.note) ? [{ label: "Nhận xét", value: (i: PairItem) => i.note ?? "" }] : [])]} />}>
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">{labels.map((l, n) => <li key={l} className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[n] }} />{l}</li>)}</ul>
      <ul className={`space-y-0.5 text-sm ${all ? "max-h-[30rem] overflow-y-auto" : ""}`}>{shown.map((i) => { const on = stateOf(board.selection, dim, i.key), name = board.nameOf(dim, i.key); return (
        <li key={i.key}><button type="button" aria-pressed={on === true} title={`${name}: ${labels[0]} ${text(i.a)}, ${labels[1]} ${text(i.b)}`} onClick={(e) => board.pick(dim, [i.key], adding(e))} className={`grid w-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-x-3 rounded-md px-1.5 py-1.5 text-left hover:bg-slate-100 ${on ? "bg-slate-100" : ""}`}>
          <span className={`min-w-0 leading-5 ${on ? "font-bold text-slate-900" : "font-medium text-slate-800"}`}><span className="line-clamp-2">{name}</span>{i.note && <span className="block text-xs font-normal text-slate-500">{i.note}</span>}</span>
          <span className="space-y-0.5">{[i.a, i.b].map((v, n) => <span key={n} className="grid grid-cols-[minmax(0,1fr)_3.25rem] items-center gap-2"><span aria-hidden className="h-3"><span className="block h-full rounded-r" style={{ width: `${(v / max) * 100}%`, minWidth: v ? 2 : 0, background: COLORS[n], opacity: on === false ? 0.35 : 1 }} /></span><span className="text-right text-xs tabular-nums text-slate-900"><span className="sr-only">{labels[n]} </span>{text(v)}</span></span>)}</span>
        </button></li>); })}</ul>
      {some.length > limit && <button type="button" className="mt-2 text-xs font-semibold text-slate-600 underline print:hidden" onClick={() => setAll(!all)}>{all ? "Thu gọn" : `Xem cả ${num(some.length)} mục`}</button>}
    </ChartCard>
  );
}

/** One measure over the days or months of the period. A click on a column keeps only that day or month. */
export function PickTime({ title, hint, points, unit, board, table, control }: { title: string; hint?: ReactNode; points: { bucket: string; value: number }[]; unit: string; board: Board; table: Parameters<Board["unaffected"]>[0]; control?: ReactNode }) {
  const rows = points.map((p) => ({ ...p, label: bucketLabel(p.bucket) }));
  return (
    <ChartCard title={title} hint={<>{hint}<Unaffected>{board.unaffected(table)}</Unaffected></>} control={control} empty={!rows.some((r) => r.value) && "Không có dữ liệu trong phạm vi đang chọn"} className="h-full" table={<div className="max-h-64 overflow-y-auto"><DataTable rows={rows} rowKey={(r) => r.bucket} columns={[{ label: "Thời gian", value: (r) => r.label }, { label: unit, value: (r) => num(r.value) }]} /></div>}>
      <div className="h-72" role="img" aria-label={`${title}: tổng ${num(rows.reduce((n, r) => n + r.value, 0))} ${unit}`}><ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 6, right: 8, bottom: 0, left: 0 }} barCategoryGap={2} className="cursor-pointer" onClick={(s: { activeTooltipIndex?: number }, e?: MouseEvent) => { const at = rows[s?.activeTooltipIndex ?? -1]; if (at) board.pick("bucket", [at.bucket], !!e && adding(e)); }}>
          <CartesianGrid vertical={false} stroke="#e8eaef" /><XAxis dataKey="label" {...axisX} minTickGap={18} /><YAxis {...axisY} allowDecimals={false} tickFormatter={(v: number) => num(v)} />
          <Tooltip cursor={{ fill: "#eef1f5" }} content={({ active, payload }) => { const r = payload?.[0]?.payload as (typeof rows)[number] | undefined; return active && r ? <Tip title={r.label} rows={[[title, `${num(r.value)} ${unit}`]]} /> : null; }} />
          <Bar dataKey="value" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false}>{rows.map((r) => <Mark key={r.bucket} fill={INK} fillOpacity={stateOf(board.selection, "bucket", r.bucket) === false ? 0.3 : 1} />)}</Bar>
        </BarChart>
      </ResponsiveContainer></div>
    </ChartCard>
  );
}

// ── Bảng chéo ──
/** One hue, light to dark; dark steps carry white text. The share of the largest cell at which each step begins. */
const SHADE: [number, string, string][] = [[0, "#eaf2fc", "#141d2f"], [0.1, "#cfe1f7", "#141d2f"], [0.3, "#a3c7ef", "#141d2f"], [0.6, "#2a6fc4", "#fff"], [0.85, "#164a8c", "#fff"]];
export function PickMatrix({ title, hint, row, column, rows, columns, cells, unit, board, table }: { title: string; hint?: ReactNode; row: Dim; column: Dim; rows: string[]; columns: string[]; cells: Map<string, number>; unit: string; board: Board; table: Parameters<Board["unaffected"]>[0] }) {
  const at = (r: string, c: string) => cells.get(`${r}|${c}`) ?? 0, max = Math.max(1, ...rows.flatMap((r) => columns.map((c) => at(r, c)))), pale = (r: string, c: string) => stateOf(board.selection, row, r) === false || stateOf(board.selection, column, c) === false;
  /** Chooses the group and the column together; the chosen cell again lets both go. */
  const both = (r: string, c: string, e: MouseEvent) => { const on = stateOf(board.selection, row, r) && stateOf(board.selection, column, c), choices: [Dim, string[]][] = [[row, [r]], [column, [c]]]; board.pickAll(choices.filter(([d, [v]]) => on || !stateOf(board.selection, d, v!)), adding(e)); };
  const head = "rounded px-1.5 py-1 hover:bg-slate-100";
  return (
    <ChartCard title={title} hint={<>{hint}<Unaffected>{board.unaffected(table)}</Unaffected></>} empty={!rows.length && "Không có dữ liệu trong phạm vi đang chọn"} className="h-full"
      table={<DataTable rows={rows} rowKey={(r) => r} columns={[{ label: "Nhóm", value: (r) => board.nameOf(row, r) }, ...columns.map((c) => ({ label: board.nameOf(column, c), value: (r: string) => num(at(r, c)) })), { label: "Tổng", value: (r) => num(columns.reduce((n, c) => n + at(r, c), 0)) }]} />}>
      <div className="relative -mx-1 overflow-x-auto"><table className="w-full min-w-[480px] table-fixed border-separate border-spacing-0.5 text-xs">
        <thead><tr className="align-bottom text-slate-600"><th className="w-28" />{columns.map((c) => <th key={c} scope="col" className="font-medium"><button type="button" aria-pressed={stateOf(board.selection, column, c) === true} className={head} onClick={(e) => board.pick(column, [c], adding(e))}>{board.nameOf(column, c)}</button></th>)}<th scope="col" className="w-12 px-1.5 text-right font-medium">Tổng</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r}><th scope="row" className="max-w-44 text-left font-medium leading-4 text-slate-800"><button type="button" aria-pressed={stateOf(board.selection, row, r) === true} className={`${head} text-left`} onClick={(e) => board.pick(row, [r], adding(e))}>{board.nameOf(row, r)}</button></th>
          {columns.map((c) => { const v = at(r, c); if (!v) return <td key={c} className="rounded bg-slate-50 text-center text-slate-400">0</td>; const [, background, color] = SHADE.findLast(([from]) => v / max >= from)!; return (
            <td key={c} className="p-0"><button type="button" title={`${board.nameOf(row, r)}, ${board.nameOf(column, c)}: ${num(v)} ${unit}`} onClick={(e) => both(r, c, e)} className="w-full rounded px-1.5 py-2 text-center tabular-nums hover:ring-2 hover:ring-slate-900" style={{ background, color, opacity: pale(r, c) ? 0.35 : 1 }}>{num(v)}</button></td>); })}
          <td className="px-1.5 text-right font-bold tabular-nums text-slate-900">{num(columns.reduce((n, c) => n + at(r, c), 0))}</td></tr>)}</tbody>
      </table></div>
    </ChartCard>
  );
}

// ── Cây phân rã ──
const NODE = 56, STEP = 64, TOP = 5;
export type Branch = { key: string; value: number; note?: string };
/**
 * Splits one figure step by step: every column divides the node chosen in the column before it. The way through the tree belongs to this
 * chart alone; "Lọc cả trang" hands it to the others.
 */
export function Tree({ title, hint, total, totalNote, measure, dims, split, board, onApply }: {
  title: string; hint?: ReactNode; total: number; totalNote?: string; measure: ReactNode; dims: { key: Dim; label: string }[]; split: (path: [Dim, string][], by: Dim) => Branch[]; board: Board; onApply: (path: [Dim, string][]) => void;
}) {
  const [levels, setLevels] = useState<Dim[]>(dims.slice(0, 4).map((d) => d.key)), [chosen, setChosen] = useState<string[]>([]);
  const path: [Dim, string][] = [], columns: { dim: Dim; items: Branch[]; rest: number; at: number }[] = [];
  for (const [i, dim] of levels.entries()) {
    const items = split(path, dim).filter((b) => b.value > 0).sort((a, b) => b.value - a.value), top = items.slice(0, TOP);
    if (!top.length) break;
    // Until the reader chooses, the way follows the largest part.
    const at = Math.max(0, top.findIndex((b) => b.key === chosen[i]));
    columns.push({ dim, items: top, rest: items.length - top.length, at });
    path.push([dim, top[at]!.key]);
  }
  const change = (i: number, dim: Dim) => { const next = [...levels], other = next.indexOf(dim); if (other >= 0) next[other] = next[i]!; next[i] = dim; setLevels(next); setChosen(chosen.slice(0, Math.min(i, other >= 0 ? other : i))); };
  const middle = (n: number) => n * STEP + NODE / 2, share = (v: number, of: number) => (of ? Math.round((v / of) * 1000) / 10 : 0);
  return (
    <ChartCard title={title} hint={hint} control={measure} empty={!total && "Không có dữ liệu trong phạm vi đang chọn"} table={<DataTable rows={columns.flatMap((c, i) => c.items.map((b) => ({ ...b, id: `${i}:${b.key}`, level: board.nameOf(c.dim, b.key), of: i ? board.nameOf(columns[i - 1]!.dim, path[i - 1]![1]) : "Tổng" })))} rowKey={(b) => b.id} columns={[{ label: "Nhánh", value: (b) => b.level }, { label: "Thuộc", left: true, value: (b) => b.of }, { label: "Số lượng", value: (b) => num(b.value) }]} />}>
      <div className="overflow-x-auto pb-1"><div className="flex">
        <div className="w-28 shrink-0 pt-9"><div className="flex flex-col justify-center rounded-lg bg-[#141d2f] px-3 text-white" style={{ height: NODE }}><span className="text-xs text-slate-300">Tổng</span><b className="text-lg leading-5 tabular-nums">{num(total)}</b>{totalNote && <span className="text-[11px] text-slate-300">{totalNote}</span>}</div></div>
        {columns.map((c, i) => { const from = i ? middle(columns[i - 1]!.at) : middle(0), whole = i ? columns[i - 1]!.items[columns[i - 1]!.at]!.value : total; return (
          <div key={i} className="flex min-w-[10.5rem] max-w-60 flex-1">
            <svg aria-hidden width={28} height={36 + c.items.length * STEP} className="mt-9 shrink-0" style={{ height: Math.max(from + NODE / 2, c.items.length * STEP) }} overflow="visible">{c.items.map((b, n) => <path key={b.key} d={`M0 ${from}C14 ${from} 14 ${middle(n)} 28 ${middle(n)}`} fill="none" stroke={n === c.at ? INK : "#cfd6e0"} strokeWidth={n === c.at ? 3 : 1.5} />)}</svg>
            <div className="min-w-0 flex-1">
              <select aria-label={`Tầng ${i + 1} chia theo`} className={`${inputClass} mb-2 !h-7 !py-0 text-xs font-semibold`} value={c.dim} onChange={(e) => change(i, e.target.value as Dim)}>{dims.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}</select>
              <ul>{c.items.map((b, n) => <li key={b.key} style={{ height: STEP }}><button type="button" aria-pressed={n === c.at} title={`${board.nameOf(c.dim, b.key)}: ${num(b.value)}${b.note ? `, ${b.note}` : ""}`} onClick={() => setChosen([...path.slice(0, i).map(([, v]) => v), b.key])} style={{ height: NODE }}
                className={`flex w-full flex-col justify-center rounded-lg border px-2.5 text-left ${n === c.at ? "border-[#2a78d6] bg-[#eef5fd]" : "border-slate-200 bg-white hover:border-slate-400"}`}>
                <span className="w-full truncate text-xs font-medium text-slate-800">{board.nameOf(c.dim, b.key)}</span>
                <span className="flex items-baseline gap-1.5"><b className="text-sm tabular-nums text-slate-900">{num(b.value)}</b><span className="truncate text-[11px] text-slate-500">{pct(share(b.value, whole))}{b.note && ` · ${b.note}`}</span></span>
                <span aria-hidden className="mt-0.5 h-1 w-full rounded bg-slate-100"><span className="block h-full rounded" style={{ width: `${share(b.value, c.items[0]!.value)}%`, background: INK }} /></span></button></li>)}</ul>
              {c.rest > 0 && <p className="text-xs text-slate-500">Còn {num(c.rest)} nhóm nhỏ hơn</p>}
            </div>
          </div>); })}
      </div></div>
      {path.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600"><span>Đang mở: {path.map(([d, v]) => board.nameOf(d, v)).join(" → ")}</span><button type="button" className="font-semibold text-slate-700 underline print:hidden" onClick={() => onApply(path)}>Lọc cả trang theo nhánh này</button></div>}
    </ChartCard>
  );
}
