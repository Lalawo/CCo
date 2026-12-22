import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_HOME_SEARCH_SUGGESTIONS, initialWebsiteDocument, websiteDocumentSchema, websiteDocumentIssues, isWebsiteDestination, toPublicWebsiteDocument } from "./website-document";

test("original full navigation and homepage pass validation without creating content", () => {
  const doc = initialWebsiteDocument();
  assert.ok(doc.menus.length > 50);
  assert.deepEqual(websiteDocumentIssues(websiteDocumentSchema.parse(doc), true), []);
  assert.equal(doc.pages.length, 0);
  assert.deepEqual(doc.testimonials, []);
  assert.deepEqual(doc.home.searchSuggestions, DEFAULT_HOME_SEARCH_SUGGESTIONS);
});
test("older website documents receive safe hero suggestions and an empty testimonial list", () => {
  const legacyDocument = JSON.parse(JSON.stringify(initialWebsiteDocument()));
  delete legacyDocument.home.searchSuggestions;
  delete legacyDocument.testimonials;
  const parsed = websiteDocumentSchema.parse(legacyDocument);
  assert.deepEqual(parsed.home.searchSuggestions, DEFAULT_HOME_SEARCH_SUGGESTIONS);
  assert.deepEqual(parsed.testimonials, []);
});
test("hero suggestions are bounded and cannot contain blank entries", () => {
  const doc = initialWebsiteDocument();
  doc.home.searchSuggestions = Array.from({ length: 6 }, (_, index) => `Từ khóa ${index + 1}`);
  assert.equal(websiteDocumentSchema.safeParse(doc).success, false);
  doc.home.searchSuggestions = [""];
  assert.equal(websiteDocumentSchema.safeParse(doc).success, false);
});
test("approved testimonials need a source and permission before publication", () => {
  const doc = initialWebsiteDocument();
  doc.testimonials = [{
    id: "approved-story", quote: "A verified quote", name: "A consenting participant", role: "",
    source: "", consentConfirmed: false, status: "approved",
  }];
  const issues = websiteDocumentIssues(doc, true);
  assert.ok(issues.some(issue => issue.includes("nguồn và xác nhận đồng ý")));
  doc.testimonials[0].source = "Consent record verified by Super Admin";
  doc.testimonials[0].consentConfirmed = true;
  assert.deepEqual(websiteDocumentIssues(doc, true), []);
});
test("public website output includes only approved testimonials without private provenance", () => {
  const doc = initialWebsiteDocument();
  doc.testimonials = [
    { id: "approved", quote: "Approved quote", name: "Public name", role: "Student", source: "private source", consentConfirmed: true, status: "approved" },
    { id: "draft", quote: "Private draft quote", name: "Draft name", role: "", source: "draft source", consentConfirmed: false, status: "draft" },
    { id: "hidden", quote: "Hidden quote", name: "Hidden name", role: "", source: "hidden source", consentConfirmed: true, status: "hidden" },
  ];
  const publicDocument = toPublicWebsiteDocument(doc);
  assert.deepEqual(publicDocument.testimonials, [{
    id: "approved", quote: "Approved quote", name: "Public name", role: "Student", status: "approved",
  }]);
  assert.equal(JSON.stringify(publicDocument).includes("private source"), false);
  assert.equal(JSON.stringify(publicDocument).includes("consentConfirmed"), false);
});
test("rejects unsafe links, private portal links and unknown routes", () => {
  for (const link of ["javascript:alert(1)", "//evil.test", "/super-admin", "/candidate", "/made-up", "https://user:pass@host.test", "/trang/a\\b"]) assert.equal(isWebsiteDestination(link), false, link);
  for (const link of ["/", "/viec-lam", "/trang/gioi-thieu", "https://example.com/news"]) assert.equal(isWebsiteDestination(link), true, link);
});
test("rejects duplicate ids, cycles and excessively nested menus", () => {
  const doc = initialWebsiteDocument();
  doc.menus.push({ ...doc.menus[0] });
  assert.ok(websiteDocumentIssues(doc).includes("Mã menu bị trùng."));
  doc.menus = [
    { ...doc.menus[0], id: "a", parentId: "b" },
    { ...doc.menus[0], id: "b", parentId: "a" },
  ];
  assert.ok(websiteDocumentIssues(doc).some(issue => issue.includes("nhóm cha")));
  doc.menus = Array.from({ length: 4 }, (_, i) => ({
    id: `level-${i}`, parentId: i ? `level-${i - 1}` : null, label: "Level",
    href: null, visible: true, feature: null,
  }));
  assert.ok(websiteDocumentIssues(doc).some(issue => issue.includes("3 cấp")));
});

test("large multi-page documents obey the shared 10 MB transport budget", () => {
  const doc = initialWebsiteDocument();
  doc.pages = Array.from({ length: 106 }, (_, i) => ({
    id: `page-${i}`, slug: `page-${i}`, title: "Page", summary: "", body: "a".repeat(100000), status: "draft",
  }));
  assert.equal(websiteDocumentSchema.safeParse(doc).success, false);
  doc.pages = doc.pages.slice(0, 1);
  assert.equal(websiteDocumentSchema.safeParse(doc).success, true);
});
test("linked drafts are saveable but publishing requires published pages", () => {
  const doc = initialWebsiteDocument();
  doc.pages.push({ id: "page1", slug: "gioi-thieu", title: "Giới thiệu", summary: "", body: "Nội dung thật", status: "draft" });
  doc.menus.push({ id: "new", parentId: null, label: "Giới thiệu", href: "/trang/gioi-thieu", visible: true, feature: null });
  assert.deepEqual(websiteDocumentIssues(doc), []);
  assert.ok(websiteDocumentIssues(doc, true).some(issue => issue.includes("chưa xuất bản")));
  doc.pages[0].status = "published";
  assert.deepEqual(websiteDocumentIssues(doc, true), []);
  doc.pages = [];
  assert.ok(websiteDocumentIssues(doc, true).length > 0);
  doc.menus.find(item => item.id === "new")!.visible = false;
  assert.deepEqual(websiteDocumentIssues(doc, true), []);
});
test("duplicate slugs and empty published pages fail, HTML remains plain text", () => {
  const doc = initialWebsiteDocument();
  const page = { id: "a", slug: "test", title: "Test", summary: "", body: "", status: "published" as const };
  doc.pages = [page, { ...page, id: "b" }];
  assert.ok(websiteDocumentIssues(doc, true).some(issue => issue.includes("trùng")));
  assert.ok(websiteDocumentIssues(doc, true).some(issue => issue.includes("chưa có nội dung")));
  page.body = "<script>alert(1)</script>";
  assert.equal(websiteDocumentSchema.parse({ ...doc, pages: [page] }).pages[0].body, page.body);
});test("hero slide images accept site paths, https and uploaded pictures, and nothing else", () => {
  const legacyDocument = JSON.parse(JSON.stringify(initialWebsiteDocument()));
  delete legacyDocument.home.heroImages;
  assert.deepEqual(websiteDocumentSchema.parse(legacyDocument).home.heroImages, []);

  const doc = initialWebsiteDocument();
  doc.home.heroImages = ["", "/hero/main.webp", "https://cdn.example.vn/banner.jpg", "data:image/webp;base64,UklGRg=="];
  assert.equal(websiteDocumentSchema.safeParse(doc).success, true);
  for (const bad of ["javascript:alert(1)", "http://example.vn/a.jpg", "//evil.example/a.jpg", "data:image/svg+xml;base64,PHN2Zz4=", "/a.jpg\" onerror=\"x"]) {
    doc.home.heroImages = [bad];
    assert.equal(websiteDocumentSchema.safeParse(doc).success, false, bad);
  }
  doc.home.heroImages = Array.from({ length: 6 }, () => "");
  assert.equal(websiteDocumentSchema.safeParse(doc).success, false);
});
