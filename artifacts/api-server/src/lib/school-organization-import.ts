export type OrganizationRecordKind = "campus" | "unit";

export type OrganizationCodeCandidate = {
  kind: OrganizationRecordKind;
  rowNumber: number;
  code: unknown;
};

export type OrganizationCodeDuplicates = {
  kind: OrganizationRecordKind;
  rowNumber: number;
  error: string;
};

function normalizeCode(value: string): string {
  return value.normalize("NFC").trim().toLocaleLowerCase("vi-VN");
}

export function findOrganizationCodeDuplicates(
  rows: OrganizationCodeCandidate[],
  existingCodes: { campuses: string[]; units: string[] },
): OrganizationCodeDuplicates[] {
  const seen: Record<OrganizationRecordKind, Set<string>> = {
    campus: new Set(existingCodes.campuses.map(normalizeCode).filter(Boolean)),
    unit: new Set(existingCodes.units.map(normalizeCode).filter(Boolean)),
  };
  const duplicates: OrganizationCodeDuplicates[] = [];

  for (const row of rows) {
    if (typeof row.code !== "string" || !row.code.trim()) continue;
    const code = normalizeCode(row.code);
    if (seen[row.kind].has(code)) {
      duplicates.push({
        kind: row.kind,
        rowNumber: row.rowNumber,
        error: row.kind === "campus"
          ? "Mã cơ sở đã tồn tại trong trường hoặc bị trùng ở dòng khác."
          : "Mã đơn vị đã tồn tại trong trường hoặc bị trùng ở dòng khác.",
      });
      continue;
    }
    seen[row.kind].add(code);
  }

  return duplicates;
}
