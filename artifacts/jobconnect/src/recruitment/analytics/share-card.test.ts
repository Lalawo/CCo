import assert from "node:assert/strict";
import test from "node:test";
import { captionOf, countFact, known, rateFact, shareLink, wholeMonths } from "./share-card.ts";

test("nothing small enough to point at a person or to flatter leaves C-Co", () => {
  assert.equal(countFact(4, "4", "người được tuyển"), null);
  assert.deepEqual(countFact(5, "5", "người được tuyển"), { value: "5", label: "người được tuyển" });
  assert.equal(rateFact(100, 19, "100%", "offer được nhận"), null);
  assert.equal(rateFact(null, 50, "–", "offer được nhận"), null);
  assert.equal(known([null, ...["a", "b", "c", "d"].map((label) => ({ value: "9", label }))]).length, 3);
});
test("months: the one under way is left out, and a small month hides the chart", () => {
  const months = (...n: number[]) => n.map((v, i) => ({ month: `2026-0${i + 6}`, v }));
  assert.deepEqual(wholeMonths(months(5, 0, 9, 40), (m) => m.v, "2026-09-12"), [{ label: "T6", value: 5 }, { label: "T7", value: 0 }, { label: "T8", value: 9 }]);
  assert.equal(wholeMonths(months(5, 2, 9, 40), (m) => m.v, "2026-09-12"), undefined);
  assert.equal(wholeMonths(months(0, 0, 0, 40), (m) => m.v, "2026-09-12"), undefined);
});
test("caption says whose, when and where", () => {
  const card = { owner: "Công ty A", period: "01/01/2026 – 31/01/2026", headline: { value: "12", label: "người được tuyển" }, facts: [{ value: "74", label: "hồ sơ đã nhận" }], path: "/doanh-nghiep/1" };
  assert.equal(captionOf(card, shareLink("https://x.test", card.path)), "Công ty A (01/01/2026 – 31/01/2026): 12 người được tuyển. Cụ thể: 74 hồ sơ đã nhận.\nhttps://x.test/doanh-nghiep/1?utm_medium=share&utm_campaign=the-ket-qua");
});
