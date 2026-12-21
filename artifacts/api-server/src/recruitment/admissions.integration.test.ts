/**
 * Tuyển sinh hợp nhất (ADS-11..14) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0011 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
delete process.env.SMTP_HOST;

const SCHOOL = "Trường Tuyển Sinh Kiểm Thử";
let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });

async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(as ? { "x-test-user": as } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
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

  await pool.query(`truncate users restart identity cascade`);
  await pool.query(`delete from school_memberships where user_id like 'test_%'`);
  const old = await pool.query(`select id from schools where name = $1`, [SCHOOL]);
  for (const { id } of old.rows) {
    await pool.query(`delete from admission_inquiries where school_id = $1`, [id]);
    await pool.query(`delete from admission_scores where school_id = $1`, [id]);
    await pool.query(`delete from admission_quotas where admission_cycle_id in (select id from admission_cycles where school_id = $1)`, [id]);
    await pool.query(`delete from admission_methods where admission_cycle_id in (select id from admission_cycles where school_id = $1)`, [id]);
    await pool.query(`delete from admission_seasons where school_id = $1`, [id]);
    await pool.query(`delete from admission_cycles where school_id = $1`, [id]);
    await pool.query(`delete from students where school_id = $1`, [id]);
    await pool.query(`delete from programs where school_id = $1`, [id]);
    await pool.query(`delete from schools where id = $1`, [id]);
  }
});
after(() => close());

test("admissions: public data, inquiry queue, student activation", { skip: !url }, async () => {
  // ── Setup: school, admin, programs, a published cycle with quota, scores ──
  const [school] = (await query(`insert into schools(name, province, description, type) values ($1, 'Hà Nội', 'Trường kiểm thử', 'university') returning id`, [SCHOOL])).rows;
  const schoolId = school.id as number;
  await call("GET", "/v2/me", "tsadmin");
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_tsadmin', 'SCHOOL_ADMIN')`, [schoolId]);
  const programs = (await query(
    `insert into programs(school_id, program_code, program_name, degree_level) values ($1, '7480201', 'Công nghệ thông tin', 'bachelor'), ($1, '7340101', 'Quản trị kinh doanh', 'bachelor') returning id`, [schoolId])).rows;
  const [cntt, qtkd] = programs.map((p) => p.id as string);
  const [cycle] = (await query(`insert into admission_cycles(school_id, admission_year, cycle_name, status, published_at) values ($1, 2027, 'Đợt 1 năm 2027', 'open', now()) returning id`, [schoolId])).rows;
  const [hidden] = (await query(`insert into admission_cycles(school_id, admission_year, cycle_name, status) values ($1, 2027, 'Đợt nháp', 'draft') returning id`, [schoolId])).rows;
  const [method] = (await query(`insert into admission_methods(admission_cycle_id, method_code, method_name) values ($1, '100', 'Xét điểm thi THPT') returning id`, [cycle.id])).rows;
  await query(`insert into admission_quotas(admission_cycle_id, program_id, method_id, combination_code, quota, minimum_score) values ($1, $2, $3, 'A00', 120, 24.5)`, [cycle.id, cntt, method.id]);
  await query(`insert into admission_scores(school_id, program_id, admission_year, score_type, method_code, method_label, score, scale_maximum, scoring_basis, status, admission_cycle_id)
               values ($1, $2, 2026, 'CUTOFF', '100', 'Điểm thi THPT', 25.1, 30, 'total', 'PUBLISHED', $3), ($1, $4, 2026, 'CUTOFF', '100', 'Điểm thi THPT', 22, 30, 'total', 'UNVERIFIED', $3)`,
    [schoolId, cntt, cycle.id, qtkd]);

  // ── ADS-11/12: public overview ──
  const availability = await call("GET", "/v2/admissions/availability");
  assert.equal(availability.status, 200);
  assert.equal(availability.body.hasPublishedData, true);
  const overview = await call("GET", `/v2/admissions/schools/${schoolId}`);
  assert.equal(overview.status, 200, JSON.stringify(overview.body));
  assert.deepEqual(overview.body.cycles.map((c: any) => c.id), [cycle.id], "draft cycles stay private");
  assert.equal(overview.body.cycles[0].totalQuota, 120);
  assert.equal(overview.body.cycles[0].methods[0].code, "100");
  assert.equal(JSON.stringify(overview.body).includes("minimumScore") || JSON.stringify(overview.body).includes("24.5"), false, "minimum_score is internal");
  assert.equal(overview.body.scores.length, 1, "only PUBLISHED scores are public");
  assert.equal(overview.body.scores[0].score, 25.1);
  assert.equal(overview.body.programs.length, 2);
  assert.equal((await call("GET", "/v2/admissions/schools/999999")).status, 404);
  void hidden;

  // ── ADS-13: inquiries ──
  const inquiry = { name: "Nguyễn Thí Sinh", phone: "0912 345 678", askerRole: "student", graduationYear: 2027, programIds: [cntt], methodCode: "100", question: "Ngành CNTT xét tổ hợp A01 được không ạ?", consent: true };
  assert.equal((await call("POST", `/v2/admissions/schools/${schoolId}/inquiries`, undefined, { ...inquiry, consent: false })).status, 400);
  assert.equal((await call("POST", `/v2/admissions/schools/${schoolId}/inquiries`, undefined, { ...inquiry, question: "ngắn" })).status, 400);
  assert.equal((await call("POST", `/v2/admissions/schools/${schoolId}/inquiries`, undefined, { ...inquiry, programIds: ["00000000-0000-4000-8000-000000000000"] })).status, 400);
  const anonymous = await call("POST", `/v2/admissions/schools/${schoolId}/inquiries`, undefined, { ...inquiry, name: "Phụ huynh", askerRole: "parent", email: "phuhuynh@test.local" });
  assert.equal(anonymous.status, 201, JSON.stringify(anonymous.body));
  assert.equal(anonymous.body.signedIn, false);
  const mine = await call("POST", `/v2/admissions/schools/${schoolId}/inquiries`, "thisinh", inquiry);
  assert.equal(mine.status, 201, JSON.stringify(mine.body));
  assert.equal(mine.body.signedIn, true);
  assert.equal(mine.body.stage, "new");

  const adminNotes = (await query(`select n.type from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_tsadmin' and n.type = 'admission_inquiry'`)).rows;
  assert.equal(adminNotes.length, 2, "school admins hear about every new inquiry");
  const stored = (await query(`select admission_cycle_id, interest, consent_at from admission_inquiries where public_id = $1`, [mine.body.publicId])).rows[0];
  assert.equal(stored.admission_cycle_id, cycle.id, "inquiry attaches to the public cycle");
  assert.equal(stored.interest, "Công nghệ thông tin");
  assert.ok(stored.consent_at);

  assert.equal((await call("GET", `/v2/school/${schoolId}/admission-inquiries`, "thisinh")).status, 403);
  const queue = await call("GET", `/v2/school/${schoolId}/admission-inquiries`, "tsadmin");
  assert.equal(queue.status, 200, JSON.stringify(queue.body));
  assert.equal(queue.body.items.length, 2);
  assert.equal(queue.body.counts.new, 2);
  assert.equal(queue.body.items[0].cycleName, "Đợt 1 năm 2027");
  const searched = await call("GET", `/v2/school/${schoolId}/admission-inquiries?q=Phụ`, "tsadmin");
  assert.equal(searched.body.items.length, 1);

  const reply = await call("PATCH", `/v2/school/${schoolId}/admission-inquiries/${mine.body.publicId}`, "tsadmin", { reply: "Được em nhé, tổ hợp A01 vẫn xét ngành CNTT.", assignedTo: "Cô Lan", nextActionAt: "2027-03-01" });
  assert.equal(reply.status, 200, JSON.stringify(reply.body));
  assert.equal(reply.body.stage, "contacted", "a reply moves a new inquiry forward");
  assert.equal(reply.body.emailDelivery, "not_configured", "the signed-in asker's email gets the reply when SMTP is set");
  const staged = await call("PATCH", `/v2/school/${schoolId}/admission-inquiries/${anonymous.body.publicId}`, "tsadmin", { stage: "appointment" });
  assert.equal(staged.body.stage, "appointment");
  assert.equal(staged.body.emailDelivery, null);
  assert.equal((await call("PATCH", `/v2/school/${schoolId}/admission-inquiries/${mine.body.publicId}`, "tsadmin", { stage: "unknown" })).status, 400);

  const myInquiries = await call("GET", "/v2/me/admission-inquiries", "thisinh");
  assert.equal(myInquiries.status, 200);
  assert.equal(myInquiries.body.length, 1);
  assert.equal(myInquiries.body[0].reply, "Được em nhé, tổ hợp A01 vẫn xét ngành CNTT.");
  assert.equal(myInquiries.body[0].schoolName, SCHOOL);
  const askerNotes = (await query(`select n.link from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_thisinh' and n.type = 'admission_inquiry_replied'`)).rows;
  assert.deepEqual(askerNotes.map((n) => n.link), ["/candidate/admission-inquiries"]);
  assert.equal((await call("GET", "/v2/me/admission-inquiries")).status, 401);

  // ── ADS-11: cycles with computed counts, and linking a legacy season ──
  const [season] = (await query(`insert into admission_seasons(school_id, name, status, start_date, end_date) values ($1, 'Mùa cũ 2027', 'active', '2027-01-01', '2027-08-01') returning id`, [schoolId])).rows;
  await query(`insert into admission_inquiries(school_id, season_id, name, phone, note) values ($1, $2, 'Người hỏi cũ', '0900000000', 'Câu hỏi từ mùa cũ')`, [schoolId, season.id]);
  const cycles = await call("GET", `/v2/school/${schoolId}/admission-cycles`, "tsadmin");
  assert.equal(cycles.status, 200, JSON.stringify(cycles.body));
  const open = cycles.body.cycles.find((c: any) => c.id === cycle.id);
  assert.equal(open.quota, 120);
  assert.equal(open.inquiries, 2);
  assert.equal(open.publishedScores, 1);
  assert.equal(cycles.body.legacySeasons.length, 1);
  const linked = await call("POST", `/v2/school/${schoolId}/admission-seasons/${season.id}/link`, "tsadmin", { cycleId: cycle.id });
  assert.equal(linked.status, 200, JSON.stringify(linked.body));
  assert.equal(linked.body.inquiriesMoved, 1);
  assert.equal((await call("GET", `/v2/school/${schoolId}/admission-cycles`, "tsadmin")).body.cycles.find((c: any) => c.id === cycle.id).inquiries, 3);
  assert.equal((await call("POST", `/v2/school/${schoolId}/admission-seasons/${season.id}/link`, "tsadmin", { cycleId: "00000000-0000-4000-8000-000000000000" })).status, 404);

  // ── ADS-14: student accounts ──
  await query(`insert into students(school_id, student_code, full_name, email, major, graduation_year) values
    ($1, 'TS001', 'Sinh Viên Một', 'svmot@test.local', 'Công nghệ thông tin', 2028),
    ($1, 'TS002', 'Sinh Viên Hai', 'svhai@test.local', 'Quản trị kinh doanh', 2028)`, [schoolId]);
  const accounts = await call("GET", `/v2/school/${schoolId}/student-accounts`, "tsadmin");
  assert.equal(accounts.status, 200, JSON.stringify(accounts.body));
  assert.deepEqual(accounts.body.counts, { total: 2, activated: 0, invited: 0, notInvited: 2 });
  const invite = await call("POST", `/v2/school/${schoolId}/student-accounts/invite`, "tsadmin", { allNotInvited: true });
  assert.equal(invite.status, 200, JSON.stringify(invite.body));
  assert.equal(invite.body.invited, 2);
  assert.equal(invite.body.delivery.not_configured, 2);
  const again = await call("POST", `/v2/school/${schoolId}/student-accounts/invite`, "tsadmin", { studentIds: accounts.body.items.map((s: any) => s.id) });
  assert.equal(again.body.invited, 0, "no second invite within 3 days");
  assert.equal(again.body.skippedRecent, 2);
  assert.equal((await call("POST", `/v2/school/${schoolId}/student-accounts/invite`, "tsadmin", {})).status, 400);

  // Signing in with the school email links the record and verifies the education.
  const me = await call("GET", "/v2/me", "svmot");
  assert.equal(me.status, 200, JSON.stringify(me.body));
  const linkedStudent = (await query(`select s.activated_user_id, p.student_id, u.account_type from students s join users u on u.id = s.activated_user_id join candidate_profiles p on p.user_id = u.id where s.email = 'svmot@test.local'`)).rows[0];
  assert.ok(linkedStudent, "student record is linked to the account");
  assert.equal(linkedStudent.account_type, "student");
  assert.ok(linkedStudent.student_id);
  const education = (await query(`select e.verified_by_school, e.verification_status, e.major from candidate_educations e join candidate_profiles p on p.id = e.profile_id join users u on u.id = p.user_id where u.auth_provider_id = 'test_svmot'`)).rows;
  assert.equal(education.length, 1);
  assert.equal(education[0].verified_by_school, true);
  assert.equal(education[0].verification_status, "verified");
  await call("GET", "/v2/me", "svmot");
  assert.equal((await query(`select count(*)::int as n from candidate_educations e join candidate_profiles p on p.id = e.profile_id join users u on u.id = p.user_id where u.auth_provider_id = 'test_svmot'`)).rows[0].n, 1, "activation runs once");
  const activated = await call("GET", `/v2/school/${schoolId}/student-accounts?status=activated`, "tsadmin");
  assert.deepEqual(activated.body.items.map((s: any) => s.studentCode), ["TS001"]);
  assert.equal(activated.body.counts.activated, 1);

  // ── Rate limit: at most 10 inquiries an hour from one address ──
  let limited = 0;
  for (let i = 0; i < 10; i++) {
    const r = await call("POST", `/v2/admissions/schools/${schoolId}/inquiries`, undefined, { ...inquiry, name: `Thí sinh ${i}` });
    if (r.status === 429) limited++;
  }
  assert.ok(limited > 0, "the inquiry form is rate limited");
});
