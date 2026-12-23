import assert from "node:assert/strict";
import test from "node:test";
import { detectTargets, parseGroupList } from "./group-detect.ts";

const provinces = ["Hà Nội", "TP.HCM", "Bắc Ninh", "Đà Nẵng", "Bình Dương", "Phú Thọ", "Ninh Bình", "Lâm Đồng"].map((name, i) => ({ id: i + 1, name }));
const fields = [{ id: 6, label: "Công Nghệ Thông Tin/Viễn Thông" }, { id: 17, label: "Kế Toán/Kiểm Toán" }];
const detect = (name: string) => detectTargets(name, provinces, fields);

test("reads provinces from group names", () => {
  assert.deepEqual(detect("Việc làm Hà Nội 24h").provinceIds, [1]);
  assert.deepEqual(detect("VIEC LAM SAI GON - BINH DUONG").provinceIds, [2, 5]);
  assert.deepEqual(detect("Tuyển dụng toàn quốc").provinceIds, []);
  assert.deepEqual(detect("Hội người làm nail Hà Đông").provinceIds, [], "part of a province name is not a match");
});

test("old provinces map to the merged one and keep a name filter", () => {
  const vt = detect("Việc làm Bà Rịa Vũng Tàu");
  assert.deepEqual(vt.provinceIds, [2]);
  assert.ok(vt.areaKeywords.includes("Vũng Tàu"));
  assert.deepEqual(detect("Việc làm Bắc Ninh Bắc Giang"), { provinceIds: [3], areaKeywords: [], functionIds: [], kinds: [] });
  assert.deepEqual(detect("Việc làm Hà Nội Hà Nam").areaKeywords, [], "the filter would hide Hà Nội postings");
});

test("reads field and kind", () => {
  assert.deepEqual(detect("Cộng đồng IT Đà Nẵng").functionIds, [6]);
  assert.deepEqual(detect("Thực tập sinh kế toán"), { provinceIds: [], areaKeywords: [], functionIds: [17], kinds: ["internship"] });
});

test("reads pasted lists in the shapes people use", () => {
  const { groups, unreadable } = parseGroupList(`
    1. Việc làm Hà Nội - https://www.facebook.com/groups/vlhn/?ref=share
    https://m.facebook.com/groups/12345 | Việc làm Đà Nẵng
    Việc làm Bình Dương
    facebook.com/groups/vlbd
    https://www.facebook.com/groups/vlhn
    Ghi chú không có link`, provinces, fields);
  assert.deepEqual(groups.map((g) => [g.name, g.url.split("/").pop(), g.provinceIds]), [
    ["Việc làm Hà Nội", "vlhn", [1]], ["Việc làm Đà Nẵng", "12345", [4]], ["Việc làm Bình Dương", "vlbd", [5]],
  ]);
  assert.deepEqual(unreadable, ["Ghi chú không có link"]);
});
