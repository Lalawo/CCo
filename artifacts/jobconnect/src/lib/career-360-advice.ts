/** Gợi ý ngành, trường và lời khuyên của Bản đồ 360°: luật cố định, không phải mô hình dự báo. */
import { COMBOS, type RefSchool } from "../data/admissions-2026.ts";
import { chanceOf, CRITERIA, formatMillions, rank, newChoice, type Career360State, type Chance, type Choice, type Evaluation, type Ownership, type Region } from "./career-360.ts";

export type Combo = { id: string; total: number; subjects: string[] };

/** Tổ hợp cho điểm cao nhất trong các tổ hợp đã đủ điểm ba môn; null khi chưa tính được. */
export function bestCombo(combos: string[], grades: Record<string, number>): Combo | null {
  let best: Combo | null = null;
  for (const id of combos) {
    const subjects = COMBOS[id];
    if (!subjects || subjects.some(subject => typeof grades[subject] !== "number")) continue;
    const total = Math.round(subjects.reduce((sum, subject) => sum + grades[subject], 0) * 100) / 100;
    if (!best || total > best.total) best = { id, total, subjects };
  }
  return best;
}

/** Trường nhận tổ hợp có môn năng khiếu và không có tổ hợp nào chỉ gồm các môn văn hóa. */
export const needsTalent = (combos: string[]) => combos.length > 0 && combos.every(id => /^[HMNV]\d/.test(id));

export type Suggestion = {
  key: string; schoolCode: string; schoolName: string; province: string; ownership: string; field: string; name: string;
  cutoff: number; scale: number; combos: string[]; combo: Combo | null; talent: boolean;
  chance: Chance | null; diff: number | null; fit: number | null; tuition: [number, number] | null;
  /** Học phí thấp nhất cộng sinh hoạt phí đã vượt ngân sách. */
  overBudget: boolean;
  /** Nguồn là bản ghi trường công bố trên CareerConnect. */
  official: string | null;
};

export type OfficialCutoff = { schoolCode: string; field: string; name: string; score: number; scale: number; combo: string; url: string };

const plain = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Bản ghi trường công bố thay cho số tham khảo của cùng ngành. */
export function mergeOfficial(schools: RefSchool[], official: OfficialCutoff[]): (RefSchool["programs"][number] & { school: RefSchool; official: string | null; scale: number })[] {
  return schools.flatMap(school => {
    const published = official.filter(row => row.schoolCode === school.code);
    return [
      ...published.map(row => ({ field: row.field, name: row.name, combos: row.combo ? [row.combo] : [], score: row.score, school, official: row.url, scale: row.scale })),
      ...school.programs.filter(program => !published.some(row => plain(row.name) === plain(program.name))).map(program => ({ ...program, school, official: null, scale: school.scale as number })),
    ];
  });
}

export function suggest(programs: ReturnType<typeof mergeOfficial>, state: Pick<Career360State, "profile" | "budget" | "living">, fits: Record<string, number | null>, filter: { fields: string[]; region: Region; ownership: Ownership }): Suggestion[] {
  return programs
    .filter(({ field, school }) => (!filter.fields.length || filter.fields.includes(field)) && (!filter.region || school.province === filter.region) && (!filter.ownership || school.ownership === filter.ownership))
    .map(({ field, name, combos, score, school, official, scale }, index) => {
      const combo = scale === 30 ? bestCombo(combos, state.profile.grades) : null;
      const result = combo ? chanceOf(combo.total, [score], 30) : null;
      return {
        key: `${school.code}-${index}-${name}`, schoolCode: school.code, schoolName: school.name, province: school.province, ownership: school.ownership, field, name,
        cutoff: score, scale, combos, combo, talent: needsTalent(combos), chance: result?.chance ?? null, diff: result?.diff ?? null, fit: fits[field] ?? null, tuition: school.tuition,
        overBudget: !!state.budget && !!school.tuition && school.tuition[0] + (state.living ?? 0) > state.budget, official,
      };
    })
    // Trong tầm ngân sách trước, rồi hợp ngành hơn, rồi điểm chuẩn cao hơn.
    .sort((a, b) => Number(a.overBudget) - Number(b.overBudget) || (b.fit ?? 0) - (a.fit ?? 0) || b.cutoff - a.cutoff);
}

export const choiceFrom = (item: Suggestion, schoolId: number | null): Choice => newChoice({
  field: item.field, major: item.name, schoolId, schoolName: item.schoolName, refCode: item.schoolCode, combos: item.combos,
  method: item.scale === 30 ? "thpt" : item.scale === 40 ? "rieng-40" : "rieng-100", cutoffs: [null, null, item.cutoff], tuition: item.tuition?.[0] ?? null,
});

/** Điền điểm dự kiến và sinh hoạt phí từ hồ sơ khi em chưa nhập riêng cho lựa chọn này. */
export function resolveChoice(choice: Choice, state: Pick<Career360State, "profile" | "living">): Choice {
  return {
    ...choice,
    myScore: choice.myScore ?? (choice.method === "thpt" ? bestCombo(choice.combos, state.profile.grades)?.total ?? null : null),
    living: choice.living ?? state.living,
  };
}

export type Advice = { id: string; tone: "good" | "watch" | "todo"; title: string; text: string; step?: string; action?: string };

type AdviceInput = {
  state: Career360State;
  code: string;
  fits: { slug: string; name: string; score: number | null; subjects: string[] }[];
  subjectName: (id: string) => string;
  evaluations: Evaluation[];
  suggestions: Suggestion[];
};

const point = (value: number, digits = 1) => value.toLocaleString("vi-VN", { maximumFractionDigits: digits });

/** Mỗi lời khuyên dựa trên một điều kiện đọc được trên trang, để học sinh kiểm tra lại được. */
export function advise({ state, code, fits, subjectName, evaluations, suggestions }: AdviceInput): Advice[] {
  const advice: Advice[] = [];
  const { grades, values } = state.profile;
  const missing = [code.length < 3 && "sở thích", Object.keys(grades).length < 3 && "điểm ít nhất ba môn", values.length < 3 && "ba điều em cần ở công việc"].filter(Boolean);
  if (missing.length) advice.push({ id: "profile", tone: "todo", title: "Hồ sơ còn thiếu", text: `Em chưa nhập ${missing.join(", ")}. Có đủ thì gợi ý mới sát với em.`, step: "hieu-minh", action: "Bổ sung hồ sơ" });

  const [first, second] = fits;
  if (first?.score) {
    const close = second?.score && first.score - second.score < .3;
    advice.push({
      id: "field", tone: "good", title: close ? `${first.name} và ${second.name} đều hợp với em` : `${first.name} hợp với em nhất`,
      text: close ? `Hai khối ngành chỉ chênh ${point(first.score - second.score!)} điểm. Em nên thử học một buổi hoặc hỏi người làm nghề ở cả hai trước khi chọn.` : `Điểm hợp ${point(first.score)}/5, cao hơn khối ngành kế tiếp ${point(first.score - (second?.score ?? 0))} điểm.`,
      step: "nganh-hop", action: "Xem vì sao",
    });
    const weak = first.subjects.filter(id => typeof grades[id] === "number").sort((a, b) => grades[a] - grades[b])[0];
    if (weak && grades[weak] < 7) advice.push({ id: "subject", tone: "watch", title: `Cần kéo điểm ${subjectName(weak)}`, text: `${subjectName(weak)} là môn nền tảng của ${first.name} nhưng em đang ở mức ${point(grades[weak])}. Môn này còn theo em suốt những năm đầu đại học.` });
  }

  const passed = evaluations.filter(item => !item.blocks.length);
  const name = ({ choice }: Evaluation) => [choice.major, choice.schoolName].filter(Boolean).join(", ") || "Lựa chọn chưa đặt tên";
  const gaps = passed.filter(item => item.missing.length);
  if (passed.length > 1 && !gaps.length) {
    const [lead, next] = rank(passed);
    const strong = CRITERIA.filter(({ id }) => lead.points[id]! > next.points[id]!).map(item => item.label.toLocaleLowerCase("vi"));
    if (lead.total! - next.total! >= .2) advice.push({ id: "lead", tone: "good", title: `${name(lead)} đang dẫn đầu`, text: `Điểm tổng ${point(lead.total!, 2)}, hơn lựa chọn kế tiếp ${point(lead.total! - next.total!, 2)}${strong.length ? ` nhờ ${strong.join(", ")}` : ""}. Thử đổi mức quan trọng của từng tiêu chí xem kết quả có giữ nguyên không.`, step: "so-sanh", action: "Mở bảng so sánh" });
  }
  if (passed.length > 1 && gaps.length) advice.push({ id: "gaps", tone: "todo", title: "Chưa đủ thông tin để xếp hạng", text: gaps.map(item => `${name(item)} còn thiếu ${item.missing.map(id => CRITERIA.find(entry => entry.id === id)!.label.toLocaleLowerCase("vi")).join(", ")}.`).join(" "), step: "so-sanh", action: "Điền nốt" });
  const has = (id: Chance["id"]) => passed.some(item => item.chance?.chance.id === id);
  if (evaluations.length && !has("safe")) {
    const safe = suggestions.find(item => item.chance?.id === "safe" && !item.overBudget && (!state.pinned.length || state.pinned.includes(item.field)));
    advice.push({ id: "safe", tone: "watch", title: "Danh sách chưa có lựa chọn an toàn", text: safe ? `Em có thể xem ${safe.name} tại ${safe.schoolName}: điểm chuẩn 2026 là ${point(safe.cutoff, 2)}, em dự kiến ${point(safe.combo!.total, 2)}.` : "Hãy thêm ít nhất một ngành có điểm chuẩn thấp hơn điểm dự kiến của em từ 1,5 điểm.", step: "truong-hop", action: "Tìm trường an toàn" });
  }
  if (!evaluations.length && suggestions.length) advice.push({ id: "compare", tone: "todo", title: "Chưa có trường nào để so sánh", text: `Có ${suggestions.length} ngành tại các trường khớp với bộ lọc của em. Hãy chọn hai đến bốn nơi để so sánh.`, step: "truong-hop", action: "Chọn trường" });
  const cost = passed.filter(item => item.cost && state.budget && item.cost.perYear > state.budget * .9);
  if (cost.length) advice.push({ id: "cost", tone: "watch", title: "Chi phí sát ngân sách", text: `${cost.map(item => item.choice.major || item.choice.schoolName).join(", ")} cần khoảng ${formatMillions(cost[0].cost!.perYear)} mỗi năm. Hãy hỏi trường về lộ trình tăng học phí và học bổng.` });
  if (!state.budget) advice.push({ id: "budget", tone: "todo", title: "Chưa có ngân sách gia đình", text: "Hỏi bố mẹ mức lo được mỗi năm, gồm cả học phí và sinh hoạt. Con số này loại bớt lựa chọn không khả thi.", step: "hieu-minh", action: "Nhập ngân sách" });
  return advice;
}
