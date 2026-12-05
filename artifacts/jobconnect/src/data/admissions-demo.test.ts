import assert from "node:assert/strict";
import test from "node:test";
import {
  admissionsDemoUniversities,
  admissionsDemoYear,
  getDemoUniversity,
} from "./admissions-demo.ts";

test("exports exactly 50 distinct demo universities and one unique article apiece", () => {
  assert.equal(admissionsDemoYear, 2026);
  assert.equal(admissionsDemoUniversities.length, 50);
  assert.equal(new Set(admissionsDemoUniversities.map(({ id }) => id)).size, 50);
  assert.equal(new Set(admissionsDemoUniversities.map(({ name }) => name)).size, 50);
  assert.equal(new Set(admissionsDemoUniversities.map(({ shortCode }) => shortCode)).size, 50);
  assert.equal(new Set(admissionsDemoUniversities.map(({ news }) => news.id)).size, 50);
  for (const [index, university] of admissionsDemoUniversities.entries()) {
    const serial = String(index + 1).padStart(2, "0");
    assert.equal(university.id, `demo-${String(index + 1).padStart(3, "0")}`);
    assert.equal(university.shortCode, `DEMO-${serial}`);
    assert.equal(university.news.id, `news-demo-${String(index + 1).padStart(3, "0")}`);
    assert.equal(getDemoUniversity(university.id), university);
  }
  assert.equal(getDemoUniversity("not-a-demo-id"), undefined);
});

test("every fixture and nested assumption is demo-only, unverified, and source-free", () => {
  const assertDemoRecord = (record: unknown) => {
    assert.ok(record && typeof record === "object");
    assert.equal((record as { demo?: unknown }).demo, true);
    assert.equal((record as { verificationStatus?: unknown }).verificationStatus, "unverified");
  };

  for (const university of admissionsDemoUniversities) {
    assertDemoRecord(university);
    assert.equal(university.sourceUrl, "");
    assert.equal(university.news.paragraphs.length >= 5, true);
    const nestedRecords = [
      ...university.programs,
      ...university.methods,
      ...university.calendar,
      ...university.scholarships,
      university.conversion,
      ...university.conversion.rows,
      university.news,
    ];
    for (const record of nestedRecords) assertDemoRecord(record);
    assert.equal(Object.hasOwn(university, "publisher"), false);
    assert.equal(Object.hasOwn(university.news, "status"), false);
  }
});

test("program, method, date, scholarship, and article details are complete and coherent", () => {
  for (const university of admissionsDemoUniversities) {
    assert.ok(university.name.trim());
    assert.ok(university.province.trim());
    assert.ok(university.region.trim());
    assert.ok(university.ownership.trim());
    assert.ok(university.description.trim());
    assert.equal(university.programs.length >= 4, true);
    assert.equal(university.methods.length, 3);
    assert.equal(university.calendar.length >= 3, true);
    assert.equal(university.scholarships.length >= 2, true);
    assert.equal(university.conversion.rows.length >= 5, true);
    assert.ok(university.conversion.method.trim());
    assert.ok(university.conversion.sourceScale > 0);
    assert.ok(university.conversion.targetScale > 0);
    assert.equal(university.programs.reduce((sum, program) => sum + program.quota, 0), university.quota);
    assert.equal(university.methods.reduce((sum, method) => sum + method.quota, 0), university.quota);
    assert.equal(university.methods.reduce((sum, method) => sum + method.weightPercent, 0), 100);

    for (const program of university.programs) {
      assert.ok(program.id && program.name.trim() && program.degree.trim());
      assert.ok(program.durationYears > 0);
      assert.ok(program.tuitionAnnualVnd > 0);
      assert.ok(program.quota > 0);
      assert.ok(program.combinations.length > 0);
      assert.ok(program.floorScore >= 0 && program.floorScore <= 30);
      assert.ok(program.cutoffScore >= program.floorScore && program.cutoffScore <= 30);
    }
    for (const method of university.methods) {
      assert.ok(method.name.trim() && method.description.trim() && method.eligibility.trim());
      assert.ok(method.weightPercent > 0 && method.quota > 0);
    }
    for (const event of university.calendar) {
      assert.ok(event.id && event.label.trim() && event.description.trim());
      assert.match(event.startDate, /^2026-\d{2}-\d{2}$/);
      assert.match(event.endDate, /^2026-\d{2}-\d{2}$/);
      assert.ok(event.startDate <= event.endDate);
    }
    for (const scholarship of university.scholarships) {
      assert.ok(scholarship.id && scholarship.title.trim() && scholarship.condition.trim());
      assert.ok(scholarship.amountVnd > 0);
    }
    for (const row of university.conversion.rows) {
      assert.ok(row.source >= 0 && row.source <= university.conversion.sourceScale);
      assert.ok(row.target >= 0 && row.target <= university.conversion.targetScale);
    }

    const article = university.news;
    assert.ok(article.title.trim() && article.summary.trim());
    assert.match(article.date, /^2026-\d{2}-\d{2}$/);
    assert.ok(article.paragraphs.every((paragraph) => paragraph.trim().length > 0));
    const body = article.paragraphs.join("\n");
    assert.ok(body.includes(university.name));
    assert.ok(body.includes(String(university.quota)));
    for (const program of university.programs) {
      assert.ok(body.includes(program.name));
      assert.ok(body.includes(program.combinations.join(", ")));
      assert.ok(body.includes(program.tuitionAnnualVnd.toLocaleString("vi-VN")));
      assert.ok(body.includes(String(program.floorScore)));
      assert.ok(body.includes(String(program.cutoffScore)));
    }
    for (const method of university.methods) {
      assert.ok(body.includes(method.name));
      assert.ok(body.includes(`${method.weightPercent}% trọng số, ${method.quota} chỗ`));
    }
    for (const scholarship of university.scholarships) {
      assert.ok(body.includes(scholarship.title));
      assert.ok(body.includes(scholarship.amountVnd.toLocaleString("vi-VN")));
    }
    for (const event of university.calendar) {
      assert.ok(body.includes(event.startDate));
      assert.ok(body.includes(event.endDate));
    }
    assert.match(body, /không phải|không dùng/i);
    assert.match(body, /chuẩn bị giấy tờ|đối chiếu đề án/i);
  }
});

test("fixtures are recursively immutable at runtime", () => {
  const university = admissionsDemoUniversities[0];
  assert.ok(Object.isFrozen(admissionsDemoUniversities));
  assert.ok(Object.isFrozen(university));
  assert.ok(Object.isFrozen(university.programs));
  assert.ok(Object.isFrozen(university.programs[0]));
  assert.ok(Object.isFrozen(university.programs[0].combinations));
  assert.ok(Object.isFrozen(university.news.paragraphs));
});