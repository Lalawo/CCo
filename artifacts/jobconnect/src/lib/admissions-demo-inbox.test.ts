import assert from "node:assert/strict";
import test from "node:test";
import { admissionsDemoUniversities } from "@/data/admissions-demo.ts";
import { filterDemoInboxItems, mapDemoInboxItems, paginateDemoInboxItems } from "./admissions-demo-inbox.ts";

test("demo inbox maps all canonical fixtures and separates filtering from pagination", () => {
  const items = mapDemoInboxItems(admissionsDemoUniversities);
  assert.equal(items.length, 50);
  assert.deepEqual(items.slice(0, 3).map(({ id }) => id), ["demo-001", "demo-002", "demo-003"]);
  assert.equal(items[0].paragraphs.length, admissionsDemoUniversities[0].news.paragraphs.length);
  assert.equal(paginateDemoInboxItems(items, 1).length, 10);
  assert.equal(paginateDemoInboxItems(items, 5).length, 10);
  assert.equal(paginateDemoInboxItems(items, 6).length, 0);
  assert.equal(filterDemoInboxItems(items, "Hà Nội").length, 14);
  assert.equal(filterDemoInboxItems(items, "không tồn tại").length, 0);
});