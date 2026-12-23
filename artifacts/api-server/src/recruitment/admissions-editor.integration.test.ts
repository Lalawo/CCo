/**
 * Bàn làm việc tuyển sinh của trường (ADS-15..19) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0020 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
delete process.env.SMTP_HOST;

const NAMES = ["Trường Bàn Tuyển Sinh", "Trường Khác Bàn Tuyển Sinh"];
let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });

async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const textBody = await response.text();
  return { status: response.status, body: textBody ? JSON.parse(textBody) : null };
}

before(async () => {
  if (!url) return;
  const { createRecruitmentRouter } = await import("./index");
  const { pool } = await import("@workspace/db");
  const router = createRecruitmentRouter(async (req) => {
    const id = req.header("x-test-user");
    return id ? { authId: `test_${id}`, loadProfile: async () => ({ email: `${id}@test.local`, emailVerified: true, fullName: `User ${id}`, avatarUrl: null }) } : null;
  });
  const app = express();
  app.use(express.json());
  app.use("/api", router);
  const server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = async () => { server.close(); await pool.end(); };
  query = (sql, params) => pool.query(sql, params as any[]);
  await query(`truncate users restart identity cascade`);
  await query(`delete from school_memberships where user_id like 'test_%'`);
  for (const { id } of (await query(`select id from schools where name = any($1)`, [NAMES])).rows) {
    for (const t of ["admission_scores", "admission_score_source_hosts", "audit_logs"]) await query(`delete from ${t} where school_id = $1`, [id]);
    for (const t of ["admission_quotas", "admission_methods"]) await query(`delete from ${t} where admission_cycle_id in (select id from admission_cycles where school_id = $1)`, [id]);
    for (const t of ["admission_cycles", "programs"]) await query(`delete from ${t} where school_id = $1`, [id]);
    await query(`delete from schools where id = $1`, [id]);
  }
});
after(() => close());

test("admission editor: template, methods, quota grid, scores, publish, access", { skip: !url }, async () => {
  const schools = (await query(`insert into schools(name, province, description, type) values ($1, 'Hà Nội', 'Kiểm thử', 'university'), ($2, 'Hà Nội', 'Kiểm thử', 'university') returning id`, NAMES)).rows;
  const [mine, other] = schools.map((s) => s.id as number);
  for (const who of ["edadmin", "edofficer", "edother", "edstranger"]) await call("GET", "/v2/me", who);
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_edadmin', 'SCHOOL_ADMIN'), ($1, 'test_edofficer', 'ADMISSION_OFFICER'), ($2, 'test_edother', 'SCHOOL_ADMIN')`, [mine, other]);
  const root = `/v2/school/${mine}/admission-editor`;

  // Quyền: người lạ và trường khác bị chặn, cán bộ tuyển sinh làm được.
  for (const who of ["edstranger", "edother"]) assert.equal((await call("GET", `${root}/programs`, who)).status, 403);
  assert.equal((await call("GET", `${root}/programs`)).status, 401);
  assert.equal((await call("GET", `/v2/school/${mine}/admission-inquiries`, "edofficer")).status, 200, "cán bộ tuyển sinh đọc được hàng chờ tư vấn");
  assert.equal((await call("GET", `/v2/school/${mine}/student-accounts`, "edofficer")).status, 403, "vai này không mở thêm danh sách sinh viên");

  const added = await call("POST", `${root}/programs`, "edofficer", { items: [{ code: "7480201", name: "Công nghệ thông tin" }, { code: "7340101", name: "Quản trị kinh doanh" }, { code: "7480201", name: "Trùng mã" }] });
  assert.deepEqual([added.status, added.body.created, added.body.skipped], [201, 2, 1]);
  const programs = (await call("GET", `${root}/programs`, "edadmin")).body as { id: string; code: string }[];
  const cntt = programs.find((p) => p.code === "7480201")!.id, qtkd = programs.find((p) => p.code === "7340101")!.id;

  // ADS-15/16: tạo từ mẫu; trọng số phương thức kết hợp phải bằng 1.
  const template = (weight: number) => ({
    cycleName: "Đại học chính quy", admissionYear: 2027, details: { hotline: "024 1234 5678", milestones: [{ label: "Nhận hồ sơ", date: "2027-03-01", endDate: "2027-05-31" }] },
    methods: [{ code: "100", name: "Điểm thi tốt nghiệp THPT", details: { scaleMaximum: 30 } }, { code: "600", name: "Phương thức kết hợp", details: { components: [{ label: "Thi THPT", weight: 0.6 }, { label: "Học bạ", weight }] } }],
  });
  assert.equal((await call("POST", `${root}/cycles`, "edofficer", template(0.3))).status, 400);
  const created = await call("POST", `${root}/cycles`, "edofficer", template(0.4));
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal((await call("POST", `${root}/cycles`, "edofficer", template(0.4))).status, 409, "trùng tên trong năm");
  const cycle = `${root}/cycles/${created.body.cycle.id}`;
  const [m100, m600] = created.body.methods;
  assert.equal((await call("GET", `/v2/school/${other}/admission-editor/cycles/${created.body.cycle.id}`, "edother")).status, 404, "không đọc được đợt của trường khác");

  // Hoán đổi mã và thứ tự không vướng ràng buộc duy nhất.
  const swapped = await call("PUT", `${cycle}/methods`, "edadmin", { methods: [{ ...m600, code: "100" }, { ...m100, code: "600" }] });
  assert.equal(swapped.status, 200, JSON.stringify(swapped.body));
  assert.deepEqual(swapped.body.methods.map((m: any) => [m.id, m.code]), [[m600.id, "100"], [m100.id, "600"]]);
  await call("PUT", `${cycle}/methods`, "edadmin", { methods: [m100, m600] });

  // ADS-19: thiếu mục bắt buộc thì chưa công bố được và chưa ra trang công khai.
  const early = await call("POST", `${cycle}/publish`, "edadmin", { publish: true });
  assert.equal(early.status, 409);
  assert.match(early.body.error, /thời gian nhận hồ sơ.*đối tượng.*chỉ tiêu/);

  // ADS-17: bảng chỉ tiêu.
  const rows = [
    { programId: cntt, methodId: m100.id, quota: 120, combinations: ["a00", "A01"], tuitionAmount: 32000000, tuitionPeriod: "năm" },
    { programId: qtkd, methodId: m600.id, quota: 80, combinations: [] },
  ];
  assert.equal((await call("PUT", `${cycle}/quotas`, "edadmin", { rows: [rows[0], rows[0]] })).status, 400, "dòng trùng");
  const saved = await call("PUT", `${cycle}/quotas`, "edadmin", { rows });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.deepEqual(saved.body.quotas.find((q: any) => q.programId === cntt).combinations, ["A00", "A01"]);
  assert.equal((await call("PUT", `${cycle}/methods`, "edadmin", { methods: [m600] })).status, 409, "không xóa phương thức đang có chỉ tiêu");
  await query(`update admission_quotas set review_status = 'approved', verification_status = 'verified' where admission_cycle_id = $1`, [created.body.cycle.id]);
  const resaved = await call("PUT", `${cycle}/quotas`, "edadmin", { rows: saved.body.quotas.map((q: any) => (q.programId === cntt ? { ...q, quota: 130 } : q)) });
  assert.equal(resaved.status, 200, JSON.stringify(resaved.body));
  const review = (await query(`select program_id, review_status from admission_quotas where admission_cycle_id = $1`, [created.body.cycle.id])).rows;
  assert.equal(review.find((r) => r.program_id === cntt).review_status, "pending", "sửa chỉ tiêu thì phải duyệt lại");
  assert.equal(review.find((r) => r.program_id === qtkd).review_status, "approved", "dòng không đổi giữ nguyên");

  const patched = await call("PATCH", cycle, "edofficer", { startDate: "2027-03-01", endDate: "2027-07-31", details: { audience: "Thí sinh tốt nghiệp THPT" } });
  assert.equal(patched.status, 200, JSON.stringify(patched.body));
  assert.deepEqual([patched.body.issues, patched.body.cycle.details.hotline], [[], "024 1234 5678"], "sửa một mục không xóa mục khác");
  assert.equal((await call("PATCH", cycle, "edofficer", { endDate: "2027-01-01" })).status, 400);
  const blank = await call("PATCH", cycle, "edofficer", { details: { scholarships: "Học bổng ____% học phí" } });
  assert.equal(blank.body.issues.length, 1, "chỗ trống của mẫu chưa điền");
  await call("PATCH", cycle, "edofficer", { details: { scholarships: "Học bổng 50% học phí" } });
  assert.equal((await call("GET", `/v2/admissions/schools/${mine}`)).body.cycles.length, 0, "bản nháp không ra ngoài");
  assert.equal((await call("POST", `${cycle}/publish`, "edadmin", { publish: true })).status, 200);
  const open = (await call("GET", `/v2/admissions/schools/${mine}`)).body.cycles[0];
  assert.deepEqual([open.totalQuota, open.endDate, open.methods.length, open.details.milestones.length], [210, "2027-07-31", 2, 1]);
  assert.equal((await call("DELETE", cycle, "edadmin")).status, 409, "đợt đang công bố không xóa được");

  // Sao chép: giữ nội dung, bỏ ngày cũ, luôn là bản nháp.
  const copy = await call("POST", `${root}/cycles`, "edadmin", { cycleName: "Đại học chính quy", admissionYear: 2028, copyFrom: created.body.cycle.id });
  assert.equal(copy.status, 201, JSON.stringify(copy.body));
  assert.deepEqual([copy.body.methods.length, copy.body.quotas.length, copy.body.cycle.isPublic, copy.body.cycle.startDate, copy.body.cycle.details.milestones[0].date ?? null], [2, 2, false, null, null]);
  assert.equal((await call("DELETE", `${root}/cycles/${copy.body.cycle.id}`, "edadmin")).status, 200);

  // ADS-18: điểm nhập vào luôn chờ duyệt, tên miền nguồn mới chỉ là "pending".
  const batch = (cn: number) => ({
    admissionYear: 2026, scoreType: "CUTOFF", methodCode: "100", methodLabel: "Điểm thi tốt nghiệp THPT", scaleMaximum: 30, scoringBasis: "Tổng điểm 3 môn",
    source: { url: "https://tuyensinh.truong-kiem-thu.edu.vn/diem-chuan-2026", title: "Thông báo điểm chuẩn 2026", date: "2026-08-20", excerpt: "Điểm trúng tuyển đợt 1 năm 2026" },
    rows: [{ programId: cntt, score: cn }, { programId: qtkd, combinationCode: "D01", score: 22.75 }],
  });
  assert.equal((await call("PUT", `${root}/scores`, "edadmin", batch(31))).status, 400, "vượt thang");
  const first = await call("PUT", `${root}/scores`, "edofficer", batch(25.5));
  assert.deepEqual([first.status, first.body.created, first.body.hostStatus], [200, 2, "pending"], JSON.stringify(first.body));
  assert.equal((await call("GET", `/v2/admissions/schools/${mine}`)).body.scores.length, 0, "chưa duyệt thì không công khai");
  // ADS-20: trả lại kèm lý do, trường gửi lại, nền tảng duyệt cả bảng cùng tên miền nguồn.
  await call("GET", "/v2/me", "edplatform");
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_edplatform', 'SYSTEM_ADMIN')`, [other]);
  const desk = "/admin/recruitment/admission-scores";
  assert.equal((await call("GET", desk, "edadmin")).status, 403, "trường không tự duyệt điểm của mình");
  const pending = async () => (await call("GET", desk, "edplatform")).body.filter((s: any) => s.schoolId === mine);
  const queue = await pending();
  assert.equal(queue.length, 2);
  const pick = (rowsIn: any[]) => rowsIn.map(({ id, revision }: any) => ({ id, revision }));
  assert.equal((await call("POST", `${desk}/review`, "edplatform", { schoolId: mine, decision: "return", items: pick(queue) })).status, 400, "trả lại phải có lý do");
  assert.equal((await call("POST", `${desk}/review`, "edplatform", { schoolId: mine, decision: "return", note: "Điểm khác thông báo", items: pick(queue) })).status, 200);
  assert.equal((await pending()).length, 0);
  assert.equal((await call("PUT", `${root}/scores`, "edadmin", batch(25.5))).body.updated, 2, "lưu lại là gửi duyệt lại");
  const resent = await pending();
  assert.equal((await call("POST", `${desk}/review`, "edplatform", { schoolId: mine, decision: "approve", items: pick(queue) })).status, 409, "bản đã đổi thì không duyệt theo bản cũ");
  assert.equal((await call("POST", `${desk}/review`, "edplatform", { schoolId: mine, decision: "approve", items: pick(resent) })).status, 200);
  assert.deepEqual((await query(`select status from admission_score_source_hosts where school_id = $1`, [mine])).rows, [{ status: "active" }]);
  assert.equal((await call("GET", `/v2/admissions/schools/${mine}`)).body.scores.length, 2, "duyệt xong thì công khai");
  const again = await call("PUT", `${root}/scores`, "edadmin", batch(25.75));
  assert.deepEqual([again.body.updated, again.body.unchanged], [1, 1], "chỉ điểm bị sửa phải duyệt lại");
  const scores = (await call("GET", `${root}/scores?year=2026`, "edadmin")).body.rows;
  const byProgram = (id: string) => scores.find((s: any) => s.programId === id);
  assert.deepEqual([byProgram(cntt).status, byProgram(cntt).score, byProgram(qtkd).status], ["UNVERIFIED", 25.75, "PUBLISHED"]);
  assert.equal((await call("DELETE", `${root}/scores/${byProgram(qtkd).id}`, "edadmin")).status, 409);
  assert.equal((await call("DELETE", `${root}/scores/${byProgram(cntt).id}`, "edadmin")).status, 200);

  assert.equal((await call("POST", `${cycle}/publish`, "edadmin", { publish: false })).body.cycle.isPublic, false);
  assert.equal((await call("GET", `/v2/admissions/schools/${mine}`)).body.cycles.length, 0, "gỡ xong thì hết công khai");
});
