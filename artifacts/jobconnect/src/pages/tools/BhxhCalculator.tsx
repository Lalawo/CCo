import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  calculateOneTimeBhxh, FIRST_YEAR, INCOME_ADJUSTMENT, LAST_YEAR, WAGE_ADJUSTMENT,
  type ContributionPeriod, type InsuranceKind,
} from "@/lib/tools/bhxh";
import { formatVnd } from "@/lib/tools/salary";
import { Article, Card, Notice, ToolPage } from "./ToolLayout";

const inputClass = "w-full rounded-md border border-[#dfe2e9] bg-white px-2 py-1.5 text-sm text-[#172235] outline-none focus:border-[#005aff]";
const parseMoney = (value: string) => Number(value.replace(/[^\d]/g, "")) || 0;
const showMoney = (value: number) => (value ? new Intl.NumberFormat("vi-VN").format(value) : "");
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => LAST_YEAR - i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const yearsText = (n: number) => `${n.toLocaleString("vi-VN")} năm`;

const DEFAULT_PERIODS: ContributionPeriod[] = [
  { kind: "compulsory", fromMonth: 1, fromYear: 2012, toMonth: 6, toYear: 2018, monthlyAmount: 6_000_000 },
  { kind: "compulsory", fromMonth: 7, fromYear: 2018, toMonth: 12, toYear: 2024, monthlyAmount: 12_000_000 },
];

export default function BhxhCalculatorPage() {
  const [mode, setMode] = useState<"compulsory" | "voluntary" | "both">("compulsory");
  const [periods, setPeriods] = useState<ContributionPeriod[]>(DEFAULT_PERIODS);
  const [support, setSupport] = useState(0);
  const result = useMemo(() => calculateOneTimeBhxh(periods, mode === "compulsory" ? 0 : support), [periods, support, mode]);

  const defaultKind: InsuranceKind = mode === "voluntary" ? "voluntary" : "compulsory";
  const update = (i: number, patch: Partial<ContributionPeriod>) => setPeriods(list => list.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const add = () => setPeriods(list => {
    const last = list[list.length - 1];
    const fromYear = last ? (last.toMonth === 12 ? last.toYear + 1 : last.toYear) : 2015;
    const fromMonth = last ? (last.toMonth === 12 ? 1 : last.toMonth + 1) : 1;
    return [...list, { kind: defaultKind, fromMonth, fromYear: Math.min(fromYear, LAST_YEAR), toMonth: 12, toYear: Math.min(fromYear, LAST_YEAR), monthlyAmount: last?.monthlyAmount ?? 5_000_000 }];
  });
  const switchMode = (next: typeof mode) => {
    setMode(next);
    if (next !== "both") setPeriods(list => list.map(p => ({ ...p, kind: next })));
  };

  return (
    <ToolPage
      title="Tính bảo hiểm xã hội một lần"
      description="Ước tính số tiền BHXH một lần theo Luật Bảo hiểm xã hội 2024 (hiệu lực từ 01/07/2025), Nghị định 158/2025/NĐ-CP, Nghị định 159/2025/NĐ-CP và hệ số điều chỉnh tiền lương áp dụng năm 2026."
      crumbs={[{ label: "Tính BHXH một lần" }]}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#f2f4f7] p-1" role="tablist">
              {([["compulsory", "BHXH bắt buộc"], ["voluntary", "BHXH tự nguyện"], ["both", "Cả hai"]] as const).map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => switchMode(id)} className={`rounded-md py-2 text-xs font-bold transition ${mode === id ? "bg-white text-[#005aff] shadow-sm" : "text-[#5b6577]"}`} data-testid={`button-bhxh-${id}`}>{label}</button>
              ))}
            </div>

            <p className="mt-4 text-xs text-[#5b6577]">Nhập lần lượt từng giai đoạn đóng BHXH theo thứ tự thời gian. Mỗi lần thay đổi mức lương, hãy thêm một giai đoạn mới.</p>
            <div className="mt-3 space-y-3" data-testid="bhxh-periods">
              {periods.map((p, i) => (
                <div key={i} className="rounded-lg border border-[#e7e9ee] p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#29364e]">Giai đoạn {i + 1}</p>
                    {periods.length > 1 && <button type="button" onClick={() => setPeriods(list => list.filter((_, j) => j !== i))} className="inline-flex items-center gap-1 text-[11px] text-[#8b94a3] hover:text-[#005aff]" aria-label={`Xóa giai đoạn ${i + 1}`}><Trash2 className="h-3.5 w-3.5" />Xóa</button>}
                  </div>
                  <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_1fr_1.2fr]">
                    <MonthYear label="Từ tháng" month={p.fromMonth} year={p.fromYear} onChange={(m, y) => update(i, { fromMonth: m, fromYear: y })} />
                    <MonthYear label="Đến tháng" month={p.toMonth} year={p.toYear} onChange={(m, y) => update(i, { toMonth: m, toYear: y })} />
                    <label className="block text-[11px] font-semibold text-[#5b6577]">{p.kind === "compulsory" ? "Mức lương đóng BHXH (đ/tháng)" : "Thu nhập đóng BHXH tự nguyện (đ/tháng)"}
                      <input inputMode="numeric" className={`${inputClass} mt-1`} value={showMoney(p.monthlyAmount)} onChange={e => update(i, { monthlyAmount: parseMoney(e.target.value) })} />
                    </label>
                  </div>
                  {mode === "both" && (
                    <select className={`${inputClass} mt-2 w-auto text-xs`} value={p.kind} onChange={e => update(i, { kind: e.target.value as InsuranceKind })} aria-label="Loại BHXH">
                      <option value="compulsory">BHXH bắt buộc</option>
                      <option value="voluntary">BHXH tự nguyện</option>
                    </select>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={add} className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-dashed border-[#005aff] px-3 py-2 text-xs font-semibold text-[#005aff] hover:bg-[#f0f3f8]" data-testid="button-add-period"><Plus className="h-3.5 w-3.5" />Thêm giai đoạn</button>

            {mode !== "compulsory" && (
              <label className="mt-4 block text-xs font-semibold text-[#39445a]">Số tiền Nhà nước đã hỗ trợ đóng BHXH tự nguyện (nếu có)
                <input inputMode="numeric" className={`${inputClass} mt-1`} value={showMoney(support)} onChange={e => setSupport(parseMoney(e.target.value))} placeholder="Xem trên ứng dụng VssID hoặc sổ BHXH" />
              </label>
            )}
            {result.errors.length > 0 && <div className="mt-4 space-y-2">{result.errors.map(e => <Notice key={e}>{e}</Notice>)}</div>}
          </Card>

          <Card>
            <h2 className="text-sm font-bold text-[#172235]">Diễn giải cách tính</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px]">
                <thead><tr className="text-left text-[11px] uppercase tracking-wide text-[#7a8495]"><th className="py-2">Giai đoạn</th><th>Loại</th><th>Số tháng</th><th>Mức đóng</th><th>Hệ số điều chỉnh</th><th className="text-right">Tổng sau điều chỉnh</th></tr></thead>
                <tbody className="divide-y divide-[#eef0f4]">
                  {result.rows.map(r => <tr key={r.label}><td className="py-2">{r.label}</td><td>{r.kind === "compulsory" ? "Bắt buộc" : "Tự nguyện"}</td><td>{r.months}</td><td>{showMoney(r.amount)}</td><td>{r.factorText}</td><td className="text-right">{showMoney(r.adjustedTotal)}</td></tr>)}
                </tbody>
              </table>
            </div>
            <ul className="mt-4 space-y-1.5 text-[13px] text-[#4a556b]">
              <li>Tổng thời gian đóng: <b>{result.totalMonths} tháng</b> ({result.monthsBefore2014} tháng trước 2014, {result.monthsFrom2014} tháng từ 2014).</li>
              <li>Mức bình quân tiền lương, thu nhập tháng đóng BHXH sau điều chỉnh: <b>{formatVnd(result.averageAdjusted)}</b>.</li>
              {result.underOneYear ? (
                <li>Thời gian đóng chưa đủ 1 năm: mức hưởng bằng 22% tổng tiền lương đã đóng (sau điều chỉnh), tối đa bằng 2 tháng lương bình quân.</li>
              ) : <>
                <li>Giai đoạn trước 2014: {yearsText(result.yearsBefore2014)} × 1,5 tháng × bình quân = <b>{formatVnd(result.benefitBefore2014)}</b>.</li>
                <li>Giai đoạn từ 2014 (gồm tháng lẻ chuyển sang): {yearsText(result.yearsFrom2014)} × 2 tháng × bình quân = <b>{formatVnd(result.benefitFrom2014)}</b>.</li>
              </>}
              {result.stateSupport > 0 && <li>Trừ số tiền Nhà nước đã hỗ trợ đóng: <b>−{formatVnd(result.stateSupport)}</b>.</li>}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="bg-[#10182c] text-white lg:sticky lg:top-24">
            <p className="text-xs font-semibold text-white/70">Tiền BHXH một lần ước tính</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-[#7aa9ff]" data-testid="bhxh-result">{formatVnd(result.benefit)}</p>
            <p className="mt-2 text-[11px] leading-5 text-white/60">Kết quả là ước tính tham khảo. Số tiền chính thức do cơ quan BHXH xác định khi giải quyết hồ sơ.</p>
          </Card>
          <Card>
            <h2 className="text-sm font-bold text-[#172235]">Hệ số điều chỉnh áp dụng năm 2026</h2>
            <div className="mt-2 max-h-72 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-white"><tr className="text-left text-[#7a8495]"><th className="py-1">Năm</th><th>Bắt buộc</th><th>Tự nguyện</th></tr></thead>
                <tbody className="divide-y divide-[#eef0f4]">
                  {Object.keys(WAGE_ADJUSTMENT).map(Number).reverse().map(y => <tr key={y}><td className="py-1">{y === 1994 ? "Trước 1995" : y}</td><td>{WAGE_ADJUSTMENT[y].toFixed(2).replace(".", ",")}</td><td>{INCOME_ADJUSTMENT[y] ? INCOME_ADJUSTMENT[y].toFixed(2).replace(".", ",") : "–"}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-[#7a8495]">Nguồn: Thông báo 340/BHXH-CSXH của Bảo hiểm xã hội Việt Nam.</p>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <Article sections={[
          {
            heading: "Ai được hưởng BHXH một lần?",
            paragraphs: ["Theo khoản 1 Điều 70 Luật BHXH 2024, người lao động được hưởng BHXH một lần khi có yêu cầu và thuộc một trong các trường hợp sau:"],
            bullets: [
              "Đủ tuổi nghỉ hưu nhưng chưa đủ 15 năm đóng BHXH và không tiếp tục đóng.",
              "Ra nước ngoài để định cư.",
              "Đang mắc một trong các bệnh nguy hiểm đến tính mạng như ung thư, bại liệt, xơ gan mất bù, lao nặng, AIDS và các bệnh khác theo quy định của Bộ Y tế.",
              "Người có mức suy giảm khả năng lao động từ 81% trở lên; người khuyết tật đặc biệt nặng.",
              "Người bắt đầu tham gia BHXH trước ngày 01/07/2025, sau 12 tháng không thuộc đối tượng đóng BHXH bắt buộc, không đóng BHXH tự nguyện và có thời gian đóng dưới 20 năm.",
              "Một số đối tượng thuộc lực lượng vũ trang khi phục viên, xuất ngũ, thôi việc mà không đủ điều kiện hưởng lương hưu.",
            ],
          },
          {
            heading: "Công thức tính",
            paragraphs: [
              "Mức hưởng = 1,5 × Mức bình quân tiền lương × Số năm đóng trước 2014 + 2 × Mức bình quân tiền lương × Số năm đóng từ 2014 trở đi.",
              "Mức bình quân tiền lương là bình quân của tiền lương (hoặc thu nhập với BHXH tự nguyện) các tháng đã đóng, sau khi nhân với hệ số điều chỉnh của từng năm.",
              "Tháng lẻ: từ 1 đến 6 tháng được tính là nửa năm, từ 7 đến 11 tháng được tính là một năm. Nếu thời gian đóng trước 2014 có tháng lẻ, số tháng lẻ đó được chuyển sang giai đoạn từ năm 2014 trở đi.",
              "Thời gian đóng chưa đủ 1 năm: mức hưởng bằng 22% tổng tiền lương, thu nhập đã đóng, tối đa bằng 2 lần mức bình quân.",
              "Với BHXH tự nguyện, số tiền hưởng được trừ đi khoản Nhà nước đã hỗ trợ đóng (nếu có).",
            ],
          },
          {
            heading: "Cân nhắc trước khi rút BHXH một lần",
            paragraphs: ["Khi nhận BHXH một lần, thời gian đóng tương ứng bị xóa và không còn được tính để hưởng lương hưu. Bảo lưu thời gian đóng giúp bạn có cơ hội đủ điều kiện hưởng lương hưu, kèm thẻ BHYT do quỹ BHXH chi trả khi nghỉ hưu. Hãy cân nhắc kỹ hoặc liên hệ cơ quan BHXH để được tư vấn."],
          },
        ]} />
        <div className="mt-5"><Notice>Công cụ chưa tính các trường hợp đặc thù như lương theo hệ số của khu vực nhà nước trước năm 2016 hoặc thời gian công tác trong lực lượng vũ trang. Nếu bạn thuộc các trường hợp này, kết quả có thể khác số tiền thực nhận.</Notice></div>
      </Card>
    </ToolPage>
  );
}

function MonthYear({ label, month, year, onChange }: { label: string; month: number; year: number; onChange: (m: number, y: number) => void }) {
  return (
    <div>
      <p className="text-[11px] font-semibold text-[#5b6577]">{label}</p>
      <div className="mt-1 grid grid-cols-[70px_1fr] gap-1.5">
        <select className={inputClass} value={month} onChange={e => onChange(Number(e.target.value), year)} aria-label={`${label} - tháng`}>{MONTHS.map(m => <option key={m} value={m}>{m}</option>)}</select>
        <select className={inputClass} value={year} onChange={e => onChange(month, Number(e.target.value))} aria-label={`${label} - năm`}>{YEARS.map(y => <option key={y} value={y}>{y}</option>)}</select>
      </div>
    </div>
  );
}
