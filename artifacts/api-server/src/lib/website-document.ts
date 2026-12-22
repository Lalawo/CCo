import { z } from "zod/v4";

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const identifier = z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
export const DEFAULT_HOME_SEARCH_SUGGESTIONS = [
  "Thực tập",
  "Việc làm",
  "Kỹ sư phần mềm",
  "Marketing",
  "Phân tích dữ liệu",
];
/** Empty (use the built-in artwork), an https URL, a site path, or an uploaded JPG/PNG/WebP as a data URL. */
export function isHeroImageSource(value: string): boolean {
  if (value === "") return true;
  if (/^\/(?!\/)[^\s"'<>]*$/.test(value)) return true;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return true;
  try {
    return new URL(value).protocol === "https:" && !/[\s"'<>]/.test(value);
  } catch {
    return false;
  }
}
const websiteTestimonialSchema = z.object({
  id: identifier,
  quote: z.string().max(1200),
  name: z.string().max(120),
  role: z.string().max(160),
  source: z.string().max(500).default(""),
  consentConfirmed: z.boolean().default(false),
  status: z.enum(["draft", "approved", "hidden"]),
}).strict();
export const websiteDocumentSchema = z.object({
  menus: z.array(z.object({
    id: identifier, parentId: identifier.nullable(),
    label: z.string().trim().min(1).max(80),
    href: z.string().max(2048).nullable(), visible: z.boolean(),
    feature: z.enum(["companyTourVisible", "careerFairVisible", "developmentVisible"]).nullable(),
  }).strict()).max(200),
  pages: z.array(z.object({
    id: identifier, slug: z.string().min(1).max(100).regex(slug),
    title: z.string().trim().min(1).max(160), summary: z.string().max(500),
    body: z.string().max(100000), status: z.enum(["draft", "published", "archived"]),
  }).strict()).max(200),
  home: z.object({
    title: z.string().trim().min(1).max(200), accent: z.string().max(200),
    subtitle: z.string().max(1000), ctaText: z.string().trim().min(1).max(80),
    ctaHref: z.string().min(1).max(2048),
    searchSuggestions: z.array(z.string().trim().min(1).max(40)).max(5)
      .default(() => [...DEFAULT_HOME_SEARCH_SUGGESTIONS]),
    heroImages: z.array(z.string().max(1_500_000).refine(isHeroImageSource, {
      message: "Ảnh slide phải là đường dẫn https, đường dẫn trong site hoặc ảnh JPG, PNG, WebP tải lên.",
    })).max(5).default([]),
  }).strict(),
  footer: z.object({ intro: z.string().max(1000), copyright: z.string().max(200) }).strict(),
  testimonials: z.array(websiteTestimonialSchema).max(50).default([]),
}).strict().refine(document => Buffer.byteLength(JSON.stringify(document), "utf8") <= 10 * 1024 * 1024, {
  message: "Phiên bản website vượt quá 10 MB. Giảm bớt nội dung trước khi lưu.",
});
export type WebsiteDocument = z.infer<typeof websiteDocumentSchema>;
export type WebsiteTestimonial = WebsiteDocument["testimonials"][number];
export type PublicWebsiteTestimonial = Omit<WebsiteTestimonial, "source" | "consentConfirmed">;
export type PublicWebsiteDocument = Omit<WebsiteDocument, "testimonials"> & {
  testimonials: PublicWebsiteTestimonial[];
};
export const websiteSaveSchema = z.object({ revision: z.number().int().nonnegative(), document: websiteDocumentSchema }).strict();
export const websitePublishSchema = z.object({ revision: z.number().int().nonnegative() }).strict();

export function toPublicWebsiteDocument(document: WebsiteDocument): PublicWebsiteDocument {
  const parsed = websiteDocumentSchema.parse(document);
  return {
    ...parsed,
    pages: parsed.pages.filter(page => page.status === "published"),
    testimonials: parsed.testimonials
      .filter(testimonial => testimonial.status === "approved")
      .map(({ source, consentConfirmed, ...testimonial }) => {
        void source;
        void consentConfirmed;
        return testimonial;
      }),
  };
}

// Preserve the original public navigation, including clearly unfinished entries.
const groups: [string, string, [string, string, string | null, string?][]][] = [
  ["internships", "Thực tập", [
    ["internships-all", "Tất cả thực tập", "/thuc-tap"],
    ["internships-academic", "Thực tập đề án tốt nghiệp", "/thuc-tap/tot-nghiep"],
    ["internships-recruitment", "Thực tập việc làm", "/thuc-tap"],
  ]],
  ["admissions", "Tuyển sinh", [
    ["admissions-schools", "Tìm trường", "/truong-hoc"], ["admissions-majors", "Tìm ngành", "/nganh-hoc"],
    ["admissions-programs", "Chương trình", "/chuong-trinh"], ["admissions-methods", "Phương thức tuyển sinh", "/tuyen-sinh/phuong-thuc"],
    ["admissions-combinations", "Tổ hợp", "/tuyen-sinh/to-hop"], ["admissions-targets", "Chỉ tiêu", "/tuyen-sinh/chi-tieu"],
    ["admissions-floor", "Điểm sàn", "/diem-san"], ["admissions-benchmark", "Điểm chuẩn", "/diem-chuan"],
    ["admissions-calendar", "Lịch tuyển sinh", "/tuyen-sinh/lich"], ["admissions-scholarships", "Học bổng", "/hoc-bong"],
    ["admissions-conversion", "Quy đổi điểm", "/quy-doi-diem"], ["admissions-news", "Tin tuyển sinh", "/tin-tuyen-sinh"],
  ]],
  ["schools", "Trường", [
    ["schools-directory", "Danh sách trường", "/truong-hoc"], ["schools-faculties", "Khoa / Viện", null],
    ["schools-majors", "Ngành đào tạo", "/nganh-hoc"], ["schools-programs", "Chương trình", "/chuong-trinh"],
    ["schools-partners", "Doanh nghiệp đối tác", null], ["schools-opportunities", "Cơ hội nghề nghiệp", "/viec-lam"],
  ]],
  ["companies", "Doanh nghiệp", [
    ["companies-directory", "Danh sách doanh nghiệp", "/doanh-nghiep"], ["companies-industries", "Ngành nghề", "/doanh-nghiep"],
    ["companies-recruitment", "Tuyển dụng", "/viec-lam"], ["companies-internships", "Thực tập", "/thuc-tap"],
    ["companies-tour", "Company Tour", "/tham-quan", "companyTourVisible"], ["companies-schools", "Đối tác trường", null],
  ]],
  ["career", "Định hướng nghề nghiệp", [
    ["career-discover", "Khám phá bản thân", "/dinh-huong/ban-than"], ["career-industries", "Khám phá ngành nghề", "/dinh-huong/nganh-nghe"],
    ["career-majors", "Chọn ngành học", "/dinh-huong/chon-nganh"], ["career-path", "Lộ trình nghề nghiệp", "/dinh-huong/lo-trinh"],
    ["career-opportunities", "Cơ hội nghề nghiệp", "/dinh-huong/co-hoi"], ["career-library", "Thư viện hướng nghiệp", "/dinh-huong/thu-vien"],
  ]],
  ["events", "Sự kiện", [
    ["events-jobfair", "Job Fair", "/career-fair", "careerFairVisible"], ["events-career", "Career", null],
    ["events-admission", "Tuyển sinh", null], ["events-internship", "Internship", null],
    ["events-tour", "Company Tour", "/tham-quan", "companyTourVisible"], ["events-workshop", "Workshop", null],
  ]],
  ["explore", "Khám phá", [
    ["explore-search", "Tìm kiếm", "/search"], ["explore-compare", "So sánh", null], ["explore-map", "Bản đồ", "/ban-do"],
  ]],
];

export function initialWebsiteDocument(): WebsiteDocument {
  const menus: WebsiteDocument["menus"] = [
    { id: "home", parentId: null, label: "Trang chủ", href: "/", visible: true, feature: null },
    { id: "jobs", parentId: null, label: "Việc làm", href: "/viec-lam", visible: true, feature: null },
  ];
  for (const [id, label, items] of groups) {
    menus.push({ id, label, parentId: null, href: null, visible: true, feature: null });
    for (const [itemId, itemLabel, href, feature] of items) {
      menus.push({ id: itemId, label: itemLabel, parentId: id, href, visible: true, feature: (feature ?? null) as WebsiteDocument["menus"][number]["feature"] });
    }
  }
  for (const [id, label, href] of [
    ["compare-schools", "So sánh trường", "/so-sanh/truong-hoc"], ["compare-majors", "So sánh ngành", "/so-sanh/nganh"],
    ["compare-programs", "So sánh chương trình", "/so-sanh/chuong-trinh"], ["compare-benchmarks", "So sánh điểm chuẩn", "/so-sanh/diem-chuan"],
  ]) menus.push({ id, label, href, parentId: "explore-compare", visible: true, feature: null });
  return {
    menus, pages: [],
    home: {
      title: "Kết nối nhân tài.", accent: "Kiến tạo tương lai.",
      subtitle: "Nền tảng kết nối Sinh viên ↔ Doanh nghiệp ↔ Trường học.\nKhám phá cơ hội học tập, Company Tour và tuyển dụng.",
      ctaText: "Khám phá tuyển sinh", ctaHref: "/tuyen-sinh",
      searchSuggestions: [...DEFAULT_HOME_SEARCH_SUGGESTIONS],
      heroImages: [],
    },
    footer: { intro: "Kết nối thông tin học tập và cơ hội nghề nghiệp cho người học, ứng viên, trường học và doanh nghiệp.", copyright: "© 2026 CareerConnect.vn" },
    testimonials: [],
  };
}

const publicRoutes = new Set([
  ...initialWebsiteDocument().menus.map(item => item.href).filter(Boolean),
  "/tuyen-sinh", "/login", "/register",
]);
export function isWebsiteDestination(href: string): boolean {
  if (/[\s\\\u0000-\u001f]/.test(href)) return false;
  if (href.startsWith("https://")) {
    try { const url = new URL(href); return !url.username && !url.password && !!url.hostname; } catch { return false; }
  }
  return publicRoutes.has(href) || /^\/trang\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(href);
}

export function websiteDocumentIssues(doc: WebsiteDocument, publishing = false): string[] {
  const issues: string[] = [];
  const nodes = new Map(doc.menus.map(item => [item.id, item]));
  if (nodes.size !== doc.menus.length) issues.push("Mã menu bị trùng.");
  if (new Set(doc.pages.map(page => page.id)).size !== doc.pages.length) issues.push("Mã trang bị trùng.");
  if (new Set(doc.pages.map(page => page.slug)).size !== doc.pages.length) issues.push("Đường dẫn trang bị trùng.");
  for (const item of doc.menus) {
    const ancestors = new Set([item.id]);
    let parent = item.parentId;
    let shown = item.visible;
    while (parent !== null) {
      const node = nodes.get(parent);
      if (!node || ancestors.has(parent)) { issues.push(`Menu "${item.label}" có nhóm cha không hợp lệ.`); break; }
      ancestors.add(parent); shown = shown && node.visible; parent = node.parentId;
    }
    if (ancestors.size > 3) issues.push(`Menu "${item.label}" vượt quá 3 cấp.`);
    if (item.href && !isWebsiteDestination(item.href)) issues.push(`Đường dẫn menu "${item.label}" không hợp lệ. Chọn trang có sẵn, /trang/ten-trang hoặc HTTPS.`);
    if (publishing && shown && item.href?.startsWith("/trang/")) {
      const page = doc.pages.find(page => `/trang/${page.slug}` === item.href);
      if (!page || page.status !== "published") issues.push(`Menu "${item.label}" liên kết tới trang chưa xuất bản hoặc đã xóa.`);
    }
  }
  if (!isWebsiteDestination(doc.home.ctaHref)) issues.push("Đường dẫn nút trang chủ không hợp lệ.");
  if (publishing && doc.home.ctaHref.startsWith("/trang/") &&
    !doc.pages.some(page => `/trang/${page.slug}` === doc.home.ctaHref && page.status === "published")) issues.push("Nút trang chủ liên kết tới trang chưa xuất bản.");
  for (const testimonial of doc.testimonials) {
    if (publishing && testimonial.status === "approved") {
      if (!testimonial.quote.trim() || !testimonial.name.trim()) issues.push("Lời chứng thực đã duyệt cần có nội dung và tên hiển thị.");
      if (!testimonial.source.trim() || !testimonial.consentConfirmed) issues.push("Lời chứng thực cần có nguồn và xác nhận đồng ý trước khi xuất bản.");
    }
  }
  for (const page of doc.pages) {
    if (publishing && page.status === "published" && !page.body.trim()) issues.push(`Trang "${page.title}" chưa có nội dung.`);
  }
  return [...new Set(issues)];
}