import { isSchoolAdminPortalPath } from "../components/layout/school-admin-navigation.ts";

export const SCHOOL_PREVIEW_LIST_ENDPOINT = "/api/schools";
export const SCHOOL_PREVIEW_PAGE_SIZE = 24;
export const SCHOOL_PREVIEW_FORMAT_ERROR = "Dữ liệu danh sách trường không đúng định dạng.";

export type SchoolPreviewRow = {
  id: number;
  name: string;
  province: string | null;
};

export type SchoolPreviewPage = {
  rows: SchoolPreviewRow[];
  page: number;
  pageCount: number;
  total: number;
  start: number;
};

export async function fetchSchoolPreviewRows(request: typeof fetch = fetch): Promise<SchoolPreviewRow[]> {
  const response = await request(SCHOOL_PREVIEW_LIST_ENDPOINT, { cache: "no-store" });
  if (!response.ok) throw new Error("Không tải được danh sách trường.");
  return normalizeSchoolPreviewRows(await response.json() as unknown);
}

export function normalizeSchoolPreviewRows(payload: unknown): SchoolPreviewRow[] {
  if (!Array.isArray(payload)) throw new Error(SCHOOL_PREVIEW_FORMAT_ERROR);
  return payload.flatMap((row): SchoolPreviewRow[] => {
    if (!row || typeof row !== "object") return [];
    const value = row as Record<string, unknown>;
    if (!Number.isSafeInteger(value.id) || (value.id as number) <= 0 || typeof value.name !== "string" || !value.name.trim()) {
      return [];
    }
    return [{
      id: value.id as number,
      name: value.name,
      province: typeof value.province === "string" ? value.province : null,
    }];
  });
}

export function filterSchoolPreviewRows(rows: SchoolPreviewRow[], search: string): SchoolPreviewRow[] {
  const query = search.trim().toLocaleLowerCase("vi");
  if (!query) return rows;
  return rows.filter(school =>
    `${school.name} ${school.province ?? ""}`.toLocaleLowerCase("vi").includes(query),
  );
}

export function getSchoolPreviewPage(
  rows: SchoolPreviewRow[],
  requestedPage: number,
  pageSize = SCHOOL_PREVIEW_PAGE_SIZE,
): SchoolPreviewPage {
  const safePageSize = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : SCHOOL_PREVIEW_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(rows.length / safePageSize));
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(Math.max(requestedPage, 1), pageCount)
    : 1;
  const start = (page - 1) * safePageSize;

  return {
    rows: rows.slice(start, start + safePageSize),
    page,
    pageCount,
    total: rows.length,
    start,
  };
}

export function schoolPreviewHref(schoolId: number): string {
  return `/school-admin?previewSchoolId=${schoolId}`;
}

export function schoolPreviewDetailEndpoint(schoolId: number): string {
  return `/api/schools/${schoolId}`;
}

export function schoolPortalPreviewId(
  isDevelopment: boolean,
  pathname: string,
  search: string,
): number | null {
  if (!isDevelopment || !isSchoolAdminPortalPath(pathname)) return null;
  const rawId = new URLSearchParams(search).get("previewSchoolId");
  if (!rawId || !/^[1-9]\d*$/.test(rawId)) return null;
  const schoolId = Number(rawId);
  return Number.isSafeInteger(schoolId) ? schoolId : null;
}
