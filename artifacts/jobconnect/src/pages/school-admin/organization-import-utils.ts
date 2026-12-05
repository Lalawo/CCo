import ExcelJS from "exceljs";
import type {
  SchoolCampus,
  SchoolOrganizationImportRow,
  SchoolUnit,
} from "@workspace/api-client-react";

export const MAX_ORGANIZATION_IMPORT_ROWS = 500;
export const MAX_ORGANIZATION_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

const CAMPUS_COLUMNS = [
  { field: "name", title: "Tên cơ sở", aliases: ["ten co so", "ten"] },
  { field: "code", title: "Mã cơ sở", aliases: ["ma co so", "ma"] },
  { field: "address", title: "Địa chỉ", aliases: ["dia chi"] },
  { field: "province", title: "Tỉnh/thành phố", aliases: ["tinh thanh pho", "tinh thanh"] },
  { field: "phone", title: "Điện thoại", aliases: ["dien thoai", "so dien thoai"] },
  { field: "website", title: "Website", aliases: ["trang web"] },
  { field: "sourceReference", title: "Nguồn tham chiếu", aliases: ["nguon tham chieu", "nguon"] },
  { field: "verificationStatus", title: "Trạng thái xác minh", aliases: ["trang thai xac minh"] },
] as const;

const UNIT_COLUMNS = [
  { field: "unitCode", title: "Mã đơn vị", aliases: ["ma don vi", "ma khoa"] },
  { field: "unitName", title: "Tên đơn vị", aliases: ["ten don vi", "ten khoa"] },
  { field: "unitType", title: "Loại đơn vị", aliases: ["loai don vi", "loai"] },
  { field: "status", title: "Trạng thái hoạt động", aliases: ["trang thai hoat dong", "trang thai"] },
  { field: "effectiveFrom", title: "Ngày hiệu lực từ", aliases: ["ngay hieu luc tu"] },
  { field: "effectiveTo", title: "Ngày hiệu lực đến", aliases: ["ngay hieu luc den"] },
  { field: "sourceReference", title: "Nguồn tham chiếu", aliases: ["nguon tham chieu", "nguon"] },
  { field: "verificationStatus", title: "Trạng thái xác minh", aliases: ["trang thai xac minh"] },
] as const;

function normalizeLabel(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("vi-VN")
    .replace(/[^a-z0-9]/g, "");
}

function normalizeCode(value: unknown): string {
  return String(value ?? "").normalize("NFC").trim().toLocaleLowerCase("vi-VN");
}

function cellText(value: unknown, numberFormat?: string): string {
  if (value == null) return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}-${String(value.getUTCDate()).padStart(2, "0")}`;
  }
  if (typeof value === "number" && /[dy]/i.test(numberFormat ?? "")) {
    const date = new Date(Date.UTC(1899, 11, 30) + value * 86_400_000);
    if (!Number.isNaN(date.getTime())) {
      return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
    }
  }
  if (typeof value === "object") {
    const result = value as { text?: unknown; result?: unknown; richText?: Array<{ text?: unknown }> };
    if (typeof result.text === "string") return result.text.trim();
    if (typeof result.result === "string" || typeof result.result === "number") return String(result.result).trim();
    if (Array.isArray(result.richText)) return result.richText.map(part => String(part.text ?? "")).join("").trim();
  }
  return String(value).trim();
}

function normalizeVerificationStatus(value: string): string {
  const normalized = normalizeLabel(value);
  if (!normalized || normalized === "unverified" || normalized === "chuaxacminh") return "unverified";
  if (normalized === "verified" || normalized === "daxacminh") return "verified";
  if (normalized === "needsreview" || normalized === "canrasoat") return "needs_review";
  return value.trim();
}

function normalizeUnitStatus(value: string): string {
  const normalized = normalizeLabel(value);
  if (!normalized || normalized === "active" || normalized === "danghoatdong") return "active";
  if (normalized === "inactive" || normalized === "ngunghoatdong") return "inactive";
  return value.trim();
}

function findWorksheet(workbook: ExcelJS.Workbook, names: string[]): ExcelJS.Worksheet | undefined {
  const acceptedNames = new Set(names.map(normalizeLabel));
  return workbook.worksheets.find(sheet => acceptedNames.has(normalizeLabel(sheet.name)));
}

function readSheetRows(
  sheet: ExcelJS.Worksheet,
  kind: "campus" | "unit",
  columns: readonly { field: string; title: string; aliases: readonly string[] }[],
): SchoolOrganizationImportRow[] {
  const headerRow = sheet.getRow(1);
  const fieldByColumn = new Map<number, string>();
  const actualColumns = Math.max(sheet.actualColumnCount, headerRow.cellCount);
  const normalizedHeaders = new Set<string>();
  for (let columnNumber = 1; columnNumber <= actualColumns; columnNumber++) {
    const key = normalizeLabel(cellText(headerRow.getCell(columnNumber).value));
    if (key) normalizedHeaders.add(key);
    const column = columns.find(candidate =>
      [candidate.field, candidate.title, ...candidate.aliases].some(alias => normalizeLabel(alias) === key),
    );
    if (column) fieldByColumn.set(columnNumber, column.field);
  }

  const missing = columns.filter(column =>
    ![column.field, column.title, ...column.aliases].some(alias => normalizedHeaders.has(normalizeLabel(alias))),
  );
  if (missing.length) {
    throw new Error(`Trang tính “${sheet.name}” thiếu cột: ${missing.map(column => column.title).join(", ")}.`);
  }

  const rows: SchoolOrganizationImportRow[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const values: Record<string, string> = {};
    for (const [columnNumber, field] of fieldByColumn) {
      const cell = row.getCell(columnNumber);
      values[field] = cellText(cell.value, cell.numFmt);
    }
    if (!Object.values(values).some(value => value.trim())) return;

    const verificationStatus = normalizeVerificationStatus(values["verificationStatus"] ?? "");
    const data = kind === "campus"
      ? {
          name: values["name"] ?? "",
          code: values["code"]?.trim() || null,
          address: values["address"]?.trim() || null,
          province: values["province"]?.trim() || null,
          phone: values["phone"]?.trim() || null,
          website: values["website"]?.trim() || null,
          sourceReference: values["sourceReference"]?.trim() || null,
          verificationStatus,
        }
      : {
          unitCode: values["unitCode"] ?? "",
          unitName: values["unitName"] ?? "",
          unitType: values["unitType"] ?? "",
          status: normalizeUnitStatus(values["status"] ?? ""),
          effectiveFrom: values["effectiveFrom"]?.trim() || null,
          effectiveTo: values["effectiveTo"]?.trim() || null,
          sourceReference: values["sourceReference"]?.trim() || null,
          verificationStatus,
        };
    rows.push({ kind, rowNumber, data });
  });
  return rows;
}

export async function parseOrganizationWorkbook(data: ArrayBuffer): Promise<SchoolOrganizationImportRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(data);
  const campusSheet = findWorksheet(workbook, ["Cơ sở", "Cơ sở đào tạo", "Campus", "Campuses"]);
  const unitSheet = findWorksheet(workbook, ["Đơn vị", "Khoa viện", "Khoa", "Unit", "Units"]);
  if (!campusSheet || !unitSheet) {
    throw new Error("Tệp cần có hai trang tính “Cơ sở” và “Đơn vị”. Hãy tải biểu mẫu Excel để xem đúng cấu trúc.");
  }

  const rows = [
    ...readSheetRows(campusSheet, "campus", CAMPUS_COLUMNS),
    ...readSheetRows(unitSheet, "unit", UNIT_COLUMNS),
  ];
  if (!rows.length) throw new Error("Tệp chưa có dòng dữ liệu để nhập.");
  if (rows.length > MAX_ORGANIZATION_IMPORT_ROWS) {
    throw new Error(`Chỉ hỗ trợ tối đa ${MAX_ORGANIZATION_IMPORT_ROWS} dòng trong một lần nhập.`);
  }
  return rows;
}

export function validateOrganizationImportRows(
  rows: SchoolOrganizationImportRow[],
  existingCampuses: SchoolCampus[],
  existingUnits: SchoolUnit[],
): Map<string, string[]> {
  const errorsByRow = new Map<string, string[]>();
  const seen = {
    campus: new Set(existingCampuses.map(row => normalizeCode(row.code)).filter(Boolean)),
    unit: new Set(existingUnits.map(row => normalizeCode(row.unitCode)).filter(Boolean)),
  };

  for (const row of rows) {
    const errors: string[] = [];
    const data = row.data;
    const value = (field: string) => String(data[field] ?? "").trim();
    const addError = (message: string) => errors.push(message);
    const codeField = row.kind === "campus" ? "code" : "unitCode";
    const nameField = row.kind === "campus" ? "name" : "unitName";
    const code = value(codeField);
    const name = value(nameField);
    const verificationStatus = value("verificationStatus");
    const sourceReference = value("sourceReference");

    if (!name) addError(row.kind === "campus" ? "Cần nhập tên cơ sở." : "Cần nhập tên đơn vị.");
    if (name.length > 200) addError("Tên không được vượt quá 200 ký tự.");
    if (row.kind === "unit" && !code) addError("Cần nhập mã đơn vị.");
    if (code.length > 50) addError("Mã không được vượt quá 50 ký tự.");
    if (code) {
      const normalizedCode = normalizeCode(code);
      if (seen[row.kind].has(normalizedCode)) {
        addError(row.kind === "campus" ? "Mã cơ sở đã tồn tại hoặc bị trùng trong tệp." : "Mã đơn vị đã tồn tại hoặc bị trùng trong tệp.");
      } else {
        seen[row.kind].add(normalizedCode);
      }
    }

    if (row.kind === "campus") {
      for (const field of ["address", "website", "sourceReference"]) {
        if (value(field).length > (field === "address" ? 500 : field === "website" ? 300 : 1000)) {
          addError(`${field} vượt quá giới hạn ký tự.`);
        }
      }
      if (value("province").length > 160) addError("Tỉnh/thành phố không được vượt quá 160 ký tự.");
      if (value("phone").length > 32) addError("Điện thoại không được vượt quá 32 ký tự.");
    } else {
      if (!value("unitType")) addError("Cần nhập loại đơn vị.");
      if (value("unitType").length > 80) addError("Loại đơn vị không được vượt quá 80 ký tự.");
      if (!value("status")) addError("Cần nhập trạng thái hoạt động.");
      if (!["active", "inactive"].includes(value("status"))) addError("Trạng thái hoạt động phải là active hoặc inactive.");
      if (value("status").length > 40) addError("Trạng thái không được vượt quá 40 ký tự.");
      if (sourceReference.length > 1000) addError("Nguồn tham chiếu không được vượt quá 1000 ký tự.");
      const from = value("effectiveFrom");
      const to = value("effectiveTo");
      const validDate = (date: string) => !date || (
        /^\d{4}-\d{2}-\d{2}$/.test(date)
        && !Number.isNaN(Date.parse(`${date}T00:00:00Z`))
        && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date
      );
      if (!validDate(from)) addError("Ngày hiệu lực từ phải theo định dạng YYYY-MM-DD.");
      if (!validDate(to)) addError("Ngày hiệu lực đến phải theo định dạng YYYY-MM-DD.");
      if (from && to && from > to) addError("Ngày hiệu lực đến phải sau ngày bắt đầu.");
    }

    if (!["unverified", "verified", "needs_review"].includes(verificationStatus)) {
      addError("Trạng thái xác minh không hợp lệ.");
    }
    if (verificationStatus === "verified" && !sourceReference) {
      addError("Cần có nguồn tham chiếu trước khi đánh dấu đã xác minh.");
    }
    if (errors.length) errorsByRow.set(`${row.kind}:${row.rowNumber}`, errors);
  }

  return errorsByRow;
}

export async function downloadOrganizationImportTemplate(): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CareerConnect.vn";
  workbook.created = new Date();

  const campusSheet = workbook.addWorksheet("Cơ sở");
  campusSheet.addRow(CAMPUS_COLUMNS.map(column => column.title));
  campusSheet.views = [{ state: "frozen", ySplit: 1 }];
  campusSheet.autoFilter = { from: "A1", to: "H1" };
  campusSheet.columns = CAMPUS_COLUMNS.map(column => ({ width: Math.max(18, column.title.length + 5) }));
  campusSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  campusSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF176F69" } };

  const unitSheet = workbook.addWorksheet("Đơn vị");
  unitSheet.addRow(UNIT_COLUMNS.map(column => column.title));
  unitSheet.views = [{ state: "frozen", ySplit: 1 }];
  unitSheet.autoFilter = { from: "A1", to: "H1" };
  unitSheet.columns = UNIT_COLUMNS.map(column => ({ width: Math.max(18, column.title.length + 5) }));
  unitSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  unitSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF176F69" } };

  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer as BlobPart], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "bieu-mau-nhap-co-so-va-don-vi.xlsx";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
