import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateSalary, progressiveTax } from "./salary.ts";
import { calculateOneTimeBhxh, roundMonthsToYears } from "./bhxh.ts";

const base = { insuranceSalary: null, dependents: 0, region: 1 as const, periodId: "2026-07", taxMethod: "progressive" as const, taxExemptIncome: 0 };

test("biểu thuế 5 bậc", () => {
  assert.equal(progressiveTax(10_000_000).tax, 500_000);
  assert.equal(progressiveTax(30_000_000).tax, 2_500_000);
  assert.equal(progressiveTax(60_000_000).tax, 8_500_000);
  assert.equal(progressiveTax(100_000_000).tax, 20_500_000);
  assert.equal(progressiveTax(120_000_000).tax, 27_500_000);
});

test("Gross 30 triệu, không người phụ thuộc", () => {
  const r = calculateSalary({ ...base, amount: 30_000_000, direction: "grossToNet" });
  assert.equal(r.employee.total, 3_150_000);
  assert.equal(r.taxableIncome, 11_350_000);
  assert.equal(r.tax, 635_000);
  assert.equal(r.net, 26_215_000);
  assert.equal(r.employerCost, 30_000_000 + 6_450_000);
});

test("Gross 100 triệu: áp trần BHXH, BHYT theo lương cơ sở 2.530.000", () => {
  const r = calculateSalary({ ...base, amount: 100_000_000, direction: "grossToNet" });
  assert.equal(r.employee.social, 4_048_000);
  assert.equal(r.employee.health, 759_000);
  assert.equal(r.employee.unemployment, 1_000_000);
  assert.equal(r.tax, 14_107_900);
  assert.equal(r.net, 80_085_100);
});

test("thu nhập thấp hơn giảm trừ thì không chịu thuế", () => {
  const r = calculateSalary({ ...base, amount: 20_000_000, direction: "grossToNet", dependents: 1 });
  assert.equal(r.tax, 0);
  assert.equal(r.net, 20_000_000 - 2_100_000);
});

test("Net → Gross quy đổi ngược khớp", () => {
  for (const net of [10_000_000, 26_215_000, 45_000_000, 80_085_100]) {
    const r = calculateSalary({ ...base, amount: net, direction: "netToGross", dependents: 2 });
    assert.ok(r.net >= net && r.net - net <= 1, `net ${net} → ${r.net}`);
  }
  assert.equal(calculateSalary({ ...base, amount: 26_215_000, direction: "netToGross" }).gross, 30_000_000);
});

test("khấu trừ 10% theo ngưỡng từng kỳ", () => {
  assert.equal(calculateSalary({ ...base, taxMethod: "flat10", amount: 4_000_000, direction: "grossToNet" }).tax, 0);
  assert.equal(calculateSalary({ ...base, taxMethod: "flat10", periodId: "2026-01", amount: 4_000_000, direction: "grossToNet" }).tax, 400_000);
});

test("làm tròn tháng lẻ BHXH", () => {
  assert.equal(roundMonthsToYears(12), 1);
  assert.equal(roundMonthsToYears(15), 1.5);
  assert.equal(roundMonthsToYears(19), 2);
});

test("BHXH một lần: 2 năm trước 2014, 11 năm từ 2014", () => {
  const r = calculateOneTimeBhxh([
    { kind: "compulsory", fromMonth: 1, fromYear: 2012, toMonth: 12, toYear: 2013, monthlyAmount: 5_000_000 },
    { kind: "compulsory", fromMonth: 1, fromYear: 2025, toMonth: 12, toYear: 2025, monthlyAmount: 5_000_000 },
  ]);
  assert.equal(r.totalMonths, 36);
  assert.equal(r.yearsBefore2014, 2);
  assert.equal(r.yearsFrom2014, 1);
  // Bình quân: 5tr × (12×1,51 + 12×1,42 + 12×1,00) / 36 = 6.550.000
  assert.equal(r.averageAdjusted, 6_550_000);
  assert.equal(r.benefit, 1.5 * 6_550_000 * 2 + 2 * 6_550_000 * 1);
});

test("BHXH một lần: tháng lẻ trước 2014 chuyển sang giai đoạn sau", () => {
  const r = calculateOneTimeBhxh([{ kind: "compulsory", fromMonth: 7, fromYear: 2013, toMonth: 6, toYear: 2016, monthlyAmount: 4_000_000 }]);
  assert.equal(r.yearsBefore2014, 0);
  assert.equal(r.yearsFrom2014, 3);
});

test("BHXH một lần: dưới 1 năm hưởng 22%, tối đa 2 tháng bình quân", () => {
  const r = calculateOneTimeBhxh([{ kind: "compulsory", fromMonth: 1, fromYear: 2025, toMonth: 8, toYear: 2025, monthlyAmount: 10_000_000 }]);
  assert.equal(r.underOneYear, true);
  assert.equal(r.benefit, 17_600_000);
  const v = calculateOneTimeBhxh([{ kind: "voluntary", fromMonth: 1, fromYear: 2025, toMonth: 12, toYear: 2025, monthlyAmount: 2_000_000 }], 300_000);
  assert.equal(v.benefit, 2 * 2_000_000 - 300_000);
});

import { annualProgressiveTax, savingsPlan, taxSettlement, unemploymentBenefit, unemploymentDuration } from "./finance.ts";

test("thời gian hưởng trợ cấp thất nghiệp theo Luật Việc làm 2025", () => {
  assert.equal(unemploymentDuration(11), 0);
  assert.equal(unemploymentDuration(12), 3);
  assert.equal(unemploymentDuration(35), 3);
  assert.equal(unemploymentDuration(36), 4);
  assert.equal(unemploymentDuration(47), 4);
  assert.equal(unemploymentDuration(48), 5);
  assert.equal(unemploymentDuration(144), 12);
  assert.equal(unemploymentDuration(300), 12);
});

test("mức trợ cấp 60%, trần 5 lần lương tối thiểu vùng", () => {
  const r = unemploymentBenefit({ averageSalary: 10_000_000, contributionMonths: 40, recentMonths: 24, region: 1 });
  assert.equal(r.monthlyBenefit, 6_000_000);
  assert.equal(r.durationMonths, 4);
  assert.equal(r.total, 24_000_000);
  const high = unemploymentBenefit({ averageSalary: 80_000_000, contributionMonths: 60, recentMonths: 24, region: 1 });
  assert.equal(high.monthlyBenefit, 26_550_000);
  assert.equal(high.capped, true);
  assert.equal(unemploymentBenefit({ averageSalary: 10_000_000, contributionMonths: 30, recentMonths: 8, region: 2 }).eligible, false);
});

test("quyết toán thuế năm dùng biểu thuế tháng × 12", () => {
  assert.equal(annualProgressiveTax(120_000_000).tax, 6_000_000);
  assert.equal(annualProgressiveTax(360_000_000).tax, 30_000_000);
  const r = taxSettlement({ annualIncome: 360_000_000, annualInsurance: 37_800_000, dependentMonths: 12, otherDeductions: 0, withheld: 5_000_000 });
  assert.equal(r.taxableIncome, 360_000_000 - 37_800_000 - 186_000_000 - 74_400_000);
  assert.equal(r.taxDue, 3_090_000);
  assert.equal(r.balance, -1_910_000);
});

test("kế hoạch tiết kiệm lãi kép", () => {
  assert.deepEqual(savingsPlan({ initial: 0, monthly: 1_000_000, annualRate: 0, years: 2 }).map(r => r.balance), [12_000_000, 24_000_000]);
  const rows = savingsPlan({ initial: 10_000_000, monthly: 0, annualRate: 12, years: 1 });
  assert.equal(rows[0]!.balance, Math.round(10_000_000 * 1.01 ** 12));
});
