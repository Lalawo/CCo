import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";
import {
  calculateSalary, DEPENDENT_DEDUCTION, EMPLOYEE_RATES, EMPLOYER_RATES, findPeriod, formatVnd, PERSONAL_DEDUCTION,
  POLICY_PERIODS, REGIONAL_MINIMUM_WAGE, TAX_BRACKETS, type Region, type TaxMethod,
} from "@/lib/tools/salary";
import { Link } from "wouter";
import { Article, Card, Notice, ToolPage } from "./ToolLayout";

const parseMoney = (value: string) => Number(value.replace(/[^\d]/g, "")) || 0;
const showMoney = (value: number) => (value ? new Intl.NumberFormat("vi-VN").format(value) : "");
const pct = (rate: number) => `${(rate * 100).toLocaleString("vi-VN")}%`;

const inputClass = "mt-1 w-full rounded-md border border-[#dfe2e9] bg-white px-3 py-2 text-sm text-[#172235] outline-none focus:border-[#005aff] focus:ring-2 focus:ring-[#005aff]/15";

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
  const [currency, setCurrency] = useState<"VND" | "USD">("VND");
  const [rate, setRate] = useState(25_000);

  // Mọi khoản tiền được lưu bằng VNĐ; khi chọn USD, ô nhập hiển thị và nhận giá trị USD theo tỷ giá người dùng nhập.
  const factor = currency === "USD" ? Math.max(1, rate) : 1;
  const unit = currency === "USD" ? "USD" : "VNĐ";
  const toInput = (vnd: number) => showMoney(Math.round(vnd / factor));
  const fromInput = (text: string) => parseMoney(text) * factor;

  const result = useMemo(() => calculateSalary({
    amount, direction, insuranceSalary: insuranceMode === "full" ? null : insuranceSalary,
    dependents, region, periodId, taxMethod, taxExemptIncome: exempt,
  }), [amount, direction, insuranceMode, insuranceSalary, dependents, region, periodId, taxMethod, exempt]);
  const usd = (vnd: number) => currency === "USD" ? ` ≈ ${new Intl.NumberFormat("vi-VN").format(Math.round(vnd / factor))} USD` : "";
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
              <button key={d} type="button" role="tab" aria-selected={direction === d} onClick={() => setDirection(d)} className={`rounded-md py-2 text-xs font-bold transition ${direction === d ? "bg-white text-[#005aff] shadow-sm" : "text-[#5b6577]"}`} data-testid={`button-${d}`}>
                {d === "grossToNet" ? "GROSS → NET" : "NET → GROSS"}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-[1fr_auto] items-end gap-3">
            <fieldset>
              <legend className="text-xs font-semibold text-[#39445a]">Đơn vị tiền</legend>
              <div className="mt-1 flex gap-4 text-xs text-[#39445a]">
                <Radio checked={currency === "VND"} onChange={() => setCurrency("VND")}>VNĐ</Radio>
                <Radio checked={currency === "USD"} onChange={() => setCurrency("USD")}>USD</Radio>
              </div>
            </fieldset>
            {currency === "USD" && <label className="block text-[11px] font-semibold text-[#39445a]">Tỷ giá (VNĐ/USD)
              <input inputMode="numeric" className={`${inputClass} w-32`} value={showMoney(rate)} onChange={e => setRate(parseMoney(e.target.value))} data-testid="input-rate" />
            </label>}
          </div>
          {currency === "USD" && <p className="mt-1 text-[11px] text-[#7a8495]">Nhập tỷ giá doanh nghiệp dùng để quy đổi lương. Thuế và bảo hiểm luôn được tính bằng VNĐ.</p>}

          <label className="mt-4 block text-xs font-semibold text-[#39445a]">
            {direction === "grossToNet" ? `Thu nhập Gross (${unit}/tháng)` : `Thu nhập Net mong muốn (${unit}/tháng)`}
            <input inputMode="numeric" className={inputClass} value={toInput(amount)} onChange={e => setAmount(fromInput(e.target.value))} data-testid="input-amount" />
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
              {insuranceMode === "custom" && <input inputMode="numeric" aria-label="Lương đóng bảo hiểm" className={inputClass} value={toInput(insuranceSalary)} onChange={e => setInsuranceSalary(fromInput(e.target.value))} data-testid="input-insurance-salary" />}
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
              <input inputMode="numeric" className={inputClass} value={toInput(exempt)} placeholder="Ví dụ: tiền ăn ca, phụ cấp điện thoại theo quy chế" onChange={e => setExempt(fromInput(e.target.value))} data-testid="input-exempt" />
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
              <Stat label="Lương Gross" value={formatVnd(result.gross)} note={usd(result.gross)} />
              <div className="hidden items-center justify-center text-[#005aff] sm:flex"><ArrowLeftRight className="h-6 w-6" /></div>
              <Stat label="Lương Net" value={formatVnd(result.net)} note={usd(result.net)} highlight testId="result-net" />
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
      <SalaryGuide />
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
  return <label className="flex cursor-pointer items-start gap-2"><input type="radio" className="mt-0.5 accent-[#005aff]" checked={checked} onChange={onChange} />{children}</label>;
}

function Stat({ label, value, note, highlight = false, testId }: { label: string; value: string; note?: string; highlight?: boolean; testId?: string }) {
  return <div><p className="text-xs font-semibold text-[#7a8495]">{label}</p><p className={`mt-1 font-display text-2xl font-extrabold ${highlight ? "text-[#005aff]" : "text-[#172235]"}`} data-testid={testId}>{value}</p>{note && <p className="text-xs text-[#7a8495]">{note.replace(" ≈ ", "≈ ")}</p>}</div>;
}

function Mini({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[11px] text-[#7a8495]">{label}</p><p className="mt-0.5 text-sm font-bold text-[#29364e]">{value}</p></div>;
}

function Row({ label, value, strong = false, accent = false }: { label: string; value: number; strong?: boolean; accent?: boolean }) {
  return (
    <tr>
      <td className={`py-2 pr-3 ${strong ? "font-semibold text-[#172235]" : "text-[#4a556b]"}`}>{label}</td>
      <td className={`py-2 text-right ${strong ? "font-bold" : ""} ${accent ? "text-[#005aff]" : "text-[#172235]"}`}>{value < 0 ? "−" : ""}{new Intl.NumberFormat("vi-VN").format(Math.abs(Math.round(value)))}</td>
    </tr>
  );
}

const EXAMPLE_BASE = { dependents: 0, region: 1 as Region, periodId: POLICY_PERIODS[0].id, taxMethod: "progressive" as TaxMethod, taxExemptIncome: 0 };

function SalaryGuide() {
  const ex1 = calculateSalary({ ...EXAMPLE_BASE, amount: 15_000_000, direction: "grossToNet", insuranceSalary: null });
  const ex2 = calculateSalary({ ...EXAMPLE_BASE, amount: 40_000_000, direction: "grossToNet", insuranceSalary: null, dependents: 1 });
  const ex3a = calculateSalary({ ...EXAMPLE_BASE, amount: 20_000_000, direction: "netToGross", insuranceSalary: null });
  const ex3b = calculateSalary({ ...EXAMPLE_BASE, amount: 20_000_000, direction: "netToGross", insuranceSalary: REGIONAL_MINIMUM_WAGE[1] });
  const v = (n: number) => formatVnd(n);
  return (
    <div className="mt-6 space-y-6" data-testid="salary-guide">
      <Card>
        <h2 className="font-display text-lg font-extrabold text-[#172235]">Lương Gross và lương Net: hiểu đúng trước khi deal lương</h2>
        <div className="mt-3 grid gap-5 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-bold text-[#005aff]">Lương Gross là gì?</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-[#4a556b]">Gross là tổng số tiền doanh nghiệp cam kết trả cho bạn mỗi tháng theo hợp đồng, gồm lương cơ bản, phụ cấp và các khoản bổ sung. Con số này chưa trừ phần bảo hiểm bắt buộc bạn phải đóng và thuế thu nhập cá nhân. Đây là căn cứ để ghi trong hợp đồng lao động và để tính các khoản đóng góp theo luật.</p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#005aff]">Lương Net là gì?</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-[#4a556b]">Net là số tiền thật sự về tài khoản của bạn sau khi doanh nghiệp đã khấu trừ BHXH, BHYT, BHTN và thuế TNCN. Khi bạn thỏa thuận lương Net, doanh nghiệp chịu trách nhiệm tính ngược ra Gross và lo phần đóng góp, nên bạn biết chắc mình nhận bao nhiêu nhưng khó thấy toàn bộ chi phí phía sau.</p>
          </div>
        </div>
        <h3 className="mt-6 text-sm font-bold text-[#172235]">So sánh nhanh</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead><tr className="bg-[#f7f8fa] text-left text-[11px] uppercase tracking-wide text-[#7a8495]"><th className="px-3 py-2">Tiêu chí</th><th className="px-3">Lương Gross</th><th className="px-3">Lương Net</th></tr></thead>
            <tbody className="divide-y divide-[#eef0f4] text-[#4a556b]">
              {[
                ["Bản chất", "Tổng thu nhập trước khấu trừ", "Thu nhập thực nhận sau khấu trừ"],
                ["Quan hệ", "Luôn lớn hơn hoặc bằng Net", "Luôn nhỏ hơn hoặc bằng Gross"],
                ["Khi chính sách thay đổi", "Bạn chịu tác động: thuế, bảo hiểm tăng thì Net giảm", "Doanh nghiệp chịu tác động: phải tăng Gross để giữ Net"],
                ["Tính minh bạch", "Dễ kiểm tra từng khoản đóng góp trên phiếu lương", "Cần hỏi thêm Gross để biết mức đóng bảo hiểm"],
                ["Quyền lợi bảo hiểm", "Rõ mức lương đóng BHXH làm căn cứ hưởng thai sản, ốm đau, hưu trí", "Có thể bị đóng trên mức thấp nếu không thỏa thuận rõ"],
                ["Phổ biến ở", "Hầu hết doanh nghiệp, hợp đồng lao động", "Một số doanh nghiệp FDI, vị trí cấp cao, chuyên gia"],
              ].map(([a, b, c]) => <tr key={a}><td className="px-3 py-2 font-semibold text-[#29364e]">{a}</td><td className="px-3">{b}</td><td className="px-3">{c}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-extrabold text-[#172235]">Ví dụ tính lương theo quy định năm 2026</h2>
        <p className="mt-1 text-xs text-[#7a8495]">Các con số dưới đây được chính công cụ tính tự động, áp dụng Vùng I, lương cơ sở {v(POLICY_PERIODS[0].baseSalary)}, đóng bảo hiểm trên toàn bộ lương trừ khi ghi khác.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Example title="Ví dụ 1: Gross 15 triệu, chưa có người phụ thuộc" lines={[
            `Bảo hiểm (10,5%): ${v(ex1.gross)} × 10,5% = ${v(ex1.employee.total)}`,
            `Thu nhập trước thuế: ${v(ex1.incomeBeforeTax)}`,
            `Sau giảm trừ bản thân ${v(PERSONAL_DEDUCTION)}, thu nhập tính thuế còn ${v(ex1.taxableIncome)}`,
            `Thuế TNCN: ${v(ex1.tax)}`,
          ]} result={`Lương Net: ${v(ex1.net)}`} />
          <Example title="Ví dụ 2: Gross 40 triệu, nuôi 1 con nhỏ" lines={[
            `Bảo hiểm (10,5%): ${v(ex2.employee.total)}`,
            `Thu nhập trước thuế: ${v(ex2.incomeBeforeTax)}`,
            `Giảm trừ: ${v(PERSONAL_DEDUCTION)} + ${v(DEPENDENT_DEDUCTION)} = ${v(PERSONAL_DEDUCTION + DEPENDENT_DEDUCTION)}`,
            `Thu nhập tính thuế: ${v(ex2.taxableIncome)}`,
            `Thuế: ${ex2.brackets.map(b => `${v(b.tax)}`).join(" + ")} = ${v(ex2.tax)}`,
          ]} result={`Lương Net: ${v(ex2.net)}`} />
          <Example title="Ví dụ 3: Muốn nhận Net 20 triệu thì Gross bao nhiêu?" lines={[
            `Cách 1, đóng bảo hiểm trên toàn bộ lương: Gross cần ${v(ex3a.gross)} (bảo hiểm ${v(ex3a.employee.total)}, thuế ${v(ex3a.tax)}).`,
            `Cách 2, đóng bảo hiểm trên mức lương tối thiểu vùng I ${v(REGIONAL_MINIMUM_WAGE[1])}: Gross cần ${v(ex3b.gross)} (bảo hiểm ${v(ex3b.employee.total)}, thuế ${v(ex3b.tax)}).`,
            "Cách 2 có Gross thấp hơn nhưng quyền lợi BHXH (thai sản, ốm đau, lương hưu, trợ cấp thất nghiệp) cũng thấp hơn tương ứng.",
          ]} result={`Chênh lệch Gross: ${v(ex3a.gross - ex3b.gross)}`} />
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-extrabold text-[#172235]">Nên thỏa thuận lương Gross hay lương Net?</h2>
        <div className="mt-3 grid gap-5 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-bold text-[#172235]">Chọn Gross khi</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-6 text-[#4a556b]">
              <li>Bạn muốn hợp đồng ghi đúng toàn bộ thu nhập, làm căn cứ cho bảo hiểm, vay vốn, chứng minh thu nhập.</li>
              <li>Bạn có hoặc sắp có người phụ thuộc: giảm trừ gia cảnh giúp Net tăng và phần lợi này thuộc về bạn.</li>
              <li>Bạn muốn tự kiểm tra từng khoản trên phiếu lương.</li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#172235]">Chọn Net khi</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-6 text-[#4a556b]">
              <li>Bạn cần biết chắc số tiền thực nhận để lên kế hoạch chi tiêu.</li>
              <li>Bạn là chuyên gia, người nước ngoài hoặc ứng tuyển vị trí mà doanh nghiệp thường cam kết Net.</li>
              <li>Khi đó, hãy đề nghị ghi rõ mức lương đóng bảo hiểm trong hợp đồng để bảo vệ quyền lợi.</li>
            </ul>
          </div>
        </div>
        <p className="mt-4 text-[13px] leading-6 text-[#4a556b]">Dù chọn cách nào, hãy dùng công cụ phía trên để quy đổi sang cả hai con số trước buổi phỏng vấn. Bạn sẽ biết mức đề xuất của nhà tuyển dụng thực chất là bao nhiêu và đàm phán tự tin hơn.</p>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-extrabold text-[#172235]">Câu hỏi thường gặp</h2>
        <div className="mt-3 divide-y divide-[#eef0f4]" data-testid="salary-faq">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="cursor-pointer list-none text-[13px] font-semibold text-[#172235] marker:hidden group-open:text-[#005aff]">{q}</summary>
              <p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{a}</p>
            </details>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-bold text-[#172235]">Công cụ liên quan</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {[["Tra cứu lương theo vị trí", "/luong"], ["Tính BHXH một lần", "/cong-cu/tinh-bhxh-mot-lan"], ["La bàn hướng nghiệp", "/cong-cu/la-ban-huong-nghiep"], ["Trắc nghiệm tính cách", "/cong-cu/trac-nghiem-tinh-cach"], ["Cẩm nang việc làm", "/blog"], ["Tìm việc làm", "/viec-lam"]].map(([label, href]) => (
            <Link key={href} href={href} className="rounded-full border border-[#e2e5eb] bg-white px-3 py-1.5 text-xs font-semibold text-[#39445a] hover:border-[#005aff] hover:text-[#005aff]">{label}</Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Example({ title, lines, result }: { title: string; lines: string[]; result: string }) {
  return (
    <div className="flex flex-col rounded-lg border border-[#eef0f4] p-4">
      <h3 className="text-[13px] font-bold text-[#172235]">{title}</h3>
      <ul className="mt-2 flex-1 space-y-1.5 text-xs leading-5 text-[#4a556b]">{lines.map(l => <li key={l}>• {l}</li>)}</ul>
      <p className="mt-3 rounded-md bg-[#f0f3f8] px-3 py-2 text-[13px] font-bold text-[#005aff]">{result}</p>
    </div>
  );
}

const FAQ: [string, string][] = [
  ["Công thức chung để tính lương Net từ lương Gross là gì?", "Lương Net = Lương Gross − Bảo hiểm bắt buộc người lao động đóng (BHXH 8%, BHYT 1,5%, BHTN 1%) − Thuế TNCN. Thuế TNCN tính trên thu nhập tính thuế, tức Gross trừ bảo hiểm, các khoản miễn thuế và giảm trừ gia cảnh, rồi áp biểu thuế lũy tiến 5 bậc."],
  ["Làm sao tính ngược từ lương Net ra lương Gross?", "Vì thuế lũy tiến theo bậc và bảo hiểm có mức trần, không có một phép chia cố định cho mọi trường hợp. Cách làm chính xác là thử dần các mức Gross cho đến khi Net khớp mục tiêu; công cụ phía trên làm việc này tự động. Với thu nhập chưa phải nộp thuế và đóng bảo hiểm trên toàn bộ lương, có thể ước nhanh Gross = Net ÷ 0,895."],
  ["Năm 2026 có gì mới khi tính lương Gross – Net?", "Từ kỳ tính thuế 2026: biểu thuế còn 5 bậc (5%, 10%, 20%, 30%, 35%) thay cho 7 bậc; giảm trừ bản thân tăng lên 15,5 triệu đồng/tháng và người phụ thuộc 6,2 triệu đồng/tháng. Lương tối thiểu vùng tăng từ 01/01/2026 và lương cơ sở tăng lên 2.530.000 đồng từ 01/07/2026, kéo mức trần đóng BHXH, BHYT lên 50,6 triệu đồng/tháng."],
  ["Thu nhập bao nhiêu thì phải nộp thuế TNCN?", "Với người độc thân đóng bảo hiểm trên toàn bộ lương, thuế phát sinh khi lương Gross vượt khoảng 17,3 triệu đồng/tháng (15,5 triệu ÷ 0,895). Mỗi người phụ thuộc nâng ngưỡng này thêm khoảng 6,9 triệu đồng."],
  ["Lương đóng bảo hiểm có được thấp hơn lương thực nhận không?", "Lương đóng BHXH gồm mức lương, phụ cấp lương và các khoản bổ sung được thỏa thuận cố định. Mức đóng không được thấp hơn lương tối thiểu vùng. Thỏa thuận đóng trên mức thấp hơn thực tế giúp tăng Net trước mắt nhưng làm giảm quyền lợi thai sản, ốm đau, thất nghiệp và lương hưu."],
  ["Người phụ thuộc gồm những ai?", "Con dưới 18 tuổi; con từ 18 tuổi trở lên bị khuyết tật, không có khả năng lao động hoặc đang học đại học, cao đẳng, trung cấp mà không có thu nhập hoặc thu nhập bình quân không quá 3 triệu đồng/tháng; vợ hoặc chồng, cha mẹ, người khác ngoài độ tuổi lao động hoặc không có khả năng lao động và có thu nhập không quá mức này. Bạn cần đăng ký người phụ thuộc với doanh nghiệp hoặc cơ quan thuế để được giảm trừ."],
  ["Phụ cấp nào không phải chịu thuế?", "Một số khoản như tiền ăn giữa ca trong mức quy định, phụ cấp độc hại, tiền làm thêm giờ, làm đêm (từ năm 2026 miễn toàn bộ trong giới hạn luật cho phép), trang phục trong mức khoán… được loại khỏi thu nhập chịu thuế. Hãy nhập tổng các khoản này vào ô “Thu nhập không chịu thuế” để kết quả sát thực tế hơn."],
  ["Khi nào áp dụng khấu trừ 10% thay vì biểu lũy tiến?", "Khi bạn không ký hợp đồng lao động hoặc ký hợp đồng dưới 3 tháng, tổ chức chi trả khấu trừ 10% trên mỗi lần trả từ 5 triệu đồng trở lên (áp dụng từ 01/07/2026). Cuối năm, nếu tổng thu nhập chưa đến mức phải nộp thuế, bạn có thể quyết toán để được hoàn lại."],
];
