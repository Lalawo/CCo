import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";
import {
  calculateSalary, DEPENDENT_DEDUCTION, EMPLOYEE_RATES, EMPLOYER_RATES, findPeriod, formatVnd, PERSONAL_DEDUCTION,
  POLICY_PERIODS, REGIONAL_MINIMUM_WAGE, TAX_BRACKETS, type Region, type TaxMethod,
} from "@/lib/tools/salary";
import { Article, Card, Notice, ToolPage } from "./ToolLayout";

const parseMoney = (value: string) => Number(value.replace(/[^\d]/g, "")) || 0;
const showMoney = (value: number) => (value ? new Intl.NumberFormat("vi-VN").format(value) : "");
const pct = (rate: number) => `${(rate * 100).toLocaleString("vi-VN")}%`;

const inputClass = "mt-1 w-full rounded-md border border-[#dfe2e9] bg-white px-3 py-2 text-sm text-[#172235] outline-none focus:border-[#bd1e46] focus:ring-2 focus:ring-[#bd1e46]/15";

export default function SalaryCalculatorPage() {
  const [direction, setDirection] = useState<"grossToNet" | "netToGross">("grossToNet");
  const [amount, setAmount] = useState(30_000_000);
  const [insuranceMode, setInsuranceMode] = useState<"full" | "custom">("full");
  const [insuranceSalary, setInsuranceSalary] = useState(10_000_000);
  const [dependents, setDependents] = useState(0);
  const [region, setRegion] = useState<Region>(1);
  const [periodId, setPeriodId] = useState(POLICY_PERIODS[0].id);
  const [taxMethod, setTaxMethod] = useState<TaxMethod>("progressive");
  const [exempt, setExempt] = useState(0);

  const result = useMemo(() => calculateSalary({
    amount, direction, insuranceSalary: insuranceMode === "full" ? null : insuranceSalary,
    dependents, region, periodId, taxMethod, taxExemptIncome: exempt,
  }), [amount, direction, insuranceMode, insuranceSalary, dependents, region, periodId, taxMethod, exempt]);
  const period = findPeriod(periodId);
  const flat = taxMethod === "flat10";

  return (
    <ToolPage
      title="Tính lương Gross sang Net và Net sang Gross"
      description="Quy đổi lương theo Luật Thuế TNCN 2025 (biểu thuế 5 bậc), giảm trừ gia cảnh 15,5 triệu đồng và mức đóng BHXH, BHYT, BHTN hiện hành. Áp dụng cho kỳ tính thuế năm 2026."
      crumbs={[{ label: "Tính lương Gross – Net" }]}
    >
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#f2f4f7] p-1" role="tablist">
            {(["grossToNet", "netToGross"] as const).map(d => (
              <button key={d} type="button" role="tab" aria-selected={direction === d} onClick={() => setDirection(d)} className={`rounded-md py-2 text-xs font-bold transition ${direction === d ? "bg-white text-[#bd1e46] shadow-sm" : "text-[#5b6577]"}`} data-testid={`button-${d}`}>
                {d === "grossToNet" ? "GROSS → NET" : "NET → GROSS"}
              </button>
            ))}
          </div>

          <label className="mt-4 block text-xs font-semibold text-[#39445a]">
            {direction === "grossToNet" ? "Thu nhập Gross (VNĐ/tháng)" : "Thu nhập Net mong muốn (VNĐ/tháng)"}
            <input inputMode="numeric" className={inputClass} value={showMoney(amount)} onChange={e => setAmount(parseMoney(e.target.value))} data-testid="input-amount" />
          </label>

          <fieldset className="mt-4">
            <legend className="text-xs font-semibold text-[#39445a]">Cách tính thuế</legend>
            <div className="mt-1 grid gap-1.5 text-xs text-[#39445a]">
              <Radio checked={!flat} onChange={() => setTaxMethod("progressive")}>Lũy tiến từng phần (hợp đồng lao động từ 3 tháng)</Radio>
              <Radio checked={flat} onChange={() => setTaxMethod("flat10")}>Khấu trừ 10% (không ký HĐLĐ hoặc HĐLĐ dưới 3 tháng)</Radio>
            </div>
          </fieldset>

          {!flat && <>
            <fieldset className="mt-4">
              <legend className="text-xs font-semibold text-[#39445a]">Lương đóng bảo hiểm</legend>
              <div className="mt-1 grid gap-1.5 text-xs text-[#39445a]">
                <Radio checked={insuranceMode === "full"} onChange={() => setInsuranceMode("full")}>Trên lương chính thức (bằng lương Gross)</Radio>
                <Radio checked={insuranceMode === "custom"} onChange={() => setInsuranceMode("custom")}>Mức khác</Radio>
              </div>
              {insuranceMode === "custom" && <input inputMode="numeric" aria-label="Lương đóng bảo hiểm" className={inputClass} value={showMoney(insuranceSalary)} onChange={e => setInsuranceSalary(parseMoney(e.target.value))} data-testid="input-insurance-salary" />}
            </fieldset>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[#39445a]">Số người phụ thuộc
                <input type="number" min={0} max={20} className={inputClass} value={dependents} onChange={e => setDependents(Math.max(0, Math.min(20, Number(e.target.value) || 0)))} data-testid="input-dependents" />
              </label>
              <label className="block text-xs font-semibold text-[#39445a]">Vùng
                <select className={inputClass} value={region} onChange={e => setRegion(Number(e.target.value) as Region)} data-testid="select-region">
                  {([1, 2, 3, 4] as Region[]).map(r => <option key={r} value={r}>Vùng {["I", "II", "III", "IV"][r - 1]}</option>)}
                </select>
              </label>
            </div>

            <label className="mt-4 block text-xs font-semibold text-[#39445a]">Thu nhập không chịu thuế trong Gross (nếu có)
              <input inputMode="numeric" className={inputClass} value={showMoney(exempt)} placeholder="Ví dụ: tiền ăn ca, phụ cấp điện thoại theo quy chế" onChange={e => setExempt(parseMoney(e.target.value))} data-testid="input-exempt" />
            </label>
          </>}

          <label className="mt-4 block text-xs font-semibold text-[#39445a]">Thời điểm áp dụng
            <select className={inputClass} value={periodId} onChange={e => setPeriodId(e.target.value)} data-testid="select-period">
              {POLICY_PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <p className="mt-3 text-[11px] leading-5 text-[#7a8495]">Lương cơ sở {formatVnd(period.baseSalary)} · Lương tối thiểu vùng {["I", "II", "III", "IV"][region - 1]} {formatVnd(REGIONAL_MINIMUM_WAGE[region])}</p>
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Lương Gross" value={formatVnd(result.gross)} />
              <div className="hidden items-center justify-center text-[#bd1e46] sm:flex"><ArrowLeftRight className="h-6 w-6" /></div>
              <Stat label="Lương Net" value={formatVnd(result.net)} highlight testId="result-net" />
            </div>
            <div className="mt-4 grid gap-3 border-t border-[#eef0f4] pt-4 sm:grid-cols-3">
              <Mini label="Bảo hiểm người lao động đóng" value={formatVnd(result.employee.total)} />
              <Mini label="Thuế TNCN" value={formatVnd(result.tax)} />
              <Mini label="Tổng chi phí doanh nghiệp" value={formatVnd(result.employerCost)} />
            </div>
            {result.warnings.length > 0 && <div className="mt-4 space-y-2">{result.warnings.map(w => <Notice key={w}>{w}</Notice>)}</div>}
          </Card>

          <Card>
            <h2 className="text-sm font-bold text-[#172235]">Diễn giải chi tiết (VNĐ)</h2>
            <table className="mt-3 w-full text-[13px]" data-testid="salary-breakdown">
              <tbody className="divide-y divide-[#eef0f4]">
                <Row label="Lương Gross" value={result.gross} strong />
                {!flat && <>
                  <Row label={`Bảo hiểm xã hội (${pct(EMPLOYEE_RATES.socialInsurance)})`} value={-result.employee.social} />
                  <Row label={`Bảo hiểm y tế (${pct(EMPLOYEE_RATES.healthInsurance)})`} value={-result.employee.health} />
                  <Row label={`Bảo hiểm thất nghiệp (${pct(EMPLOYEE_RATES.unemploymentInsurance)})`} value={-result.employee.unemployment} />
                  <Row label="Thu nhập trước thuế" value={result.incomeBeforeTax} strong />
                  {exempt > 0 && <Row label="Thu nhập không chịu thuế" value={-Math.min(exempt, result.gross)} />}
                  <Row label="Giảm trừ gia cảnh bản thân" value={-result.personalDeduction} />
                  <Row label={`Giảm trừ người phụ thuộc (${dependents} người)`} value={-result.dependentDeduction} />
                </>}
                <Row label={flat ? "Thu nhập tính thuế (khấu trừ 10%)" : "Thu nhập tính thuế"} value={result.taxableIncome} strong />
                <Row label="Thuế thu nhập cá nhân" value={-result.tax} />
                <Row label="Lương Net" value={result.net} strong accent />
              </tbody>
            </table>
          </Card>

          {!flat && result.brackets.length > 0 && (
            <Card>
              <h2 className="text-sm font-bold text-[#172235]">Chi tiết thuế TNCN theo bậc</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[480px] text-[13px]">
                  <thead><tr className="text-left text-[11px] uppercase tracking-wide text-[#7a8495]"><th className="py-2">Bậc</th><th>Thu nhập tính thuế/tháng</th><th>Thuế suất</th><th className="text-right">Thu nhập trong bậc</th><th className="text-right">Tiền thuế</th></tr></thead>
                  <tbody className="divide-y divide-[#eef0f4]">
                    {result.brackets.map((b, i) => (
                      <tr key={i}><td className="py-2">{i + 1}</td><td>{bracketLabel(b.from, b.to)}</td><td>{pct(b.rate)}</td><td className="text-right">{showMoney(b.taxable) || "0"}</td><td className="text-right font-semibold">{showMoney(b.tax) || "0"}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {!flat && (
            <Card>
              <h2 className="text-sm font-bold text-[#172235]">Người sử dụng lao động trả (VNĐ)</h2>
              <table className="mt-3 w-full text-[13px]">
                <tbody className="divide-y divide-[#eef0f4]">
                  <Row label="Lương Gross" value={result.gross} strong />
                  <Row label={`Bảo hiểm xã hội (${pct(EMPLOYER_RATES.socialInsurance)})`} value={result.employer.social} />
                  <Row label={`Bảo hiểm tai nạn lao động – bệnh nghề nghiệp (${pct(EMPLOYER_RATES.accidentInsurance)})`} value={result.employer.accident} />
                  <Row label={`Bảo hiểm y tế (${pct(EMPLOYER_RATES.healthInsurance)})`} value={result.employer.health} />
                  <Row label={`Bảo hiểm thất nghiệp (${pct(EMPLOYER_RATES.unemploymentInsurance)})`} value={result.employer.unemployment} />
                  <Row label="Tổng cộng" value={result.employerCost} strong accent />
                </tbody>
              </table>
            </Card>
          )}

          <Card>
            <Article sections={[
              {
                heading: "Lương Gross và lương Net khác nhau thế nào?",
                paragraphs: [
                  "Lương Gross là tổng thu nhập ghi trong hợp đồng, chưa trừ bảo hiểm bắt buộc và thuế thu nhập cá nhân. Lương Net là số tiền thực nhận sau khi đã trừ các khoản đó.",
                  "Khi thỏa thuận lương, hãy hỏi rõ con số là Gross hay Net. Cùng một mức Gross, người có nhiều người phụ thuộc hoặc lương đóng bảo hiểm thấp hơn sẽ có lương Net khác nhau.",
                ],
              },
              {
                heading: "Công thức tính",
                paragraphs: [
                  "Lương Net = Lương Gross − (BHXH + BHYT + BHTN) − Thuế TNCN.",
                  "Thu nhập tính thuế = Lương Gross − Bảo hiểm bắt buộc − Thu nhập miễn thuế − Giảm trừ bản thân − Giảm trừ người phụ thuộc.",
                  `Giảm trừ gia cảnh từ kỳ tính thuế 2026: ${formatVnd(PERSONAL_DEDUCTION)}/tháng cho bản thân và ${formatVnd(DEPENDENT_DEDUCTION)}/tháng cho mỗi người phụ thuộc (Nghị quyết 110/2025/UBTVQH15).`,
                ],
              },
              {
                heading: "Biểu thuế lũy tiến từng phần 5 bậc (Luật Thuế TNCN số 109/2025/QH15)",
                paragraphs: ["Áp dụng cho thu nhập từ tiền lương, tiền công của cá nhân cư trú từ kỳ tính thuế năm 2026."],
                bullets: TAX_BRACKETS.map((b, i) => `Bậc ${i + 1}: ${bracketLabel(i === 0 ? 0 : TAX_BRACKETS[i - 1].upTo, b.upTo)} – thuế suất ${pct(b.rate)}`),
              },
              {
                heading: "Tỷ lệ và mức đóng bảo hiểm bắt buộc",
                paragraphs: [
                  "Người lao động đóng 10,5% gồm BHXH 8%, BHYT 1,5%, BHTN 1%. Doanh nghiệp đóng 21,5% gồm BHXH 17%, bảo hiểm tai nạn lao động – bệnh nghề nghiệp 0,5%, BHYT 3%, BHTN 1%.",
                  `Tiền lương đóng BHXH, BHYT tối đa bằng 20 lần lương cơ sở (${formatVnd(20 * period.baseSalary)} với lương cơ sở ${formatVnd(period.baseSalary)}). Tiền lương đóng BHTN tối đa bằng 20 lần lương tối thiểu vùng.`,
                  "Lương tối thiểu vùng từ 01/01/2026 (Nghị định 293/2025/NĐ-CP): Vùng I 5.310.000 đ, Vùng II 4.730.000 đ, Vùng III 4.140.000 đ, Vùng IV 3.700.000 đ. Lương đóng bảo hiểm không được thấp hơn mức này.",
                ],
              },
              {
                heading: "Khấu trừ 10%",
                paragraphs: ["Với cá nhân không ký hợp đồng lao động hoặc ký hợp đồng dưới 3 tháng, tổ chức chi trả khấu trừ 10% trên thu nhập mỗi lần chi trả từ 5.000.000 đồng trở lên (từ 01/07/2026; trước đó là 2.000.000 đồng). Cá nhân có thể cam kết thu nhập dưới ngưỡng chịu thuế để tạm thời chưa bị khấu trừ theo quy định."],
              },
            ]} />
            <div className="mt-5"><Notice>Kết quả là ước tính để tham khảo, chưa tính các khoản giảm trừ khác như đóng góp từ thiện, quỹ hưu trí tự nguyện hoặc các khoản miễn thuế đặc thù. Mức chi trả chính xác do doanh nghiệp và cơ quan thuế xác định.</Notice></div>
          </Card>
        </div>
      </div>
    </ToolPage>
  );
}

function bracketLabel(from: number, to: number) {
  const m = (v: number) => `${v / 1_000_000} triệu`;
  if (from === 0) return `Đến ${m(to)}`;
  if (to === Infinity) return `Trên ${m(from)}`;
  return `Trên ${m(from)} đến ${m(to)}`;
}

function Radio({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return <label className="flex cursor-pointer items-start gap-2"><input type="radio" className="mt-0.5 accent-[#bd1e46]" checked={checked} onChange={onChange} />{children}</label>;
}

function Stat({ label, value, highlight = false, testId }: { label: string; value: string; highlight?: boolean; testId?: string }) {
  return <div><p className="text-xs font-semibold text-[#7a8495]">{label}</p><p className={`mt-1 font-display text-2xl font-extrabold ${highlight ? "text-[#bd1e46]" : "text-[#172235]"}`} data-testid={testId}>{value}</p></div>;
}

function Mini({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[11px] text-[#7a8495]">{label}</p><p className="mt-0.5 text-sm font-bold text-[#29364e]">{value}</p></div>;
}

function Row({ label, value, strong = false, accent = false }: { label: string; value: number; strong?: boolean; accent?: boolean }) {
  return (
    <tr>
      <td className={`py-2 pr-3 ${strong ? "font-semibold text-[#172235]" : "text-[#4a556b]"}`}>{label}</td>
      <td className={`py-2 text-right ${strong ? "font-bold" : ""} ${accent ? "text-[#bd1e46]" : "text-[#172235]"}`}>{value < 0 ? "−" : ""}{new Intl.NumberFormat("vi-VN").format(Math.abs(Math.round(value)))}</td>
    </tr>
  );
}
