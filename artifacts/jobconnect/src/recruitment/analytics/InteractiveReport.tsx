/**
 * Báo cáo tương tác, dựng theo cách làm việc của Power BI (specs/10-thong-ke-tuyen-dung.md, phần L): một mô hình dữ liệu, các trang báo cáo,
 * ngăn lọc, và bấm vào biểu đồ nào thì các biểu đồ khác lọc theo. All figures on a page come from one answer of /analytics/model.
 */
import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Download, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { LEVEL_LABEL, inputClass } from "../shared";
import { Loaded } from "./CompanyReport";
import { REGION_LABEL } from "./DimensionReport";
import { COLORS, REST } from "./charts";
import { KIND_LABEL, SOURCE_LABEL, day, exportWorkbook, num, pct, useReport, type Filters, type Sheet, type Source } from "./data";
import ModelView from "./ModelView";
import { DIMS, groupBy, ignored, knows, match, prepare, readSelection, sum, toggle, writeSelection, type Cell, type Dim, type FactName, type Model, type Prepared, type Selection } from "./model";
import { PickBars, PickMatrix, PickPairs, PickTime, Tree, type Board, type Item } from "./model-visuals";
import { Card, FunnelChart, NoData, TrackingNote, bucketLabel, type FilterState } from "./parts";
import { KpiTiles, ProvinceMap, Sankey, slugOf, type Flow } from "./visuals";

export const DIM_LABEL: Record<Dim, string> = { industry: "Ngành nghề", group: "Nhóm vị trí", level: "Cấp bậc", region: "Vùng", province: "Tỉnh thành", kind: "Loại tin", managed: "Người quản lý tin", source: "Nguồn", outcome: "Kết quả hồ sơ", salary_band: "Mức lương", term: "Từ khóa", bucket: "Thời gian" };
const OUTCOME: Record<string, string> = { hired: "Được tuyển", open: "Đang xử lý", rejected: "Không đạt", withdrawn: "Ứng viên rút" };
const BANDS: Record<string, string> = { under_10: "Dưới 10 triệu", "10_15": "10 đến 15 triệu", "15_20": "15 đến 20 triệu", "20_30": "20 đến 30 triệu", "30_plus": "Từ 30 triệu", none: "Thỏa thuận" };
const UNKNOWN: Partial<Record<Dim, string>> = { province: "Chưa ghi địa điểm", region: "Chưa ghi địa điểm", source: "Chưa xác định", term: "Từ khóa ít người tìm", level: "Chưa ghi cấp bậc" };
const LEVELS = Object.keys(LEVEL_LABEL);
const FACT_LABEL: Record<FactName, string> = { applications: "hồ sơ", engagement: "lượt xem", postings: "tin đăng", demand: "tin đang hiển thị", searches: "lượt tìm việc", supply: "ứng viên" };

const PAGES = [["luong", "Luồng tuyển dụng", "Ứng viên đến từ đâu, vào ngành nào và đi được đến bước nào?"], ["nhu-cau", "Nhu cầu thông tin", "Người tìm việc đang tìm gì, và C-Co đã có đủ tin cho họ chưa?"], ["thi-truong", "Thị trường", "Ngành nào, ở đâu đang cần người, và có đủ ứng viên không?"], ["mo-hinh", "Mô hình dữ liệu", "Các bảng số liệu nối với nhau thế nào?"]] as const;
type Page = (typeof PAGES)[number][0];
/** What the filter pane offers on each page, and which figure stands beside every choice. */
const PANE: Record<Exclude<Page, "mo-hinh">, { table: FactName; measure: string; dims: Dim[] }> = {
  luong: { table: "applications", measure: "applications", dims: ["industry", "group", "level", "region", "province", "source", "outcome", "kind", "managed"] },
  "nhu-cau": { table: "searches", measure: "searches", dims: ["industry", "group", "level", "region", "province", "source", "kind"] },
  "thi-truong": { table: "demand", measure: "openings", dims: ["industry", "group", "level", "region", "province", "salary_band", "kind", "managed"] },
};

export default function InteractiveReport({ source, filters, state, platform }: { source: Source; filters: Partial<Filters> & Record<string, string | undefined>; state: FilterState; /** With searches and reachable people. */ platform?: boolean }) {
  // Who reads it decides nothing here: a company simply receives no searches and no people.
  const query = useReport<Model>(source, "model", { ...filters, basis: undefined });
  return <Loaded query={query}>{(model) => <Report model={model} state={state} platform={!!platform} />}</Loaded>;
}

const PLURAL: Dim[] = ["bucket"];
function Report({ model, state, platform }: { model: Model; state: FilterState; platform: boolean }) {
  const pages = PAGES.filter(([key]) => platform || key === "luong" || key === "mo-hinh"), page = (pages.find(([key]) => key === state.get("trang")) ?? pages[0]!)[0];
  const written = state.get("loc"), selection = useMemo(() => readSelection(written), [written]);
  const tables = useMemo(() => Object.fromEntries((Object.keys(FACT_LABEL) as FactName[]).map((f) => [f, prepare(model.facts[f], model.dimensions.province)])) as Record<FactName, Prepared | null>, [model]);
  const names = useMemo(() => Object.fromEntries((["industry", "group", "province"] as const).map((d) => [d, new Map(model.dimensions[d].map((x) => [String(x.id), x.name]))])) as Record<"industry" | "group" | "province", Map<string, string>>, [model]);
  const nameOf = (dim: Dim, key: string): string => {
    if (key === "") return UNKNOWN[dim] ?? "Chưa phân loại";
    switch (dim) {
      case "industry": case "group": case "province": return names[dim].get(key) ?? "Chưa phân loại";
      case "level": return LEVEL_LABEL[key as keyof typeof LEVEL_LABEL] ?? key;
      case "region": return REGION_LABEL[key] ?? key;
      case "kind": return KIND_LABEL[key] ?? key;
      case "managed": return key === "1" ? "Có người quản lý" : "Chưa có tài khoản";
      case "source": return SOURCE_LABEL[key] ?? key;
      case "outcome": return OUTCOME[key] ?? key;
      case "salary_band": return BANDS[key] ?? key;
      case "bucket": return bucketLabel(key);
      default: return key;
    }
  };
  const select = (next: Selection) => state.set({ loc: writeSelection(next) || undefined });
  const board: Board = {
    selection, nameOf, pick: (dim, values, add) => select(toggle(selection, dim, values, add)), pickAll: (choices, add) => select(choices.reduce((s, [dim, values]) => toggle(s, dim, values, add), selection)),
    unaffected: (table) => { const left = ignored(tables[table], selection); return left.length ? `Không lọc theo ${left.map((d) => DIM_LABEL[d].toLowerCase()).join(", ")}` : null; },
  };
  const [pane, setPane] = useState(false);
  const used = DIMS.filter((d) => selection[d]?.length), view: View = { model, tables, board, select };
  return (
    <div>
      <div role="tablist" aria-label="Trang báo cáo" className="flex gap-1 overflow-x-auto border-b border-slate-300 print:hidden">{pages.map(([key, label]) => (
        <button key={key} type="button" role="tab" aria-selected={key === page} onClick={() => state.set({ trang: key === pages[0]![0] ? undefined : key })} className={`shrink-0 rounded-t-lg border border-b-0 px-4 py-2.5 text-sm font-semibold ${key === page ? "border-slate-300 bg-white text-slate-900 shadow-[inset_0_3px_0_#bd1e46]" : "border-transparent text-slate-600 hover:bg-white/70"}`}>{label}</button>))}</div>
      <p className="mt-3 text-sm text-slate-600">{PAGES.find(([key]) => key === page)![2]}</p>
      {page === "mo-hinh" ? <div className="mt-3"><ModelView model={model} /></div> : <>
        <div className="sticky top-0 z-20 -mx-1 my-2 flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f6f8]/95 px-1 py-1.5 backdrop-blur print:static" aria-live="polite">
          <button type="button" aria-expanded={pane} onClick={() => setPane(!pane)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 xl:hidden print:hidden"><SlidersHorizontal aria-hidden className="h-4 w-4" />Ngăn lọc{used.length > 0 && ` (${used.length})`}</button>
          {used.map((d) => <button key={d} type="button" onClick={() => select({ ...selection, [d]: undefined })} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#2a78d6] bg-[#eef5fd] px-3 py-1 text-xs text-slate-900"><span className="truncate">{DIM_LABEL[d]}: <b>{selection[d]!.length > 2 && !PLURAL.includes(d) ? `${selection[d]!.length} mục` : selection[d]!.map((v) => nameOf(d, v)).join(", ")}</b></span><X className="h-3.5 w-3.5 shrink-0" aria-label={`Bỏ lọc ${DIM_LABEL[d].toLowerCase()}`} /></button>)}
          {used.length ? <button type="button" onClick={() => select({})} className="text-xs font-semibold text-slate-700 underline print:hidden">Bỏ tất cả</button> : <span className="text-xs text-slate-600">Bấm vào một cột, dải hoặc tỉnh để lọc cả trang. Giữ Ctrl để chọn nhiều.</span>}
          <span className="ml-auto print:hidden"><ExportButton view={view} page={page} /></span>
        </div>
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_16rem]">
          <div className={`xl:order-2 xl:sticky xl:top-14 xl:block print:hidden ${pane ? "" : "hidden"}`}><FilterPane view={view} page={page} /></div>
          <div className="min-w-0 space-y-4 xl:order-1">{page === "luong" ? <FlowPage {...view} platform={platform} /> : page === "nhu-cau" ? <NeedsPage {...view} /> : <MarketPage {...view} />}</div>
        </div>
      </>}
    </div>
  );
}
type View = { model: Model; tables: Record<FactName, Prepared | null>; board: Board; select: (next: Selection) => void };
const Row = ({ children }: { children: ReactNode }) => <div className="grid gap-4 lg:grid-cols-12">{children}</div>;
const Half = ({ children, span = "lg:col-span-6" }: { children: ReactNode; span?: string }) => <div className={`min-w-0 [&>section]:h-full ${span}`}>{children}</div>;
const S4 = "lg:col-span-4", S5 = "lg:col-span-5", S7 = "lg:col-span-7", S8 = "lg:col-span-8";
const rate = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : null);
/** Few cases make a rate jump; it is written, and marked. */
const MIN_CASES = 20;
const rated = (part: number, whole: number, what: string) => (whole ? `${pct(rate(part, whole))} ${what}${whole < MIN_CASES ? " (mẫu nhỏ)" : ""}` : undefined);

/** Every day or month of the period, quiet ones too. */
function bucketsOf(model: Model): string[] {
  const out: string[] = [], { from, to } = model.period;
  if (model.unit === "day") for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  else for (let y = Number(from.slice(0, 4)), m = Number(from.slice(5, 7)); ; m === 12 ? (y++, (m = 1)) : m++) { const b = `${y}-${String(m).padStart(2, "0")}`; if (b > to.slice(0, 7)) break; out.push(b); }
  return out;
}
/** The helpers every page works with, bound to one table. */
function on(view: View, name: FactName) {
  const t = view.tables[name], { selection } = view.board;
  const total = (measure: string, extra: Selection = {}, before = false) => sum(t, match(t, { ...selection, ...extra }, { span: before ? "before" : "now" }), measure);
  /** Totals by a dimension; its own choice does not narrow it. */
  const by = <M extends string>(dim: Dim, measures: readonly M[], also: Dim[] = []) => groupBy(t, match(t, selection, { except: [dim, ...also] }), dim, measures);
  const time = (measure: string) => { const found = by("bucket", [measure]); return bucketsOf(view.model).map((bucket) => ({ bucket, value: found.get(bucket)?.[measure] ?? 0 })); };
  return { t, total, by, time };
}
const ordered = (found: Map<string, unknown>, order: string[]) => [...order.filter((k) => found.has(k)), ...[...found.keys()].filter((k) => !order.includes(k))];
const itemsOf = <R extends Record<string, number>>(found: Map<string, R>, measure: keyof R & string, note?: (r: NoInfer<R>) => string | undefined): Item[] => [...found].map(([key, r]) => ({ key, value: r[measure]!, note: note?.(r) }));

function PlaceMap({ view, title, hint, table, measures }: { view: View; title: string; hint?: ReactNode; table: FactName; measures: { key: string; label: string; unit: string }[] }) {
  // A region is a choice of provinces, so the map shows all of them and marks the ones inside.
  const { board, model } = view, found = on(view, table).by("province", measures.map((m) => m.key), ["region"]), regions = board.selection.region;
  const picked = board.selection.province ?? (regions ? model.dimensions.province.filter((p) => regions.includes(p.region)).map((p) => String(p.id)) : undefined);
  // Outlines can stand for two entries of the catalogue; a click takes both.
  const same = (key: string) => { const slug = slugOf(board.nameOf("province", key)); return model.dimensions.province.filter((p) => slugOf(p.name) === slug).map((p) => String(p.id)); };
  return <ProvinceMap title={title} hint={hint} places={[...found].map(([key, values]) => ({ key: key || null, name: key ? board.nameOf("province", key) : null, values }))} measures={measures} picked={picked} onPick={(key) => board.pick("province", same(key), false)} />;
}

// ── Trang 1: luồng tuyển dụng ──
const SOURCE_COLOR: Record<string, string> = { website: COLORS[0]!, google: COLORS[1]!, zalo: COLORS[2]!, facebook: COLORS[3]!, tiktok: COLORS[4]! };
const STEPS = [["sent", "applications"], ["valid", "valid"], ["interviewed", "interviewed"], ["offered", "offered"], ["hired", "hired"]] as const;
const STEP_NAME = { sent: "Đã nộp hồ sơ", valid: "CV đạt yêu cầu", interviewed: "Đã phỏng vấn", offered: "Nhận offer", hired: "Được tuyển" };
const FLOW_MEASURES = [["applications", "Hồ sơ", "hồ sơ"], ["interviewed", "Đã phỏng vấn", "hồ sơ"], ["hired", "Được tuyển", "hồ sơ"]] as const;
const small = `${inputClass} !w-auto !py-1.5 text-xs`;

function FlowPage({ platform, ...view }: View & { platform: boolean }) {
  const { board, model } = view, sent = on(view, "applications"), seen = on(view, "engagement"), [measure, setMeasure] = useState<(typeof FLOW_MEASURES)[number][0]>("applications");
  const looked = { managed: ["1"] }, base = sent.total("applications", looked), counts = STEPS.map(([step, key]) => ({ step, count: sent.total(key, looked) }));
  const picked = FLOW_MEASURES.find(([key]) => key === measure)!, open = !board.selection.managed || board.selection.managed.includes("1");
  const of = platform ? "hồ sơ ở tin có người quản lý" : "số hồ sơ đã nộp";
  const chooser = <select aria-label="Chỉ tiêu" className={small} value={measure} onChange={(e) => setMeasure(e.target.value as typeof measure)}>{FLOW_MEASURES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>;
  const hires = (r: { applications: number; hired: number }) => rated(r.hired, r.applications, "được tuyển");
  const sources = sent.by("source", ["applications", "interviewed", "hired"]), industries = sent.by("industry", ["applications", "interviewed", "hired"]), levels = sent.by("level", ["applications", "interviewed", "hired"]);
  return <>
    <TrackingNote head={model} />
    <KpiTiles items={[
      { label: "Lượt xem tin", value: seen.t && model.tracking.since ? seen.total("views") : null, before: model.tracking.since && model.previous_period.from >= model.tracking.since ? seen.total("views", {}, true) : undefined, trend: seen.time("views").map((p) => p.value), note: board.unaffected("engagement") },
      { label: "Hồ sơ ứng tuyển", value: sent.total("applications"), before: board.selection.bucket ? undefined : sent.total("applications", {}, true), trend: sent.time("applications").map((p) => p.value) },
      { label: "Hồ sơ đã phỏng vấn", value: sent.total("interviewed"), note: rated(counts[2]!.count, base, of) },
      { label: "Hồ sơ được tuyển", value: sent.total("hired"), note: open ? rated(counts[4]!.count, base, of) : undefined },
    ]} />
    <Row>
      <Half span={S7}><FlowSankey view={view} /></Half>
      <Half span={S5}><Card title="Hồ sơ đi được đến đâu" hint={`Hồ sơ nộp trong kỳ, tính đến hôm nay.${platform ? " Chỉ gồm tin có người quản lý, vì tin chưa có tài khoản thì không ai xử lý hồ sơ." : ""}`}>
        {counts[0]!.count && open ? <FunnelChart narrow base="hồ sơ" labels={STEP_NAME} steps={counts.map((s, i) => ({ ...s, percent_of_first: rate(s.count, base), percent_of_previous: i ? rate(s.count, counts[i - 1]!.count) : null, drop_off_rate: i && counts[i - 1]!.count >= s.count ? rate(counts[i - 1]!.count - s.count, counts[i - 1]!.count) : null }))} /> : <p className="grid min-h-40 place-items-center"><NoData>Không có hồ sơ nào trong phạm vi đang chọn</NoData></p>}</Card></Half>
    </Row>
    <FlowTree view={view} />
    <Row>
      <Half span={S7}><PickTime title={picked[1]} hint={`Theo ngày nộp hồ sơ.${model.unit === "day" ? "" : " Mỗi cột là một tháng."}`} points={sent.time(measure)} unit={picked[2]} board={board} table="applications" control={chooser} /></Half>
      <Half span={S5}><PickBars title={`${picked[1]} theo nguồn`} dim="source" items={itemsOf(sources, measure, hires)} unit={picked[2]} board={board} table="applications" /></Half>
    </Row>
    <div className="grid gap-4 lg:grid-cols-3">
      <PickBars title={`${picked[1]} theo ngành`} dim="industry" items={itemsOf(industries, measure, hires)} unit={picked[2]} board={board} table="applications" />
      <PickBars title={`${picked[1]} theo cấp bậc`} dim="level" keepOrder items={ordered(levels, LEVELS).map((key) => ({ key, value: levels.get(key)![measure], note: hires(levels.get(key)!) }))} unit={picked[2]} board={board} table="applications" />
      <PlaceMap view={view} title="Nơi làm việc của tin được ứng tuyển" table="applications" measures={[...FLOW_MEASURES].map(([key, label, unit]) => ({ key, label, unit }))} />
    </div>
  </>;
}
const OTHER = "~";
function FlowSankey({ view: { tables, board } }: { view: View }) {
  const t = tables.applications, rows = match(t, board.selection), industries = [...groupBy(t, rows, "industry", ["applications"])].sort((a, b) => b[1].applications - a[1].applications).map(([k]) => k);
  const kept = industries.length > 7 ? industries.slice(0, 6) : industries, rest = industries.slice(kept.length);
  const at = (c: string) => t?.columns.get(c) ?? -1, cell = (row: Cell[], c: string) => (row[at(c)] == null ? "" : String(row[at(c)])), sourceOf = (k: string) => (SOURCE_COLOR[k] ? k : OTHER);
  const flows = new Map<string, Flow>();
  for (const row of rows) {
    const from = sourceOf(cell(row, "source")), industry = cell(row, "industry"), via = kept.includes(industry) ? `i${industry}` : OTHER, to = cell(row, "outcome"), id = `${from}|${via}|${to}`, value = row[at("applications")] as number;
    const flow = flows.get(id); if (flow) flow.value += value; else flows.set(id, { from, via, to, value });
  }
  const others = [...new Set(rows.map((r) => cell(r, "source")))].filter((k) => !SOURCE_COLOR[k]);
  const valuesOf = (side: "from" | "via" | "to", key: string): [Dim, string[]] => side === "from" ? ["source", key === OTHER ? others : [key]] : side === "via" ? ["industry", key === OTHER ? rest : [key.slice(1)]] : ["outcome", [key]];
  return <Sankey title="Từ nguồn đến ngành và kết quả" hint="Mỗi dải là số hồ sơ nộp trong kỳ. Kết quả là tình trạng lúc này." unit="hồ sơ" flows={[...flows.values()]} empty="Không có hồ sơ nào trong phạm vi đang chọn"
    left={[...Object.keys(SOURCE_COLOR).map((k) => ({ key: k, label: board.nameOf("source", k), color: SOURCE_COLOR[k]! })), { key: OTHER, label: "Nguồn khác, chưa rõ", color: REST }]}
    middle={[...kept.map((k) => ({ key: `i${k}`, label: board.nameOf("industry", k), color: "#475467" })), { key: OTHER, label: `${num(rest.length)} ngành khác`, color: "#98a2b3" }]}
    right={[["hired", COLORS[1]!], ["open", COLORS[0]!], ["rejected", "#98a2b3"], ["withdrawn", "#c3cad5"]].map(([key, color]) => ({ key: key!, label: OUTCOME[key!]!, color: color! }))}
    onPick={(side, key, add) => { const [dim, values] = valuesOf(side, key); if (values.length) board.pick(dim, values, add); }} />;
}
const TREE_DIMS: Dim[] = ["source", "industry", "level", "province", "group", "region", "kind", "outcome"];
function FlowTree({ view }: { view: View }) {
  const { board, tables, select } = view, [measure, setMeasure] = useState<"applications" | "hired">("applications"), t = tables.applications, rows = match(t, board.selection);
  const inside = (path: [Dim, string][]) => match(t, path.reduce<Selection>((s, [d, v]) => ({ ...s, [d]: [v] }), board.selection));
  return <Tree title="Cây phân rã" hint="Tách một con số ra từng tầng để thấy phần nào tạo nên nó. Bấm một nhánh để đi tiếp, đổi cách chia ở đầu mỗi cột." board={board} total={sum(t, rows, measure)} totalNote={measure === "hired" ? "hồ sơ được tuyển" : "hồ sơ"}
    dims={TREE_DIMS.map((key) => ({ key, label: DIM_LABEL[key] }))} split={(path, by) => [...groupBy(t, inside(path), by, ["applications", "hired"])].map(([key, r]) => ({ key, value: r[measure], note: measure === "hired" ? undefined : `${num(r.hired)} tuyển` }))}
    measure={<select aria-label="Con số cần tách" className={small} value={measure} onChange={(e) => setMeasure(e.target.value as typeof measure)}><option value="applications">Hồ sơ</option><option value="hired">Được tuyển</option></select>}
    onApply={(path) => select(path.reduce<Selection>((s, [d, v]) => ({ ...s, [d]: [v] }), board.selection))} />;
}

// ── Trang 2: nhu cầu thông tin ──
/** Interest is well ahead of the openings on offer, or well behind them. */
const GAP_POINTS = 5;
function NeedsPage(view: View) {
  const { board, model, tables } = view, asked = on(view, "searches"), seen = on(view, "engagement"), offer = on(view, "demand");
  const total = asked.total("searches"), empty = asked.total("empty"), views = seen.total("views"), openings = offer.total("openings");
  const terms = [...asked.by("term", ["searches", "empty"])].filter(([key]) => key), missing = (r: { searches: number; empty: number }) => (r.empty ? rated(r.empty, r.searches, "không có tin nào") : undefined);
  const bySeen = seen.by("industry", ["views"]), byOffer = offer.by("industry", ["openings"]), allViews = [...bySeen.values()].reduce((n, r) => n + r.views, 0), allOpenings = [...byOffer.values()].reduce((n, r) => n + r.openings, 0);
  const share = (n: number, of: number) => (of ? Math.round((n / of) * 1000) / 10 : 0);
  const gaps = [...new Set([...bySeen.keys(), ...byOffer.keys()])].map((key) => { const a = share(bySeen.get(key)?.views ?? 0, allViews), b = share(byOffer.get(key)?.openings ?? 0, allOpenings); return { key, a, b, note: a - b >= GAP_POINTS ? "Nhiều người xem, ít chỗ tuyển" : b - a >= GAP_POINTS ? "Nhiều chỗ tuyển, ít người xem" : undefined }; }).sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b));
  const fields = (["industry", "group", "province", "level"] as const).map((dim) => { const rows = match(tables.searches, board.selection), found = groupBy(tables.searches, rows, dim, ["searches"]); return [dim, total - (found.get("")?.searches ?? 0)] as const; });
  return <>
    {!model.searching.complete && <p role="note" className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">Lượt tìm việc được ghi nhận từ ngày {day(model.searching.since)}, nên phần trước ngày đó trong kỳ này không có số.</p>}
    <KpiTiles items={[
      { label: "Lượt tìm việc", value: total, before: board.selection.bucket || model.previous_period.from < model.searching.since ? undefined : asked.total("searches", {}, true), trend: asked.time("searches").map((p) => p.value) },
      { label: "Tìm không ra tin nào", value: rate(empty, total), text: pct(rate(empty, total)), note: total ? `${num(empty)} trên ${num(total)} lượt tìm` : undefined },
      { label: "Lượt xem tin", value: model.tracking.since ? views : null, trend: seen.time("views").map((p) => p.value), note: board.unaffected("engagement") },
      { label: "Lượt xem trên mỗi chỗ tuyển", value: openings ? Math.round((views / openings) * 10) / 10 : null, note: `${num(openings)} chỗ đang tuyển lúc này` },
    ]} />
    <Row>
      <Half span={S7}><PickBars title="Từ khóa được tìm nhiều" hint={`Chỉ hiện từ khóa có từ ${model.rules.term_min_people} người tìm trong kỳ, để không lộ ai đang tìm gì.`} dim="term" items={terms.map(([key, r]) => ({ key, value: r.searches, note: missing(r) }))} unit="lượt tìm" board={board} table="searches" limit={10} empty={total ? "Chưa có từ khóa nào đủ số người tìm" : "Chưa có lượt tìm nào trong phạm vi đang chọn"} /></Half>
      <Half span={S5}><PickPairs title="Ngành được quan tâm và ngành đang tuyển" hint="Tỷ trọng của từng ngành trong lượt xem của kỳ và trong số chỗ đang tuyển lúc này." dim="industry" items={gaps} labels={["Lượt xem", "Chỗ đang tuyển"]} text={pct} board={board} note={board.unaffected("demand")} limit={7} /></Half>
    </Row>
    <Row>
      <Half span={S7}><PickTime title="Lượt tìm việc" points={asked.time("searches")} unit="lượt" board={board} table="searches" /></Half>
      <Half span={S5}><Card title="Người tìm lọc theo điều gì" hint="Một lượt tìm có thể dùng nhiều điều kiện. Chọn nhiều giá trị cùng lúc được tính là không chọn riêng giá trị nào."><ul className="space-y-3 text-sm">{([["term", asked.total("typed")], ...fields] as const).map(([dim, n]) => (
        <li key={dim}><span className="flex justify-between gap-3"><span className="font-medium text-slate-800">{dim === "term" ? "Gõ từ khóa" : `Chọn ${DIM_LABEL[dim].toLowerCase()}`}</span><span className="tabular-nums text-slate-700"><b className="text-slate-900">{pct(rate(n, total) ?? 0)}</b> · {num(n)} lượt</span></span><span aria-hidden className="mt-1 block h-2 rounded bg-slate-100"><span className="block h-full rounded" style={{ width: `${rate(n, total) ?? 0}%`, background: COLORS[0] }} /></span></li>))}</ul></Card></Half>
    </Row>
    <div className="grid gap-4 lg:grid-cols-3">
      {(["industry", "province", "source"] as const).map((dim) => { const found = asked.by(dim, ["searches", "empty"], dim === "province" ? ["region"] : []); if (dim !== "source") found.delete(""); return <PickBars key={dim} title={`Tìm theo ${DIM_LABEL[dim].toLowerCase()}`} hint={dim === "source" ? "Trang đưa người tìm đến C-Co." : `Chỉ các lượt tìm có chọn đúng một ${dim === "industry" ? "ngành" : "tỉnh thành"}.`} dim={dim} items={itemsOf(found, "searches", missing)} unit="lượt tìm" board={board} table="searches" />; })}
    </div>
  </>;
}

// ── Trang 3: thị trường ──
const PAIR_MIN = 5;
function MarketPage(view: View) {
  const { board, model } = view, offer = on(view, "demand"), people = on(view, "supply"), fresh = on(view, "postings");
  const openings = offer.total("openings"), reachable = people.total("people"), want = offer.by("industry", ["openings"]), have = people.by("industry", ["people"]);
  const pairs = [...new Set([...want.keys(), ...have.keys()])].filter(Boolean).map((key) => { const a = want.get(key)?.openings ?? 0, b = have.get(key)?.people ?? 0; return { key, a, b, note: a >= PAIR_MIN && b < a ? `Thiếu ${num(a - b)} người so với số chỗ` : a >= PAIR_MIN ? `${num(Math.round((b / a) * 10) / 10)} người mỗi chỗ` : undefined }; }).sort((x, y) => y.a - x.a || y.b - x.b);
  const industries = offer.by("industry", ["openings"], ["level"]), t = offer.t, cells = new Map<string, number>(), levels = offer.by("level", ["openings"]), bands = offer.by("salary_band", ["openings", "jobs"]);
  const rowsKept = [...industries].sort((a, b) => b[1].openings - a[1].openings).slice(0, 8).filter(([, r]) => r.openings).map(([k]) => k);
  const narrow = match(t, board.selection, { except: ["industry", "level"] });
  for (const level of levels.keys()) for (const [industry, r] of groupBy(t, match(t, { ...board.selection, level: [level] }, { except: ["industry"] }), "industry", ["openings"])) cells.set(`${industry}|${level}`, r.openings);
  return <>
    <KpiTiles items={[
      { label: "Chỗ đang tuyển", value: openings, note: `${num(offer.total("jobs"))} tin đang hiển thị` },
      { label: "Ứng viên tiếp cận được", value: reachable, note: board.unaffected("supply") ?? `có hoạt động trong ${model.rules.reachable_days} ngày qua` },
      { label: "Ứng viên trên mỗi chỗ tuyển", value: openings ? Math.round((reachable / openings) * 10) / 10 : null, note: openings && reachable < openings ? "Ít người hơn số chỗ" : undefined },
      { label: "Chỗ tuyển mới trong kỳ", value: fresh.total("openings"), before: board.selection.bucket ? undefined : fresh.total("openings", {}, true), trend: fresh.time("openings").map((p) => p.value) },
    ]} />
    <p className="text-xs text-slate-600">Cung và cầu là tình hình lúc này ({day(model.as_of)}), không đổi theo kỳ. Chỉ biểu đồ chỗ tuyển mới tính theo kỳ đang chọn. Số cần tuyển lấy từ tin có ghi số lượng.</p>
    <Row>
      <Half span={S7}><PickPairs title="Cần bao nhiêu người, có bao nhiêu người" hint="Một ứng viên muốn làm hai ngành được đếm ở cả hai." dim="industry" items={pairs} labels={["Chỗ đang tuyển", "Ứng viên tiếp cận được"]} board={board} note={board.unaffected("supply") && `Số ứng viên: ${board.unaffected("supply")!.toLowerCase()}`} /></Half>
      <Half span={S5}><PlaceMap view={view} title="Nơi đang cần người" table="demand" measures={[{ key: "openings", label: "Chỗ đang tuyển", unit: "chỗ" }, { key: "jobs", label: "Tin đang hiển thị", unit: "tin" }]} /></Half>
    </Row>
    <Row>
      <Half span={S8}><PickMatrix title="Chỗ đang tuyển theo ngành và cấp bậc" hint={`${rowsKept.length < industries.size ? `${rowsKept.length} ngành có nhiều chỗ nhất. ` : ""}Bấm vào một ô để chọn cả ngành và cấp bậc.`} row="industry" column="level" rows={rowsKept} columns={narrow.length ? ordered(levels, LEVELS) : []} cells={cells} unit="chỗ" board={board} table="demand" /></Half>
      <Half span={S4}><PickBars title="Chỗ đang tuyển theo mức lương" hint="Điểm giữa khoảng lương ghi trên tin, mỗi tháng." dim="salary_band" keepOrder items={ordered(bands, Object.keys(BANDS)).map((key) => ({ key, value: bands.get(key)!.openings, note: `${num(bands.get(key)!.jobs)} tin` }))} unit="chỗ" board={board} table="demand" /></Half>
    </Row>
    <Row>
      <Half span={S7}><PickTime title="Chỗ tuyển mới" hint="Theo ngày đăng tin." points={fresh.time("openings")} unit="chỗ" board={board} table="postings" /></Half>
      <Half span={S5}><PickBars title="Chỗ đang tuyển theo nhóm vị trí" dim="group" items={itemsOf(offer.by("group", ["openings", "jobs"]), "openings", (r) => `${num(r.jobs)} tin`)} unit="chỗ" board={board} table="demand" limit={6} /></Half>
    </Row>
  </>;
}

// ── Ngăn lọc ──
const ORDER: Partial<Record<Dim, string[]>> = { level: LEVELS, salary_band: Object.keys(BANDS), outcome: Object.keys(OUTCOME) };
function FilterPane({ view, page }: { view: View; page: Exclude<Page, "mo-hinh"> }) {
  const { table, measure, dims } = PANE[page], facts = on(view, table);
  return (
    <aside aria-label="Ngăn lọc" className="rounded-2xl border border-slate-200 bg-white xl:max-h-[calc(100vh-5rem)] xl:overflow-y-auto">
      <p className="border-b border-slate-200 px-4 py-3 text-sm font-bold text-slate-900">Bộ lọc<span className="block text-xs font-normal text-slate-500">Số bên phải là {FACT_LABEL[table] === "tin đang hiển thị" ? "số chỗ đang tuyển" : `số ${FACT_LABEL[table]}`}.</span></p>
      {dims.filter((d) => knows(facts.t, d)).map((dim, i) => <Slicer key={`${page}${dim}`} dim={dim} open={i < 2 || !!view.board.selection[dim]} board={view.board} found={facts.by(dim, [measure], dim === "province" ? ["region"] : dim === "region" ? ["province"] : [])} measure={measure} chosenOnly={table === "searches" && dim !== "source"} />)}
    </aside>
  );
}
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
function Slicer({ dim, open: initially, board, found: given, measure, chosenOnly }: { /** In searches an empty value means the filter was not used, which is no choice to offer. */ chosenOnly?: boolean; dim: Dim; open: boolean; board: Board; found: Map<string, Record<string, number>>; measure: string }) {
  const found = new Map([...given].filter(([k]) => k || !chosenOnly));
  const [open, setOpen] = useState(initially), [q, setQ] = useState(""), chosen = board.selection[dim] ?? [];
  const keys = [...new Set([...found.keys(), ...chosen])], order = ORDER[dim];
  keys.sort((a, b) => (order ? order.indexOf(a) - order.indexOf(b) : (found.get(b)?.[measure] ?? 0) - (found.get(a)?.[measure] ?? 0)));
  const shown = keys.filter((k) => !q || fold(board.nameOf(dim, k)).includes(fold(q)));
  if (keys.length < 2 && !chosen.length) return null;
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm font-semibold text-slate-800">{DIM_LABEL[dim]}<span className="flex items-center gap-1.5">{chosen.length > 0 && <span className="rounded-full bg-[#2a78d6] px-1.5 text-xs font-bold text-white">{chosen.length}</span>}<ChevronDown aria-hidden className={`h-4 w-4 text-slate-500 ${open ? "rotate-180" : ""}`} /></span></button>
      {open && <div className="px-3 pb-3">
        {keys.length > 10 && <input aria-label={`Tìm trong ${DIM_LABEL[dim].toLowerCase()}`} placeholder="Tìm" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputClass} mb-1.5 !h-8 text-xs`} />}
        <ul className="max-h-48 overflow-y-auto">{shown.map((k) => <li key={k}><label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-[13px] hover:bg-slate-50 max-xl:min-h-11"><input type="checkbox" className="h-3.5 w-3.5 shrink-0 accent-[#2a78d6]" checked={chosen.includes(k)} onChange={() => board.pick(dim, [k], true)} /><span className="min-w-0 flex-1 truncate text-slate-800" title={board.nameOf(dim, k)}>{board.nameOf(dim, k)}</span><span className="tabular-nums text-xs text-slate-500">{num(found.get(k)?.[measure] ?? 0)}</span></label></li>)}</ul>
      </div>}
    </div>
  );
}

/** The figures behind the page, as they are filtered: one sheet per dimension. */
function ExportButton({ view, page }: { view: View; page: Page }) {
  const { toast } = useToast(), { board, model } = view;
  const columns: Record<Exclude<Page, "mo-hinh">, [FactName, string, [string, string][]][]> = {
    luong: [["applications", "Hồ sơ", [["applications", "Hồ sơ"], ["valid", "CV đạt"], ["interviewed", "Đã phỏng vấn"], ["offered", "Nhận offer"], ["hired", "Được tuyển"]]]],
    "nhu-cau": [["searches", "Tìm việc", [["searches", "Lượt tìm"], ["empty", "Không có kết quả"]]], ["engagement", "Lượt xem", [["views", "Lượt xem"], ["apply_clicks", "Bấm ứng tuyển"]]]],
    "thi-truong": [["demand", "Đang tuyển", [["openings", "Chỗ đang tuyển"], ["jobs", "Tin"]]], ["supply", "Ứng viên", [["people", "Ứng viên"]]], ["postings", "Tin mới", [["openings", "Chỗ tuyển mới"], ["jobs", "Tin mới"]]]],
  };
  async function save() {
    if (page === "mo-hinh") return;
    const used = DIMS.filter((d) => board.selection[d]?.length);
    const sheets: Sheet[] = [{ name: "Phạm vi", columns: ["Điều kiện", "Giá trị"], rows: [["Kỳ", `${day(model.period.from)} – ${day(model.period.to)}`], ...used.map((d) => [DIM_LABEL[d], board.selection[d]!.map((v) => board.nameOf(d, v)).join(", ")])] }];
    for (const [table, name, measures] of columns[page]) {
      const t = view.tables[table], rows = match(t, board.selection), without = board.unaffected(table);
      if (without) sheets[0]!.rows.push([name, without]);
      for (const dim of DIMS) if (knows(t, dim)) sheets.push({ name: `${name} - ${DIM_LABEL[dim]}`.slice(0, 31), columns: [DIM_LABEL[dim], ...measures.map(([, l]) => l)], rows: [...groupBy(t, rows, dim, measures.map(([m]) => m))].sort((a, b) => (dim === "bucket" ? a[0].localeCompare(b[0]) : b[1][measures[0]![0]]! - a[1][measures[0]![0]]!)).map(([k, r]) => [dim === "bucket" ? k : board.nameOf(dim, k), ...measures.map(([m]) => r[m]!)]) });
    }
    try { await exportWorkbook(`bao-cao-${page}_${model.period.from}_${model.period.to}`, sheets); } catch (e) { toast({ title: "Không xuất được tệp", description: e instanceof Error ? e.message : undefined, variant: "destructive" }); }
  }
  return <Button size="sm" variant="outline" onClick={() => void save()}><Download aria-hidden className="mr-1.5 h-4 w-4" />Xuất trang này</Button>;
}
