/** Trang "Mô hình dữ liệu": bảng sự kiện nào nối với chiều nào. Drawn from the answer itself, so it cannot say anything the data does not. */
import { useState } from "react";
import { num } from "./data";
import type { Dim, FactName, Model } from "./model";
import { INK, Card } from "./parts";
import { REST } from "./charts";

const FACTS: Record<FactName, { name: string; view: string; row: string; measures: string }> = {
  applications: { name: "Hồ sơ ứng tuyển", view: "bi_fact_application", row: "Một hồ sơ nộp trong kỳ, kèm bước đã đi tới", measures: "hồ sơ, CV đạt, phỏng vấn, offer, được tuyển" },
  engagement: { name: "Lượt xem tin", view: "bi_fact_engagement", row: "Một tin trong một ngày, theo nguồn", measures: "lượt xem, bấm ứng tuyển" },
  searches: { name: "Lượt tìm việc", view: "bi_fact_search", row: "Một lượt tìm trên trang tìm việc", measures: "lượt tìm, lượt không có kết quả" },
  postings: { name: "Tin mới đăng", view: "bi_dim_job", row: "Một tin đăng trong kỳ", measures: "tin mới, chỗ tuyển mới" },
  demand: { name: "Tin đang hiển thị", view: "bi_dim_job", row: "Một tin đang mở lúc này", measures: "tin, chỗ đang tuyển" },
  supply: { name: "Ứng viên tiếp cận được", view: "candidate_profiles", row: "Một nhóm người có cùng mong muốn, không có tên", measures: "người" },
};
const DIMS: [Dim, string, string[]][] = [["bucket", "Thời gian", ["bucket"]], ["industry", "Ngành nghề", ["industry", "industries"]], ["group", "Nhóm vị trí", ["group"]], ["level", "Cấp bậc", ["level"]], ["province", "Tỉnh thành → Vùng", ["province", "provinces"]], ["source", "Nguồn", ["source"]], ["kind", "Loại tin", ["kind"]], ["managed", "Người quản lý tin", ["managed"]], ["salary_band", "Mức lương", ["salary_band"]], ["outcome", "Kết quả hồ sơ", ["outcome"]], ["term", "Từ khóa", ["term"]]];
const W = 860, DH = 40, FH = 64, GAP = 12;

export default function ModelView({ model }: { model: Model }) {
  const [over, setOver] = useState<string | null>(null);
  const facts = (Object.keys(FACTS) as FactName[]).filter((f) => model.facts[f]), dims = DIMS.filter(([, , columns]) => facts.some((f) => columns.some((c) => model.facts[f]!.columns.includes(c))));
  const has = (f: FactName, columns: string[]) => columns.some((c) => model.facts[f]!.columns.includes(c));
  const height = Math.max(dims.length * (DH + GAP), facts.length * (FH + GAP + 8)), dy = (i: number) => (height / dims.length) * (i + 0.5), fy = (i: number) => (height / facts.length) * (i + 0.5);
  const lit = (f: FactName, d: Dim) => over === null || over === f || over === d, shown = (key: string, isFact: boolean) => over === null || over === key || (isFact ? has(key as FactName, dims.find(([d]) => d === over)?.[2] ?? []) : facts.includes(over as FactName) && has(over as FactName, dims.find(([d]) => d === key)![2]));
  return (
    <div className="space-y-4">
      <Card title="Mô hình hình sao" hint="Bên trái là các chiều để lọc, bên phải là các bảng số liệu. Có đường nối thì bấm lọc ở chiều đó sẽ đổi số của bảng đó. Đưa chuột vào một ô để xem riêng.">
        <div className="overflow-x-auto"><svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Các chiều nối với các bảng số liệu; chi tiết ở bảng bên dưới" className="block w-full min-w-[640px]" onMouseLeave={() => setOver(null)}>
          {facts.flatMap((f, i) => dims.map(([d, , columns], n) => has(f, columns) && <path key={`${f}${d}`} d={`M220 ${dy(n)}C370 ${dy(n)} 390 ${fy(i)} 540 ${fy(i)}`} fill="none" stroke={lit(f, d) && over ? INK : REST} strokeWidth={over && lit(f, d) ? 2.5 : 1.25} strokeOpacity={lit(f, d) ? 0.75 : 0.12} />))}
          {dims.map(([d, label], n) => <g key={d} opacity={shown(d, false) ? 1 : 0.3} onMouseEnter={() => setOver(d)}><rect x={1} y={dy(n) - DH / 2} width={219} height={DH} rx={8} fill="#fff" stroke="#98a2b3" /><text x={16} y={dy(n) + 5} fontSize={15} fontWeight={600} fill="#141d2f">{label}</text></g>)}
          {facts.map((f, i) => <g key={f} opacity={shown(f, true) ? 1 : 0.3} onMouseEnter={() => setOver(f)}><rect x={540} y={fy(i) - FH / 2} width={W - 541} height={FH} rx={8} fill="#141d2f" /><text x={556} y={fy(i) - 6} fontSize={16} fontWeight={700} fill="#fff">{FACTS[f].name}</text><text x={556} y={fy(i) + 16} fontSize={12.5} fill="#cfd6e0">{FACTS[f].measures}</text></g>)}
        </svg></div>
      </Card>
      <Card title="Các bảng số liệu" hint="Số dòng là sau khi gộp theo các chiều, trong kỳ này và kỳ trước để so sánh.">
        <div className="-mx-1 overflow-x-auto"><table className="w-full min-w-[860px] text-sm"><thead><tr className="border-b border-slate-200 text-xs text-slate-500"><th scope="col" className="px-2 py-2 text-left font-medium">Bảng</th>{dims.map(([d, label]) => <th key={d} scope="col" className="px-1 py-2 text-center align-bottom font-medium">{label}</th>)}<th scope="col" className="px-2 py-2 text-right align-bottom font-medium">Số dòng</th></tr></thead>
          <tbody>{facts.map((f) => <tr key={f} className="border-b border-slate-100 last:border-0"><th scope="row" className="px-2 py-2.5 text-left"><span className="block font-semibold text-slate-900">{FACTS[f].name}</span><span className="block text-xs font-normal text-slate-600">{FACTS[f].row}</span><code className="text-xs font-normal text-slate-500">{FACTS[f].view}</code></th>
            {dims.map(([d, , columns]) => <td key={d} className="text-center text-base text-[#0f7a55]">{has(f, columns) ? <>●<span className="sr-only">có</span></> : <span className="text-slate-300">–<span className="sr-only">không</span></span>}</td>)}<td className="px-2 text-right tabular-nums text-slate-800">{num(model.facts[f]!.rows.length)}</td></tr>)}</tbody></table></div>
      </Card>
    </div>
  );
}
