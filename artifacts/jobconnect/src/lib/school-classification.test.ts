import assert from "node:assert/strict";
import test from "node:test";
import { NO_FILTER, UNKNOWN, crossTab, filterSchools, levelOf, options } from "./school-classification";

const school = (type: string, province: string, ownership: string | null = null, trainingField: string | null = null) => ({ name: type, type, province, region: "Miền Bắc", ownership, trainingField });
const schools = [school("Đại học", "Hà Nội", "Công lập", "Y – Dược"), school("Học viện", "Hà Nội", "Công lập"), school("Cao đẳng", "Hà Nội"), school("Cao đẳng", "Huế", "Tư thục"), school("Trung cấp", "Huế")];

test("level is read from what admins type", () => {
  assert.equal(levelOf("Đại học công lập"), "Đại học, học viện");
  assert.equal(levelOf("Học viện"), "Đại học, học viện");
  assert.equal(levelOf("Cao đẳng nghề"), "Cao đẳng");
  assert.equal(levelOf("Dự bị đại học"), "Khác");
});

test("filters combine, and each choice counts what the other filters leave", () => {
  const filter = { ...NO_FILTER, level: "Cao đẳng" };
  assert.equal(filterSchools(schools, filter).length, 2);
  assert.deepEqual(options(schools, { ...filter, province: "Huế" }, "level"), [{ value: "Cao đẳng", count: 1 }, { value: "Trung cấp", count: 1 }]);
  assert.deepEqual(options(schools, NO_FILTER, "ownership").at(-1), { value: UNKNOWN, count: 2 });
});

test("the analysis table counts every school once", () => {
  for (const by of ["province", "region", "ownership", "field"] as const) {
    assert.equal(crossTab(schools, by).rows.reduce((sum, row) => sum + row.total, 0), schools.length);
  }
  assert.deepEqual(crossTab(schools, "province").rows[0], { label: "Hà Nội", counts: [2, 1, 0], total: 3 });
});
