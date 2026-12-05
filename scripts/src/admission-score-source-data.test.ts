import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ADMISSION_SCORE_SEEDS, REVIEWED_AT, REVIEWED_SOURCE_HOSTS, SCHOOLS,
} from "./admission-score-source-data.js";

test("curated coverage spans schools, years and methods without inferred 2026 values", () => {
  assert.ok(SCHOOLS.length >= 3);
  assert.ok(new Set(ADMISSION_SCORE_SEEDS.map(row => row.schoolCode)).size >= 3);
  assert.ok(new Set(ADMISSION_SCORE_SEEDS.map(row => row.admissionYear)).size >= 2);
  assert.ok(new Set(ADMISSION_SCORE_SEEDS.map(row => row.methodCode)).size >= 2);
  assert.ok(ADMISSION_SCORE_SEEDS.every(row => row.admissionYear < 2026));
});

test("every score retains row evidence and an exact reviewed school-owned host", () => {
  const identities = new Set<string>();
  for (const row of ADMISSION_SCORE_SEEDS) {
    assert.ok(SCHOOLS.some(school => school.code === row.schoolCode));
    assert.ok(row.sourceExcerpt.trim().length > 0 && row.sourceExcerpt.length <= 3000);
    assert.ok(row.source.title.trim());
    assert.match(row.source.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(new Date(`${row.source.date}T00:00:00Z`) <= REVIEWED_AT);
    assert.ok(Number.isFinite(row.score) && row.score >= 0 && row.score <= row.scaleMaximum);
    assert.ok(row.methodLabel.trim() && row.scoringBasis.trim());
    const source = new URL(row.source.url);
    assert.equal(source.protocol, "https:");
    assert.equal(source.username, "");
    assert.equal(source.password, "");
    assert.ok(REVIEWED_SOURCE_HOSTS.some(host =>
      host.schoolCode === row.schoolCode && host.hostname === source.hostname));
    const identity = [row.schoolCode, row.programCode, row.admissionYear,
      row.scoreType, row.methodCode, row.combinationCode, row.scoringBasis].join(":");
    assert.ok(!identities.has(identity), `Duplicate source identity: ${identity}`);
    identities.add(identity);
  }
});

test("the original eight THPT rows remain separate cutoff and floor records", () => {
  const original = ADMISSION_SCORE_SEEDS.filter(row =>
    row.schoolCode === "DKC" && row.admissionYear === 2025 && row.methodCode === "THPT");
  assert.equal(original.length, 8);
  const values = new Map([
    ["Quản trị kinh doanh", 15], ["Công nghệ thông tin", 15],
    ["Dược học", 19], ["Điều dưỡng", 17],
  ]);
  for (const [name, expected] of values) {
    const rows = original.filter(row => row.programName === name);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows.map(row => row.scoreType).sort(), ["CUTOFF", "FLOOR"]);
    assert.ok(rows.every(row => row.score === expected));
    assert.notEqual(rows[0].source.url, rows[1].source.url);
  }
});

test("host ownership evidence is retained independently of numeric score evidence", () => {
  for (const host of REVIEWED_SOURCE_HOSTS) {
    assert.equal(new URL(host.evidenceUrl).hostname, host.hostname);
    assert.ok(host.evidenceTitle.trim() && host.evidenceExcerpt.trim());
    assert.match(host.evidenceDate, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("USSH 2025 maps PT100 to C00 and PT401 to its separate final-column score", () => {
  const rows = ADMISSION_SCORE_SEEDS.filter(row =>
    row.schoolCode === "QHX" &&
    row.programCode === "QHX01" &&
    row.admissionYear === 2025);
  assert.equal(rows.length, 2);

  const pt100 = rows.find(row => row.methodCode === "PT100");
  const pt401 = rows.find(row => row.methodCode === "PT401");
  assert.ok(pt100);
  assert.ok(pt401);
  assert.equal(pt100.combinationCode, "C00");
  assert.equal(pt100.score, 28.2);
  assert.equal(pt401.combinationCode, null);
  assert.equal(pt401.score, 28.2);
  assert.equal(pt100.sourceExcerpt, pt401.sourceExcerpt);
  assert.match(pt100.sourceExcerpt, /\*\*C00\*\* \| \*\*D14\*\* \| \*\*D15\*\* \| \*\*D66\*\*/);
  assert.match(
    pt100.sourceExcerpt,
    /\| 1 \| QHX01 \| \*\*Báo chí\*\* \| \*\*28\.20\*\* \| 25\.2 \| 25\.2 \| 25\.20 \| 24\.7 \| 25\.7 \| 25\.7 \|  \|  \|  \| \*\*28\.20\*\* \| <= 4 \|/,
  );
});