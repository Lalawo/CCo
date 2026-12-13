// Tính BHXH một lần theo Điều 70 Luật Bảo hiểm xã hội 2024 (hiệu lực từ 01/07/2025),
// Nghị định 158/2025/NĐ-CP (BHXH bắt buộc) và Nghị định 159/2025/NĐ-CP (BHXH tự nguyện).
// Hệ số điều chỉnh tiền lương, thu nhập đã đóng BHXH áp dụng năm 2026 theo Thông báo 340/BHXH-CSXH.

export type InsuranceKind = "compulsory" | "voluntary";

export type ContributionPeriod = {
  kind: InsuranceKind;
  fromMonth: number; // 1-12
  fromYear: number;
  toMonth: number;
  toYear: number;
  /** Tiền lương (bắt buộc) hoặc thu nhập (tự nguyện) tháng đóng BHXH. */
  monthlyAmount: number;
};

// Hệ số điều chỉnh tiền lương tháng đã đóng BHXH bắt buộc.
export const WAGE_ADJUSTMENT: Record<number, number> = {
  1994: 5.81, 1995: 4.91, 1996: 4.65, 1997: 4.50, 1998: 4.18, 1999: 4.01, 2000: 4.07, 2001: 4.09,
  2002: 3.94, 2003: 3.81, 2004: 3.54, 2005: 3.27, 2006: 3.05, 2007: 2.81, 2008: 2.29, 2009: 2.14,
  2010: 1.96, 2011: 1.65, 2012: 1.51, 2013: 1.42, 2014: 1.36, 2015: 1.36, 2016: 1.32, 2017: 1.28,
  2018: 1.23, 2019: 1.20, 2020: 1.16, 2021: 1.14, 2022: 1.11, 2023: 1.07, 2024: 1.03, 2025: 1.00, 2026: 1.00,
};

// Hệ số điều chỉnh thu nhập tháng đã đóng BHXH tự nguyện (BHXH tự nguyện bắt đầu từ năm 2008).
export const INCOME_ADJUSTMENT: Record<number, number> = Object.fromEntries(
  Object.entries(WAGE_ADJUSTMENT).filter(([year]) => Number(year) >= 2008),
);

export const FIRST_YEAR = 1976;
export const LAST_YEAR = 2026;

export function adjustmentFactor(kind: InsuranceKind, year: number): number {
  const table = kind === "compulsory" ? WAGE_ADJUSTMENT : INCOME_ADJUSTMENT;
  if (year < 1995) return kind === "compulsory" ? WAGE_ADJUSTMENT[1994] : 1;
  return table[year] ?? 1;
}

export type BhxhResult = {
  totalMonths: number;
  monthsBefore2014: number;
  monthsFrom2014: number;
  yearsBefore2014: number;
  yearsFrom2014: number;
  averageAdjusted: number;
  totalAdjusted: number;
  benefitBefore2014: number;
  benefitFrom2014: number;
  underOneYear: boolean;
  grossBenefit: number;
  stateSupport: number;
  benefit: number;
  errors: string[];
  rows: { label: string; kind: InsuranceKind; months: number; amount: number; factorText: string; adjustedTotal: number }[];
};

const monthIndex = (year: number, month: number) => year * 12 + (month - 1);

/** Quy đổi số tháng lẻ: 1–6 tháng tính là nửa năm, 7–11 tháng tính là một năm. */
export function roundMonthsToYears(months: number): number {
  const full = Math.floor(months / 12);
  const rest = months % 12;
  if (rest === 0) return full;
  return full + (rest <= 6 ? 0.5 : 1);
}

export function calculateOneTimeBhxh(periods: ContributionPeriod[], stateSupport = 0): BhxhResult {
  const errors: string[] = [];
  let totalMonths = 0;
  let monthsBefore2014 = 0;
  let totalAdjusted = 0;
  const rows: BhxhResult["rows"] = [];
  const seen = new Set<number>();
  let previousEnd = -Infinity;

  periods.forEach((period, i) => {
    const start = monthIndex(period.fromYear, period.fromMonth);
    const end = monthIndex(period.toYear, period.toMonth);
    const label = `Giai đoạn ${i + 1}`;
    if (end < start) { errors.push(`${label}: tháng kết thúc phải sau tháng bắt đầu.`); return; }
    if (start <= previousEnd) errors.push(`${label}: các giai đoạn phải nhập theo thứ tự thời gian và không trùng nhau.`);
    if (period.kind === "voluntary" && period.fromYear < 2008) errors.push(`${label}: BHXH tự nguyện chỉ có từ năm 2008.`);
    if (!(period.monthlyAmount > 0)) { errors.push(`${label}: hãy nhập mức lương hoặc thu nhập tháng đóng BHXH.`); return; }
    previousEnd = Math.max(previousEnd, end);
    let months = 0;
    let adjustedTotal = 0;
    const factors = new Set<string>();
    for (let m = start; m <= end; m++) {
      if (seen.has(m)) continue;
      seen.add(m);
      const year = Math.floor(m / 12);
      const factor = adjustmentFactor(period.kind, year);
      factors.add(factor.toFixed(2).replace(".", ","));
      adjustedTotal += period.monthlyAmount * factor;
      months += 1;
      if (year < 2014) monthsBefore2014 += 1;
    }
    totalMonths += months;
    totalAdjusted += adjustedTotal;
    rows.push({ label, kind: period.kind, months, amount: period.monthlyAmount, factorText: [...factors].join(" → "), adjustedTotal: Math.round(adjustedTotal) });
  });

  const averageAdjusted = totalMonths ? totalAdjusted / totalMonths : 0;
  // Tháng lẻ của giai đoạn trước 2014 được chuyển sang giai đoạn từ 2014 trở đi.
  const yearsBefore2014 = Math.floor(monthsBefore2014 / 12);
  const monthsFrom2014 = totalMonths - yearsBefore2014 * 12;
  const yearsFrom2014 = roundMonthsToYears(monthsFrom2014);
  const underOneYear = totalMonths > 0 && totalMonths < 12;

  let benefitBefore2014 = 0;
  let benefitFrom2014 = 0;
  let grossBenefit = 0;
  if (underOneYear) {
    grossBenefit = Math.min(0.22 * totalAdjusted, 2 * averageAdjusted);
  } else {
    benefitBefore2014 = 1.5 * averageAdjusted * yearsBefore2014;
    benefitFrom2014 = 2 * averageAdjusted * yearsFrom2014;
    grossBenefit = benefitBefore2014 + benefitFrom2014;
  }
  const support = Math.max(0, stateSupport);
  return {
    totalMonths, monthsBefore2014, monthsFrom2014: totalMonths - monthsBefore2014,
    yearsBefore2014, yearsFrom2014,
    averageAdjusted: Math.round(averageAdjusted), totalAdjusted: Math.round(totalAdjusted),
    benefitBefore2014: Math.round(benefitBefore2014), benefitFrom2014: Math.round(benefitFrom2014),
    underOneYear, grossBenefit: Math.round(grossBenefit), stateSupport: Math.round(support),
    benefit: Math.max(0, Math.round(grossBenefit - support)),
    errors, rows,
  };
}
