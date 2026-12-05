import assert from "node:assert/strict";
import test from "node:test";
import ExcelJS from "exceljs";
import {
  parseOrganizationWorkbook,
  validateOrganizationImportRows,
} from "./organization-import-utils.ts";

async function sampleWorkbook() {
  const workbook = new ExcelJS.Workbook();
  const campuses = workbook.addWorksheet("Cơ sở");
  campuses.addRow(["Tên cơ sở", "Mã cơ sở", "Địa chỉ", "Tỉnh/thành phố", "Điện thoại", "Website", "Nguồn tham chiếu", "Trạng thái xác minh"]);
  campuses.addRow(["Cơ sở Thủ Đức", "TD-01", "123 Đường A", "TP. Hồ Chí Minh", "", "", "https://school.example/campus", "Chưa xác minh"]);
  campuses.addRow([]);
  const units = workbook.addWorksheet("Đơn vị");
  units.addRow(["Mã đơn vị", "Tên đơn vị", "Loại đơn vị", "Trạng thái hoạt động", "Ngày hiệu lực từ", "Ngày hiệu lực đến", "Nguồn tham chiếu", "Trạng thái xác minh"]);
  units.addRow(["K-CNTT", "Khoa Công nghệ thông tin", "Khoa", "Đang hoạt động", "2026-01-01", "", "Quyết định 01", "Chưa xác minh"]);
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

test("reads both template sheets and retains original spreadsheet row numbers", async () => {
  const rows = await parseOrganizationWorkbook(await sampleWorkbook());

  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.kind, "campus");
  assert.equal(rows[0]?.rowNumber, 2);
  assert.deepEqual(rows[0]?.data, {
    name: "Cơ sở Thủ Đức",
    code: "TD-01",
    address: "123 Đường A",
    province: "TP. Hồ Chí Minh",
    phone: null,
    website: null,
    sourceReference: "https://school.example/campus",
    verificationStatus: "unverified",
  });
  assert.equal(rows[1]?.kind, "unit");
  assert.equal(rows[1]?.rowNumber, 2);
  assert.equal(rows[1]?.data["effectiveFrom"], "2026-01-01");
});

test("requires both named sheets and required template columns", async () => {
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet("Dữ liệu").addRow(["Name"]);
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = new Uint8Array(buffer);
  await assert.rejects(
    parseOrganizationWorkbook(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)),
    /hai trang tính/,
  );
});

test("finds repeated and existing codes and blocks verification without a source", () => {
  const rows = [
    { kind: "campus", rowNumber: 2, data: { name: "Cơ sở A", code: "C-01", verificationStatus: "verified", sourceReference: null } },
    { kind: "campus", rowNumber: 3, data: { name: "Cơ sở B", code: "C-01", verificationStatus: "unverified", sourceReference: null } },
    { kind: "unit", rowNumber: 2, data: { unitCode: "K-CNTT", unitName: "Khoa CNTT", unitType: "Khoa", status: "active", verificationStatus: "unverified", sourceReference: null } },
  ];
  const errors = validateOrganizationImportRows(rows, [
    { code: "EXT-01" },
  ], [
    { unitCode: "K-CNTT" },
  ]);

  assert.match(errors.get("campus:2")?.[0] ?? "", /nguồn tham chiếu/);
  assert.match(errors.get("campus:3")?.[0] ?? "", /trùng trong tệp/);
  assert.match(errors.get("unit:2")?.[0] ?? "", /đã tồn tại/);
});

test("does not treat campus and unit codes as the same namespace", () => {
  const rows = [
    { kind: "campus", rowNumber: 2, data: { name: "Cơ sở A", code: "X-01", verificationStatus: "unverified" } },
    { kind: "unit", rowNumber: 2, data: { unitCode: "X-01", unitName: "Khoa A", unitType: "Khoa", status: "active", verificationStatus: "unverified" } },
  ];

  assert.equal(validateOrganizationImportRows(rows, [], []).size, 0);
});

test("preserves punctuation when comparing organization codes", () => {
  const rows = [
    { kind: "campus", rowNumber: 2, data: { name: "Cơ sở A", code: "A-1", verificationStatus: "unverified" } },
    { kind: "campus", rowNumber: 3, data: { name: "Cơ sở B", code: "A1", verificationStatus: "unverified" } },
  ];

  assert.equal(validateOrganizationImportRows(rows, [], []).size, 0);
});
