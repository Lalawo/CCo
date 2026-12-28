import assert from "node:assert/strict";
import test from "node:test";
import { outcomeOf, readSurvey } from "./survey.ts";

test("outcomes are read from what schools really write", () => {
  assert.deepEqual(["Có việc làm", "Đi làm", "chưa có việc", "Đang tìm việc", "Học cao học", "Không tìm việc", "Nghĩa vụ quân sự", "employed", "???"].map(outcomeOf),
    ["employed", "employed", "seeking", "seeking", "further_study", "not_seeking", "military", "employed", null]);
});
test("a pasted table: header skipped, unknown lines returned, field only for people at work", () => {
  assert.deepEqual(readSurvey("Mã SV\tKết quả\tĐúng ngành\nSV1\tCó việc\tĐúng\nSV2\tCó việc\tTrái ngành\r\nSV3,Học tiếp,có\nSV4;Có việc\nSV5\tkhông rõ\n"), {
    rows: [{ student_code: "SV1", status: "employed", same_field: true }, { student_code: "SV2", status: "employed", same_field: false }, { student_code: "SV3", status: "further_study", same_field: null }, { student_code: "SV4", status: "employed", same_field: null }],
    bad: ["SV5\tkhông rõ"],
  });
});
