// Công cụ tài chính cá nhân cho người đi làm: trợ cấp thất nghiệp, quyết toán thuế TNCN năm, kế hoạch tiết kiệm.
// Căn cứ: Luật Việc làm số 74/2025/QH15 (hiệu lực 01/01/2026), Luật Thuế TNCN số 109/2025/QH15,
// Nghị quyết 110/2025/UBTVQH15 (giảm trừ gia cảnh), Nghị định 293/2025/NĐ-CP (lương tối thiểu vùng).
import { DEPENDENT_DEDUCTION, PERSONAL_DEDUCTION, REGIONAL_MINIMUM_WAGE, TAX_BRACKETS, type Region } from "./salary.ts";

// ── Trợ cấp thất nghiệp (Điều 38, 39 Luật Việc làm 2025) ─────────────────────
export type UnemploymentInput = {
  /** Bình quân tiền lương tháng đóng BHTN của 6 tháng liền kề trước khi nghỉ việc. */
  averageSalary: number;
  /** Tổng số tháng đã đóng BHTN chưa hưởng. */
  contributionMonths: number;
  /** Số tháng đóng BHTN trong 24 tháng (hoặc 36 tháng với HĐLĐ 1–dưới 12 tháng) trước khi nghỉ việc. */
  recentMonths: number;
  /** Vùng lương tối thiểu nơi làm việc tháng cuối cùng đóng BHTN. */
  region: Region;
};
export type UnemploymentResult = {
  eligible: boolean;
  reason: string | null;
  monthlyBenefit: number;
  capped: boolean;
  cap: number;
  durationMonths: number;
  total: number;
};

export function unemploymentBenefit(input: UnemploymentInput): UnemploymentResult {
  const cap = 5 * REGIONAL_MINIMUM_WAGE[input.region];
  const raw = Math.round(Math.max(0, input.averageSalary) * 0.6);
  const monthlyBenefit = Math.min(raw, cap);
  const months = Math.max(0, Math.floor(input.contributionMonths));
  const base = { monthlyBenefit, capped: raw > cap, cap };
  if (input.recentMonths < 12 || months < 12) {
    return { ...base, eligible: false, reason: "Cần đóng BHTN đủ 12 tháng trở lên trong 24 tháng trước khi chấm dứt hợp đồng (36 tháng với hợp đồng từ 1 đến dưới 12 tháng).", durationMonths: 0, total: 0 };
  }
  const durationMonths = unemploymentDuration(months);
  return { ...base, eligible: true, reason: null, durationMonths, total: monthlyBenefit * durationMonths };
}

/** Thời gian hưởng theo số tháng đóng, tách riêng để kiểm thử. */
export function unemploymentDuration(months: number): number {
  if (months < 12) return 0;
  if (months < 36) return 3;
  return Math.min(12, 3 + Math.floor((months - 24) / 12));
}

// ── Quyết toán thuế TNCN năm ────────────────────────────────────────────────
export type SettlementInput = {
  /** Tổng thu nhập chịu thuế từ tiền lương, tiền công trong năm (đã trừ khoản miễn thuế). */
  annualIncome: number;
  /** Tổng BHXH, BHYT, BHTN bắt buộc người lao động đã đóng trong năm. */
  annualInsurance: number;
  /** Tổng số "tháng – người phụ thuộc" đăng ký giảm trừ trong năm (ví dụ 2 người × 12 tháng = 24). */
  dependentMonths: number;
  /** Đóng góp từ thiện, nhân đạo, khuyến học, quỹ hưu trí tự nguyện được trừ. */
  otherDeductions: number;
  /** Số thuế đã bị khấu trừ trong năm theo chứng từ. */
  withheld: number;
};
export type SettlementResult = {
  taxableIncome: number;
  personalDeduction: number;
  dependentDeduction: number;
  taxDue: number;
  withheld: number;
  /** Dương: phải nộp thêm. Âm: được hoàn (hoặc bù trừ). */
  balance: number;
  lines: { from: number; to: number; rate: number; amount: number; tax: number }[];
};

/** Biểu thuế năm = biểu thuế tháng × 12 (Điều 9 Luật Thuế TNCN 2025). */
export function annualProgressiveTax(taxable: number) {
  let previous = 0;
  let tax = 0;
  const lines: SettlementResult["lines"] = [];
  for (const bracket of TAX_BRACKETS) {
    const upTo = bracket.upTo === Infinity ? Infinity : bracket.upTo * 12;
    if (taxable <= previous) break;
    const amount = Math.min(taxable, upTo) - previous;
    const part = Math.round(amount * bracket.rate);
    lines.push({ from: previous, to: upTo, rate: bracket.rate, amount, tax: part });
    tax += part;
    previous = upTo;
  }
  return { tax, lines };
}

export function taxSettlement(input: SettlementInput): SettlementResult {
  const personalDeduction = PERSONAL_DEDUCTION * 12;
  const dependentDeduction = DEPENDENT_DEDUCTION * Math.max(0, Math.floor(input.dependentMonths));
  const taxableIncome = Math.max(0, input.annualIncome - input.annualInsurance - personalDeduction - dependentDeduction - Math.max(0, input.otherDeductions));
  const { tax, lines } = annualProgressiveTax(taxableIncome);
  return { taxableIncome, personalDeduction, dependentDeduction, taxDue: tax, withheld: input.withheld, balance: tax - input.withheld, lines };
}

// ── Kế hoạch tiết kiệm, lãi kép ─────────────────────────────────────────────
export type SavingsInput = { initial: number; monthly: number; annualRate: number; years: number };
export type SavingsYear = { year: number; contributed: number; interest: number; balance: number };

/** Lãi nhập gốc hằng tháng, tiền gửi thêm vào cuối mỗi tháng. */
export function savingsPlan(input: SavingsInput): SavingsYear[] {
  const r = Math.max(0, input.annualRate) / 100 / 12;
  const rows: SavingsYear[] = [];
  let balance = Math.max(0, input.initial);
  let contributed = balance;
  for (let year = 1; year <= Math.min(50, Math.max(1, Math.floor(input.years))); year++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + r) + Math.max(0, input.monthly);
      contributed += Math.max(0, input.monthly);
    }
    rows.push({ year, contributed: Math.round(contributed), interest: Math.round(balance - contributed), balance: Math.round(balance) });
  }
  return rows;
}
