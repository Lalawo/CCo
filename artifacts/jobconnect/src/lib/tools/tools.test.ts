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
