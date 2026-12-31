import assert from "node:assert/strict";
import test from "node:test";
import { groupBy, ignored, match, prepare, readSelection, sum, toggle, writeSelection, type FactTable } from "./model.ts";

const provinces = [{ id: 1, name: "Hà Nội", region: "north" }, { id: 2, name: "TP.HCM", region: "southeast" }];
const facts: FactTable = { columns: ["now", "bucket", "industry", "province", "source", "applications", "hired"], rows: [
  [1, "2026-12-01", 3, 1, "facebook", 5, 1], [1, "2026-12-02", 3, 2, "google", 4, 0], [1, "2026-12-02", null, 1, "google", 2, 2], [0, "2026-11-30", 3, 1, "facebook", 9, 9]] };
const people: FactTable = { columns: ["industries", "provinces", "level", "people"], rows: [[[3, 5], [1, 2], "junior", 4], [[], [2], null, 1]] };
const t = prepare(facts, provinces)!, p = prepare(people, provinces)!;

test("a choice narrows every table that has the dimension; its own chart keeps every value", () => {
  assert.equal(sum(t, match(t, {}), "applications"), 11, "kỳ trước không lẫn vào kỳ này");
  assert.equal(sum(t, match(t, { industry: ["3"], source: ["google"] }), "applications"), 4);
  assert.equal(sum(t, match(t, { industry: ["3", ""] }), "applications"), 11, "chưa phân loại cũng chọn được");
  assert.deepEqual([...groupBy(t, match(t, { source: ["google"], industry: ["3"] }, { except: ["source"] }), "source", ["applications"])].map(([k, v]) => [k, v.applications]), [["facebook", 5], ["google", 4]]);
  assert.equal(sum(t, match(t, { region: ["north"] }), "hired"), 3);
  assert.equal(sum(t, match(t, { bucket: ["2026-12-01"] }, { span: "before" }), "applications"), 9, "ngày đang chọn không có trong kỳ trước");
  assert.deepEqual(ignored(p, { source: ["google"], level: ["junior"] }), ["source"]);
});
test("somebody with several wishes is one person in the total and counts under each wish", () => {
  const rows = match(p, {});
  assert.equal(sum(p, rows, "people"), 5);
  assert.deepEqual([...groupBy(p, rows, "industry", ["people"])].map(([k, v]) => [k, v.people]), [["3", 4], ["5", 4], ["", 1]]);
  assert.equal(sum(p, match(p, { industry: ["3", "5"] }), "people"), 4);
  assert.deepEqual([...groupBy(p, rows, "region", ["people"])].map(([k, v]) => [k, v.people]), [["north", 4], ["southeast", 5]]);
});
test("clicking chooses, clicking again lets go, Ctrl adds", () => {
  const one = toggle({}, "industry", ["3"], false);
  assert.deepEqual(one, { industry: ["3"] });
  assert.deepEqual(toggle(one, "industry", ["5"], false), { industry: ["5"] });
  assert.deepEqual(toggle(one, "industry", ["5"], true), { industry: ["3", "5"] });
  assert.deepEqual(toggle(one, "industry", ["3"], false), {});
  assert.deepEqual(toggle({ industry: ["3", "5"] }, "industry", ["3"], false), { industry: ["3"] });
});
test("the address keeps every choice, in characters a saved report accepts", () => {
  const s = { industry: ["3", ""], salary_band: ["10_15"], region: ["south-central"], term: ["kế toán, node.js (hà nội)", "_"], bucket: ["2026-12-01"] };
  const written = writeSelection(s);
  assert.match(new URLSearchParams({ loc: written }).toString(), /^loc=[\w%.,-]*$/);
  assert.deepEqual(readSelection(written), s);
  assert.deepEqual(readSelection("nothing.1,industry,level.%E0%A4%A"), {});
});
