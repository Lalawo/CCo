import { useMemo, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { formatVnd, REGIONAL_MINIMUM_WAGE, type Region } from "@/lib/tools/salary";
import { savingsPlan, taxSettlement, unemploymentBenefit } from "@/lib/tools/finance";
import { Article, Card, Notice, ToolPage } from "./ToolLayout";

const inputClass = "w-full rounded-md border border-[#dfe2e9] bg-white px-3 py-2 text-sm text-[#172235] outline-none focus:border-brand-600";
const parseMoney = (value: string) => Number(value.replace(/[^\d]/g, "")) || 0;
const showMoney = (value: number) => (value ? new Intl.NumberFormat("vi-VN").format(value) : "");
const pct = (r: number) => `${Math.round(r * 100)}%`;

function MoneyField({ label, value, onChange, hint, testId }: { label: string; value: number; onChange: (n: number) => void; hint?: string; testId?: string }) {
  return (
    <label className="block text-xs font-semibold text-[#39445a]">{label}
      <input inputMode="numeric" className={`${inputClass} mt-1`} value={showMoney(value)} onChange={e => onChange(parseMoney(e.target.value))} data-testid={testId} />
      {hint && <span className="mt-1 block text-[11px] font-normal text-[#7a8495]">{hint}</span>}
    </label>
  );
}
function NumberField({ label, value, onChange, hint, min = 0, max, step = 1 }: { label: string; value: number; onChange: (n: number) => void; hint?: string; min?: number; max?: number; step?: number }) {
  return (
    <label className="block text-xs font-semibold text-[#39445a]">{label}
      <input type="number" min={min} max={max} step={step} className={`${inputClass} mt-1`} value={Number.isFinite(value) ? value : 0} onChange={e => onChange(Number(e.target.value))} />
      {hint && <span className="mt-1 block text-[11px] font-normal text-[#7a8495]">{hint}</span>}
    </label>
  );
}
function ResultCard({ label, value, children, testId }: { label: string; value: string; children?: ReactNode; testId?: string }) {
  return (
    <Card className="bg-brand-950 text-white lg:sticky lg:top-24">
      <p className="text-xs font-semibold text-white/70">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold text-cyan-300" data-testid={testId}>{value}</p>
      {children}
    </Card>
  );
}
export function Related({ links }: { links: [string, string][] }) {
  return (
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Công cụ liên quan</h2>
      <ul className="mt-2 space-y-1.5 text-[13px]">{links.map(([label, href]) => <li key={href}><Link href={href} className="font-medium text-brand-600 hover:underline">{label}</Link></li>)}</ul>
    </Card>
  );
}
export function Faq({ items }: { items: [string, string][] }) {
  return (
    <Card>
      <h2 className="text-base font-bold text-[#172235]">Câu hỏi thường gặp</h2>
      <div className="mt-2 divide-y divide-[#eef0f4]">
        {items.map(([q, a]) => (
          <details key={q} className="group py-3">
            <summary className="cursor-pointer list-none text-[13px] font-semibold text-[#172235]">{q}</summary>
            <p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{a}</p>
          </details>
        ))}
      </div>
    </Card>
  );
}

// ── Trợ cấp thất nghiệp ─────────────────────────────────────────────────────
export function UnemploymentCalculatorPage() {
  const [averageSalary, setAverage] = useState(12_000_000);
  const [contributionMonths, setMonths] = useState(40);
  const [recentMonths, setRecent] = useState(24);
  const [region, setRegion] = useState<Region>(1);
  const r = useMemo(() => unemploymentBenefit({ averageSalary, contributionMonths, recentMonths, region }), [averageSalary, contributionMonths, recentMonths, region]);

  return (
    <ToolPage title="Tính trợ cấp thất nghiệp" crumbs={[{ label: "Tính trợ cấp thất nghiệp" }]}
      description="Ước tính mức hưởng hằng tháng, số tháng được hưởng và tổng tiền trợ cấp thất nghiệp theo Luật Việc làm 2025 (hiệu lực từ 01/01/2026).">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyField label="Bình quân lương đóng BHTN 6 tháng cuối (đ/tháng)" value={averageSalary} onChange={setAverage} hint="Xem trên ứng dụng VssID, mục Quá trình tham gia." testId="input-ui-salary" />
              <label className="block text-xs font-semibold text-[#39445a]">Vùng nơi làm việc tháng cuối
                <select className={`${inputClass} mt-1`} value={region} onChange={e => setRegion(Number(e.target.value) as Region)}>
                  {([1, 2, 3, 4] as Region[]).map(v => <option key={v} value={v}>Vùng {["I", "II", "III", "IV"][v - 1]} – tối thiểu {formatVnd(REGIONAL_MINIMUM_WAGE[v])}</option>)}
                </select>
              </label>
              <NumberField label="Tổng số tháng đã đóng BHTN (chưa hưởng)" value={contributionMonths} onChange={setMonths} max={600} />
              <NumberField label="Số tháng đóng trong 24 tháng trước khi nghỉ" value={recentMonths} onChange={setRecent} max={36} hint="Hợp đồng từ 1 đến dưới 12 tháng: tính trong 36 tháng." />
            </div>
            {!r.eligible && r.reason && <div className="mt-4"><Notice>{r.reason}</Notice></div>}
          </Card>
          <Card>
            <h2 className="text-sm font-bold text-[#172235]">Diễn giải</h2>
            <ul className="mt-3 space-y-1.5 text-[13px] text-[#4a556b]">
              <li>Mức hưởng = 60% × {formatVnd(averageSalary)} = <b>{formatVnd(Math.round(averageSalary * 0.6))}</b>{r.capped && <> , vượt mức trần nên chỉ được <b>{formatVnd(r.cap)}</b> (5 lần lương tối thiểu vùng)</>}.</li>
              <li>Đóng {contributionMonths} tháng → hưởng <b>{r.durationMonths} tháng</b> (12 đến dưới 36 tháng được 3 tháng, mỗi 12 tháng đóng thêm được thêm 1 tháng, tối đa 12 tháng).</li>
              <li>Tiền trợ cấp được trả từ ngày làm việc thứ 11 sau khi nộp đủ hồ sơ.</li>
            </ul>
          </Card>
          <Card>
            <Article sections={[
              { heading: "Điều kiện hưởng trợ cấp thất nghiệp", paragraphs: ["Người lao động được hưởng khi đáp ứng đủ các điều kiện sau:"], bullets: [
                "Chấm dứt hợp đồng lao động hoặc hợp đồng làm việc, trừ trường hợp tự ý đơn phương chấm dứt trái luật hoặc đang hưởng lương hưu.",
                "Đã đóng BHTN từ đủ 12 tháng trở lên trong 24 tháng trước khi chấm dứt hợp đồng (36 tháng với hợp đồng từ 1 đến dưới 12 tháng).",
                "Nộp hồ sơ tại trung tâm dịch vụ việc làm trong thời hạn 3 tháng kể từ ngày chấm dứt hợp đồng.",
                "Chưa tìm được việc làm sau 10 ngày làm việc kể từ ngày nộp đủ hồ sơ.",
              ] },
              { heading: "Hồ sơ cần chuẩn bị", paragraphs: [], bullets: ["Đề nghị hưởng trợ cấp thất nghiệp theo mẫu.", "Giấy tờ chứng minh đã chấm dứt hợp đồng (quyết định thôi việc, hợp đồng hết hạn, thông báo chấm dứt…).", "Sổ BHXH hoặc xác nhận quá trình đóng BHTN (có thể tra trên VssID).", "Căn cước công dân."] },
              { heading: "Trong thời gian hưởng", paragraphs: ["Bạn vẫn được cấp thẻ BHYT, được hỗ trợ tư vấn, giới thiệu việc làm và học nghề. Hằng tháng cần thông báo tình hình tìm việc với trung tâm dịch vụ việc làm; khi có việc làm mới phải báo để dừng hưởng, số tháng đóng chưa dùng được bảo lưu."] },
            ]} />
          </Card>
          <Faq items={[
            ["Mức trợ cấp thất nghiệp tối đa năm 2026 là bao nhiêu?", `Bằng 5 lần lương tối thiểu vùng tháng cuối đóng BHTN: Vùng I ${formatVnd(5 * REGIONAL_MINIMUM_WAGE[1])}, Vùng II ${formatVnd(5 * REGIONAL_MINIMUM_WAGE[2])}, Vùng III ${formatVnd(5 * REGIONAL_MINIMUM_WAGE[3])}, Vùng IV ${formatVnd(5 * REGIONAL_MINIMUM_WAGE[4])} mỗi tháng.`],
            ["Tự nghỉ việc có được hưởng không?", "Có, nếu bạn nghỉ đúng luật (báo trước đủ thời hạn hoặc thuộc trường hợp không cần báo trước) và đủ điều kiện đóng. Đơn phương nghỉ trái luật thì không được hưởng."],
            ["Đã nhận BHXH một lần thì có ảnh hưởng gì?", "BHTN là quỹ riêng. Nhận BHXH một lần không làm mất thời gian đóng BHTN, nhưng nên cân nhắc kỹ vì sẽ mất thời gian tính lương hưu."],
          ]} />
        </div>
        <div className="space-y-6">
          <ResultCard label="Tổng trợ cấp ước tính" value={formatVnd(r.total)} testId="ui-result">
            <dl className="mt-3 space-y-1 text-[13px] text-white/80">
              <div className="flex justify-between"><dt>Mỗi tháng</dt><dd className="font-semibold text-white">{formatVnd(r.monthlyBenefit)}</dd></div>
              <div className="flex justify-between"><dt>Số tháng hưởng</dt><dd className="font-semibold text-white">{r.durationMonths}</dd></div>
            </dl>
            <p className="mt-3 text-[11px] leading-5 text-white/60">Kết quả là ước tính tham khảo. Số tiền chính thức do trung tâm dịch vụ việc làm quyết định.</p>
          </ResultCard>
          <Related links={[["Tính BHXH một lần", "/cong-cu/tinh-bhxh-mot-lan"], ["Tính lương Gross – Net", "/cong-cu/tinh-luong-gross-net"], ["Tìm việc làm mới", "/viec-lam"]]} />
        </div>
      </div>
    </ToolPage>
  );
}

// ── Quyết toán thuế TNCN ────────────────────────────────────────────────────
export function TaxSettlementPage() {
  const [annualIncome, setIncome] = useState(360_000_000);
  const [annualInsurance, setInsurance] = useState(37_800_000);
  const [dependentMonths, setDependents] = useState(12);
  const [otherDeductions, setOther] = useState(0);
  const [withheld, setWithheld] = useState(5_000_000);
  const r = useMemo(() => taxSettlement({ annualIncome, annualInsurance, dependentMonths, otherDeductions, withheld }), [annualIncome, annualInsurance, dependentMonths, otherDeductions, withheld]);

  return (
    <ToolPage title="Tính thuế TNCN và quyết toán năm" crumbs={[{ label: "Tính thuế TNCN" }]}
      description="Tính số thuế thu nhập cá nhân cả năm từ tiền lương, tiền công theo biểu thuế 5 bậc và giảm trừ gia cảnh áp dụng cho kỳ tính thuế 2026; biết mình phải nộp thêm hay được hoàn.">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyField label="Tổng thu nhập chịu thuế trong năm (đ)" value={annualIncome} onChange={setIncome} hint="Lương, thưởng, phụ cấp chịu thuế; đã loại tiền ăn ca, làm thêm giờ… được miễn." testId="input-pit-income" />
              <MoneyField label="Tổng bảo hiểm bắt buộc đã đóng (đ)" value={annualInsurance} onChange={setInsurance} hint="BHXH 8% + BHYT 1,5% + BHTN 1% phần người lao động." />
              <NumberField label="Số tháng × người phụ thuộc" value={dependentMonths} onChange={setDependents} max={240} hint="Ví dụ 1 con cả năm = 12; 2 người cả năm = 24." />
              <MoneyField label="Khoản giảm trừ khác (đ)" value={otherDeductions} onChange={setOther} hint="Từ thiện, nhân đạo, khuyến học có chứng từ; quỹ hưu trí tự nguyện." />
              <MoneyField label="Thuế đã bị khấu trừ trong năm (đ)" value={withheld} onChange={setWithheld} hint="Cộng trên chứng từ khấu trừ thuế từ các nơi trả thu nhập." />
            </div>
          </Card>
          <Card>
            <h2 className="text-sm font-bold text-[#172235]">Chi tiết theo bậc (biểu thuế năm)</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[480px] text-[13px]">
                <thead><tr className="text-left text-[11px] uppercase tracking-wide text-[#7a8495]"><th className="py-2">Bậc</th><th>Thuế suất</th><th className="text-right">Thu nhập trong bậc</th><th className="text-right">Tiền thuế</th></tr></thead>
                <tbody className="divide-y divide-[#eef0f4]">
                  {r.lines.map((l, i) => <tr key={i}><td className="py-2">Bậc {i + 1}</td><td>{pct(l.rate)}</td><td className="text-right">{formatVnd(l.amount)}</td><td className="text-right">{formatVnd(l.tax)}</td></tr>)}
                  {r.lines.length === 0 && <tr><td colSpan={4} className="py-3 text-[#7a8495]">Thu nhập tính thuế bằng 0: bạn không phải nộp thuế TNCN.</td></tr>}
                </tbody>
              </table>
            </div>
            <ul className="mt-4 space-y-1.5 text-[13px] text-[#4a556b]">
              <li>Giảm trừ bản thân: 15,5 triệu × 12 = <b>{formatVnd(r.personalDeduction)}</b></li>
              <li>Giảm trừ người phụ thuộc: 6,2 triệu × {dependentMonths} = <b>{formatVnd(r.dependentDeduction)}</b></li>
              <li>Thu nhập tính thuế: <b>{formatVnd(r.taxableIncome)}</b></li>
            </ul>
          </Card>
          <Card>
            <Article sections={[
              { heading: "Ai phải tự quyết toán thuế TNCN?", paragraphs: ["Cá nhân có thu nhập từ tiền lương, tiền công thường được tổ chức trả thu nhập quyết toán thay. Bạn cần tự quyết toán khi có số thuế phải nộp thêm, hoặc khi muốn được hoàn số thuế nộp thừa, và không thuộc diện ủy quyền cho tổ chức trả thu nhập."], bullets: ["Làm việc ở hai nơi trở lên trong năm mà không ủy quyền được.", "Có thu nhập vãng lai đã bị khấu trừ 10% và muốn được hoàn.", "Nghỉ việc giữa năm và không còn tổ chức nào quyết toán thay."] },
              { heading: "Thời hạn và cách nộp", paragraphs: ["Hồ sơ tự quyết toán nộp chậm nhất ngày cuối cùng của tháng thứ 4 kể từ khi kết thúc năm dương lịch. Có thể nộp trực tuyến qua Cổng thông tin Thuế điện tử hoặc ứng dụng eTax Mobile bằng tài khoản định danh điện tử."] },
            ]} />
          </Card>
        </div>
        <div className="space-y-6">
          <ResultCard label={r.balance > 0 ? "Bạn phải nộp thêm" : r.balance < 0 ? "Bạn được hoàn lại" : "Không chênh lệch"} value={formatVnd(Math.abs(r.balance))} testId="pit-result">
            <dl className="mt-3 space-y-1 text-[13px] text-white/80">
              <div className="flex justify-between"><dt>Thuế phải nộp cả năm</dt><dd className="font-semibold text-white">{formatVnd(r.taxDue)}</dd></div>
              <div className="flex justify-between"><dt>Đã bị khấu trừ</dt><dd className="font-semibold text-white">{formatVnd(r.withheld)}</dd></div>
            </dl>
            <p className="mt-3 text-[11px] leading-5 text-white/60">Ước tính tham khảo cho thu nhập từ tiền lương, tiền công của cá nhân cư trú.</p>
          </ResultCard>
          <Related links={[["Tính lương Gross – Net", "/cong-cu/tinh-luong-gross-net"], ["Hiểu đúng lương Gross và Net", "/blog/hieu-dung-luong-gross-va-net"], ["Lập kế hoạch tiết kiệm", "/cong-cu/ke-hoach-tiet-kiem"]]} />
        </div>
      </div>
    </ToolPage>
  );
}

// ── Kế hoạch tiết kiệm ──────────────────────────────────────────────────────
export function SavingsPlanPage() {
  const [initial, setInitial] = useState(10_000_000);
  const [monthly, setMonthly] = useState(3_000_000);
  const [annualRate, setRate] = useState(5.5);
  const [years, setYears] = useState(5);
  const rows = useMemo(() => savingsPlan({ initial, monthly, annualRate, years }), [initial, monthly, annualRate, years]);
  const last = rows[rows.length - 1]!;
  const peak = Math.max(1, last.balance);

  return (
    <ToolPage title="Lập kế hoạch tiết kiệm" crumbs={[{ label: "Kế hoạch tiết kiệm" }]}
      description="Xem tiền tiết kiệm tăng thế nào theo thời gian khi gửi đều hằng tháng và để lãi nhập gốc.">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyField label="Số tiền ban đầu (đ)" value={initial} onChange={setInitial} />
              <MoneyField label="Gửi thêm mỗi tháng (đ)" value={monthly} onChange={setMonthly} hint="Gợi ý: 10–20% lương Net." testId="input-saving-monthly" />
              <NumberField label="Lãi suất năm (%)" value={annualRate} onChange={setRate} max={30} step={0.1} hint="Tham khảo lãi suất tiết kiệm thực tế của ngân hàng bạn chọn." />
              <NumberField label="Số năm" value={years} onChange={setYears} min={1} max={50} />
            </div>
          </Card>
          <Card>
            <h2 className="text-sm font-bold text-[#172235]">Tăng trưởng theo năm</h2>
            <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label="Biểu đồ số dư theo năm">
              {rows.map(row => (
                <div key={row.year} className="flex flex-1 flex-col items-center gap-1" title={`Năm ${row.year}: ${formatVnd(row.balance)}`}>
                  <div className="flex w-full flex-col justify-end" style={{ height: `${(row.balance / peak) * 100}%` }}>
                    <div className="w-full rounded-t bg-emerald-400" style={{ height: `${(row.interest / Math.max(1, row.balance)) * 100}%` }} />
                    <div className="w-full flex-1 bg-brand-600" />
                  </div>
                  <span className="text-[10px] text-[#7a8495]">{row.year}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 flex gap-4 text-[11px] text-[#7a8495]"><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-brand-600" />Tiền gốc</span><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-400" />Tiền lãi</span></p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[420px] text-[13px]">
                <thead><tr className="text-left text-[11px] uppercase tracking-wide text-[#7a8495]"><th className="py-2">Năm</th><th className="text-right">Tổng đã gửi</th><th className="text-right">Tiền lãi</th><th className="text-right">Số dư</th></tr></thead>
                <tbody className="divide-y divide-[#eef0f4]">{rows.map(row => <tr key={row.year}><td className="py-2">{row.year}</td><td className="text-right">{formatVnd(row.contributed)}</td><td className="text-right">{formatVnd(row.interest)}</td><td className="text-right font-semibold">{formatVnd(row.balance)}</td></tr>)}</tbody>
              </table>
            </div>
          </Card>
          <Card>
            <Article sections={[
              { heading: "Quy tắc 50/30/20 cho người mới đi làm", paragraphs: ["Một cách chia lương Net đơn giản: 50% cho nhu cầu thiết yếu (nhà, ăn, đi lại), 30% cho mong muốn cá nhân, 20% để tiết kiệm và trả nợ. Khi thu nhập tăng, hãy tăng phần tiết kiệm trước khi tăng chi tiêu."] },
              { heading: "Quỹ dự phòng trước, đầu tư sau", paragraphs: ["Nên có quỹ dự phòng bằng 3–6 tháng chi tiêu trước khi đầu tư sinh lời cao hơn. Quỹ này giúp bạn bình tĩnh tìm việc phù hợp nếu chẳng may nghỉ việc, thay vì nhận vội công việc đầu tiên."] },
            ]} />
          </Card>
        </div>
        <div className="space-y-6">
          <ResultCard label={`Số dư sau ${years} năm`} value={formatVnd(last.balance)} testId="saving-result">
            <dl className="mt-3 space-y-1 text-[13px] text-white/80">
              <div className="flex justify-between"><dt>Tổng tiền đã gửi</dt><dd className="font-semibold text-white">{formatVnd(last.contributed)}</dd></div>
              <div className="flex justify-between"><dt>Tiền lãi</dt><dd className="font-semibold text-emerald-300">{formatVnd(last.interest)}</dd></div>
            </dl>
            <p className="mt-3 text-[11px] leading-5 text-white/60">Giả định lãi suất không đổi và lãi nhập gốc hằng tháng; chưa trừ lạm phát.</p>
          </ResultCard>
          <Related links={[["Tính lương Gross – Net", "/cong-cu/tinh-luong-gross-net"], ["Tra cứu lương", "/luong"], ["Tính thuế TNCN", "/cong-cu/tinh-thue-tncn"]]} />
        </div>
      </div>
    </ToolPage>
  );
}
