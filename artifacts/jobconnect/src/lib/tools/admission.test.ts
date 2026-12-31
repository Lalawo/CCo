import { test } from "node:test";
import assert from "node:assert/strict";
import { CUTOFF_SCHOOLS } from "@/data/admission-cutoffs/2026";
import {
  buildTriples, canPair, CUTOFF_PROGRAMS, examAverageNeeded, graduation, levelOf, matchProgram, parseScore, priorityPoints, transcriptAverage, type ExamScores,
} from "./admission";

const exam = (toan: number, van: number, e1: ExamScores["e1"], e2: ExamScores["e2"]): ExamScores => ({ toan, van, e1, e2 });
const typical = exam(8, 7, { subject: "li", score: 7.5 }, { subject: "anh", score: 6 });
const find = (school: string, code: string) => CUTOFF_PROGRAMS.find((p) => p.schoolCode === school && p.code === code)!;

test("điểm tốt nghiệp: 50% thi, 50% học bạ có trọng số 1-2-3", () => {
  const transcript = { g10: 7, g11: 7.5, g12: 8 };
  assert.equal(transcriptAverage(transcript), 7.67);
  const r = graduation(typical, transcript, 0, 0);
  assert.equal(r.examAverage, 7.13);
  assert.equal(r.score, 7.4);
  assert.equal(r.passed, true);
  // Giải khuyến khích 2 điểm chỉ làm tăng 0,25; ưu tiên cộng thẳng.
  assert.equal(graduation(typical, transcript, 2, 0.5).score, 8.15);
});

test("môn từ 1,0 trở xuống là điểm liệt dù tổng đủ", () => {
  const r = graduation(exam(9, 9, { subject: "su", score: 1 }, { subject: "dia", score: 9 }), { g10: 8, g11: 8, g12: 8 });
  assert.ok(r.score >= 5);
  assert.deepEqual(r.failedSubjects, ["Lịch sử"]);
  assert.equal(r.passed, false);
});

test("điểm thi trung bình cần có đủ để đạt đúng 5,0", () => {
  const t = { g10: 6, g11: 6, g12: 6 };
  assert.equal(examAverageNeeded(t), 4);
  assert.equal(examAverageNeeded(t, 0, 0.5), 3);
  const four = (s: number) => exam(s, s, { subject: "su", score: s }, { subject: "dia", score: s });
  assert.equal(graduation(four(4), t).passed, true);
  assert.equal(graduation(four(3.75), t).passed, false);
});

test("điểm ưu tiên giảm dần từ 22,5", () => {
  assert.equal(priorityPoints(22.25, "KV1", "none"), 0.75);
  assert.equal(priorityPoints(22.5, "KV1", "none"), 0.75);
  assert.equal(priorityPoints(26.25, "KV1", "UT1"), 1.38);
  assert.equal(priorityPoints(30, "KV1", "UT1"), 0);
});

test("bốn môn thi cho bốn tổ hợp, đúng mã", () => {
  const triples = buildTriples(typical, "KV3", "none");
  assert.deepEqual(triples.map((t) => t.codes[0]), ["C01", "A01", "D01", "D11"]);
  assert.deepEqual(triples.map((t) => t.total), [22.5, 21.5, 21, 20.5]);
  assert.ok(!canPair("anh", "trung") && !canPair("cncn", "cnnn") && canPair("anh", "tin"));
});

test("ngưỡng 15 điểm: đủ theo tổ hợp hoặc theo Toán, Văn và một môn, chưa tính ưu tiên", () => {
  const low = buildTriples(exam(4, 5, { subject: "su", score: 5 }, { subject: "dia", score: 5.5 }), "KV1", "none");
  assert.equal(low.find((t) => t.codes[0] === "C00")!.meetsFloor, true);
  assert.equal(low.find((t) => t.codes[0] === "C03")!.meetsFloor, false);
  const core = buildTriples(exam(3, 8, { subject: "su", score: 4 }, { subject: "dia", score: 2 }), "KV3", "none");
  assert.ok(core.every((t) => t.meetsFloor));
});

test("chỉ dùng tổ hợp trường có xét, và cộng phần chênh của A00 ở Đại học Thương mại", () => {
  const triples = buildTriples(typical, "KV3", "none");
  assert.equal(matchProgram(find("DCN", "7480201"), triples)!.triple.codes[0], "A01");
  assert.equal(matchProgram(find("DCN", "7510401"), triples), null);
  const a00 = buildTriples(exam(8, 5, { subject: "li", score: 8 }, { subject: "hoa", score: 8 }), "KV3", "none");
  const m = matchProgram(find("TMU", "TM01"), a00)!;
  assert.equal(m.required, 23.75);
  assert.equal(m.gap, 0.25);
});

test("ngành kỹ thuật không ghi tổ hợp thì không tính tổ hợp thiếu Toán", () => {
  const c00 = buildTriples(exam(2, 9, { subject: "su", score: 9 }, { subject: "dia", score: 9 }), "KV3", "none");
  assert.equal(matchProgram(find("DCT", "7480201"), c00)!.triple.raw, 20);
  assert.equal(matchProgram(find("MBS", "7310301"), c00)!.triple.raw, 27);
  assert.equal(matchProgram(find("TCT", "7140209"), c00)!.triple.raw, 20);
  assert.equal(matchProgram(find("TCT", "7220201"), c00), null);
  assert.equal(matchProgram(find("GHA", "GHA01"), c00), null);
});

test("mức khả năng", () => assert.deepEqual([1.5, 0, -0.01, -1.5, -1.51].map(levelOf), ["high", "fit", "reach", "reach", "hard"]));

test("đọc điểm gõ tay", () => {
  assert.deepEqual(["8,25", " 7.5 ", "10", "10.5", "", "-1", "abc"].map(parseScore), [8.25, 7.5, 10, null, null, null, null]);
});

test("dữ liệu điểm chuẩn hợp lệ", () => {
  assert.equal(CUTOFF_SCHOOLS.length, 14);
  for (const p of CUTOFF_PROGRAMS) {
    assert.ok(p.name && p.cutoff >= 15 && p.cutoff <= 30, `${p.id} ${p.name} ${p.cutoff}`);
    assert.ok(p.previous === undefined || (p.previous >= 15 && p.previous <= 30), p.id);
  }
  for (const s of CUTOFF_SCHOOLS) {
    assert.match(s.source, /^https:\/\//);
    const codes = s.rows.trim().split("\n").map((l) => l.split("|")[0]).filter(Boolean);
    assert.equal(new Set(codes).size, codes.length, `${s.code}: trùng mã ngành`);
  }
  // Điểm sàn của Bộ năm 2026: không ngành y, dược, luật nào được thấp hơn.
  for (const p of CUTOFF_PROGRAMS) {
    if (/^(7720101|7720501)/.test(p.code)) assert.ok(p.cutoff >= 22, p.id);
    if (/^(7720201|738)/.test(p.code)) assert.ok(p.cutoff >= 20, p.id);
    if (/^(7720301|7720601)/.test(p.code)) assert.ok(p.cutoff >= 18, p.id);
  }
});

test("health majors without listed combinations need chemistry or biology", () => {
  const program = CUTOFF_PROGRAMS.find((p) => p.schoolCode === "DKC" && p.code === "7720101")!;
  const at = (a: "li" | "hoa") => matchProgram(program, buildTriples({ toan: 9, van: 9, e1: { subject: a, score: 9 }, e2: { subject: "anh", score: 9 } }, "KV3", "none"));
  assert.equal(at("li"), null);
  assert.ok(at("hoa")!.triple.subjects.includes("hoa"));
});
