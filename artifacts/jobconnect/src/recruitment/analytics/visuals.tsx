/** Forms of the overview board that recharts does not draw: map, gauge, Sankey, cohort triangle, comparison table, tiles with a sparkline. */
import { useId, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import { inputClass } from "../shared";
import { ChartCard, type Series } from "./charts";
import { num, pct } from "./data";
import { BAD, Card, DataTable, Delta, GOOD, INK, NoData, TileIcon, bucketLabel, type StatItem } from "./parts";
import { MAP_ISLANDS, MAP_PROVINCES, MAP_VIEW } from "./vietnam-map";

/** Months or days as a bare line. A gap stays a gap. */
export function Sparkline({ values, className = "h-8 w-full" }: { values: (number | null)[]; className?: string }) {
  const fill = useId(), known = values.filter((v): v is number => v != null);
  if (known.length < 2) return <span aria-hidden className={`block ${className}`} />;
  const max = Math.max(...known), min = Math.min(0, ...known), at = (v: number, i: number): [number, number] => [(i / (values.length - 1)) * 100, 28 - ((v - min) / (max - min || 1)) * 25];
  const runs: [number, number][][] = [[]];
  values.forEach((v, i) => { if (v == null) runs.push([]); else runs.at(-1)!.push(at(v, i)); });
  const drawn = runs.filter((r) => r.length > 1), line = drawn.map((r) => `M${r.map((p) => p.join(" ")).join("L")}`).join("");
  return (
    <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className={`block ${className}`}>
      <defs><linearGradient id={fill} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={INK} stopOpacity={0.25} /><stop offset="1" stopColor={INK} stopOpacity={0} /></linearGradient></defs>
      {drawn.map((r) => <path key={r[0]!.join()} d={`M${r[0]![0]} 30L${r.map((p) => p.join(" ")).join("L")}L${r.at(-1)![0]} 30Z`} fill={`url(#${fill})`} />)}
      <path d={line} fill="none" stroke={INK} strokeWidth={1.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function KpiTiles({ items }: { items: (StatItem & { trend?: (number | null)[]; href?: string })[] }) {
  return (
    <dl className={`grid grid-cols-2 gap-3 ${items.length === 5 ? "lg:grid-cols-5 [&>div:last-child]:max-lg:col-span-2" : items.length === 4 ? "lg:grid-cols-4" : "md:grid-cols-3 2xl:grid-cols-6"}`}>{items.map((s) => (
      <div key={s.label} className="relative flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_3px_rgba(16,24,40,.06)] hover:border-slate-300">
        <div className="flex flex-1 items-start gap-3">
          <span className="hidden sm:block"><TileIcon label={s.label} className="h-11 w-11" /></span>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-600">{s.href ? <Link href={s.href} className="after:absolute after:inset-0">{s.label}</Link> : s.label}</dt>
            <dd>{s.value == null ? <NoData /> : <span className="block text-[26px] font-extrabold leading-8 tabular-nums text-slate-900">{s.text ?? num(s.value)}</span>}
              {s.value != null && <Delta now={s.value} before={s.before} lower={s.lower} />}{s.note && <span className="block text-xs text-slate-500">{s.note}</span>}</dd>
          </div>
        </div>
        {s.trend && <div className="mt-2"><Sparkline values={s.trend} /></div>}
      </div>))}</dl>
  );
}

// ── Bản đồ ──
/** One hue, light to dark; the share of the largest province at which each step begins. */
const STEPS: [number, string][] = [[0, "#d6e6f8"], [0.05, "#a9cbf0"], [0.2, "#6ea6e2"], [0.45, "#2a78d6"], [0.75, "#164a8c"]];
const EMPTY = "#eceff3";
export type Place = { name: string | null; key: string | null; values: Record<string, number> };
/** `provinces.name` to the outline it is drawn with. Bình Dương is still in the catalogue but has been part of TP.HCM since 01/07/2025. */
export const slugOf = (name: string) => { const s = name.normalize("NFD").replace(/[\u0300-\u036f.]/g, "").replace(/đ/gi, "d").toLowerCase().trim().replace(/\s+/g, "-"); return s === "tphcm" || s === "ho-chi-minh" || s === "binh-duong" ? "tp-hcm" : s; };
export function ProvinceMap({ title, hint, places, measures, onPick, picked, wide }: { /** Keys of the provinces chosen; the others are drawn paler. */ picked?: string[]; title: string; hint?: ReactNode; places: Place[]; measures: (Series & { unit: string; /** People who may appear in several provinces: merged groups cannot be added up exactly. */ people?: boolean })[]; onPick?: (key: string) => void; /** A page of its own: the list sits beside the map and is longer. */ wide?: boolean }) {
  const [key, setKey] = useState(measures[0]!.key), [over, setOver] = useState<string | null>(null);
  const measure = measures.find((m) => m.key === key) ?? measures[0]!;
  const { rows, elsewhere } = useMemo(() => {
    const found = new Map<string, { slug: string; name: string; key: string | null; value: number }>();
    let left = 0;
    for (const p of places) {
      const slug = p.name ? slugOf(p.name) : "", value = p.values[key] ?? 0;
      if (!MAP_PROVINCES.some((m) => m.slug === slug)) { left += value; continue; }
      const before = found.get(slug);
      found.set(slug, before ? { ...before, value: before.value + value, ...(p.name === "TP.HCM" ? { name: p.name, key: p.key } : {}) } : { slug, name: p.name!, key: p.key, value });
    }
    return { rows: [...found.values()].filter((r) => r.value > 0).sort((a, b) => b.value - a.value), elsewhere: left };
  }, [places, key]);
  const max = Math.max(1, ...rows.map((r) => r.value)), of = (slug: string) => rows.find((r) => r.slug === slug);
  const color = (value: number) => (value ? STEPS.findLast(([from]) => value / max >= from)![1] : EMPTY);
  const hovered = over ? of(over) : undefined, overName = hovered?.name ?? places.find((p) => p.name && slugOf(p.name) === over)?.name;
  const pale = (slug: string) => !!picked?.length && !picked.includes(of(slug)?.key ?? "");
  const pick = (slug: string) => { const k = of(slug)?.key; if (k && onPick) onPick(k); };
  return (
    <ChartCard title={title} hint={hint} empty={false} table={<DataTable rows={rows} rowKey={(r) => r.slug} columns={[{ label: "Tỉnh thành", value: (r) => r.name }, { label: measure.label, value: (r) => num(r.value) }]} />}
      control={measures.length > 1 && <select aria-label={`Chỉ tiêu của ${title.toLowerCase()}`} className={`${inputClass} !w-auto !py-1.5 text-xs`} value={key} onChange={(e) => setKey(e.target.value)}>{measures.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>}>
      <div className={wide ? "grid items-center gap-x-8 lg:grid-cols-2" : ""}>
      <div><div className="relative">
        <svg viewBox={MAP_VIEW} role="img" aria-label={`${title}: ${rows.slice(0, 5).map((r) => `${r.name} ${num(r.value)}`).join(", ") || "chưa có dữ liệu"}`} className="mx-auto block max-h-[440px] w-full" onMouseLeave={() => setOver(null)}>
          {MAP_PROVINCES.map((p) => <path key={p.slug} d={p.path} fillRule="evenodd" fill={color(of(p.slug)?.value ?? 0)} fillOpacity={pale(p.slug) ? 0.35 : 1} stroke={over === p.slug ? "#141d2f" : "#fff"} strokeWidth={over === p.slug ? 3 : 1.5} className={onPick && of(p.slug)?.key ? "cursor-pointer" : ""} onMouseEnter={() => setOver(p.slug)} onClick={() => pick(p.slug)} />)}
          {MAP_ISLANDS.map((g) => <g key={g.name} onMouseEnter={() => setOver(g.slug)}>{g.points.map(([x, y]) => <circle key={`${x}:${y}`} cx={x} cy={y} r={4} fill={color(of(g.slug)?.value ?? 0)} stroke="#667085" strokeWidth={1.5} />)}<text x={g.x} y={g.y} textAnchor="middle" fontSize={24} fill="#667085">{g.name}</text></g>)}
          {rows.slice(0, 3).map((r) => { const p = MAP_PROVINCES.find((m) => m.slug === r.slug)!; return <g key={r.slug} pointerEvents="none"><circle cx={p.x} cy={p.y} r={9} fill="#fff" stroke="#141d2f" strokeWidth={4} /><text x={p.x + 18} y={p.y + 9} fontSize={28} fontWeight={700} fill="#141d2f" stroke="#fff" strokeWidth={6} paintOrder="stroke">{r.name}</text></g>; })}
        </svg>
        {over && overName && <p className="pointer-events-none absolute right-0 top-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"><span className="block text-slate-500">{overName}</span><b className="text-slate-900">{num(hovered?.value ?? 0)}</b> {measure.unit}</p>}
      </div>
      <div aria-hidden className="mx-auto mt-2 flex max-w-xs items-center gap-2 text-xs text-slate-500">Ít<span className="flex h-2 flex-1 overflow-hidden rounded">{STEPS.map(([, c]) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>Nhiều</div></div>
      {rows.length ? <ol className="mt-3 space-y-1.5 text-sm">{rows.slice(0, wide ? 15 : 5).map((r) => (
        <li key={r.slug} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_3rem] items-center gap-2" onMouseEnter={() => setOver(r.slug)} onMouseLeave={() => setOver(null)}>
          {onPick && r.key ? <button type="button" className="truncate text-left font-medium text-slate-800 hover:underline" onClick={() => pick(r.slug)}>{r.name}</button> : <span className="truncate font-medium text-slate-800">{r.name}</span>}
          <span aria-hidden className="h-2.5 rounded bg-slate-100"><span className="block h-full rounded" style={{ width: `${(r.value / max) * 100}%`, background: INK, opacity: pale(r.slug) ? 0.35 : 1 }} /></span><b className="text-right tabular-nums text-slate-900">{num(r.value)}</b>
        </li>))}</ol> : <p className="mt-3 text-center"><NoData>Chưa có {measure.label.toLowerCase()} ở tỉnh thành nào</NoData></p>}
      </div>
      {elsewhere > 0 && <p className="mt-2 text-xs text-slate-500">{num(elsewhere)} {measure.unit} không rõ tỉnh thành nên không có trên bản đồ.</p>}
      {measure.people && <p className="mt-2 text-xs text-slate-500">Một người ứng tuyển ở hai tỉnh được đếm ở cả hai.</p>}
      <p className="mt-2 text-[11px] leading-4 text-slate-400">Ranh giới: Cục Đo đạc, Bản đồ và Thông tin địa lý Việt Nam qua <a className="underline" href="https://data.humdata.org/dataset/cod-ab-vnm" target="_blank" rel="noreferrer">HDX</a>, <a className="underline" href="https://creativecommons.org/licenses/by/3.0/igo/" target="_blank" rel="noreferrer">CC BY 3.0 IGO</a>, đã giản lược.</p>
    </ChartCard>
  );
}

// ── Đồng hồ ──
const TargetMark = ({ share }: { share: number }) => { const a = Math.PI * (1 - share), at = (r: number) => ({ x: 50 + r * Math.cos(a), y: 50 - r * Math.sin(a) }), [p, q] = [at(32), at(48)]; return <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#141d2f" strokeWidth={2.5} strokeLinecap="round" />; };
/** One percentage on a half circle. Without enough data there is no needle, only the reason. */
export function Gauge({ label, value, text, note, target, missing = "Chưa đủ dữ liệu" }: { label: string; value: number | null; text?: string; note?: ReactNode; /** Drawn as a mark on the scale. */ target?: number | null; missing?: string }) {
  const at = (share: number) => { const a = Math.PI * (1 - share); return `${50 + 40 * Math.cos(a)} ${50 - 40 * Math.sin(a)}`; }, share = Math.max(0, Math.min(1, (value ?? 0) / 100));
  return (
    <div className="min-w-0 text-center">
      <svg viewBox="0 0 100 56" role="img" aria-label={`${label}: ${value == null ? missing : text ?? num(value)}`} className="mx-auto block w-full max-w-[170px]">
        <path d={`M${at(0)}A40 40 0 0 1 ${at(1)}`} fill="none" stroke="#e8ecf2" strokeWidth={11} />
        {share > 0 && <path d={`M${at(0)}A40 40 0 0 1 ${at(share)}`} fill="none" stroke={INK} strokeWidth={11} />}
        {target != null && <TargetMark share={Math.min(1, target / 100)} />}
        <text x={50} y={49} textAnchor="middle" fontSize={value == null ? 8 : (text ?? num(value)).length > 4 ? 13 : 17} fontWeight={800} fill={value == null ? "#667085" : "#141d2f"}>{value == null ? "–" : text ?? num(value)}</text>
      </svg>
      <p className="mt-1 text-sm font-semibold leading-5 text-slate-900">{label}</p>{value == null ? <p className="text-xs text-slate-500">{missing}</p> : note && <p className="text-xs text-slate-500">{note}</p>}{target != null && <p className="text-xs font-semibold" style={{ color: value == null ? "#475467" : value >= target ? GOOD : BAD }}>{value == null ? "" : value >= target ? "Đạt " : "Chưa đạt "}mục tiêu {pct(target)}</p>}
    </div>
  );
}
export const Gauges = ({ title, hint, action, children }: { title: string; hint?: ReactNode; action?: ReactNode; children: ReactNode }) => <Card title={title} hint={hint} action={action} className="h-full"><div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-3">{children}</div></Card>;

// ── Bảng so sánh tô màu ──
export type HeatColumn<T> = { label: string; value: (row: T) => number | null; text: (n: number | null) => string; /** What the whole platform has; the cell is coloured by how far it is from this. */ middle?: number | null; lower?: boolean; /** How many cases are behind the figure. */ cases?: (row: T) => number };
/** A tenth away from the average or more, on at least this many cases. Anything less is noise and stays uncoloured. */
export const HEAT_RULES = { apart: 0.1, cases: 20 };
const TONE = { good: { background: "#d3f0e2", color: "#0b5c40" }, bad: { background: "#fbdcdd", color: "#9b1c24" } };
export function HeatTable<T>({ title, hint, control, rows, first, name, columns, rowKey, limit = 8, empty = "Chưa có dữ liệu trong kỳ này" }: { title: string; hint?: ReactNode; control?: ReactNode; rows: T[]; first: string; name: (row: T) => ReactNode; columns: HeatColumn<NoInfer<T>>[]; rowKey: (row: T) => string; limit?: number; empty?: string }) {
  const tone = (c: HeatColumn<T>, row: T) => {
    const v = c.value(row);
    if (v == null || !c.middle || (c.cases && c.cases(row) < HEAT_RULES.cases)) return null;
    const apart = ((v - c.middle) / Math.abs(c.middle)) * (c.lower ? -1 : 1);
    return apart >= HEAT_RULES.apart ? "good" as const : apart <= -HEAT_RULES.apart ? "bad" as const : null;
  };
  return (
    <Card title={title} hint={hint} action={control}>
      {!rows.length ? <p className="grid min-h-40 place-items-center"><NoData>{empty}</NoData></p> : <div className="relative -mx-1 overflow-x-auto"><table className="w-full min-w-[560px] border-separate border-spacing-1 text-sm">
        <thead><tr className="text-xs text-slate-500"><th scope="col" className="px-2 text-left font-medium">{first}</th>{columns.map((c) => <th key={c.label} scope="col" className="px-2 text-right font-medium">{c.label}</th>)}</tr></thead>
        <tbody>{rows.slice(0, limit).map((r) => <tr key={rowKey(r)}><th scope="row" className="max-w-48 px-2 py-1.5 text-left font-medium leading-5 text-slate-800">{name(r)}</th>{columns.map((c) => { const t = tone(c, r); return (
          <td key={c.label} className="whitespace-nowrap rounded px-2 py-1.5 text-right tabular-nums text-slate-800" style={t ? TONE[t] : { background: c.middle === undefined ? undefined : "#f5f6f8" }}>{c.text(c.value(r))}{t && <span className="ml-1 text-[10px]">{(t === "good") === !c.lower ? "▲" : "▼"}<span className="sr-only">{t === "good" ? " tốt hơn mức chung" : " kém hơn mức chung"}</span></span>}</td>); })}</tr>)}
          <tr className="font-semibold text-slate-900"><th scope="row" className="border-t border-slate-200 px-2 py-1.5 text-left">Mức chung</th>{columns.map((c) => <td key={c.label} className="border-t border-slate-200 px-2 py-1.5 text-right tabular-nums">{c.middle === undefined ? "" : c.text(c.middle)}</td>)}</tr></tbody>
      </table></div>}
      {rows.length > 0 && <p className="mt-2 text-xs text-slate-500"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-[-1px]" style={{ background: TONE.good.background }} />tốt hơn và <span className="mx-1 inline-block h-2.5 w-2.5 rounded-sm align-[-1px]" style={{ background: TONE.bad.background }} />kém hơn mức chung từ 10%, chỉ tô khi có ít nhất {HEAT_RULES.cases} trường hợp.</p>}
    </Card>
  );
}

// ── Dòng chảy ──
export type Flow = { from: string; via: string; to: string; value: number };
export type FlowNode = { key: string; label: string; color: string };
const W = 620, H = 340, BAR = 14, GAP = 10;
/** Three columns of nodes. The first half is coloured by where people come from, the second by where they end up. */
export function Sankey({ title, hint, flows, left, middle, right, unit, onPick, empty = "Chưa có dữ liệu trong kỳ này" }: { title: string; hint?: ReactNode; flows: Flow[]; left: FlowNode[]; middle: FlowNode[]; right: FlowNode[]; unit: string; onPick?: (side: "from" | "via" | "to", key: string, add: boolean) => void; empty?: string }) {
  const [over, setOver] = useState<string | null>(null);
  const total = flows.reduce((n, f) => n + f.value, 0), sum = (test: (f: Flow) => boolean) => flows.filter(test).reduce((n, f) => n + f.value, 0);
  const sides = ([[left, "from"], [middle, "via"], [right, "to"]] as const).map(([nodes, side]) => nodes.map((n) => ({ ...n, value: sum((f) => f[side] === n.key) })).filter((n) => n.value));
  const scale = Math.min(...sides.map((nodes) => (H - GAP * Math.max(0, nodes.length - 1)) / Math.max(1, total)));
  const placed = sides.map((nodes, c) => { let y = (H - nodes.reduce((h, n) => h + n.value * scale, 0) - GAP * (nodes.length - 1)) / 2; return nodes.map((n) => { const node = { ...n, x: c * ((W - BAR) / 2), y, h: n.value * scale }; y += node.h + GAP; return node; }); });
  const links = ([[0, "from", "via"], [1, "via", "to"]] as const).flatMap(([c, a, b]) => {
    const used = new Map<string, number>(), take = (id: string, h: number) => { const y = used.get(id) ?? 0; used.set(id, y + h); return y; };
    return placed[c]!.flatMap((s) => placed[c + 1]!.flatMap((t) => {
      const value = sum((f) => f[a] === s.key && f[b] === t.key), h = value * scale;
      if (!value) return [];
      const y0 = s.y + take(`s${s.key}`, h) + h / 2, y1 = t.y + take(`t${t.key}`, h) + h / 2, x0 = s.x + BAR, x1 = t.x, m = (x0 + x1) / 2;
      return [{ id: `${c}:${s.key}:${t.key}`, d: `M${x0} ${y0}C${m} ${y0} ${m} ${y1} ${x1} ${y1}`, h, color: c === 0 ? s.color : t.color, text: `${s.label} → ${t.label}: ${num(value)} ${unit}`, from: s.label, to: t.label, value }];
    }));
  });
  const SIDES = ["from", "via", "to"] as const;
  const pickable = (c: number, n: FlowNode) => (onPick ? {
    role: "button", tabIndex: 0, "aria-label": n.label, className: "cursor-pointer outline-none focus-visible:[&>rect]:stroke-[#141d2f] focus-visible:[&>rect]:stroke-2",
    onClick: (e: { ctrlKey: boolean; metaKey: boolean }) => onPick(SIDES[c]!, n.key, e.ctrlKey || e.metaKey),
    onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(SIDES[c]!, n.key, e.ctrlKey || e.metaKey); } },
  } : {});
  return (
    <ChartCard title={title} hint={hint} empty={!total && empty} table={<DataTable rows={links} rowKey={(l) => l.id} columns={[{ label: "Từ", value: (l) => l.from }, { label: "Đến", left: true, value: (l) => l.to }, { label: "Số lượng", value: (l) => num(l.value) }]} />}>
      <div className="overflow-x-auto"><svg viewBox={`0 -6 ${W} ${H + 12}`} role={onPick ? "group" : "img"} aria-label={`${title}: ${num(total)} ${unit}`} className="block w-full min-w-[440px]" onMouseLeave={() => setOver(null)}>
        {links.map((l) => <path key={l.id} d={l.d} fill="none" stroke={l.color} strokeWidth={Math.max(1, l.h)} strokeOpacity={over === l.id ? 0.75 : over ? 0.15 : 0.38} onMouseEnter={() => setOver(l.id)}><title>{l.text}</title></path>)}
        {placed.map((nodes, c) => nodes.map((n) => <g key={`${c}${n.key}`} {...pickable(c, n)}><rect x={n.x} y={n.y} width={BAR} height={Math.max(1, n.h)} rx={2} fill={n.color}><title>{`${n.label}: ${num(n.value)} ${unit}`}</title></rect>
          <text x={c === 2 ? n.x - 6 : n.x + BAR + 6} y={n.y + n.h / 2 + 4} textAnchor={c === 2 ? "end" : "start"} fontSize={12} fontWeight={600} fill="#141d2f" stroke="#fff" strokeWidth={3} strokeOpacity={0.85} paintOrder="stroke" pointerEvents={onPick ? undefined : "none"}>{n.label} · {num(n.value)}</text></g>))}
      </svg></div>
      <p className="mt-1 h-4 text-xs text-slate-600" aria-live="polite">{links.find((l) => l.id === over)?.text ?? (onPick ? "Đưa chuột vào một dải để xem số, bấm vào một khối để lọc cả trang." : "Đưa chuột vào một dải để xem số.")}</p>
    </ChartCard>
  );
}

// ── Cohort ──
export type CohortRow = { month: string; users: number; back: { users: number; rate: number | null; running: boolean }[] };
/** One hue, light to dark. Dark steps carry white text. */
const HEAT: [number, string, string][] = [[0, "#fdf3e4", "#141d2f"], [10, "#fbdcae", "#141d2f"], [25, "#f5b971", "#141d2f"], [45, "#c2601b", "#fff"], [70, "#8a3a0c", "#fff"]];
export function CohortTable({ rows, since }: { rows: CohortRow[]; since: string }) {
  const months = Math.max(0, ...rows.map((r) => r.back.length));
  const average = Array.from({ length: months }, (_, i) => { const due = rows.filter((r) => r.back[i] && !r.back[i]!.running), users = due.reduce((n, r) => n + r.users, 0); return users ? (due.reduce((n, r) => n + r.back[i]!.users, 0) / users) * 100 : null; });
  const cell = (key: string, rate: number | null, of?: { title: string; running: boolean }) => { if (rate == null) return <td key={key} />; const [, background, color] = HEAT.findLast(([from]) => rate >= from)!; return <td key={key} title={of?.title} className="rounded px-1 py-1.5 text-center tabular-nums" style={{ background, color }}>{Math.round(rate)}%{of?.running && "*"}</td>; };
  return (
    <Card title="Người dùng quay lại theo tháng" hint={`Mỗi dòng là những người đăng ký trong một tháng. T+1 là phần trăm trong số đó còn hoạt động ở tháng kế tiếp. Ghi nhận từ ${since}.`}>
      {!rows.length ? <p className="grid min-h-40 place-items-center"><NoData>Chưa có người đăng ký nào từ ngày bắt đầu ghi nhận</NoData></p> : <div className="overflow-x-auto"><table className="w-full border-separate border-spacing-0.5 text-xs">
        <thead><tr className="text-slate-500"><th scope="col" className="pr-2 text-left font-medium">Tháng đăng ký</th><th scope="col" className="px-1 text-right font-medium">Người</th>{average.map((_, i) => <th key={i} scope="col" className="px-1 font-medium">T+{i + 1}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.month}><th scope="row" className="whitespace-nowrap pr-2 text-left font-medium text-slate-800">{bucketLabel(r.month)}</th><td className="px-1 text-right tabular-nums text-slate-700">{num(r.users)}</td>{r.back.map((b, i) => cell(`${i + 1}`, b.rate, { title: `${num(b.users)} trên ${num(r.users)} người`, running: b.running }))}</tr>)}
          <tr className="font-semibold"><th scope="row" className="whitespace-nowrap pr-2 text-left text-slate-900">Bình quân</th><td />{average.map((a, i) => cell(`${i + 1}`, a))}</tr></tbody>
      </table></div>}
      {rows.some((r) => r.back.some((b) => b.running)) && <p className="mt-2 text-xs text-slate-500">* Tháng chưa kết thúc nên số còn tăng, không tính vào bình quân.</p>}
    </Card>
  );
}

// ── Tóm tắt và việc cần làm ──
export type SummaryRow = { label: string; now: number | null; before: number | null; text: (n: number | null) => string; trend: (number | null)[]; lower?: boolean };
/** Each figure with its last six months, and whether it moved the right way since the period before. */
export function KpiSummary({ rows }: { rows: SummaryRow[] }) {
  return (
    <Card title="Tóm tắt chỉ số" hint="Đường nhỏ là 6 tháng gần nhất, tính cả tháng này. Mũi tên so với kỳ trước." className="h-full"><table className="w-full text-sm"><tbody>{rows.map((r) => {
      const change = r.now != null && r.before != null ? r.now - r.before : null, good = change ? change > 0 === !r.lower : null;
      return <tr key={r.label} className="border-b border-slate-100 last:border-0"><th scope="row" className="py-2 pr-2 text-left font-medium leading-5 text-slate-800">{r.label}</th><td className="w-20"><Sparkline values={r.trend} className="h-6 w-20" /></td><td className="whitespace-nowrap pl-2 text-right font-bold tabular-nums text-slate-900">{r.text(r.now)}</td>
        <td className="w-7 pl-2 text-right" title={r.before == null ? "Chưa có kỳ trước để so" : `Kỳ trước: ${r.text(r.before)}`}>{good == null ? <span className="text-slate-400">–</span> : <span className="font-bold" style={{ color: good ? GOOD : BAD }}>{change! > 0 ? "▲" : "▼"}<span className="sr-only">{good ? "tốt lên" : "kém đi"}</span></span>}</td></tr>; })}</tbody></table></Card>
  );
}
export type Alert = { text: string; href: string };
export function Alerts({ items }: { items: Alert[] }) {
  return (
    <Card title="Cảnh báo và việc cần làm" hint="Tính đến lúc này." className="h-full">{!items.length ? <p className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 aria-hidden className="h-5 w-5" style={{ color: GOOD }} />Không có việc nào quá hạn.</p>
      : <ul className="divide-y divide-slate-100 text-sm">{items.map((a) => <li key={a.text}><Link href={a.href} className="flex items-center gap-2.5 py-2.5 text-slate-800 hover:text-slate-950"><AlertTriangle aria-hidden className="h-4 w-4 shrink-0 text-amber-600" /><span className="min-w-0 flex-1">{a.text}</span><ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-slate-400" /></Link></li>)}</ul>}</Card>
  );
}
/** Score bands as columns, lowest first. */
export function BandColumns({ title, hint, bands, unit, empty }: { title: string; hint?: ReactNode; bands: { label: string; value: number }[]; unit: string; empty: string }) {
  const total = bands.reduce((n, b) => n + b.value, 0), max = Math.max(1, ...bands.map((b) => b.value)), share = (n: number) => pct(Math.round((n / total) * 1000) / 10);
  return (
    <ChartCard title={title} hint={hint} empty={!total && empty} table={<DataTable rows={bands} rowKey={(b) => b.label} columns={[{ label: "Nhóm", value: (b) => b.label }, { label: "Số lượng", value: (b) => num(b.value) }, { label: "Tỷ trọng", value: (b) => share(b.value) }]} />}>
      <ul className="flex items-end gap-3 pt-1">{bands.map((b) => <li key={b.label} title={`${b.label}: ${num(b.value)} ${unit}`} className="flex min-w-0 flex-1 flex-col items-center justify-end text-center text-xs"><b className="text-slate-900">{share(b.value)}</b><span aria-hidden className="mt-1 w-full max-w-14 rounded-t" style={{ height: `${(b.value / max) * 7.5}rem`, minHeight: b.value ? 2 : 0, background: INK }} /><span className="w-full border-t border-slate-300 pt-1 text-slate-600">{b.label}</span></li>)}</ul>
    </ChartCard>
  );
}
