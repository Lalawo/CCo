import assert from "node:assert/strict";
import test from "node:test";
import { COMBOS, FIELD_INDUSTRIES, fieldOfCode, REF_SCHOOLS } from "../data/admissions-2026.ts";
import { FIELD_TRAITS } from "../data/career-360.ts";
import { evaluate, emptyState, parseState, rank } from "./career-360.ts";
import { advise, bestCombo, choiceFrom, mergeOfficial, needsTalent, resolveChoice, suggest } from "./career-360-advice.ts";

const grades = { toan: 8, ly: 7.6, hoa: 6.9, anh: 7.4, van: 6.8 };
const profile = { ...emptyState().profile, grades };
const all = { fields: [], region: "", ownership: "" } as const;

test("reference data is complete and within each school's scale", () => {
  assert.equal(new Set(REF_SCHOOLS.map(school => school.code)).size, REF_SCHOOLS.length);
  for (const school of REF_SCHOOLS) {
    assert.equal(new Set(school.programs.map(program => program.name)).size, school.programs.length, school.code);
    if (school.tuition) assert.ok(school.tuition[0] < school.tuition[1], school.code);
    for (const program of school.programs) {
      assert.ok(program.score >= school.scale / 2 && program.score <= school.scale, `${school.code} ${program.name}`);
      assert.ok(FIELD_TRAITS[program.field], program.name);
      assert.ok(program.combos.every(id => COMBOS[id] || /^[HMNV]\d/.test(id)), `${school.code} ${program.name}: ${program.combos}`);
    }
  }
  for (const field of Object.keys(FIELD_TRAITS)) {
    assert.ok(FIELD_INDUSTRIES[field]?.length, field);
    for (const province of ["Hà Nội", "TP.HCM"]) assert.ok(REF_SCHOOLS.some(school => school.province === province && school.programs.some(program => program.field === field)), `${field} ${province}`);
  }
});

test("the strongest combination needs all three subjects", () => {
  assert.deepEqual(bestCombo(["A00", "A01", "D01", "B00"], grades), { id: "A01", total: 23, subjects: ["toan", "ly", "anh"] });
  assert.equal(bestCombo(["B00", "V00"], grades), null);
  assert.equal(needsTalent(["V00", "H06"]), true);
  assert.equal(needsTalent(["V00", "A00"]), false);
});

test("suggestions respect filters, budget and score scale", () => {
  const programs = mergeOfficial(REF_SCHOOLS, []);
  const items = suggest(programs, { profile, budget: 70, living: 40 }, { "cong-nghe-thong-tin": 4.5 }, { fields: ["cong-nghe-thong-tin"], region: "TP.HCM", ownership: "" });
  assert.ok(items.length && items.every(item => item.province === "TP.HCM" && item.field === "cong-nghe-thong-tin"));
  assert.ok(items.filter(item => item.scale !== 30).every(item => item.chance === null));
  assert.equal(items.find(item => item.schoolCode === "SPK")?.overBudget, true);
  assert.equal(items.find(item => item.schoolCode === "MBS")?.overBudget, false);
  assert.equal(items.findIndex(item => item.overBudget) > items.findIndex(item => !item.overBudget), true);
});

test("a cutoff published by the school replaces the reference number", () => {
  const merged = mergeOfficial(REF_SCHOOLS, [{ schoolCode: "SPK", field: "cong-nghe-thong-tin", name: "Công Nghệ Thông Tin", score: 25, scale: 30, combo: "A00", url: "https://hcmute.edu.vn/diem" }]);
  const rows = merged.filter(row => row.school.code === "SPK" && /công nghệ thông tin/i.test(row.name));
  assert.deepEqual(rows.map(row => [row.score, row.official]), [[25, "https://hcmute.edu.vn/diem"]]);
});

test("a picked school keeps following the pupil's scores and survives storage", () => {
  const item = suggest(mergeOfficial(REF_SCHOOLS, []), { profile, budget: null, living: null }, {}, all).find(row => row.schoolCode === "BVH" && row.name === "Công nghệ thông tin")!;
  const choice = choiceFrom(item, 77);
  assert.equal(resolveChoice(choice, { profile, living: 40 }).myScore, 23);
  assert.equal(resolveChoice(choice, { profile: { ...profile, grades: { ...grades, toan: 9 } }, living: 40 }).myScore, 24);
  const saved = parseState(JSON.stringify({ ...emptyState(), region: "Hà Nội", living: 40, choices: [choice] }));
  assert.deepEqual([saved.region, saved.living, saved.choices[0].refCode, saved.choices[0].combos], ["Hà Nội", 40, "BVH", choice.combos]);
});

test("advice asks for a safe option and names one that fits", () => {
  const state = { ...emptyState(), profile, budget: 90, living: 40 };
  const suggestions = suggest(mergeOfficial(REF_SCHOOLS, []), state, {}, all);
  const reach = suggestions.find(item => item.chance?.id === "reach")!;
  const evaluations = [evaluate(resolveChoice(choiceFrom(reach, null), state), { fit: 4, budget: 90, weights: state.weights, scale: 30 })];
  const input = { state, code: "IRC", evaluations, suggestions, subjectName: (id: string) => id, fits: [{ slug: "a", name: "A", score: 4.5, subjects: ["hoa"] }, { slug: "b", name: "B", score: 4.4, subjects: [] }] };
  const advice = advise(input);
  assert.match(advice.find(item => item.id === "safe")!.text, /điểm chuẩn 2026/);
  assert.match(advice.find(item => item.id === "field")!.title, /A và B/);
  assert.ok(advice.some(item => item.id === "subject"));
  assert.ok(advise({ ...input, state: emptyState(), evaluations: [], fits: [] }).some(item => item.id === "profile"));
});

test("national major codes map to a field", () => {
  assert.deepEqual(["7480201", "7340115", "7340201", "7510605", "7580101", "7580201", "7720101", "x", null].map(fieldOfCode), ["cong-nghe-thong-tin", "marketing-truyen-thong", "tai-chinh-ke-toan", "logistics", "thiet-ke-kien-truc", "ky-thuat-cong-nghiep", "y-duoc", null, null]);
});

test("an option with missing criteria never leads and is reported", () => {
  const state = { ...emptyState(), profile, budget: 110, living: 40 };
  const rated = { jobs: 4, school: 4, life: 4 };
  const pick = (code: string) => resolveChoice({ ...choiceFrom(suggest(mergeOfficial(REF_SCHOOLS, []), state, {}, all).find(item => item.schoolCode === code && item.name === "Công nghệ thông tin")!, null), ...rated }, state);
  const run = (codes: string[]) => codes.map(code => evaluate(pick(code), { fit: 5, budget: 110, weights: state.weights, scale: 30 }));
  const evaluations = run(["NLS", "SPK"]);
  assert.equal(rank(evaluations)[0].choice.refCode, "SPK");
  const input = { state, code: "IRC", suggestions: [], subjectName: (id: string) => id, fits: [] };
  assert.match(advise({ ...input, evaluations }).find(item => item.id === "gaps")!.text, /Nông Lâm.*thiếu chi phí/);
  const full = run(["MHN", "DVL"]);
  assert.match(advise({ ...input, evaluations: full }).find(item => item.id === "lead")!.title, /Mở Hà Nội/);
});
