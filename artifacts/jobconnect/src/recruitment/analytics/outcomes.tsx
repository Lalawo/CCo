/** Kết quả sau tốt nghiệp (INT-09, INT-10), theo năm tốt nghiệp. The two rates always stand side by side. */
import type { ReactNode } from "react";
import { inputClass } from "../shared";
import { Loaded } from "./CompanyReport";
import { Donut } from "./charts";
import type { OutcomeCounts, Outcomes } from "./customer-data";
import { num, pct, useReport, type Source } from "./data";
import { Two } from "./growth";
import { Card, DataTable, RankedChart, Stats, type FilterState } from "./parts";
import { OUTCOME, type OutcomeStatus } from "./survey";

const LOW = 65;
const figures = [
  { label: "Tốt nghiệp", value: (r: OutcomeCounts) => num(r.graduates) }, { label: "Biết kết quả", value: (r: OutcomeCounts) => pct(r.knowledge_rate) }, { label: "Có việc hoặc học tiếp", value: (r: OutcomeCounts) => pct(r.outcome_rate) },
  { label: "Có việc", value: (r: OutcomeCounts) => num(r.employed) }, { label: "Đang tìm việc", value: (r: OutcomeCounts) => num(r.seeking) }, { label: "Làm đúng ngành", value: (r: OutcomeCounts) => pct(r.same_field_rate) },
];
export function OutcomesTab({ source, state, record }: { source: Source; state: FilterState; /** Where the school records them. */ record?: ReactNode }) {
  const query = useReport<Outcomes>(source, "outcomes", { year: state.get("nam") });
  return <Loaded query={query}>{(d) => { const t = d.totals, name = (r: { major: string | null }) => r.major ?? "Chưa ghi ngành"; return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="max-w-2xl text-sm text-slate-600">Tính theo năm tốt nghiệp trong danh sách sinh viên trường khai, không theo kỳ ở trên. Người được tuyển trên C-Co chỉ được tính sau khi trường xác nhận.</p>
      <div className="flex items-center gap-2 print:hidden">{d.by_year.length > 0 && <select aria-label="Năm tốt nghiệp" className={`${inputClass} !w-auto`} value={d.year} onChange={(e) => state.set({ nam: e.target.value })}>{d.by_year.map((y) => <option key={y.year} value={y.year}>Tốt nghiệp {y.year}</option>)}</select>}{record}</div>
    </div>
    <Card title={`Sinh viên tốt nghiệp năm ${d.year}`} hint="Đọc hai tỷ lệ cùng nhau: tỷ lệ có việc cao mà mới biết kết quả của ít người thì chưa đáng tin."><Stats items={[
      { label: "Biết kết quả", value: t.knowledge_rate, text: pct(t.knowledge_rate), note: `${num(t.known)} trên ${num(t.graduates)} sinh viên tốt nghiệp` }, { label: "Có việc hoặc học tiếp", value: t.outcome_rate, text: pct(t.outcome_rate), note: `${num(t.positive)} trên ${num(t.positive + t.seeking)} người, không tính người chưa có nhu cầu` },
      { label: "Đang tìm việc", value: t.known ? t.seeking : null }, { label: "Làm đúng ngành", value: t.same_field_rate, text: pct(t.same_field_rate), note: "trong số người có việc đã trả lời" },
    ]} />{t.known > 0 && (t.knowledge_rate ?? 0) < LOW && <p role="note" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Mới biết kết quả của {pct(t.knowledge_rate)} sinh viên. Nên đạt từ {LOW}% trước khi công bố tỷ lệ có việc.</p>}</Card>
    <Two>
      <Donut title="Kết quả của những người đã biết" unit="người" empty="Chưa ghi kết quả của ai" slices={(Object.keys(OUTCOME) as OutcomeStatus[]).map((key) => ({ key, label: OUTCOME[key], value: t[key] }))} keepOrder />
      <RankedChart title="Theo ngành học" rows={d.by_major} item={(r) => ({ key: name(r), label: name(r), note: `biết ${num(r.known)}/${num(r.graduates)}` })} empty="Chưa có sinh viên tốt nghiệp" measures={[{ key: "outcome", label: "Có việc hoặc học tiếp", unit: "%", value: (r) => r.outcome_rate ?? 0, format: pct }, { key: "known", label: "Biết kết quả", unit: "%", value: (r) => r.knowledge_rate ?? 0, format: pct }]} />
    </Two>
    {d.by_school && <Card title="Theo trường"><DataTable rows={d.by_school} rowKey={(s) => s.school_id} empty="Chưa có trường nào khai sinh viên tốt nghiệp năm này" columns={[{ label: "Trường", value: (s) => <span className="font-semibold text-slate-900">{s.name}</span> }, ...figures]} /></Card>}
    <Card title="Theo ngành"><DataTable rows={d.by_major} rowKey={(r) => name(r)} empty="Chưa có sinh viên tốt nghiệp năm này trong danh sách" columns={[{ label: "Ngành", value: (r) => <span className="font-semibold text-slate-900">{name(r)}</span> }, ...figures]} /></Card>
    <Card title="Theo năm tốt nghiệp"><DataTable rows={d.by_year} rowKey={(r) => r.year} empty="Chưa có sinh viên tốt nghiệp nào trong danh sách" columns={[{ label: "Năm", value: (r) => <span className="font-semibold text-slate-900">{r.year}</span> }, ...figures]} /></Card>
  </>; }}</Loaded>;
}
