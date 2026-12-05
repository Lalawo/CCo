import { CAREER_SECTIONS, careerLibraryArticles, type CareerSection } from "@/data/career-library";

export type EditorialStatus = "draft" | "review" | "approved" | "revision" | "rejected" | "published";
export type CareerEdition = {
  id: string;
  originalId: string | null;
  title: string;
  summary: string;
  body: string;
  section: CareerSection;
  audience: string;
  tags: string[];
  status: EditorialStatus;
  editor: string;
  scheduledFor: string;
  lastChecked: string;
  updatedAt: string;
  history: { id: string; at: string; action: string; note: string }[];
};
export type CareerWorkspaceState = { version: 1; articles: CareerEdition[] };

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
};

export function makeInitialCareerWorkspace(): CareerWorkspaceState {
  return {
    version: 1,
    articles: careerLibraryArticles.map((article, index) => ({
      id: `edition-${article.id}`,
      originalId: article.id,
      title: article.title,
      summary: article.summary,
      body: article.body,
      section: article.section,
      audience: article.audience,
      tags: [...article.tags],
      status: index % 9 === 1 ? "review" : index % 7 === 2 ? "published" : "draft",
      editor: ["Lan Nguyễn", "Minh Trần", "Hà Phạm"][index % 3],
      scheduledFor: index % 7 === 2 ? daysAgo(2) : "",
      lastChecked: daysAgo((index * 13) % 200),
      updatedAt: daysAgo((index * 5) % 40),
      history: [{ id: `history-${article.id}`, at: daysAgo((index * 5) % 40), action: "Khởi tạo bản biên tập", note: "Sao chép nguyên văn từ thư viện tham khảo." }],
    })),
  };
}

const SECTIONS = new Set(CAREER_SECTIONS.map(section => section.id));
const STATUSES = new Set<EditorialStatus>(["draft", "review", "approved", "revision", "rejected", "published"]);

export function isValidCalendarDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function isValidHistoryTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (isValidCalendarDate(value)) return true;
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match || !isValidCalendarDate(match[1])) return false;
  const [, , hours, minutes, seconds] = match;
  const offset = match[5] === "Z" ? null : /[+-](\d{2}):(\d{2})$/.exec(match[5]);
  return Number(hours) < 24 && Number(minutes) < 60 && Number(seconds) < 60 &&
    (!offset || (Number(offset[1]) < 24 && Number(offset[2]) < 60)) &&
    Number.isFinite(Date.parse(value));
}

export function formatCareerDate(value: string): string {
  if (!value) return "Chưa đặt";
  if (!isValidCalendarDate(value)) return "Ngày không hợp lệ";
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
    .format(new Date(`${value}T00:00:00`));
}

export function isCareerWorkspaceState(value: unknown): value is CareerWorkspaceState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CareerWorkspaceState>;
  return candidate.version === 1 && Array.isArray(candidate.articles) && candidate.articles.length <= 500 &&
    candidate.articles.every((item) => {
      if (!item || typeof item !== "object") return false;
      const article = item as CareerEdition;
      return typeof article.id === "string" && article.id.length > 0 &&
        (article.originalId === null || typeof article.originalId === "string") &&
        ["title", "summary", "body", "audience", "editor", "scheduledFor", "lastChecked", "updatedAt"].every(key => typeof (article as unknown as Record<string, unknown>)[key] === "string") &&
        (article.scheduledFor === "" || isValidCalendarDate(article.scheduledFor)) &&
        isValidCalendarDate(article.lastChecked) &&
        isValidCalendarDate(article.updatedAt) &&
        SECTIONS.has(article.section) && STATUSES.has(article.status) &&
        Array.isArray(article.tags) && article.tags.every(tag => typeof tag === "string") &&
        Array.isArray(article.history) && article.history.length <= 300 &&
        article.history.every(entry => !!entry && typeof entry.id === "string" && isValidHistoryTimestamp(entry.at) && typeof entry.action === "string" && typeof entry.note === "string");
    });
}

export function appendHistory(article: CareerEdition, action: string, note = ""): CareerEdition {
  return {
    ...article,
    updatedAt: today(),
    history: [{ id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: today(), action, note }, ...article.history].slice(0, 100),
  };
}

const allowedTransitions: Readonly<Record<EditorialStatus, readonly EditorialStatus[]>> = {
  draft: ["review"],
  review: ["approved", "revision", "rejected"],
  approved: ["published", "draft"],
  revision: ["review", "draft"],
  rejected: ["review", "draft"],
  published: ["draft"],
};

export function transitionCareerArticle(article: CareerEdition, nextStatus: EditorialStatus, action: string, note = ""): CareerEdition {
  if (!allowedTransitions[article.status].includes(nextStatus)) return article;
  return appendHistory({ ...article, status: nextStatus }, action, note);
}

export function getQualityIssues(article: CareerEdition, now = new Date()): string[] {
  const issues: string[] = [];
  if (article.summary.trim().length < 70) issues.push("Tóm tắt còn ngắn");
  if (article.body.trim().length < 500) issues.push("Nội dung cần bổ sung");
  if (article.tags.length < 2) issues.push("Cần thêm chủ đề");
  if (!article.audience.trim()) issues.push("Chưa xác định người đọc");
  const lastChecked = new Date(`${article.lastChecked}T00:00:00`);
  const elapsed = (now.getTime() - lastChecked.getTime()) / 86_400_000;
  if (!Number.isFinite(elapsed) || elapsed > 120) issues.push("Cần rà soát thông tin");
  return issues;
}

export function getSectionLabel(section: CareerSection) {
  return CAREER_SECTIONS.find(item => item.id === section)?.label ?? section;
}

export function searchCareerEdition(article: CareerEdition, term: string) {
  const normalized = term.trim().toLocaleLowerCase("vi");
  return !normalized || [article.title, article.summary, article.body, article.audience, article.tags.join(" "), getSectionLabel(article.section)]
    .join(" ").toLocaleLowerCase("vi").includes(normalized);
}