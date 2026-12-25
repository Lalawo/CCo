/**
 * Bản đồ 360° chọn ngành, chọn trường: phần tính toán, không phụ thuộc giao diện.
 *
 * Mọi điểm ở đây là thang tự đánh giá để học sinh so sánh các lựa chọn của chính mình.
 * Đây không phải xếp hạng trường, dự báo trúng tuyển hay số liệu của CareerConnect.
 */

export type HollandScores = Record<string, number>;
export const HOLLAND_LETTERS = ["R", "I", "A", "S", "E", "C"];

export type CriterionId = "fit" | "jobs" | "school" | "cost" | "life";
export type Weights = Record<CriterionId, number>;
export const CRITERIA: { id: CriterionId; label: string; short: string }[] = [
  { id: "fit", label: "Hợp với em", short: "Hợp" },
  { id: "jobs", label: "Nghề và việc làm", short: "Việc làm" },
  { id: "school", label: "Chất lượng trường", short: "Trường" },
  { id: "cost", label: "Chi phí", short: "Chi phí" },
  { id: "life", label: "Đời sống sinh viên", short: "Đời sống" },
];
export const DEFAULT_WEIGHTS: Weights = { fit: 30, jobs: 20, school: 20, cost: 20, life: 10 };

export type Condition = "ok" | "no" | "unknown";
export type Choice = {
  id: string;
  field: string;
  major: string;
  schoolId: number | null;
  schoolName: string;
  method: string;
  myScore: number | null;
  /** Điểm chuẩn các năm gần nhất, cùng phương thức và thang điểm. */
  cutoffs: (number | null)[];
  condition: Condition;
  tuition: number | null; // triệu đồng / năm
  living: number | null; // triệu đồng / năm
  years: number;
  growth: number; // % tăng học phí mỗi năm
  jobs: number | null;
  school: number | null;
  life: number | null;
  /** Mã trường của số liệu tham khảo đã điền sẵn; trống = em tự nhập. */
  refCode: string;
  /** Tổ hợp xét tuyển của ngành, để tính điểm dự kiến từ điểm môn. */
  combos: string[];
};

export type Region = "" | "Hà Nội" | "TP.HCM";
export type Ownership = "" | "Công lập" | "Tư thục";

export type Profile = {
  /** Hoạt động em thích trong bộ chọn nhanh. */
  likes: string[];
  /** Điểm sáu nhóm (0–100) từ bài trắc nghiệm Holland đầy đủ, nếu đã làm. */
  quiz: HollandScores | null;
  grades: Record<string, number>;
  values: string[];
  experience: Record<string, number>;
};

export type Career360State = {
  profile: Profile;
  pinned: string[];
  choices: Choice[];
  budget: number | null; // triệu đồng / năm
  living: number | null; // sinh hoạt phí, triệu đồng / năm
  region: Region;
  ownership: Ownership;
  weights: Weights;
  checks: string[];
  /** Thứ tự nguyện vọng do em tự xếp; null = theo điểm tổng. */
  order: string[] | null;
};

export const emptyState = (): Career360State => ({
  profile: { likes: [], quiz: null, grades: {}, values: [], experience: {} },
  pinned: [], choices: [], budget: null, living: null, region: "", ownership: "", weights: { ...DEFAULT_WEIGHTS }, checks: [], order: null,
});

let sequence = 0;
export const newChoice = (patch: Partial<Choice> = {}): Choice => ({
  id: `c${Date.now().toString(36)}${(sequence++).toString(36)}`,
  field: "", major: "", schoolId: null, schoolName: "", method: "thpt", myScore: null, cutoffs: [null, null, null],
  condition: "unknown", tuition: null, living: null, years: 4, growth: 0, jobs: null, school: null, life: null, refCode: "", combos: [], ...patch,
});

/* ---------------------------- Hợp ngành ---------------------------- */

export function hollandCode(scores: HollandScores): string {
  return [...HOLLAND_LETTERS]
    .filter(letter => (scores[letter] ?? 0) > 0)
    .sort((a, b) => scores[b] - scores[a] || HOLLAND_LETTERS.indexOf(a) - HOLLAND_LETTERS.indexOf(b))
    .slice(0, 3).join("");
}

/** 5: đủ ba chữ và cùng chữ đầu · 4: đủ ba chữ · 3: chung hai chữ · 2: chung một chữ · 1: không chung. */
export function hollandPoints(mine: string, field: string): number {
  const shared = [...field].filter(letter => mine.includes(letter)).length;
  if (shared === 3) return mine[0] === field[0] ? 5 : 4;
  return shared + 1;
}

export function gradePoints(average: number): number {
  if (average >= 8.5) return 5;
  if (average >= 7.5) return 4;
  if (average >= 6.5) return 3;
  if (average >= 5) return 2;
  return 1;
}

export type FieldProfile = { slug: string; holland: string; subjects: string[]; values: string[] };
export type Fit = { score: number | null; parts: { id: "holland" | "grades" | "values" | "experience"; label: string; points: number | null; weight: number }[] };

/** Holland 40%, môn nền tảng 30%, giá trị nghề 20%, trải nghiệm 10%. Phần chưa có thì chia lại trọng số, không coi là 0. */
export function fieldFit(field: FieldProfile, profile: Profile, code: string): Fit {
  const grades = field.subjects.map(id => profile.grades[id]).filter((value): value is number => typeof value === "number");
  const matches = profile.values.filter(value => field.values.includes(value)).length;
  const parts: Fit["parts"] = [
    { id: "holland", label: "Sở thích", weight: 40, points: code.length === 3 ? hollandPoints(code, field.holland) : null },
    { id: "grades", label: "Môn nền tảng", weight: 30, points: grades.length ? gradePoints(grades.reduce((a, b) => a + b, 0) / grades.length) : null },
    { id: "values", label: "Giá trị nghề", weight: 20, points: profile.values.length ? Math.min(5, matches + 2) : null },
    { id: "experience", label: "Trải nghiệm", weight: 10, points: profile.experience[field.slug] ?? null },
  ];
  return { score: weighted(parts.map(part => [part.points, part.weight])), parts };
}

function weighted(pairs: [number | null, number][]): number | null {
  const known = pairs.filter((pair): pair is [number, number] => pair[0] !== null && pair[1] > 0);
  const total = known.reduce((sum, [, weight]) => sum + weight, 0);
  return total ? known.reduce((sum, [value, weight]) => sum + value * weight, 0) / total : null;
}

/* ------------------------- Cơ hội trúng tuyển ------------------------- */

export type Chance = { id: "far" | "reach" | "match" | "safe"; label: string };
export const CHANCES: Record<Chance["id"], Chance> = {
  far: { id: "far", label: "Quá xa" },
  reach: { id: "reach", label: "Với tới" },
  match: { id: "match", label: "Vừa sức" },
  safe: { id: "safe", label: "An toàn" },
};

export function averageCutoff(cutoffs: (number | null)[]): number | null {
  const known = cutoffs.filter((value): value is number => value !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
}

/** Khoảng cách tính theo thang 30; thang khác quy theo tỷ lệ để phân nhóm, không quy đổi điểm. */
export function chanceOf(myScore: number | null, cutoffs: (number | null)[], scale: number): { chance: Chance; diff: number } | null {
  const average = averageCutoff(cutoffs);
  if (myScore === null || average === null) return null;
  const diff = Math.round((myScore - average) * 100) / 100;
  const gap = diff * 30 / scale;
  return { diff, chance: gap < -2 ? CHANCES.far : gap < -.5 ? CHANCES.reach : gap < 1.5 ? CHANCES.match : CHANCES.safe };
}

/* ------------------------------ Chi phí ------------------------------ */

export type Cost = { total: number; perYear: number; lastYear: number };
export function costOf(choice: Pick<Choice, "tuition" | "living" | "years" | "growth">): Cost | null {
  if (choice.tuition === null || choice.living === null) return null;
  const { tuition, living, growth } = choice;
  const yearly = Array.from({ length: choice.years }, (_, year) => tuition * (1 + growth / 100) ** year + living);
  const total = yearly.reduce((a, b) => a + b, 0);
  return { total, perYear: total / choice.years, lastYear: yearly[yearly.length - 1] };
}

export function costPoints(perYear: number, budget: number): number {
  const ratio = perYear / budget;
  if (ratio <= .55) return 5;
  if (ratio <= .75) return 4;
  if (ratio <= 1) return 3;
  if (ratio <= 1.2) return 2;
  return 1;
}

/* -------------------------- Chấm và xếp hạng -------------------------- */

export type Evaluation = {
  choice: Choice;
  points: Record<CriterionId, number | null>;
  total: number | null;
  missing: CriterionId[];
  cost: Cost | null;
  chance: ReturnType<typeof chanceOf>;
  /** Lý do không qua điều kiện bắt buộc. */
  blocks: string[];
  warnings: string[];
};

export function evaluate(choice: Choice, options: { fit: number | null; budget: number | null; weights: Weights; scale: number }): Evaluation {
  const cost = costOf(choice);
  const { budget } = options;
  const chance = chanceOf(choice.myScore, choice.cutoffs, options.scale);
  const points: Evaluation["points"] = {
    fit: options.fit === null ? null : Math.round(options.fit),
    jobs: choice.jobs, school: choice.school, life: choice.life,
    cost: cost && budget ? costPoints(cost.perYear, budget) : null,
  };
  const blocks: string[] = [];
  const warnings: string[] = [];
  if (choice.condition === "no") blocks.push("Chưa đạt tổ hợp môn hoặc điều kiện riêng");
  if (choice.condition === "unknown") warnings.push("Chưa kiểm tra tổ hợp môn và điều kiện riêng");
  if (cost && budget) {
    if (cost.perYear > budget) blocks.push(`Vượt ngân sách khoảng ${formatMillions(cost.perYear - budget)} mỗi năm`);
    else if (cost.lastYear > budget) warnings.push("Năm cuối vượt ngân sách nếu học phí tăng như dự kiến");
    else if (cost.perYear > budget * .9) warnings.push("Sát ngân sách, ít chỗ cho học phí tăng");
  }
  if (chance?.chance.id === "far") warnings.push("Điểm chuẩn cao hơn nhiều so với sức học hiện tại");
  return {
    choice, points, cost, chance, blocks, warnings,
    total: weighted(CRITERIA.map(({ id }) => [points[id], options.weights[id]])),
    missing: CRITERIA.filter(({ id }) => points[id] === null).map(({ id }) => id),
  };
}

/** Lựa chọn qua điều kiện bắt buộc đứng trước, rồi tới lựa chọn đủ tiêu chí hơn, sau đó theo điểm tổng. */
export function rank(evaluations: Evaluation[]): Evaluation[] {
  return [...evaluations].sort((a, b) => Number(a.blocks.length > 0) - Number(b.blocks.length > 0) || a.missing.length - b.missing.length || (b.total ?? 0) - (a.total ?? 0));
}

/** Nguyện vọng: chỉ gồm lựa chọn qua điều kiện, theo thứ tự em tự xếp nếu có. */
export function wishList(evaluations: Evaluation[], order: string[] | null): Evaluation[] {
  const passed = rank(evaluations).filter(item => !item.blocks.length);
  if (!order) return passed;
  const position = (item: Evaluation) => { const index = order.indexOf(item.choice.id); return index < 0 ? order.length : index; };
  return [...passed].sort((a, b) => position(a) - position(b));
}

export function formatMillions(value: number): string {
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} triệu`;
}

/* ------------------------------ Lưu trữ ------------------------------ */

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
const numberIn = (value: unknown, min: number, max: number): number | null => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : null;
const numbers = (value: unknown, min: number, max: number): Record<string, number> =>
  isRecord(value) ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, number] => numberIn(entry[1], min, max) !== null)) : {};
const text = (value: unknown) => typeof value === "string" ? value : "";

/** Đọc lại dữ liệu đã lưu trên máy; phần hỏng hoặc thiếu được thay bằng giá trị trống. */
export function parseState(raw: string | null): Career360State {
  const base = emptyState();
  let data: unknown;
  try { data = JSON.parse(raw ?? ""); } catch { return base; }
  if (!isRecord(data)) return base;
  const profile = isRecord(data.profile) ? data.profile : {};
  const quiz = numbers(profile.quiz, 0, 100);
  const weights = numbers(data.weights, 0, 100);
  const choices = (Array.isArray(data.choices) ? data.choices : []).filter(isRecord).slice(0, 4).map(item => newChoice({
    ...(text(item.id) ? { id: text(item.id) } : {}),
    field: text(item.field), major: text(item.major), schoolName: text(item.schoolName), method: text(item.method) || "thpt",
    schoolId: numberIn(item.schoolId, 1, Number.MAX_SAFE_INTEGER),
    myScore: numberIn(item.myScore, 0, 2000),
    cutoffs: [0, 1, 2].map(index => numberIn(Array.isArray(item.cutoffs) ? item.cutoffs[index] : null, 0, 2000)),
    condition: item.condition === "ok" || item.condition === "no" ? item.condition : "unknown",
    tuition: numberIn(item.tuition, 0, 5000), living: numberIn(item.living, 0, 5000),
    years: numberIn(item.years, 2, 7) ?? 4, growth: numberIn(item.growth, 0, 30) ?? 0,
    jobs: numberIn(item.jobs, 1, 5), school: numberIn(item.school, 1, 5), life: numberIn(item.life, 1, 5),
    refCode: text(item.refCode), combos: strings(item.combos),
  }));
  return {
    living: numberIn(data.living, 0, 5000),
    region: data.region === "Hà Nội" || data.region === "TP.HCM" ? data.region : "",
    ownership: data.ownership === "Công lập" || data.ownership === "Tư thục" ? data.ownership : "",
    profile: {
      likes: strings(profile.likes), quiz: Object.keys(quiz).length === 6 ? quiz : null,
      grades: numbers(profile.grades, 0, 10), values: strings(profile.values).slice(0, 3), experience: numbers(profile.experience, 1, 5),
    },
    pinned: strings(data.pinned), choices, budget: numberIn(data.budget, 1, 5000),
    weights: { ...base.weights, ...weights }, checks: strings(data.checks),
    order: Array.isArray(data.order) ? strings(data.order) : null,
  };
}
