/** Three Page posts put together from the posting's own words. Free, instant, and they cannot state anything the posting does not. */
import { captionBody, dateText, placeText, salaryText, type SharePosting } from "./social";

export type TemplatePosting = SharePosting & { description: string; requirements: string; benefits: string | null };

export const CONTACT = /https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|(?:\+?84|\b0)(?:[ .-]?\d){8,}/gi;
const hasContact = (s: string) => s.search(CONTACT) >= 0;

/** The first few points of a text, whether it was written as a list or as prose. */
export function points(text: string | null, max: number): string[] {
  const lines = (text ?? "").split("\n").map((l) => l.replace(/^[\s\-–—•*+●▪✓]+/, "").trim()).filter(Boolean);
  const parts = lines.length > 1 ? lines : lines.flatMap((l) => l.split(/(?<=[.;!?])\s+/));
  return parts.map((s) => s.replace(/[.;,]+$/, "")).filter((s) => s.length >= 4 && s.length <= 140 && !s.endsWith(":") && !hasContact(s)).slice(0, max);
}

const OPENERS = {
  job: [
    (p: TemplatePosting) => `Bạn đang tìm việc ${p.provinceName ? `tại ${p.provinceName}` : "mới"}? Xem thử vị trí này nhé.`,
    (p: TemplatePosting) => `Có ai đang quan tâm đến công việc ${p.title} không?`,
    (p: TemplatePosting) => `Một cơ hội việc làm ${p.provinceName ? `ở ${p.provinceName}` : "mới"} vừa được đăng trên CareerConnect.vn.`,
  ],
  internship: [
    (p: TemplatePosting) => `Bạn sinh viên nào đang tìm chỗ thực tập ${p.provinceName ? `tại ${p.provinceName}` : ""} thì xem tin này nhé.`.replace("  ", " "),
    (p: TemplatePosting) => `Sắp đến kỳ thực tập mà chưa có chỗ? Vị trí ${p.title} đang nhận hồ sơ.`,
    (p: TemplatePosting) => `Một vị trí thực tập ${p.provinceName ? `ở ${p.provinceName}` : "mới"} vừa được đăng trên CareerConnect.vn.`,
  ],
};
const list = (title: string, items: string[]) => (items.length ? `\n${title}\n${items.map((i) => `• ${i}`).join("\n")}` : null);
const text = (lines: (string | null)[]) => lines.filter((l) => l !== null).join("\n");

/** In the same order as the AI versions: short, friendly, benefits first. */
export function templateVersions(p: TemplatePosting): string[] {
  const internship = p.kind === "internship";
  const pay = internship ? "Trợ cấp" : "Mức lương";
  // Neighbouring postings open differently, and one posting always opens the same way.
  const openers = OPENERS[internship ? "internship" : "job"];
  const opener = openers[[...p.publicId].reduce((n, c) => n + c.charCodeAt(0), 0) % openers.length]!(p);
  const benefits = points(p.benefits, 5);
  const deadline = p.expiresAt ? dateText(p.expiresAt) : null;
  return [
    captionBody(p),
    text([
      opener,
      `\n${p.owner} đang tuyển ${p.title}. Nơi làm việc: ${placeText(p)}. ${pay}: ${salaryText(p)}.`,
      list("Công việc hằng ngày:", points(p.description, 4)),
      list("Phù hợp với bạn nếu:", points(p.requirements, 3)),
      deadline ? `\nNhận hồ sơ đến hết ngày ${deadline}.` : null,
    ]),
    text([
      `✨ ${p.title} | ${p.owner}`,
      list("Bạn nhận được:", [`${pay}: ${salaryText(p)}`, ...benefits]),
      list("Yêu cầu chính:", points(p.requirements, 3)),
      `\n📍 ${placeText(p)}`,
      deadline ? `⏰ Hạn nộp: ${deadline}` : null,
    ]),
  ];
}
