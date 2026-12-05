export const SCHOOL_EVIDENCE_MAX_FILE_SIZE = 20 * 1024 * 1024;
export const SCHOOL_EVIDENCE_CONTENT_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;

export type SchoolEvidenceContentType = typeof SCHOOL_EVIDENCE_CONTENT_TYPES[number];

export function isSchoolEvidenceStagingPath(objectPath: string, schoolId: number): boolean {
  const id = String(schoolId);
  return new RegExp(`^/objects/school-evidence-staging/${id}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`, "i")
    .test(objectPath);
}

export function isValidSchoolEvidenceSize(actualSize: number, declaredSize: number): boolean {
  return Number.isSafeInteger(actualSize) &&
    actualSize >= 1 &&
    actualSize <= SCHOOL_EVIDENCE_MAX_FILE_SIZE &&
    actualSize === declaredSize;
}

export function sanitizeSchoolEvidenceFileName(value: string): string {
  return value.normalize("NFC")
    .replace(/[\/\\\u0000-\u001f\u007f]/g, "_")
    .trim()
    .slice(0, 200);
}

export function hasValidSchoolEvidenceSignature(contentType: string, bytes: Buffer): boolean {
  if (contentType === "application/pdf") return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  if (contentType === "image/png") {
    return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (contentType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return false;
}

export function schoolEvidenceContentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
