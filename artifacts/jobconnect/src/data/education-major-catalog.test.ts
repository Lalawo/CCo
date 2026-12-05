import assert from "node:assert/strict";
import test from "node:test";
import catalog from "./education-major-catalog.json";

test("education catalog preserves all three training levels and unique codes", () => {
  assert.equal(catalog.records.length, 1342);
  assert.equal(new Set(catalog.records.map(record => `${record.degreeLevel}:${record.code}`)).size, 1342);
  assert.deepEqual(
    Object.fromEntries(["Đại học", "Thạc sĩ", "Tiến sĩ"].map(level => [
      level,
      catalog.records.filter(record => record.degreeLevel === level && record.codeDepth === 7).length,
    ])),
    { "Đại học": 377, "Thạc sĩ": 326, "Tiến sĩ": 305 },
  );
});

test("each catalog group reference resolves within the same training level", () => {
  const recordByKey = new Map(catalog.records.map(record => [`${record.degreeLevel}:${record.code}`, record]));
  for (const record of catalog.records) {
    if (!record.parentCode) continue;
    const parent = recordByKey.get(`${record.degreeLevel}:${record.parentCode}`);
    assert.ok(parent, `missing parent ${record.degreeLevel}:${record.parentCode}`);
    assert.equal(parent.name, record.parentName);
    assert.ok(parent.codeDepth < record.codeDepth);
  }
});
