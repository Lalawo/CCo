import { useMemo, useState } from "react";
import { Link } from "wouter";
import { BadgeCheck, Check, ExternalLink, MapPin, Plus, Wallet } from "lucide-react";
import { cutoffSource, DATA_DATE, REF_SCHOOLS, TUITION_SOURCE } from "@/data/admissions-2026";
import { choiceFrom, suggest, type Suggestion } from "@/lib/career-360-advice";
import { CHANCES, type Ownership, type Region } from "@/lib/career-360";
import { fieldStyle } from "./field-style";
import { Chip, primaryButton, quietButton, StepTitle } from "./parts";
import type { Career360 } from "./use-career-360";

const vn = (value: number, digits = 2) => value.toLocaleString("vi-VN", { maximumFractionDigits: digits });
const LANES = [
  { id: "reach", color: "#d97706", tint: "#fff7e8", text: "Điểm chuẩn cao hơn em 0,5 đến 2 điểm" },
  { id: "match", color: "#2f6fde", tint: "#eef4ff", text: "Ngang sức em" },
  { id: "safe", color: "#1f9d61", tint: "#ebf8f1", text: "Em cao hơn từ 1,5 điểm" },
] as const;
const FIRST = 4;

/** Xen kẽ các khối ngành để vài thẻ đầu không dồn hết vào một khối. */
function mixFields(items: Suggestion[]): Suggestion[] {
  const groups = new Map<string, Suggestion[]>();
  for (const item of items) groups.set(item.field, [...(groups.get(item.field) ?? []), item]);
  const longest = Math.max(0, ...[...groups.values()].map(group => group.length));
  return Array.from({ length: longest }, (_, index) => [...groups.values()].flatMap(group => group[index] ?? [])).flat();
}

export default function SchoolsStep({ map, go }: { map: Career360; go: (step: string) => void }) {
  const { state, update, programs, fitBySlug, fits, hasProfile } = map;
  const starting = state.pinned.length ? state.pinned : hasProfile ? fits.slice(0, 3).map(({ field }) => field.slug) : [];
  const [fields, setFields] = useState<string[]>(starting);
  const [shown, setShown] = useState<Record<string, number>>({});
  const items = useMemo(() => suggest(programs, state, fitBySlug, { fields, region: state.region, ownership: state.ownership }), [programs, state, fitBySlug, fields]);
  const scored = items.some(item => item.chance);
  const other = items.filter(item => !item.chance);
  const far = items.filter(item => item.chance?.id === "far");
  const flip = (slug: string) => setFields(current => current.includes(slug) ? current.filter(item => item !== slug) : [...current, slug]);
  const more = (id: string) => setShown(current => ({ ...current, [id]: (current[id] ?? FIRST) + 8 }));
  const list = (id: string, group: Suggestion[]) => (
    <>
      {mixFields(group).slice(0, shown[id] ?? FIRST).map(item => <SchoolCard key={item.key} item={item} map={map} />)}
      {group.length > (shown[id] ?? FIRST) && <button type="button" onClick={() => more(id)} className="w-full rounded-xl py-2.5 text-[13px] font-bold text-[#475467] hover:text-[#bd1e46]" data-testid={`more-${id}`}>Xem thêm {group.length - (shown[id] ?? FIRST)} ngành</button>}
    </>
  );
  return (
    <>
      <StepTitle title="Trường nào vừa sức em?" text={`Điểm dự kiến của em được so với điểm chuẩn 2026 của ${REF_SCHOOLS.length} trường tại Hà Nội và TP.HCM. Mỗi con số đều có đường dẫn tới nguồn.`}
        aside={state.choices.length > 0 && <button type="button" onClick={() => go("so-sanh")} className={primaryButton} data-testid="button-open-compare">So sánh {state.choices.length} lựa chọn</button>} />
      <section className="cc-card space-y-4 p-4 sm:p-5" aria-label="Bộ lọc">
        <div className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {fits.map(({ field }) => { const { color, icon: Icon } = fieldStyle(field.slug); const on = fields.includes(field.slug); return (
            <button key={field.slug} type="button" aria-pressed={on} onClick={() => flip(field.slug)} data-testid={`filter-${field.slug}`} className="inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-semibold transition active:scale-95" style={on ? { background: color, borderColor: color, color: "#fff" } : { borderColor: "#dfe3ea", color: "#344054" }}><Icon className="h-4 w-4" style={on ? undefined : { color }} />{field.name}</button>
          ); })}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#eef0f4] pt-4">
          <Choice label="Khu vực" value={state.region} options={["", "Hà Nội", "TP.HCM"]} onChange={region => update(current => ({ ...current, region: region as Region }))} />
          <Choice label="Loại trường" value={state.ownership} options={["", "Công lập", "Tư thục"]} onChange={ownership => update(current => ({ ...current, ownership: ownership as Ownership }))} />
          <p className="text-[13px] text-[#667085]" aria-live="polite"><b className="text-[#141d2f]" data-testid="suggestion-count">{items.length}</b> ngành phù hợp bộ lọc</p>
        </div>
      </section>

      {!scored && items.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0b1220] px-5 py-4 text-white">
          <p className="max-w-xl text-[14px] leading-6">Nhập điểm dự kiến của ba môn trở lên để biết trường nào với tới, vừa sức hay an toàn.</p>
          <button type="button" onClick={() => go("hieu-minh")} className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-[14px] font-bold text-[#141d2f]">Nhập điểm</button>
        </div>
      )}
      {scored && (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-3">
          {LANES.map(lane => { const group = items.filter(item => item.chance?.id === lane.id); return (
            <section key={lane.id} className="rounded-[22px] p-3" style={{ background: lane.tint }} data-testid={`lane-${lane.id}`}>
              <header className="flex items-center gap-3 px-1.5 pb-3 pt-1"><span className="flex h-10 min-w-10 items-center justify-center rounded-xl px-2 font-display text-[17px] font-extrabold text-white" style={{ background: lane.color }}>{group.length}</span><div><h3 className="font-display text-[17px] font-extrabold text-[#141d2f]">{CHANCES[lane.id].label}</h3><p className="text-[12.5px] text-[#5b6577]">{lane.text}</p></div></header>
              <div className="space-y-3">{group.length ? list(lane.id, group) : <p className="rounded-2xl bg-white/70 p-4 text-[13px] leading-5 text-[#5b6577]">Chưa có ngành nào trong nhóm này. Em thử thêm khối ngành hoặc bỏ bớt bộ lọc.</p>}</div>
            </section>
          ); })}
        </div>
      )}
      {far.length > 0 && <Group title={`Điểm chuẩn còn cao hơn em trên 2 điểm: ${far.length} ngành`}>{list("far", far)}</Group>}
      {other.length > 0 && <Group open={!scored} title={scored ? `Chưa so được với điểm của em: ${other.length} ngành` : "Các ngành trong bộ lọc"} hint={scored ? "Trường dùng thang điểm riêng, có môn năng khiếu, hoặc em chưa nhập đủ môn của tổ hợp." : undefined}>{list("other", other)}</Group>}
      {!items.length && <p className="mt-5 rounded-2xl bg-white p-8 text-center text-[14px] text-[#5b6577]">Không có ngành nào khớp bộ lọc. Em bỏ bớt điều kiện hoặc chọn thêm khối ngành.</p>}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dfe3ea] bg-white p-4 text-[13px] leading-5 text-[#5b6577] sm:p-5">
        <p className="max-w-3xl"><b className="text-[#141d2f]">Về số liệu:</b> tổng hợp ngày {DATA_DATE} từ trang tra cứu Tuyển sinh 247, chỉ gồm một số ngành đại trà và là điểm của năm 2026. Điểm của tổ hợp khác có thể lệch. <a href={TUITION_SOURCE} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#bd1e46]">Học phí</a> là khoảng của cả trường. Năm 2027 điểm sẽ thay đổi, hãy đối chiếu với trang của trường trước khi đăng ký.</p>
        <Link href="/truong-hoc" className={quietButton}>Xem tất cả trường</Link>
      </div>
    </>
  );
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}><span className="text-[13px] font-semibold text-[#475467]">{label}</span>{options.map(option => <Chip key={option} on={value === option} onClick={() => onChange(option)} testId={`pick-${option || label}`}>{option || "Tất cả"}</Chip>)}</div>;
}

function Group({ title, hint, open, children }: { title: string; hint?: string; open?: boolean; children: React.ReactNode }) {
  return <details open={open} className="group mt-5 rounded-[22px] border border-[#dfe3ea] bg-white/60 p-4"><summary className="cursor-pointer font-display text-[16px] font-bold text-[#141d2f]">{title}</summary>{hint && <p className="mt-1 text-[13px] text-[#667085]">{hint}</p>}<div className="mt-4 grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">{children}</div></details>;
}

function SchoolCard({ item, map }: { item: Suggestion; map: Career360 }) {
  const { state, update, directory } = map;
  const { color, icon: Icon } = fieldStyle(item.field);
  const school = directory.byCode.get(item.schoolCode);
  const added = state.choices.find(choice => choice.refCode === item.schoolCode && choice.major === item.name);
  const full = state.choices.length >= 4;
  const toggle = () => update(current => ({ ...current, choices: added ? current.choices.filter(choice => choice.id !== added.id) : [...current.choices, choiceFrom(item, school?.id ?? null)] }));
  return (
    <article className="cc-card overflow-hidden" data-testid={`suggestion-${item.schoolCode}`}>
      <div className="flex gap-3 p-4 pb-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${color} 12%, white)`, color }}><Icon className="h-5 w-5" /></span>
        <div className="min-w-0">
          <h4 className="font-display text-[15.5px] font-bold leading-snug text-[#141d2f]">{item.name}</h4>
          <p className="mt-0.5 text-[13px] leading-5 text-[#4a556b]">{school ? <Link href={`/truong-hoc/${school.id}`} className="hover:text-[#bd1e46] hover:underline">{item.schoolName}</Link> : item.schoolName}</p>
        </div>
      </div>
      <div className="px-4">
        {item.combo ? <Gauge mine={item.combo.total} cutoff={item.cutoff} combo={item.combo.id} color={color} />
          : <p className="rounded-xl bg-[#f7f9fd] px-3 py-2.5 text-[13px] leading-5 text-[#4a556b]">Điểm chuẩn 2026: <b className="text-[#141d2f]">{vn(item.cutoff)}</b>{item.scale !== 30 && ` trên thang ${item.scale} của trường`}{item.talent && ", có môn năng khiếu"}{item.scale === 30 && !item.talent && `. Tổ hợp: ${item.combos.slice(0, 4).join(", ")}`}</p>}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 px-4 pt-3 text-[12.5px] text-[#5b6577]">
        <li className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{item.province}, {item.ownership.toLocaleLowerCase("vi")}</li>
        <li className={`flex items-center gap-1.5 ${item.overBudget ? "font-semibold text-[#a32020]" : ""}`}><Wallet className="h-3.5 w-3.5" />{item.tuition ? `${vn(item.tuition[0], 0)} đến ${vn(item.tuition[1], 0)} triệu/năm${item.overBudget ? ", vượt ngân sách" : ""}` : "Chưa có học phí"}</li>
      </ul>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#eef0f4] px-4 py-2.5">
        <a href={item.official || cutoffSource(item.schoolCode)} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 py-2 text-[12.5px] font-semibold ${item.official ? "text-[#17693f]" : "text-[#667085]"} hover:underline`}>{item.official ? <><BadgeCheck className="h-3.5 w-3.5" />Trường công bố</> : <>Nguồn điểm<ExternalLink className="h-3 w-3" /></>}</a>
        <button type="button" aria-pressed={!!added} disabled={!added && full} onClick={toggle} data-testid="button-add-suggestion" className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition disabled:opacity-40 ${added ? "bg-[#e6f6ee] text-[#17693f]" : "bg-[#bd1e46] text-white hover:bg-[#a91840]"}`}>{added ? <><Check className="h-4 w-4" />Đã thêm</> : <><Plus className="h-4 w-4" />{full ? "Đã đủ 4" : "So sánh"}</>}</button>
      </div>
    </article>
  );
}

/** Thanh điểm 10 đến 30: cột tối là điểm chuẩn, chấm màu là điểm dự kiến của em. */
export function Gauge({ mine, cutoff, combo, color }: { mine: number; cutoff: number; combo: string; color: string }) {
  const at = (value: number) => `${Math.min(100, Math.max(0, (value - 10) / 20 * 100))}%`;
  const diff = Math.round((mine - cutoff) * 100) / 100;
  return (
    <div role="img" aria-label={`Em ${vn(mine)} điểm tổ hợp ${combo}, điểm chuẩn ${vn(cutoff)}`}>
      <div className="flex items-baseline justify-between text-[13px]"><span className="text-[#4a556b]">Em <b className="text-[15px]" style={{ color }}>{vn(mine)}</b> <span className="text-[#7a8495]">({combo})</span></span><span className="text-[#4a556b]">Chuẩn <b className="text-[15px] text-[#141d2f]">{vn(cutoff)}</b></span></div>
      <div className="relative mt-2 h-2.5 rounded-full bg-[#eceff4]"><span className="absolute inset-y-0 left-0 rounded-full opacity-30" style={{ width: at(mine), background: color }} /><span className="absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-[#141d2f]" style={{ left: at(cutoff) }} /><span className="c360-dot absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow" style={{ left: at(mine), background: color }} /></div>
      <p className="mt-2 text-[12.5px] font-semibold text-[#475467]">{diff === 0 ? "Bằng điểm chuẩn" : `Em ${diff > 0 ? "cao hơn" : "thấp hơn"} ${vn(Math.abs(diff))} điểm`}</p>
    </div>
  );
}
