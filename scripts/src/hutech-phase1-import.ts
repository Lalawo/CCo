import { spawn } from "node:child_process";
import { basename, resolve } from "node:path";
import { db, schoolImportRowsTable, schoolImportsTable, schoolsTable, schoolUnitsTable, programsTable, admissionCyclesTable, admissionMethodsTable, admissionQuotasTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";

const SOURCE = "HUTECH 2026 template (unverified)";
const EXPECTED = { units: 30, programs: 64, methods: 4, quotas: 256 };
type Row = Record<string, unknown>;
type Workbook = { sheets: Record<string, Row[]> };
type Normalized = { entity: string; rowNumber: number; payload: Row; errors: string[] };

function usage(): never {
  console.error("Usage: pnpm --filter @workspace/scripts hutech:phase1 -- <workbook.xlsx> (--preview|--commit)");
  process.exit(2);
}

function readWorkbook(path: string): Promise<Workbook> {
  // Keep spreadsheet parsing in the local Python process; no workbook data is logged.
  const code = `
import json, sys
from openpyxl import load_workbook
p=sys.argv[1]
wb=load_workbook(p, read_only=True, data_only=True)
out={}
for name in ["01_TRUONG","02_DON_VI","03_CHUONG_TRINH","04_DOT_TUYEN_SINH","05_PHUONG_THUC","06_CHI_TIEU"]:
    ws=wb[name]; rows=ws.iter_rows(values_only=True); headers=next(rows)
    out[name]=[dict(zip(headers, row)) for row in rows]
print(json.dumps({"sheets":out}, ensure_ascii=False, default=str))
`;
  return new Promise((resolvePromise, reject) => {
    const child = spawn("python3", ["-c", code, path], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = ""; let stderr = "";
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", codeValue => codeValue === 0
      ? resolvePromise(JSON.parse(stdout) as Workbook)
      : reject(new Error(`openpyxl failed (exit ${codeValue}): ${stderr.slice(0, 300)}`)));
  });
}

const text = (row: Row, key: string): string | null => {
  const value = row[key];
  return value === null || value === undefined || String(value).trim() === "" ? null : String(value).trim();
};
const number = (row: Row, key: string): number | null => {
  const value = row[key];
  return value === null || value === undefined || value === "" ? null : Number(value);
};
function validate(workbook: Workbook): Normalized[] {
  const s = workbook.sheets;
  const result: Normalized[] = [];
  const add = (entity: string, rows: Row[], check: (r: Row) => string[]) => rows.forEach((payload, i) => result.push({ entity, rowNumber: i + 2, payload, errors: check(payload) }));
  const unique = (rows: Row[], key: string, label: string) => {
    const seen = new Set<string>();
    return rows.flatMap(r => { const value = text(r, key) ?? ""; if (seen.has(value)) return [`duplicate ${label} ${value}`]; seen.add(value); return []; });
  };
  add("school", s["01_TRUONG"] ?? [], r => text(r, "MaTruong") === "HUTECH" ? [] : ["expected workbook school alias HUTECH"]);
  const units = s["02_DON_VI"] ?? [], unitErrors = unique(units, "MaDonVi", "unit");
  add("unit", units, r => [...(text(r, "MaTruong") !== "HUTECH" ? ["unit does not reference HUTECH"] : []), ...(text(r, "MaDonVi") ? [] : ["missing unit code"])]);
  if (unitErrors.length) result.push({ entity: "unit", rowNumber: 0, payload: {}, errors: unitErrors });
  const unitCodes = new Set(units.map(r => text(r, "MaDonVi")).filter(Boolean));
  const programs = s["03_CHUONG_TRINH"] ?? [];
  add("program", programs, r => [...(text(r, "MaCT") ? [] : ["missing program code"]), ...(text(r, "MaDonVi_ThamKhao") && !unitCodes.has(text(r, "MaDonVi_ThamKhao")!) ? [`unknown unit FK ${text(r, "MaDonVi_ThamKhao")}`] : [])]);
  const programErrors = unique(programs, "MaCT", "program"); if (programErrors.length) result.push({ entity: "program", rowNumber: 0, payload: {}, errors: programErrors });
  const cycles = s["04_DOT_TUYEN_SINH"] ?? [], methods = s["05_PHUONG_THUC"] ?? [], quotas = s["06_CHI_TIEU"] ?? [];
  add("cycle", cycles, r => text(r, "MaDot") ? [] : ["missing cycle code"]);
  add("method", methods, r => text(r, "MaPT") ? [] : ["missing method code"]);
  const cycleErrors = unique(cycles, "MaDot", "cycle"); if (cycleErrors.length) result.push({ entity: "cycle", rowNumber: 0, payload: {}, errors: cycleErrors });
  const methodErrors = unique(methods, "MaPT", "method"); if (methodErrors.length) result.push({ entity: "method", rowNumber: 0, payload: {}, errors: methodErrors });
  const cycleCodes = new Set(cycles.map(r => text(r, "MaDot")).filter(Boolean)), methodCodes = new Set(methods.map(r => text(r, "MaPT")).filter(Boolean)), programCodes = new Set(programs.map(r => text(r, "MaCT")).filter(Boolean));
  add("quota", quotas, r => [
    ...(text(r, "MaDot") && cycleCodes.has(text(r, "MaDot")!) ? [] : [`unknown cycle FK ${text(r, "MaDot") ?? ""}`]),
    ...(text(r, "MaCT") && programCodes.has(text(r, "MaCT")!) ? [] : [`unknown program FK ${text(r, "MaCT") ?? ""}`]),
    ...(text(r, "MaPT") && methodCodes.has(text(r, "MaPT")!) ? [] : [`unknown method FK ${text(r, "MaPT") ?? ""}`]),
    ...(number(r, "ChiTieu") !== null && number(r, "ChiTieu")! < 0 ? ["quota must be non-negative"] : []),
  ]);
  const quotaKeys = quotas.map(r => [text(r, "MaDot"), text(r, "MaCT"), text(r, "MaPT")].join("|"));
  quotaKeys.forEach((key, i) => { if (quotaKeys.indexOf(key) !== i) result.find(x => x.entity === "quota" && x.rowNumber === i + 2)?.errors.push(`duplicate quota ${key}`); });
  if ((s["01_TRUONG"] ?? []).length !== 1) result.push({ entity: "school", rowNumber: 0, payload: {}, errors: [`expected exactly 1 school, got ${(s["01_TRUONG"] ?? []).length}`] });
  for (const [entity, expected, actual] of [["unit", EXPECTED.units, units.length], ["program", EXPECTED.programs, programs.length], ["method", EXPECTED.methods, methods.length], ["quota", EXPECTED.quotas, quotas.length] ] as const) {
    if (actual !== expected) result.push({ entity, rowNumber: 0, payload: {}, errors: [`expected ${expected} ${entity} rows, got ${actual}`] });
  }
  return result;
}

async function main() {
  const args = process.argv.slice(2); const workbookPath = args.find(a => !a.startsWith("--"));
  const mode = args.includes("--commit") ? "commit" : args.includes("--preview") ? "preview" : null;
  if (!workbookPath || !mode || args.includes("--commit") && args.includes("--preview")) usage();
  const workbook = await readWorkbook(resolve(workbookPath));
  const normalized = validate(workbook);
  const errors = normalized.flatMap(r => r.errors.map(e => `${r.entity} row ${r.rowNumber}: ${e}`));
  const sourceFilename = basename(workbookPath);
  const existingSchool = (await db.select({ id: schoolsTable.id }).from(schoolsTable).where(eq(schoolsTable.code, "DKC")).limit(1))[0];
  if (!existingSchool) errors.push("school code DKC not found; HUTECH is only a workbook alias");
  const importRecord = await db.insert(schoolImportsTable).values({ sourceFilename, sourceLabel: SOURCE, status: errors.length ? "failed" : mode === "preview" ? "preview" : "staged", errors }).returning({ id: schoolImportsTable.id });
  const importId = importRecord[0].id;
  await db.insert(schoolImportRowsTable).values(normalized.map(r => ({ importId, entity: r.entity, rowNumber: r.rowNumber, status: r.errors.length ? ("error" as const) : ("valid" as const), payload: r.payload, errors: r.errors })));
  if (mode === "preview" || errors.length) {
    console.log(JSON.stringify({ mode, sourceFilename, status: errors.length ? "failed" : "preview", counts: EXPECTED, errorCount: errors.length }));
    return;
  }
  await db.transaction(async tx => {
    const school = (await tx.select({ id: schoolsTable.id }).from(schoolsTable).where(eq(schoolsTable.code, "DKC")).limit(1))[0];
    if (!school) throw new Error("Existing school DKC was not found; refusing import");
    const rows = (entity: string) => normalized.filter(r => r.entity === entity).map(r => r.payload);
    const units = rows("unit");
    for (const r of units) await tx.insert(schoolUnitsTable).values({ schoolId: school.id, unitCode: text(r, "MaDonVi")!, unitName: text(r, "TenDonVi")!, unitType: text(r, "LoaiDonVi")!, status: "imported" }).onConflictDoNothing();
    const unitIds = new Map((await tx.select({ id: schoolUnitsTable.id, code: schoolUnitsTable.unitCode }).from(schoolUnitsTable).where(eq(schoolUnitsTable.schoolId, school.id))).map((r: { code: string; id: string }) => [r.code, r.id] as [string, string]));
    const programs = rows("program");
    for (const r of programs) await tx.insert(programsTable).values({ schoolId: school.id, unitId: unitIds.get(text(r, "MaDonVi_ThamKhao")!), programCode: text(r, "MaCT")!, programName: text(r, "TenNganh_ChuongTrinh")!, degreeLevel: text(r, "BacDaoTao")!, fieldCode: text(r, "MaXetTuyen"), fieldName: text(r, "LinhVuc"), status: "imported" }).onConflictDoNothing();
    const cycle = rows("cycle")[0];
    const admissionYear = number(cycle, "Nam")!;
    const insertedCycle = (await tx.insert(admissionCyclesTable).values({ schoolId: school.id, admissionYear, cycleName: text(cycle, "TenDot")!, status: "imported", source: SOURCE }).onConflictDoNothing().returning({ id: admissionCyclesTable.id }))[0];
    // Existing records, regardless of provenance, are never overwritten by this import.
    const cycleRow = insertedCycle ?? (await tx.select({ id: admissionCyclesTable.id }).from(admissionCyclesTable).where(and(eq(admissionCyclesTable.schoolId, school.id), eq(admissionCyclesTable.admissionYear, admissionYear))).limit(1))[0];
    if (!cycleRow) throw new Error(`Admission cycle ${admissionYear} could not be resolved`);
    const methodIds = new Map<string, string>();
    for (const r of rows("method")) {
      const methodCode = text(r, "MaPT")!;
      const insertedMethod = (await tx.insert(admissionMethodsTable).values({ admissionCycleId: cycleRow.id, methodCode, methodName: text(r, "TenPhuongThuc")!, description: text(r, "MoTa"), source: SOURCE }).onConflictDoNothing().returning({ id: admissionMethodsTable.id }))[0];
      const method = insertedMethod ?? (await tx.select({ id: admissionMethodsTable.id }).from(admissionMethodsTable).where(and(eq(admissionMethodsTable.admissionCycleId, cycleRow.id), eq(admissionMethodsTable.methodCode, methodCode))).limit(1))[0];
      if (!method) throw new Error(`Admission method ${methodCode} could not be resolved`);
      methodIds.set(methodCode, method.id);
    }
    const programIds = new Map((await tx.select({ id: programsTable.id, code: programsTable.programCode }).from(programsTable).where(eq(programsTable.schoolId, school.id))).map((r: { code: string; id: string }) => [r.code, r.id] as [string, string]));
    for (const r of rows("quota")) await tx.insert(admissionQuotasTable).values({ admissionCycleId: cycleRow.id, programId: programIds.get(text(r, "MaCT")!)!, methodId: methodIds.get(text(r, "MaPT")!)!, quota: number(r, "ChiTieu"), minimumScore: number(r, "DiemSan")?.toString() ?? null, thresholdType: text(r, "MaPT"), source: SOURCE }).onConflictDoNothing();
    await tx.update(schoolImportsTable).set({ status: "committed", committedAt: new Date() }).where(eq(schoolImportsTable.id, importId));
  });
  console.log(JSON.stringify({ mode, sourceFilename, status: "committed", counts: EXPECTED, errorCount: 0 }));
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Import failed"); process.exitCode = 1; });