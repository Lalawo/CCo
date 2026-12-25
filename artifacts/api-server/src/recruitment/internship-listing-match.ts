/**
 * Mức phù hợp giữa đơn xin thực tập và nhu cầu của doanh nghiệp (INT-20). Hàm thuần, không đọc cơ sở dữ liệu.
 * Kết quả luôn kèm lý do bằng lời để doanh nghiệp tự đánh giá; không có điểm phần trăm và không dùng điểm trung bình.
 */
import { titlesAlike } from "./match-text";

export type ListingFacts = { major: string; position: string; skills: string[]; provinceIds: number[]; remoteOk: boolean; startDate: string; purpose: string };
export type PostingDemand = { title: string; majors: string[]; skills: string[]; provinceId: number | null; startDate: string | null; startFlexible: boolean; types: string[]; remote: boolean };
export type CompanyDemand = { majors: string[]; provinceId: number | null; postings: PostingDemand[] };
export type ListingMatch = { tier: "strong" | "good" | "other"; points: number; reasons: string[]; postingTitle: string | null };

export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
/** Whole words only: "Luật" must not match "Kỹ thuật". */
const contains = (long: string, short: string) => ` ${long} `.includes(` ${short} `);
const sameMajor = (a: string, b: string) => { const x = norm(a), y = norm(b); return !!x && !!y && (contains(x, y) || contains(y, x)); };
const NEAR_DAYS = 45;

/** The best fit among the company's open internship postings and its general intake. */
export function matchListing(listing: ListingFacts, company: CompanyDemand): ListingMatch {
  const intake: PostingDemand = { title: "", majors: company.majors, skills: [], provinceId: company.provinceId, startDate: null, startFlexible: true, types: [], remote: false };
  const results = [...company.postings, intake].map((need) => {
    const reasons: string[] = [];
    const major = need.majors.some((m) => sameMajor(m, listing.major));
    if (major) reasons.push(`Đúng ngành công ty nhận: ${listing.major}`);
    const wanted = new Map(need.skills.map((s) => [norm(s), s]));
    const shared = [...new Set(listing.skills.map(norm))].flatMap((s) => (wanted.has(s) ? [wanted.get(s)!] : []));
    if (shared.length) reasons.push(`Có kỹ năng công ty cần: ${shared.slice(0, 4).join(", ")}`);
    const place = need.remote ? listing.remoteOk : need.provinceId != null && listing.provinceIds.includes(need.provinceId);
    if (place) reasons.push(need.remote ? "Làm từ xa được" : "Muốn thực tập ở tỉnh của công ty");
    // Shared core with job matching: the position the student wants against the posting title.
    const title = !!need.title && !!listing.position && (titlesAlike(need.title, listing.position) || titlesAlike(listing.position, need.title));
    if (title) reasons.push(`Vị trí muốn làm hợp với tin "${need.title}"`);
    const time = !!need.startDate && Math.abs(Date.parse(need.startDate) - Date.parse(listing.startDate)) <= NEAR_DAYS * 86_400_000;
    if (time) reasons.push("Thời gian bắt đầu gần nhau");
    const type = need.types.includes(listing.purpose);
    if (type && listing.purpose === "graduation") reasons.push("Công ty nhận thực tập tốt nghiệp");
    const tier: ListingMatch["tier"] = major && (shared.length > 0 || place || title) ? "strong"
      : major || shared.length >= 2 || (title && (shared.length > 0 || place)) ? "good" : "other";
    const points = (major ? 5 : 0) + Math.min(shared.length, 3) * 2 + (title ? 2 : 0) + (place ? 2 : 0) + (time ? 1 : 0) + (type ? 1 : 0);
    return { tier, points, reasons, postingTitle: need.title || null };
  });
  const rank = { strong: 2, good: 1, other: 0 };
  return results.sort((a, b) => rank[b.tier] - rank[a.tier] || b.points - a.points)[0]!;
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /(?<!\d)(?:\+?84|0)(?:[ .-]?\d){8,10}(?!\d)/g;
/** Companies see a listing before the student agrees to talk, so contact details typed into free text are masked. */
export const maskContact = (value: string) => value.replace(EMAIL, "[liên hệ được ẩn]").replace(PHONE, "[liên hệ được ẩn]");
export function maskResume(cv: { title: string; data: Record<string, unknown> }): { title: string; data: Record<string, unknown> } {
  const { contact: _contact, ...rest } = cv.data;
  return { title: maskContact(cv.title), data: Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, typeof v === "string" ? maskContact(v) : v])) };
}
