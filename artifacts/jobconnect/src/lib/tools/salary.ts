// Tính lương Gross ↔ Net theo quy định hiện hành của Việt Nam.
// Căn cứ:
// - Luật Thuế TNCN số 109/2025/QH15: biểu thuế lũy tiến 5 bậc, áp dụng cho thu nhập từ tiền lương, tiền công từ kỳ tính thuế 2026.
// - Nghị quyết 110/2025/UBTVQH15: giảm trừ gia cảnh 15,5 triệu đồng/tháng cho bản thân, 6,2 triệu đồng/tháng cho mỗi người phụ thuộc (từ 01/01/2026).
// - Luật BHXH 2024, Luật BHYT, Luật Việc làm: tỷ lệ đóng BHXH 8%, BHYT 1,5%, BHTN 1% (người lao động);
//   17% BHXH (gồm 3% ốm đau, thai sản và 14% hưu trí, tử tuất), 0,5% TNLĐ-BNN, 3% BHYT, 1% BHTN (doanh nghiệp).
// - Mức đóng tối đa BHXH, BHYT bằng 20 lần mức tham chiếu (bằng lương cơ sở); BHTN tối đa 20 lần lương tối thiểu vùng.
// - Nghị định 161/2026/NĐ-CP: lương cơ sở 2.530.000 đồng/tháng từ 01/07/2026 (trước đó 2.340.000 đồng theo Nghị định 73/2024/NĐ-CP).
// - Nghị định 293/2025/NĐ-CP: lương tối thiểu vùng từ 01/01/2026.

export type Region = 1 | 2 | 3 | 4;

export type PolicyPeriod = {
  id: string;
  label: string;
  baseSalary: number;
  flatWithholdingThreshold: number;
};

export const POLICY_PERIODS: PolicyPeriod[] = [
  { id: "2026-07", label: "Từ 01/07/2026 (hiện hành)", baseSalary: 2_530_000, flatWithholdingThreshold: 5_000_000 },
  { id: "2026-01", label: "01/01/2026 – 30/06/2026", baseSalary: 2_340_000, flatWithholdingThreshold: 2_000_000 },
];

export const REGIONAL_MINIMUM_WAGE: Record<Region, number> = {
  1: 5_310_000,
  2: 4_730_000,
  3: 4_140_000,
  4: 3_700_000,
};

export const PERSONAL_DEDUCTION = 15_500_000;
export const DEPENDENT_DEDUCTION = 6_200_000;

export const EMPLOYEE_RATES = { socialInsurance: 0.08, healthInsurance: 0.015, unemploymentInsurance: 0.01 };
export const EMPLOYER_RATES = { socialInsurance: 0.17, accidentInsurance: 0.005, healthInsurance: 0.03, unemploymentInsurance: 0.01 };

// Biểu thuế lũy tiến từng phần theo tháng (Điều 9 Luật Thuế TNCN 2025).
export const TAX_BRACKETS: { upTo: number; rate: number }[] = [
  { upTo: 10_000_000, rate: 0.05 },
  { upTo: 30_000_000, rate: 0.10 },
  { upTo: 60_000_000, rate: 0.20 },
  { upTo: 100_000_000, rate: 0.30 },
  { upTo: Infinity, rate: 0.35 },
];

export type TaxMethod = "progressive" | "flat10";

export type SalaryInput = {
  /** Thu nhập Gross (khi quy đổi Gross → Net) hoặc Net mong muốn (khi Net → Gross). */
  amount: number;
  direction: "grossToNet" | "netToGross";
  /** Lương đóng bảo hiểm. null = đóng trên toàn bộ lương Gross. */
  insuranceSalary: number | null;
  dependents: number;
  region: Region;
  periodId: string;
  taxMethod: TaxMethod;
  /** Khoản thu nhập không chịu thuế đã nằm trong Gross (ví dụ tiền ăn ca trong mức quy định). */
  taxExemptIncome: number;
};

export type BracketLine = { from: number; to: number; rate: number; taxable: number; tax: number };

export type SalaryResult = {
  gross: number;
  net: number;
  insuranceBase: { social: number; health: number; unemployment: number };
  caps: { socialHealth: number; unemployment: number };
  employee: { social: number; health: number; unemployment: number; total: number };
  employer: { social: number; accident: number; health: number; unemployment: number; total: number };
  incomeBeforeTax: number;
  personalDeduction: number;
  dependentDeduction: number;
  taxableIncome: number;
  tax: number;
  brackets: BracketLine[];
  employerCost: number;
  warnings: string[];
};

const round = (value: number) => Math.round(value);

export function findPeriod(id: string): PolicyPeriod {
  return POLICY_PERIODS.find(p => p.id === id) ?? POLICY_PERIODS[0];
}

export function progressiveTax(taxableIncome: number): { tax: number; lines: BracketLine[] } {
  const lines: BracketLine[] = [];
  let lower = 0;
  let tax = 0;
  for (const bracket of TAX_BRACKETS) {
    const taxable = Math.max(0, Math.min(taxableIncome, bracket.upTo) - lower);
    const bracketTax = taxable * bracket.rate;
    lines.push({ from: lower, to: bracket.upTo, rate: bracket.rate, taxable, tax: round(bracketTax) });
    tax += bracketTax;
    lower = bracket.upTo;
    if (taxableIncome <= bracket.upTo) break;
  }
  return { tax: round(tax), lines };
}

/** Tính toàn bộ bảng lương từ một mức Gross. */
export function fromGross(gross: number, input: Omit<SalaryInput, "amount" | "direction">): SalaryResult {
  const period = findPeriod(input.periodId);
  const warnings: string[] = [];
  const minimumWage = REGIONAL_MINIMUM_WAGE[input.region];
  const caps = { socialHealth: 20 * period.baseSalary, unemployment: 20 * minimumWage };

  if (input.taxMethod === "flat10") {
    // Hợp đồng dưới 3 tháng hoặc không ký HĐLĐ: không tham gia BHXH bắt buộc; khấu trừ 10% khi mỗi lần chi trả từ ngưỡng quy định.
    const tax = gross >= period.flatWithholdingThreshold ? round(gross * 0.10) : 0;
    if (gross < period.flatWithholdingThreshold) {
      warnings.push(`Khoản chi trả dưới ${formatVnd(period.flatWithholdingThreshold)} nên chưa phải khấu trừ 10% tại thời điểm trả.`);
    }
    return {
      gross, net: gross - tax,
      insuranceBase: { social: 0, health: 0, unemployment: 0 }, caps,
      employee: { social: 0, health: 0, unemployment: 0, total: 0 },
      employer: { social: 0, accident: 0, health: 0, unemployment: 0, total: 0 },
      incomeBeforeTax: gross, personalDeduction: 0, dependentDeduction: 0, taxableIncome: gross,
      tax, brackets: [], employerCost: gross, warnings,
    };
  }

  const declared = input.insuranceSalary ?? gross;
  if (declared > 0 && declared < minimumWage) {
    warnings.push(`Lương đóng bảo hiểm thấp hơn lương tối thiểu vùng ${input.region} (${formatVnd(minimumWage)}). Theo quy định, mức đóng không được thấp hơn mức này.`);
  }
  const insuranceBase = {
    social: Math.min(declared, caps.socialHealth),
    health: Math.min(declared, caps.socialHealth),
    unemployment: Math.min(declared, caps.unemployment),
  };
  if (declared > caps.socialHealth) warnings.push(`BHXH và BHYT tính trên mức trần ${formatVnd(caps.socialHealth)} (20 lần lương cơ sở).`);
  if (declared > caps.unemployment) warnings.push(`BHTN tính trên mức trần ${formatVnd(caps.unemployment)} (20 lần lương tối thiểu vùng ${input.region}).`);

  const employee = {
    social: round(insuranceBase.social * EMPLOYEE_RATES.socialInsurance),
    health: round(insuranceBase.health * EMPLOYEE_RATES.healthInsurance),
    unemployment: round(insuranceBase.unemployment * EMPLOYEE_RATES.unemploymentInsurance),
    total: 0,
  };
  employee.total = employee.social + employee.health + employee.unemployment;

  const employer = {
    social: round(insuranceBase.social * EMPLOYER_RATES.socialInsurance),
    accident: round(insuranceBase.social * EMPLOYER_RATES.accidentInsurance),
    health: round(insuranceBase.health * EMPLOYER_RATES.healthInsurance),
    unemployment: round(insuranceBase.unemployment * EMPLOYER_RATES.unemploymentInsurance),
    total: 0,
  };
  employer.total = employer.social + employer.accident + employer.health + employer.unemployment;

  const exempt = Math.min(Math.max(0, input.taxExemptIncome), gross);
  const incomeBeforeTax = gross - employee.total;
  const dependentDeduction = Math.max(0, Math.floor(input.dependents)) * DEPENDENT_DEDUCTION;
  const taxableIncome = Math.max(0, incomeBeforeTax - exempt - PERSONAL_DEDUCTION - dependentDeduction);
  const { tax, lines } = progressiveTax(taxableIncome);

  return {
    gross,
    net: gross - employee.total - tax,
    insuranceBase, caps, employee, employer,
    incomeBeforeTax,
    personalDeduction: PERSONAL_DEDUCTION,
    dependentDeduction,
    taxableIncome,
    tax,
    brackets: lines,
    employerCost: gross + employer.total,
    warnings,
  };
}

/** Quy đổi theo chiều người dùng chọn. Net → Gross dùng tìm kiếm nhị phân vì Net tăng đơn điệu theo Gross. */
export function calculateSalary(input: SalaryInput): SalaryResult {
  const amount = Math.max(0, input.amount);
  if (input.direction === "grossToNet") return fromGross(amount, input);
  let low = amount;
  let high = amount * 3 + 10_000_000;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (fromGross(mid, input).net < amount) low = mid; else high = mid;
  }
  let gross = Math.ceil(high);
  while (gross > 0 && fromGross(gross - 1, input).net >= amount) gross -= 1;
  return fromGross(gross, input);
}

export function formatVnd(value: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(value))} đ`;
}
