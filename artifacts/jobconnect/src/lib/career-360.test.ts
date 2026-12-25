import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { chanceOf, costOf, DEFAULT_WEIGHTS, emptyState, evaluate, fieldFit, hollandCode, hollandPoints, newChoice, parseState, rank, wishList } from "./career-360.ts";
import { ACTIVITIES, ANGLES, exampleState, FIELD_TRAITS, methodOf, SUBJECTS, VALUES } from "../data/career-360.ts";

const it = { slug: "cong-nghe-thong-tin", holland: "IRC", ...FIELD_TRAITS["cong-nghe-thong-tin"] };
const engineering = { slug: "ky-thuat-cong-nghiep", holland: "RIC", ...FIELD_TRAITS["ky-thuat-cong-nghiep"] };

function exampleEvaluations() {
  const state = exampleState();
  const scores: Record<string, number> = {};
  for (const id of state.profile.likes) { const group = ACTIVITIES.find(item => item.id === id)!.group; scores[group] = (scores[group] ?? 0) + 1; }
  const code = hollandCode(scores);
  return { code, evaluations: state.choices.map(choice => evaluate(choice, {
    fit: fieldFit(choice.field === it.slug ? it : engineering, state.profile, code).score,
    budget: state.budget, weights: state.weights, scale: methodOf(choice.method).scale,
  })) };
}

test("the worked example matches the reviewed document", () => {
  const { code, evaluations } = exampleEvaluations();
  assert.equal(code, "IRC");
  assert.deepEqual(evaluations.map(item => item.total?.toFixed(2)), ["4.10", "4.00", "3.30"]);
  assert.deepEqual(evaluations.map(item => item.chance?.chance.id), ["reach", "safe", "safe"]);
  assert.deepEqual(evaluations.map(item => item.cost?.total), [348, 184, 460]);
  assert.deepEqual(wishList(evaluations, null).map(item => item.choice.id), ["vd-a", "vd-b"]);
  assert.equal(rank(evaluations).at(-1)?.choice.id, "vd-c");
});

test("the student's own order wins, but blocked choices stay out", () => {
  const { evaluations } = exampleEvaluations();
  assert.deepEqual(wishList(evaluations, ["vd-c", "vd-b", "vd-a"]).map(item => item.choice.id), ["vd-b", "vd-a"]);
});

test("Holland points follow the published rubric", () => {
  assert.deepEqual(["IRC", "RIC", "IRA", "IAS", "SEA"].map(code => hollandPoints(code, "IRC")), [5, 4, 3, 2, 1]);
});

test("missing answers are left out instead of counted as zero", () => {
  const profile = { ...emptyState().profile, grades: { toan: 9 } };
  assert.equal(fieldFit(it, profile, "").score, 5);
  assert.equal(fieldFit(it, emptyState().profile, "").score, null);
  const result = evaluate(newChoice({ jobs: 4 }), { fit: null, budget: null, weights: DEFAULT_WEIGHTS, scale: 30 });
  assert.equal(result.total, 4);
  assert.deepEqual(result.missing, ["fit", "school", "cost", "life"]);
});

test("chance bands scale with the method", () => {
  assert.equal(chanceOf(780, [850], 1200)?.chance.id, "reach");
  assert.equal(chanceOf(22, [22, null, null], 30)?.chance.id, "match");
  assert.equal(chanceOf(20, [24], 30)?.chance.id, "far");
  assert.equal(chanceOf(null, [24], 30), null);
});

test("tuition growth is compounded and can break the budget in the last year only", () => {
  const choice = newChoice({ tuition: 40, living: 40, growth: 10 });
  assert.equal(costOf(choice)!.lastYear.toFixed(2), "93.24");
  const result = evaluate(choice, { fit: null, budget: 90, weights: DEFAULT_WEIGHTS, scale: 30 });
  assert.deepEqual(result.blocks, []);
  assert.ok(result.warnings.some(text => text.includes("Năm cuối")));
});

test("saved data survives a round trip and damaged data is dropped", () => {
  const state = exampleState();
  assert.deepEqual(parseState(JSON.stringify(state)), state);
  assert.deepEqual(parseState("{oops"), emptyState());
  const damaged = parseState(JSON.stringify({ choices: [{ years: 99, jobs: "5", cutoffs: "x" }], budget: -1, profile: null }));
  assert.equal(damaged.budget, null);
  assert.deepEqual([damaged.choices[0].years, damaged.choices[0].jobs, damaged.choices[0].cutoffs], [4, null, [null, null, null]]);
});

test("content ids are consistent and links point at real routes", () => {
  const ids = ANGLES.flatMap(angle => angle.items.map(item => item.id));
  assert.equal(ANGLES.length, 8);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(exampleState().checks.every(id => ids.includes(id)));
  assert.ok(ANGLES.every(angle => angle.items.some(item => item.must)));
  const compass = readFileSync(new URL("../data/tools/compass.ts", import.meta.url), "utf8");
  assert.deepEqual([...compass.matchAll(/^    slug: "([^"]+)"/gm)].map(match => match[1]).sort(), Object.keys(FIELD_TRAITS).sort());
  for (const trait of Object.values(FIELD_TRAITS)) {
    assert.ok(trait.subjects.every(id => SUBJECTS.some(item => item.id === id)));
    assert.ok(trait.values.every(id => VALUES.some(item => item.id === id)));
  }
  const routes = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
  for (const link of ANGLES.flatMap(angle => angle.links)) {
    const path = link.href.replace(/^\/cong-cu\/trac-nghiem\/.+/, "/cong-cu/trac-nghiem/:slug");
    assert.ok(routes.includes(`path="${path}"`), link.href);
  }
});
