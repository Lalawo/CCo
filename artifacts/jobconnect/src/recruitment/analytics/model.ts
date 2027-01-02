/**
 * Lọc và cộng số của báo cáo tương tác, ngay trên trang (phần L). Fact tables from /analytics/model share their dimensions; a choice on one
 * dimension narrows every table that has it, and leaves the others as they are. No React here, so the rules can be tested by themselves.
 */
export type Cell = string | number | null | number[];
export type FactTable = { columns: string[]; rows: Cell[][] };
export type FactName = "applications" | "engagement" | "postings" | "demand" | "searches" | "supply";
export type Named = { id: number; name: string };
export type Model = {
  period: { from: string; to: string }; previous_period: { from: string; to: string }; unit: "day" | "month"; as_of: string; basis: "cohort"; tracking: { since: string | null; complete: boolean };
  searching: { since: string; complete: boolean }; rules: { term_min_people: number; reachable_days: number };
  dimensions: { industry: Named[]; group: Named[]; province: (Named & { region: string })[] }; facts: Record<"applications" | "engagement" | "postings" | "demand", FactTable> & { searches?: FactTable; supply?: FactTable };
};
export const DIMS = ["industry", "group", "level", "region", "province", "kind", "managed", "source", "outcome", "salary_band", "term", "bucket"] as const;
export type Dim = (typeof DIMS)[number];
/** Values as text; "" stands for "not known". Several values of one dimension widen it, several dimensions narrow each other. */
export type Selection = Partial<Record<Dim, string[]>>;

/** A person can wish for several industries or provinces: the column then holds a list. */
const LISTS: Partial<Record<Dim, string>> = { industry: "industries", province: "provinces" };
export type Prepared = { columns: Map<string, number>; rows: Cell[][]; regionOf: Map<string, string> };
export const prepare = (table: FactTable | undefined, provinces: Model["dimensions"]["province"]): Prepared | null =>
  table ? { columns: new Map(table.columns.map((c, i) => [c, i])), rows: table.rows, regionOf: new Map(provinces.map((p) => [String(p.id), p.region])) } : null;

const text = (v: Cell | undefined) => (v == null ? "" : String(v));
/** The value, or values, of one dimension in a row; null when the table does not know the dimension. */
export function reader(t: Prepared, dim: Dim): ((row: Cell[]) => string[]) | null {
  const list = LISTS[dim] ? t.columns.get(LISTS[dim]!) : undefined, at = t.columns.get(dim);
  if (at != null) return (row) => [text(row[at])];
  if (list != null) return (row) => { const v = row[list] as number[] | null; return v?.length ? [...new Set(v.map(String))] : [""]; };
  if (dim === "region") { const province = reader(t, "province"); return province && ((row) => [...new Set(province(row).map((p) => t.regionOf.get(p) ?? ""))]); }
  return null;
}
export const knows = (t: Prepared | null, dim: Dim) => !!t && reader(t, dim) != null;
/** Dimensions in use that this table does not have, so its figures do not follow them. */
export const ignored = (t: Prepared | null, selection: Selection): Dim[] => (t ? DIMS.filter((d) => selection[d]?.length && !knows(t, d)) : []);

export type Span = "now" | "before";
/** Rows of the period (or the one before) that match. `except`: a chart is not narrowed by its own dimension, it marks the choice instead. */
export function match(t: Prepared | null, selection: Selection, options: { except?: Dim[]; span?: Span } = {}): Cell[][] {
  if (!t) return [];
  const { except = [], span = "now" } = options, now = t.columns.get("now");
  const tests: ((row: Cell[]) => boolean)[] = [];
  if (now != null) { const wanted = span === "now" ? 1 : 0; tests.push((row) => row[now] === wanted); }
  for (const dim of DIMS) {
    const wanted = selection[dim];
    // A day of this period does not exist in the one before.
    if (!wanted?.length || except.includes(dim) || (dim === "bucket" && span === "before")) continue;
    const read = reader(t, dim), set = new Set(wanted);
    if (read) tests.push((row) => read(row).some((v) => set.has(v)));
  }
  return t.rows.filter((row) => tests.every((ok) => ok(row)));
}
export function sum(t: Prepared | null, rows: Cell[][], measure: string): number {
  const at = t?.columns.get(measure);
  return at == null ? 0 : rows.reduce((n, row) => n + (row[at] as number), 0);
}
/** Totals of several measures for every value of a dimension. Someone with two wishes counts under both, so these do not add up to the total. */
export function groupBy<M extends string>(t: Prepared | null, rows: Cell[][], dim: Dim, measures: readonly M[]): Map<string, Record<M, number>> {
  const out = new Map<string, Record<M, number>>(), read = t && reader(t, dim);
  if (!t || !read) return out;
  const at = measures.map((m) => t.columns.get(m) ?? -1);
  for (const row of rows) for (const key of read(row)) {
    let total = out.get(key);
    if (!total) out.set(key, (total = Object.fromEntries(measures.map((m) => [m, 0])) as Record<M, number>));
    measures.forEach((m, i) => { if (at[i]! >= 0) total[m] += row[at[i]!] as number; });
  }
  return out;
}

/** A plain click chooses one value, or lets go of it; with Ctrl or in a list of tick boxes it is added to the others. */
export function toggle(selection: Selection, dim: Dim, values: string[], add: boolean): Selection {
  const old = selection[dim] ?? [], all = values.every((v) => old.includes(v));
  const next = add ? (all ? old.filter((v) => !values.includes(v)) : [...new Set([...old, ...values])]) : all && old.length === values.length ? [] : values;
  const { [dim]: _gone, ...rest } = selection;
  return next.length ? { ...rest, [dim]: next } : rest;
}

// ── In the address ──
const pack = (v: string) => (v === "" ? "_" : v === "_" ? "%5F" : encodeURIComponent(v).replace(/[.!'()*~]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`));
/** Letters, digits, "%", "." and "," only, which is what a saved report may hold: `industry.3.5,level.senior`. */
export const writeSelection = (s: Selection) => DIMS.filter((d) => s[d]?.length).map((d) => [d, ...s[d]!.map(pack)].join(".")).join(",");
export function readSelection(value: string | undefined): Selection {
  const out: Selection = {};
  for (const part of (value ?? "").split(",")) {
    const [dim, ...values] = part.split(".");
    if (!DIMS.includes(dim as Dim) || !values.length) continue;
    try { out[dim as Dim] = values.filter(Boolean).map((v) => (v === "_" ? "" : decodeURIComponent(v))); } catch { /* not written by this page */ }
  }
  return out;
}
