import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  filterSchoolPreviewRows,
  fetchSchoolPreviewRows,
  getSchoolPreviewPage,
  normalizeSchoolPreviewRows,
  SCHOOL_PREVIEW_PAGE_SIZE,
  SCHOOL_PREVIEW_FORMAT_ERROR,
  SCHOOL_PREVIEW_LIST_ENDPOINT,
  schoolPortalPreviewId,
  schoolPreviewDetailEndpoint,
  schoolPreviewHref,
} from "./school-portal-preview.ts";

test("portal selector keeps only valid school rows and links to the selected school", () => {
  assert.equal(SCHOOL_PREVIEW_LIST_ENDPOINT, "/api/schools");
  assert.deepEqual(normalizeSchoolPreviewRows([
    { id: 12, name: "Đại học Mẫu", province: "Hà Nội", profileVerificationStatus: "verified" },
    { id: "13", name: "ID không hợp lệ" },
    { id: 14, name: "   " },
    null,
  ]), [{ id: 12, name: "Đại học Mẫu", province: "Hà Nội" }]);
  assert.equal(schoolPreviewHref(12), "/school-admin?previewSchoolId=12");
  assert.equal(schoolPreviewDetailEndpoint(12), "/api/schools/12");
});

test("an empty array is a valid empty school list", () => {
  assert.deepEqual(normalizeSchoolPreviewRows([]), []);
});

test("a non-array school response is rejected as malformed data", () => {
  assert.throws(
    () => normalizeSchoolPreviewRows({ schools: [] }),
    new RegExp(SCHOOL_PREVIEW_FORMAT_ERROR),
  );
});

test("school list loader requests the same public endpoint and normalizes its response", async () => {
  const requested: Array<{ url: string; cache?: RequestCache }> = [];
  const rows = await fetchSchoolPreviewRows(async (input, init) => {
    requested.push({ url: String(input), cache: init?.cache });
    return {
      ok: true,
      json: async () => [{ id: 21, name: "Trường thử", province: "Hà Nội" }],
    } as Response;
  });

  assert.deepEqual(requested, [{ url: SCHOOL_PREVIEW_LIST_ENDPOINT, cache: "no-store" }]);
  assert.deepEqual(rows, [{ id: 21, name: "Trường thử", province: "Hà Nội" }]);
});

test("school list loader fetches fresh rows each time it is requested", async () => {
  let payload = [{ id: 21, name: "Trường hiện có", province: "Hà Nội" }];
  let requestCount = 0;
  const request: typeof fetch = async (_input, init) => {
    requestCount += 1;
    assert.equal(init?.cache, "no-store");
    return { ok: true, json: async () => payload } as Response;
  };

  const firstRows = await fetchSchoolPreviewRows(request);
  payload = [...payload, { id: 22, name: "Trường mới", province: "Đà Nẵng" }];
  const refreshedRows = await fetchSchoolPreviewRows(request);

  assert.equal(requestCount, 2);
  assert.equal(firstRows.length, 1);
  assert.equal(refreshedRows.length, 2);
  assert.equal(refreshedRows[1].name, "Trường mới");
});

test("school list loader reports an HTTP error so the selector can offer retry", async () => {
  await assert.rejects(
    fetchSchoolPreviewRows(async () => ({ ok: false, json: async () => [] }) as Response),
    /Không tải được danh sách trường/,
  );
});

test("school list loader reports malformed JSON structure so the selector can offer retry", async () => {
  await assert.rejects(
    fetchSchoolPreviewRows(async () => ({ ok: true, json: async () => ({ schools: [] }) }) as Response),
    new RegExp(SCHOOL_PREVIEW_FORMAT_ERROR),
  );
});

test("school search matches school names and provinces", () => {
  const rows = normalizeSchoolPreviewRows([
    { id: 1, name: "Đại học Mẫu", province: "Hà Nội" },
    { id: 2, name: "Cao đẳng Thực hành", province: "Đà Nẵng" },
  ]);

  assert.deepEqual(filterSchoolPreviewRows(rows, "đại học"), [rows[0]]);
  assert.deepEqual(filterSchoolPreviewRows(rows, "đà nẵng"), [rows[1]]);
  assert.deepEqual(filterSchoolPreviewRows(rows, "  "), rows);
  assert.deepEqual(filterSchoolPreviewRows(rows, "không có"), []);
});

test("school preview pages show bounded batches and clamp page numbers", () => {
  const rows = normalizeSchoolPreviewRows(Array.from({ length: 30 }, (_, index) => ({
    id: index + 1,
    name: `Trường ${index + 1}`,
    province: null,
  })));

  assert.equal(SCHOOL_PREVIEW_PAGE_SIZE, 24);
  assert.deepEqual(getSchoolPreviewPage(rows, 1), {
    rows: rows.slice(0, 24),
    page: 1,
    pageCount: 2,
    total: 30,
    start: 0,
  });
  assert.deepEqual(getSchoolPreviewPage(rows, 2), {
    rows: rows.slice(24),
    page: 2,
    pageCount: 2,
    total: 30,
    start: 24,
  });
  assert.equal(getSchoolPreviewPage(rows, 99).page, 2);
  assert.equal(getSchoolPreviewPage(rows, -1).page, 1);
});

test("school UI preview is limited to development portal routes and valid school IDs", () => {
  assert.equal(schoolPortalPreviewId(true, "/school-admin", "?previewSchoolId=12"), 12);
  assert.equal(schoolPortalPreviewId(true, "/school-admin/settings", "?previewSchoolId=12"), 12);
  assert.equal(schoolPortalPreviewId(false, "/school-admin", "?previewSchoolId=12"), null);
  assert.equal(schoolPortalPreviewId(true, "/student", "?previewSchoolId=12"), null);
  assert.equal(schoolPortalPreviewId(true, "/school-admin", ""), null);
  assert.equal(schoolPortalPreviewId(true, "/school-admin", "?previewSchoolId=0"), null);
  assert.equal(schoolPortalPreviewId(true, "/school-admin", "?previewSchoolId=12.5"), null);
  assert.equal(schoolPortalPreviewId(true, "/school-admin", "?previewSchoolId=9007199254740992"), null);
});

test("selector renders schools through its public list and selected-school link", () => {
  const source = readFileSync(new URL("../pages/PortalPreview.tsx", import.meta.url), "utf8");
  assert.match(source, /fetchSchoolPreviewRows\(\)/);
  assert.match(source, /schoolsRequestInFlight\.current\) return/);
  assert.match(source, /data-testid="button-school-preview-refresh"/);
  assert.match(source, /schoolsLoaded && !schoolsError/);
  assert.match(source, /Đang làm mới/);
  assert.match(source, /data-testid="button-school-preview-retry"/);
  assert.match(source, /schoolsError \? \(/);
  assert.match(source, /role="alert"/);
  assert.match(source, /Đang thử lại/);
  assert.match(source, /schoolPreviewHref\(school\.id\)/);
  assert.match(source, /data-testid=\{`link-school-preview-\$\{school\.id\}`\}/);
  assert.match(source, /\{school\.name\}/);
});

test("school preview component does not request or mutate real school records", () => {
  const source = readFileSync(new URL("../pages/school-admin/SchoolPortalPreview.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /\bfetch\s*\(|axios|useQuery|useMutation|apiRequest/);
  assert.doesNotMatch(source, /education\/schools\/|school\/data-connections/);
  assert.match(source, /giao diện demo development/);
  assert.match(source, /đăng nhập và xác minh quyền truy cập/);
});
