import type { PublicMenuItem } from "./public-navigation";
import type { WebsiteNavigationGroup } from "./website-navigation";

/**
 * Header information architecture for the public website.
 *
 * The website CMS still owns labels, links and visibility of the items it manages
 * (internships, admissions, schools, companies, career, events, explore…). This
 * module only decides *where* each item is shown in the header: it groups them into
 * six mega menus modelled on large recruitment sites, removes duplicate links and
 * hides entries that have no destination yet or whose feature is switched off.
 */

export type HeaderIcon =
  | "briefcase" | "search" | "heart" | "graduation" | "scroll" | "building" | "bus" | "calendar"
  | "megaphone" | "layout" | "school" | "book" | "map" | "compass" | "user" | "route" | "target"
  | "library" | "wallet" | "calculator" | "shield" | "brain" | "newspaper" | "sparkles" | "link";

export type HeaderLink = { id: string; label: string; href: string; desc?: string; icon?: HeaderIcon };
export type HeaderColumn = { id: string; title: string; href?: string; rich?: boolean; links: HeaderLink[] };
export type HeaderPromo = { eyebrow: string; title: string; text: string; href: string; cta: string };
export type HeaderMenu = {
  id: string;
  label: string;
  icon: HeaderIcon;
  /** Root destination when the menu has no columns. */
  href?: string;
  columns: HeaderColumn[];
  promo?: HeaderPromo;
  all?: { label: string; href: string };
};

export type HeaderSources = {
  tools: PublicMenuItem[];
  blog: PublicMenuItem[];
};

type Slot = { id: string; label?: string; href?: string; desc?: string; icon?: HeaderIcon; managed?: boolean };

const META: Record<string, Omit<Slot, "id">> = {
  "jobs-all": { label: "Tất cả việc làm", href: "/viec-lam", desc: "Tin tuyển dụng mới cập nhật mỗi ngày", icon: "briefcase" },
  "explore-search": { label: "Tìm kiếm nâng cao", desc: "Lọc theo ngành, địa điểm, mức lương", icon: "search", managed: true },
  "jobs-saved": { label: "Việc làm đã lưu", href: "/saved", desc: "Xem lại các tin bạn quan tâm", icon: "heart" },
  "internships-all": { desc: "Cơ hội thực tập tại doanh nghiệp", icon: "graduation", managed: true },
  "internships-academic": { desc: "Đề tài và vị trí cho sinh viên năm cuối", icon: "scroll", managed: true },

  "companies-directory": { desc: "Hồ sơ, văn hoá và việc làm của từng công ty", icon: "building", managed: true },
  "companies-tour": { desc: "Tham quan doanh nghiệp cùng nhà trường", icon: "bus", managed: true },
  "events-jobfair": { desc: "Ngày hội việc làm trực tiếp và trực tuyến", icon: "calendar", managed: true },
  "employer-post": { label: "Đăng tin tuyển dụng", href: "/dang-tin", desc: "Tiếp cận ứng viên và sinh viên phù hợp", icon: "megaphone" },
  "employer-portal": { label: "Không gian nhà tuyển dụng", href: "/employer", desc: "Quản lý tin đăng và hồ sơ ứng tuyển", icon: "layout" },

  "career-discover": { desc: "Hiểu điểm mạnh, sở thích và giá trị", icon: "user", managed: true },
  "career-industries": { desc: "Tìm hiểu công việc thực tế từng ngành", icon: "compass", managed: true },
  "career-majors": { desc: "Chọn ngành học phù hợp với bạn", icon: "target", managed: true },
  "career-path": { desc: "Các mốc phát triển theo từng vị trí", icon: "route", managed: true },
  "career-opportunities": { desc: "Ngành nào đang cần người, mức lương ra sao", icon: "briefcase", managed: true },
  "career-library": { desc: "Bài viết, cẩm nang và tài liệu hướng nghiệp", icon: "library", managed: true },

  "tools-salary-lookup": { desc: "Mức lương theo vị trí và kinh nghiệm", icon: "wallet" },
  "tools-gross-net": { desc: "Quy đổi lương theo biểu thuế 2026", icon: "calculator" },
  "tools-bhxh": { desc: "Ước tính số tiền BHXH được nhận", icon: "shield" },
  "tools-compass": { desc: "Vị trí, lộ trình, kỹ năng theo khối ngành", icon: "compass" },
  "tools-quiz-all": { label: "Trắc nghiệm tính cách", desc: "MBTI, Holland, DISC, IQ, EQ…", icon: "brain" },
};

/** Where leftover CMS items of a known group go, so admin additions never disappear. */
const GROUP_HOME: Record<string, string> = {
  internships: "jobs", jobs: "jobs",
  companies: "companies", events: "companies",
  admissions: "admissions", schools: "admissions", explore: "admissions",
  career: "career", development: "career",
};
/** Known CMS links that duplicate another menu and are intentionally left out of the header. */
const DROPPED = new Set([
  "internships-recruitment", "companies-industries", "companies-recruitment", "companies-internships",
  "events-tour", "schools-directory", "schools-majors", "schools-programs", "schools-opportunities", "explore-compare",
]);

const ICON_BY_GROUP: Record<string, HeaderIcon> = {
  jobs: "briefcase", companies: "building", admissions: "school", career: "compass", tools: "calculator", blog: "newspaper",
};

function flatten(items: PublicMenuItem[]): PublicMenuItem[] {
  return items.flatMap(item => [item, ...flatten(item.children ?? [])]);
}

export function buildHeaderMenus(
  configured: WebsiteNavigationGroup[],
  sources: HeaderSources,
  available: (item: PublicMenuItem) => boolean = () => true,
): HeaderMenu[] {
  const cms = new Map<string, PublicMenuItem>();
  const parentOf = new Map<string, string>();
  for (const group of configured) {
    for (const item of flatten(group.items)) {
      cms.set(item.id, item);
      parentOf.set(item.id, group.id);
    }
  }
  const groupById = new Map(configured.map(group => [group.id, group]));
  const claimed = new Set<string>(DROPPED);

  const link = (slot: Slot | string): HeaderLink | null => {
    const s: Slot = typeof slot === "string" ? { id: slot, ...META[slot] } : { ...META[slot.id], ...slot };
    claimed.add(s.id);
    const source = cms.get(s.id);
    if (s.managed && !source) return null; // hidden or removed in the CMS
    if (source && !available(source)) return null;
    if (source && parentOf.has(s.id) && !available(groupById.get(parentOf.get(s.id)!) as PublicMenuItem)) return null;
    const href = source ? source.href : s.href;
    const label = source?.label ?? s.label;
    if (!href || !label) return null; // no destination yet: keep it out of the header
    return { id: s.id, label, href, desc: s.desc, icon: s.icon };
  };
  const column = (id: string, title: string, slots: (Slot | string)[], extra: Partial<HeaderColumn> = {}): HeaderColumn =>
    ({ id, title, ...extra, links: slots.map(link).filter((value): value is HeaderLink => !!value) });
  const managed = (...ids: string[]) => ids.map(id => ({ id, managed: true }));

  const tools = flatten(sources.tools);
  const toolLink = (id: string): Slot => {
    const item = tools.find(tool => tool.id === id);
    return { id, label: item?.label, href: item?.href, ...(META[id]?.label ? { label: META[id].label } : {}) };
  };
  const quizzes = tools.filter(tool => tool.id.startsWith("tools-quiz-") && tool.id !== "tools-quiz-all" && tool.href);

  const menus: HeaderMenu[] = [
    {
      id: "jobs", label: groupById.get("jobs")?.label ?? "Việc làm", icon: "briefcase",
      columns: [
        column("jobs-find", "Tìm việc làm", ["jobs-all", "explore-search", "jobs-saved"], { rich: true }),
        column("jobs-internships", groupById.get("internships")?.label ?? "Thực tập", managed("internships-all", "internships-academic"), { rich: true }),
      ],
      promo: { eyebrow: "Tra cứu lương", title: "Bạn đáng được trả bao nhiêu?", text: "So sánh mức lương theo vị trí, kinh nghiệm và khu vực trước khi ứng tuyển.", href: "/luong", cta: "Tra cứu ngay" },
      all: { label: "Xem tất cả việc làm", href: "/viec-lam" },
    },
    {
      id: "companies", label: groupById.get("companies")?.label ?? "Doanh nghiệp", icon: "building",
      columns: [
        column("companies-explore", "Khám phá doanh nghiệp", managed("companies-directory", "companies-tour", "events-jobfair"), { rich: true }),
        column("companies-employers", "Dành cho nhà tuyển dụng", ["employer-post", "employer-portal"], { rich: true }),
      ],
      promo: { eyebrow: "Nhà tuyển dụng", title: "Tuyển đúng người, nhanh hơn", text: "Tiếp cận sinh viên và ứng viên từ các trường đối tác của CareerConnect.", href: "/dang-tin", cta: "Đăng tin ngay" },
      all: { label: "Xem danh sách doanh nghiệp", href: "/doanh-nghiep" },
    },
    {
      id: "admissions", label: groupById.get("admissions")?.label ?? "Tuyển sinh", icon: "school",
      columns: [
        column("admissions-schools", "Trường & ngành", managed("admissions-schools", "admissions-majors", "admissions-programs", "explore-map")),
        column("admissions-info", "Thông tin tuyển sinh", managed("admissions-methods", "admissions-combinations", "admissions-targets", "admissions-calendar", "admissions-news")),
        column("admissions-scores", "Điểm & học bổng", managed("admissions-floor", "admissions-benchmark", "admissions-conversion", "admissions-scholarships")),
        column("admissions-compare", "So sánh", managed("compare-schools", "compare-majors", "compare-programs", "compare-benchmarks")),
      ],
      all: { label: "Cổng thông tin tuyển sinh", href: "/tuyen-sinh" },
    },
    {
      id: "career", label: "Hướng nghiệp", icon: "compass",
      columns: [
        column("career-self", "Hiểu mình, chọn ngành", managed("career-discover", "career-majors", "career-industries"), { rich: true }),
        column("career-path", "Lộ trình & cơ hội", managed("career-path", "career-opportunities", "career-library"), { rich: true }),
      ],
      promo: { eyebrow: "Miễn phí", title: "Bạn hợp với nghề nào?", text: "Làm trắc nghiệm MBTI, Holland, DISC… và nhận gợi ý ngành nghề ngay.", href: "/cong-cu/trac-nghiem-tinh-cach", cta: "Làm trắc nghiệm" },
    },
    {
      id: "tools", label: "Công cụ", icon: "calculator",
      columns: [
        column("tools-money", "Lương & bảo hiểm", ["tools-salary-lookup", "tools-gross-net", "tools-bhxh"].map(toolLink), { rich: true }),
        column("tools-career", "Hướng nghiệp", ["tools-compass", "tools-quiz-all"].map(toolLink), { rich: true }),
        column("tools-quizzes", "Bài trắc nghiệm", quizzes.map(quiz => ({ id: quiz.id, label: quiz.label, href: quiz.href }))),
      ],
      all: { label: "Xem tất cả công cụ", href: "/cong-cu" },
    },
    {
      id: "blog", label: "Blog", icon: "newspaper",
      columns: sources.blog.filter(item => item.children?.length).map(category => {
        const [first, ...rest] = category.children!;
        return column(category.id, category.label, rest.map(child => ({ id: child.id, label: child.label, href: child.href })), { href: first.href });
      }),
      all: { label: "Trang chủ Blog", href: sources.blog.find(item => !item.children)?.href ?? "/blog" },
    },
  ];

  // Admin-added links inside a known group: show them in the menu that owns that group.
  for (const group of configured) {
    const home = GROUP_HOME[group.id];
    if (!home) continue;
    const target = menus.find(menu => menu.id === home)!;
    const leftovers = flatten(group.items).filter(item => !claimed.has(item.id) && item.href && available(item) && !item.children);
    if (!leftovers.length) continue;
    target.columns.push({ id: `${group.id}-more`, title: group.label, links: leftovers.map(item => ({ id: item.id, label: item.label, href: item.href! })) });
  }
  // Admin-added top-level groups keep their own entry in the header.
  for (const group of configured) {
    if (group.id === "home" || GROUP_HOME[group.id] || !available(group as PublicMenuItem)) continue;
    const links = flatten(group.items).filter(item => item.href && available(item)).map(item => ({ id: item.id, label: item.label, href: item.href! }));
    if (!links.length && !group.href) continue;
    menus.push({ id: group.id, label: group.label, icon: ICON_BY_GROUP[group.id] ?? "link", href: group.href, columns: links.length ? [{ id: `${group.id}-links`, title: group.label, links }] : [] });
  }

  return menus.map(menu => dedupe(menu)).filter(menu => menu.href || menu.columns.length);
}

function dedupe(menu: HeaderMenu): HeaderMenu {
  const seen = new Set<string>();
  const columns = menu.columns
    .map(col => ({ ...col, links: col.links.filter(item => (seen.has(item.href) ? false : (seen.add(item.href), true))) }))
    .filter(col => col.links.length || col.href);
  return { ...menu, columns };
}

export function isHeaderMenuActive(menu: HeaderMenu, active: (href: string) => boolean): boolean {
  if (menu.href && active(menu.href)) return true;
  return menu.columns.some(col => (col.href && active(col.href)) || col.links.some(item => item.href !== "/" && active(item.href)));
}
