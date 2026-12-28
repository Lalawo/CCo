/** Đọc kết quả khảo sát sau tốt nghiệp được dán từ bảng tính. Kept free of imports, so it can be tested on its own. */
export type OutcomeStatus = "employed" | "service" | "military" | "further_study" | "seeking" | "not_seeking";
export const OUTCOME: Record<OutcomeStatus, string> = { employed: "Có việc làm", further_study: "Học tiếp", service: "Tình nguyện, phục vụ cộng đồng", military: "Nghĩa vụ quân sự", seeking: "Đang tìm việc", not_seeking: "Chưa có nhu cầu tìm việc" };
/** What people write in a survey file, without accents and in lower case. */
const WORDS: [OutcomeStatus, string[]][] = [
  ["not_seeking", ["khong tim viec", "chua co nhu cau", "khong co nhu cau", "chua tim viec"]], ["seeking", ["dang tim viec", "chua co viec", "that nghiep", "tim viec"]], ["further_study", ["hoc tiep", "hoc len", "cao hoc", "du hoc", "dang hoc"]],
  ["military", ["nghia vu", "quan su", "nhap ngu"]], ["service", ["tinh nguyen", "cong dong"]], ["employed", ["co viec", "di lam", "tu kinh doanh", "khoi nghiep", "dang lam"]],
];
const bare = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim();
export function outcomeOf(text: string): OutcomeStatus | null {
  const t = bare(text);
  if (t in OUTCOME) return t as OutcomeStatus;
  return WORDS.find(([, words]) => words.some((w) => t.includes(w)))?.[0] ?? null;
}
export type SurveyRow = { student_code: string; status: OutcomeStatus; same_field: boolean | null };
/** Rows copied from a spreadsheet: student code, outcome, and for people at work whether it is in their field. */
export function readSurvey(text: string): { rows: SurveyRow[]; bad: string[] } {
  const rows: SurveyRow[] = [], bad: string[] = [];
  text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((line, i) => {
    const [code = "", outcome = "", field = ""] = line.split(/\t|;|,/).map((c) => c.trim().replace(/^"|"$/g, "")), status = outcomeOf(outcome), answer = bare(field);
    if (code && status) rows.push({ student_code: code, status, same_field: status !== "employed" || !answer ? null : /^(co|dung|yes|x|1)\b/.test(answer) ? true : /^(khong|trai|no|0)\b/.test(answer) ? false : null });
    // The first line of a copied table is usually its header.
    else if (i > 0 || !/^(ma|mssv|code)/.test(bare(code))) bad.push(line);
  });
  return { rows, bad };
}
