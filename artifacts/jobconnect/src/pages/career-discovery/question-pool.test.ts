import assert from "node:assert/strict";
import test from "node:test";
import { hasIncompleteQuestionPool, selectBalancedQuestionPool, type QuestionPoolEntry, type QuestionPoolRecord } from "./question-pool.ts";

const categories = ["R", "I", "A", "S", "E", "C"] as const;
const fallback: QuestionPoolEntry<typeof categories[number]>[] = categories.flatMap(code => [
  { id: `base-${code}-1`, code, text: "Tham khảo một" },
  { id: `base-${code}-2`, code, text: "Tham khảo hai" },
]);
const record = (id: string, category: string, contentType = "question"): QuestionPoolRecord => ({
  id, title: `Câu ${id}`, summary: "", body: "",
  metadata: { category, contentType },
});

test("articles are excluded and cannot displace the balanced builtin pool", () => {
  const article = record("library-article", "R", "article");
  const pool = selectBalancedQuestionPool([article], fallback, categories);
  assert.equal(pool, fallback);
  assert.equal(hasIncompleteQuestionPool([article], categories), false);
});

test("partial published question pools fall back instead of creating unequal category weights", () => {
  const partial = [record("r1", "R"), record("i1", "I"), record("a1", "A")];
  assert.equal(selectBalancedQuestionPool(partial, fallback, categories), fallback);
  assert.equal(hasIncompleteQuestionPool(partial, categories), true);
});

test("complete equally sized pools replace the builtin pool; untyped legacy records remain eligible", () => {
  const complete = categories.map(code => record(`new-${code}`, code));
  complete.push({ id: "legacy", title: "Cũ", summary: "", body: "", metadata: { category: "R" } });
  assert.equal(hasIncompleteQuestionPool(complete, categories), true);
  const evenlyComplete = [...categories].flatMap(code => [record(`a-${code}`, code), record(`b-${code}`, code)]);
  const pool = selectBalancedQuestionPool(evenlyComplete, fallback, categories);
  assert.notEqual(pool, fallback);
  assert.equal(pool.length, 12);
});