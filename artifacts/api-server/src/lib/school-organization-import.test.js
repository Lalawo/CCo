import assert from "node:assert/strict";
import test from "node:test";
import { findOrganizationCodeDuplicates } from "./school-organization-import.ts";

test("detects codes already used by the same school, ignoring case and whitespace", () => {
  const duplicates = findOrganizationCodeDuplicates([
    { kind: "campus", rowNumber: 2, code: " HCM " },
    { kind: "unit", rowNumber: 3, code: "KHOA-1" },
  ], {
    campuses: ["hcm"],
    units: ["khoa-1"],
  });

  assert.deepEqual(duplicates.map(({ kind, rowNumber }) => ({ kind, rowNumber })), [
    { kind: "campus", rowNumber: 2 },
    { kind: "unit", rowNumber: 3 },
  ]);
});

test("detects duplicate codes in the import without mixing campuses and units", () => {
  const duplicates = findOrganizationCodeDuplicates([
    { kind: "campus", rowNumber: 2, code: "A1" },
    { kind: "unit", rowNumber: 2, code: "A1" },
    { kind: "campus", rowNumber: 4, code: "a1" },
    { kind: "unit", rowNumber: 5, code: "A1" },
    { kind: "campus", rowNumber: 6, code: "" },
  ], { campuses: [], units: [] });

  assert.deepEqual(duplicates.map(({ kind, rowNumber }) => ({ kind, rowNumber })), [
    { kind: "campus", rowNumber: 4 },
    { kind: "unit", rowNumber: 5 },
  ]);
});

test("does not treat blank campus codes as duplicates", () => {
  assert.deepEqual(findOrganizationCodeDuplicates([
    { kind: "campus", rowNumber: 2, code: null },
    { kind: "campus", rowNumber: 3, code: " " },
  ], { campuses: [], units: [] }), []);
});
