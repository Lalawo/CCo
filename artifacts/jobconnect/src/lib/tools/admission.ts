/**
 * Điểm tốt nghiệp THPT và khả năng đậu đại học theo điểm thi tốt nghiệp.
 * Căn cứ: Quy chế thi tốt nghiệp THPT (Thông tư 24/2024, sửa bởi 13/2026) và Quy chế tuyển sinh (Thông tư 06/2026, sửa bởi 95/2026).
 */
import { CUTOFF_SCHOOLS, CUTOFF_YEAR, type CutoffSchool } from "@/data/admission-cutoffs/2026";

export type Subject =
  | "toan" | "van" | "anh" | "li" | "hoa" | "sinh" | "su" | "dia" | "gdktpl" | "tin" | "cncn" | "cnnn"
  | "trung" | "nhat" | "han" | "phap" | "nga" | "duc";

export const SUBJECT_LABELS: Record<Subject, string> = {
  toan: "Toán", van: "Ngữ văn", anh: "Tiếng Anh", li: "Vật lí", hoa: "Hóa học", sinh: "Sinh học", su: "Lịch sử", dia: "Địa lí",
  gdktpl: "Giáo dục kinh tế và pháp luật", tin: "Tin học", cncn: "Công nghệ công nghiệp", cnnn: "Công nghệ nông nghiệp",
  trung: "Tiếng Trung", nhat: "Tiếng Nhật", han: "Tiếng Hàn", phap: "Tiếng Pháp", nga: "Tiếng Nga", duc: "Tiếng Đức",
};
export const ELECTIVES = (Object.keys(SUBJECT_LABELS) as Subject[]).filter((s) => s !== "toan" && s !== "van");
const LANGUAGES = new Set<Subject>(["anh", "trung", "nhat", "han", "phap", "nga", "duc"]);
const TECHNOLOGY = new Set<Subject>(["cncn", "cnnn"]);
/** Chỉ thi một ngoại ngữ và một môn công nghệ. */
export const canPair = (a: Subject, b: Subject) =>
  a !== b && !(LANGUAGES.has(a) && LANGUAGES.has(b)) && !(TECHNOLOGY.has(a) && TECHNOLOGY.has(b));

/** Mã tổ hợp theo danh mục của Bộ GD&ĐT. Một bộ ba môn có thể có nhiều mã (B08 và D08); mã đầu là mã hiển thị. */
const COMBINATIONS: Record<string, [Subject, Subject, Subject]> = {
  A00: ["toan", "li", "hoa"], A01: ["toan", "li", "anh"], A02: ["toan", "li", "sinh"], A03: ["toan", "li", "su"], A04: ["toan", "li", "dia"],
  A05: ["toan", "hoa", "su"], A06: ["toan", "hoa", "dia"], A07: ["toan", "su", "dia"],
  B00: ["toan", "hoa", "sinh"], B02: ["toan", "sinh", "dia"], B03: ["toan", "sinh", "van"], B08: ["toan", "sinh", "anh"], D08: ["toan", "sinh", "anh"],
  C00: ["van", "su", "dia"], C01: ["van", "toan", "li"], C02: ["van", "toan", "hoa"], C03: ["van", "toan", "su"], C04: ["van", "toan", "dia"],
  C05: ["van", "li", "hoa"], C06: ["van", "li", "sinh"], C07: ["van", "li", "su"], C08: ["van", "hoa", "sinh"], C09: ["van", "li", "dia"],
  C10: ["van", "hoa", "su"], C11: ["van", "hoa", "dia"], C12: ["van", "sinh", "su"],
  D01: ["van", "toan", "anh"], D02: ["van", "toan", "nga"], D03: ["van", "toan", "phap"], D04: ["van", "toan", "trung"], D05: ["van", "toan", "duc"],
  D06: ["van", "toan", "nhat"], DD2: ["van", "toan", "han"],
  D07: ["toan", "hoa", "anh"], D09: ["toan", "su", "anh"], D10: ["toan", "dia", "anh"], D11: ["van", "li", "anh"], D12: ["van", "hoa", "anh"],
  D13: ["van", "sinh", "anh"], D14: ["van", "su", "anh"], D15: ["van", "dia", "anh"],
  D30: ["toan", "li", "trung"], D25: ["toan", "hoa", "trung"], D28: ["toan", "li", "nhat"], D23: ["toan", "hoa", "nhat"], D29: ["toan", "li", "phap"], D24: ["toan", "hoa", "phap"],
  D45: ["van", "dia", "trung"], D65: ["van", "su", "trung"], D43: ["van", "dia", "nhat"], D63: ["van", "su", "nhat"], D44: ["van", "dia", "phap"], D64: ["van", "su", "phap"],
  X01: ["van", "toan", "gdktpl"], X02: ["van", "toan", "tin"], X03: ["van", "toan", "cncn"], X04: ["van", "toan", "cnnn"],
  X05: ["toan", "li", "gdktpl"], X06: ["toan", "li", "tin"], X07: ["toan", "li", "cncn"], X08: ["toan", "li", "cnnn"],
  X09: ["toan", "hoa", "gdktpl"], X10: ["toan", "hoa", "tin"], X11: ["toan", "hoa", "cncn"], X12: ["toan", "hoa", "cnnn"],
  X13: ["toan", "sinh", "gdktpl"], X14: ["toan", "sinh", "tin"], X15: ["toan", "sinh", "cncn"], X16: ["toan", "sinh", "cnnn"],
  X17: ["toan", "su", "gdktpl"], X18: ["toan", "su", "tin"], X21: ["toan", "dia", "gdktpl"], X22: ["toan", "dia", "tin"], X23: ["toan", "dia", "cncn"], X24: ["toan", "dia", "cnnn"],
  X25: ["toan", "gdktpl", "anh"], X26: ["toan", "tin", "anh"], X27: ["toan", "cncn", "anh"], X28: ["toan", "cnnn", "anh"],
  X70: ["van", "su", "gdktpl"], X74: ["van", "dia", "gdktpl"], X78: ["van", "gdktpl", "anh"], X79: ["van", "tin", "anh"],
};
const keyOf = (subjects: readonly Subject[]) => [...subjects].sort().join("+");
const CODES_BY_KEY = new Map<string, string[]>();
for (const [code, subjects] of Object.entries(COMBINATIONS)) CODES_BY_KEY.set(keyOf(subjects), [...(CODES_BY_KEY.get(keyOf(subjects)) ?? []), code]);

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Đọc điểm người dùng gõ, chấp nhận dấu phẩy. Trả về null khi trống hoặc ngoài khoảng 0 đến 10. */
export function parseScore(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(clean)) return null;
  const value = Number(clean);
  return value <= 10 ? value : null;
}

export type ExamScores = { toan: number; van: number; e1: { subject: Subject; score: number }; e2: { subject: Subject; score: number } };

/* ---------------------------- Tốt nghiệp THPT ---------------------------- */

export type Transcript = { g10: number; g11: number; g12: number };
export const transcriptAverage = (t: Transcript) => round2((t.g10 + t.g11 * 2 + t.g12 * 3) / 6);

export type GraduationResult = {
  examAverage: number; transcript: number; score: number;
  failedSubjects: string[]; passed: boolean;
};
/** ĐXTN = [(tổng 4 môn + khuyến khích) / 4 + ĐTB các năm học] / 2 + ưu tiên. Đỗ khi từ 5,0 và mọi môn trên 1,0. */
export function graduation(exam: ExamScores, transcript: Transcript, encouragement = 0, priority = 0): GraduationResult {
  const list: [string, number][] = [["Toán", exam.toan], ["Ngữ văn", exam.van], [SUBJECT_LABELS[exam.e1.subject], exam.e1.score], [SUBJECT_LABELS[exam.e2.subject], exam.e2.score]];
  const total = list.reduce((sum, [, score]) => sum + score, 0);
  const average = transcriptAverage(transcript);
  const score = round2(((total + encouragement) / 4 + average) / 2 + priority);
  const failedSubjects = list.filter(([, value]) => value <= 1).map(([label]) => label);
  return { examAverage: round2(total / 4), transcript: average, score, failedSubjects, passed: score >= 5 && failedSubjects.length === 0 };
}
/** Điểm thi trung bình mỗi môn cần có để đạt 5,0, làm tròn lên hai chữ số. Mỗi môn vẫn phải trên 1,0. */
export function examAverageNeeded(transcript: Transcript, encouragement = 0, priority = 0): number {
  const needed = 2 * (5 - priority) - transcriptAverage(transcript) - encouragement / 4;
  return Math.max(0, Math.ceil(round2(needed * 100)) / 100);
}

/* ---------------------------- Xét tuyển đại học ---------------------------- */

export const REGION_POINTS = { KV1: 0.75, "KV2-NT": 0.5, KV2: 0.25, KV3: 0 } as const;
export type Region = keyof typeof REGION_POINTS;
export const GROUP_POINTS = { none: 0, UT1: 2, UT2: 1 } as const;
export type PriorityGroup = keyof typeof GROUP_POINTS;

/** Từ 22,5 điểm trở lên, điểm ưu tiên giảm dần: (30 - tổng) / 7,5 x mức ưu tiên. */
export function priorityPoints(total: number, region: Region, group: PriorityGroup): number {
  const full = REGION_POINTS[region] + GROUP_POINTS[group];
  return round2(total >= 22.5 ? ((30 - total) / 7.5) * full : full);
}

export type Triple = {
  key: string; codes: string[]; label: string; subjects: Subject[];
  raw: number; priority: number; total: number;
  /** Đạt ngưỡng 15 điểm để được đăng ký xét tuyển đại học. */
  meetsFloor: boolean;
};
/** Bốn môn thi tạo thành đúng bốn tổ hợp ba môn, xếp từ điểm cao xuống. */
export function buildTriples(exam: ExamScores, region: Region, group: PriorityGroup): Triple[] {
  const all: [Subject, number][] = [["toan", exam.toan], ["van", exam.van], [exam.e1.subject, exam.e1.score], [exam.e2.subject, exam.e2.score]];
  const core = exam.toan + exam.van + Math.max(exam.e1.score, exam.e2.score);
  return all.map((_, skip) => {
    const picked = all.filter((__, i) => i !== skip);
    const raw = round2(picked.reduce((sum, [, score]) => sum + score, 0));
    const subjects = picked.map(([s]) => s);
    const priority = priorityPoints(raw, region, group);
    const key = keyOf(subjects);
    return {
      key, subjects, codes: CODES_BY_KEY.get(key) ?? [], label: subjects.map((s) => SUBJECT_LABELS[s]).join(", "),
      raw, priority, total: round2(raw + priority), meetsFloor: raw >= 15 || round2(core) >= 15,
    };
  }).sort((a, b) => b.total - a.total);
}

export type CutoffProgram = {
  id: string; schoolCode: string | null; schoolId?: number; schoolName: string; province: string; code: string; showCode: boolean; name: string;
  cutoff: number; year: number; previous?: number; combinations: string[]; sameForAll: boolean;
  /** Tổ hợp phải có ít nhất một trong các môn này (chỉ dùng khi nguồn không ghi tổ hợp). */
  mustHave: Subject[] | null;
  offsets: Record<string, number>; aptitude: boolean; source: string;
};

const MATH_FIELDS = /^(731010|734|742|744|746|748|751|752|754|758|764|772|7140209|714021[0-3]|7140247)/;
/** Ngành nghệ thuật, kiến trúc, thể chất, mầm non thường có môn năng khiếu mà điểm thi tốt nghiệp không thay được. */
const APTITUDE_FIELDS = /^(7210|7140201|7140206|7140221|7140222|758010[18])/;

/**
 * Khi nguồn không ghi tổ hợp, chỉ lấy tổ hợp có môn cốt lõi của ngành để không gợi ý quá lạc quan:
 * ngôn ngữ cần ngoại ngữ, sư phạm cần môn sẽ dạy, sức khỏe cần Hóa hoặc Sinh, kỹ thuật và kinh tế cần Toán.
 */
export function coreSubjects(code: string, name: string, needsMath = false): Subject[] | null {
  if (/^(Ngôn ngữ|Sư phạm Tiếng) Anh/i.test(name)) return ["anh"];
  if (/^(Ngôn ngữ|Sư phạm Tiếng) (Trung|Nhật|Hàn|Pháp|Nga|Đức)/i.test(name)) return [...LANGUAGES];
  if (code.startsWith("7140217") || code.startsWith("7229030")) return ["van"];
  if (code.startsWith("7140218")) return ["su"];
  if (code.startsWith("7140219")) return ["dia"];
  if (code.startsWith("7140249")) return ["su", "dia"];
  if (code.startsWith("772")) return ["hoa", "sinh"];
  return needsMath || MATH_FIELDS.test(code) ? ["toan"] : null;
}
export const fieldMayNeedAptitude = (code: string) => APTITUDE_FIELDS.test(code);

function parseSchool(school: CutoffSchool): CutoffProgram[] {
  return school.rows.trim().split("\n").map((line, index) => {
    const [code, name, cutoff, combinations = "", previous = ""] = line.split("|");
    return {
      id: `${school.code}-${index}`, schoolCode: school.code, schoolName: school.name, province: school.province, code, showCode: !!code && !school.codesInferred, name,
      cutoff: Number(cutoff), year: CUTOFF_YEAR, previous: previous ? Number(previous) : undefined,
      combinations: combinations ? combinations.split(",") : [], sameForAll: !!school.sameForAll,
      mustHave: coreSubjects(code, name, school.needsMath), offsets: school.offsets ?? {},
      aptitude: fieldMayNeedAptitude(code), source: school.source,
    };
  });
}
export const CUTOFF_PROGRAMS: CutoffProgram[] = CUTOFF_SCHOOLS.flatMap(parseSchool);

export type Level = "high" | "fit" | "reach" | "hard";
/** Khoảng 1,5 điểm: 38 trong 54 ngành của HaUI đổi không quá mức này giữa năm 2025 và 2026. */
export const MARGIN = 1.5;
export const levelOf = (gap: number): Level => (gap >= MARGIN ? "high" : gap >= 0 ? "fit" : gap >= -MARGIN ? "reach" : "hard");

export type Match = { program: CutoffProgram; triple: Triple; required: number; gap: number; level: Level };
/** Chọn tổ hợp có lợi nhất mà ngành đó xét. Trả về null khi không tổ hợp nào dùng được. */
export function matchProgram(program: CutoffProgram, triples: Triple[]): Match | null {
  let best: Match | null = null;
  for (const triple of triples) {
    if (!triple.meetsFloor) continue;
    if (program.combinations.length ? !triple.codes.some((c) => program.combinations.includes(c)) : program.mustHave && !program.mustHave.some((s) => triple.subjects.includes(s))) continue;
    const required = round2(program.cutoff + Math.max(0, ...triple.codes.map((c) => program.offsets[c] ?? 0)));
    const gap = round2(triple.total - required);
    if (!best || gap > best.gap) best = { program, triple, required, gap, level: levelOf(gap) };
  }
  return best;
}

export const plain = (text: string) => text.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
export const formatScore = (n: number) => n.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
