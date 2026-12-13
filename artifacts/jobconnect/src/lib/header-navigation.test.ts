import assert from "node:assert/strict";
import test from "node:test";
import { buildHeaderMenus } from "./header-navigation.ts";
import { PUBLIC_MENU_GROUPS, type PublicMenuItem } from "./public-navigation.ts";

const configured = [
  { id: "home", label: "Trang chủ", href: "/", items: [] },
  { id: "jobs", label: "Việc làm", href: "/viec-lam", items: [] },
  ...PUBLIC_MENU_GROUPS,
];
const tools: PublicMenuItem[] = [
  { id: "tools-salary-lookup", label: "Tra cứu lương", href: "/luong" },
  { id: "tools-gross-net", label: "Tính lương Gross – Net", href: "/cong-cu/tinh-luong-gross-net" },
  { id: "tools-personality", label: "Trắc nghiệm tính cách", children: [
    { id: "tools-quiz-all", label: "Tất cả bài trắc nghiệm", href: "/cong-cu/trac-nghiem-tinh-cach" },
    { id: "tools-quiz-mbti", label: "MBTI", href: "/cong-cu/trac-nghiem/mbti" },
  ] },
];
const blog: PublicMenuItem[] = [
  { id: "blog-home", label: "Trang chủ Blog", href: "/blog" },
  { id: "blog-cv", label: "Cẩm nang tìm việc", children: [
    { id: "blog-cv-all", label: "Tất cả bài viết", href: "/blog/chuyen-muc/cv" },
    { id: "blog-cv-a", label: "Tạo CV", href: "/blog/chuyen-muc/cv/a" },
  ] },
];
const allLinks = (menus: ReturnType<typeof buildHeaderMenus>) => menus.flatMap(menu => menu.columns.flatMap(col => col.links));

test("groups the header into six focused menus", () => {
  const menus = buildHeaderMenus(configured, { tools, blog });
  assert.deepEqual(menus.map(menu => menu.label), ["Việc làm", "Doanh nghiệp", "Tuyển sinh", "Hướng nghiệp", "Công cụ", "Blog"]);
});

test("hides unfinished entries and feature-gated entries that are switched off", () => {
  const links = allLinks(buildHeaderMenus(configured, { tools, blog }, item => !item.feature));
  assert.ok(links.every(link => link.href));
  assert.ok(!links.some(link => link.id === "schools-faculties" || link.id === "events-workshop"));
  assert.ok(!links.some(link => link.id === "companies-tour" || link.id === "events-jobfair"));
  const withFeatures = allLinks(buildHeaderMenus(configured, { tools, blog }));
  assert.ok(withFeatures.some(link => link.id === "companies-tour"));
});

test("never repeats a destination inside one menu", () => {
  for (const menu of buildHeaderMenus(configured, { tools, blog })) {
    const hrefs = menu.columns.flatMap(col => col.links.map(link => link.href));
    assert.equal(new Set(hrefs).size, hrefs.length, menu.id);
  }
});

test("respects CMS labels, hidden items and admin-added entries", () => {
  const custom = configured.map(group => group.id === "admissions"
    ? { ...group, items: [...group.items.filter(item => item.id !== "admissions-news").map(item => item.id === "admissions-floor" ? { ...item, label: "Điểm sàn 2026" } : item), { id: "admissions-extra", label: "Ngày hội tư vấn", href: "/trang/ngay-hoi" }] }
    : group);
  custom.push({ id: "partners", label: "Đối tác", href: "/trang/doi-tac", items: [] });
  const menus = buildHeaderMenus(custom, { tools, blog });
  const links = allLinks(menus);
  assert.ok(!links.some(link => link.id === "admissions-news"));
  assert.equal(links.find(link => link.id === "admissions-floor")?.label, "Điểm sàn 2026");
  assert.ok(menus.find(menu => menu.id === "admissions")!.columns.some(col => col.links.some(link => link.id === "admissions-extra")));
  assert.equal(menus.at(-1)?.href, "/trang/doi-tac");
});
