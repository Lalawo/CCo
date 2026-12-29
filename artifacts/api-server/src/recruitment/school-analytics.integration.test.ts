/**
 * Thống kê của trường (specs/10-thong-ke-tuyen-dung.md, phần C) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0033 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import { vietnamToday } from "./analytics-kpi";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
delete process.env.SMTP_HOST;

const NAMES = ["Trường Thống Kê Kiểm Thử", "Trường Khác Thống Kê Kiểm Thử"];
let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });

async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0", "x-cc-visit": `${randomUUID()};zalo`, ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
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
  await query(`truncate users, job_postings, internship_terms, students restart identity cascade`);
  await query(`delete from companies where tax_code like '99%'`);
  await query(`delete from school_memberships where user_id like 'test_%'`);
  for (const t of ["admission_inquiries", "programs"]) await query(`delete from ${t} where school_id in (select id from schools where name = any($1))`, [NAMES]);
  await query(`delete from schools where name = any($1)`, [NAMES]);
});
after(() => close());

test("school analytics: internships, student careers, admissions, own postings, isolation", { skip: !url }, async () => {
  const today = vietnamToday(), range = `from=${today}&to=${today}`;
  const [mine, other] = (await query(`insert into schools(name, province, description, type, profile_verification_status) values ($1, 'Hà Nội', 'Kiểm thử', 'university', 'verified'), ($2, 'Hà Nội', 'Kiểm thử', 'university', 'verified') returning id`, NAMES)).rows.map((r) => r.id as number);
  const students = ["s1", "s2", "s3", "s4", "s5"];
  for (const who of ["dean", "officer", "otherdean", "boss", ...students]) await call("GET", "/v2/me", who);
  for (const who of students) assert.equal((await call("POST", "/v2/me/onboarding", who, { accountType: "student" })).status, 200);
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_dean', 'SCHOOL_ADMIN'), ($1, 'test_officer', 'ADMISSION_OFFICER'), ($2, 'test_otherdean', 'SCHOOL_ADMIN')`, [mine, other]);
  // s1–s4 are this school's own records, s5 only declared the school; one more student never opened an account.
  await query(`insert into students(school_id, student_code, full_name, email, major, graduation_year, activated_user_id)
    select $1, upper(split_part(u.email, '@', 1)), u.full_name, u.email, case when u.email < 's3' then 'Công nghệ thông tin' else 'Kế toán' end, 2027, u.id from users u where u.email in ('s1@test.local', 's2@test.local', 's3@test.local', 's4@test.local')`, [mine]);
  await query(`insert into students(school_id, student_code, full_name, email, major) values ($1, 'S99', 'Chưa Kích Hoạt', 's99@test.local', 'Kế toán')`, [mine]);
  for (const who of students) await call("GET", "/v2/me/profile", who);
  await query(`insert into candidate_profiles(user_id) select id from users where email ~ '^s[1-5]@' on conflict do nothing`);
  await query(`insert into candidate_educations(profile_id, school_id, school_name, major, end_year) select cp.id, $1, 'x', 'Marketing', 2026 from candidate_profiles cp join users u on u.id = cp.user_id where u.email = 's5@test.local'`, [mine]);
  // The same person also declaring the school is still one person.
  await query(`insert into candidate_educations(profile_id, school_id, school_name, major, end_year) select cp.id, $1, 'x', 'CNTT', 2027 from candidate_profiles cp join users u on u.id = cp.user_id where u.email = 's1@test.local'`, [mine]);

  // ── Thực tập ──
  const company = (await call("POST", "/v2/employer/companies", "boss", { name: "Công ty Thống Kê Trường", taxCode: "9900000201", industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử thống kê." })).body.id as number;
  await query(`update companies set status = 'active' where id = $1`, [company]);
  const term = (await query(`insert into internship_terms(school_id, name, academic_year, semester, kind, registration_deadline, start_date, end_date, min_weeks, status, contact_name, contact_email)
    values ($1, 'Thực tập HK2', '2026-2027', 'HK2', 'graduation', current_date + 10, current_date + 20, current_date + 120, 10, 'open', 'Phòng QHDN', 'a@truong.test') returning id, public_id`, [mine])).rows[0];
  const register = async (who: string, status: string, placement?: string, extra: { score?: number; hire?: string; final?: number } = {}) => {
    const reg = (await query(`insert into internship_registrations(term_id, profile_id, student_id, route, available_from, available_to, work_schedule, status, emergency_contact, submitted_at)
      select $1, cp.id, s.id, 'self_arranged', current_date, current_date + 100, 'full_time', $3, '{}', now() - interval '1 minute' from candidate_profiles cp join users u on u.id = cp.user_id left join students s on s.activated_user_id = u.id where u.email = $2 returning id, profile_id`, [term.id, `${who}@test.local`, status])).rows[0];
    if (!placement) return;
    const pl = (await query(`insert into internship_placements(registration_id, term_id, school_id, profile_id, route, company_id, company_name, position, work_address, job_description, start_date, end_date, work_schedule, mentor_name, mentor_email, status, school_decided_at, company_decided_at)
      values ($1, $2, $3, $4, 'self_arranged', $5, 'Công ty Thống Kê Trường', 'Thực tập sinh', 'Hà Nội', 'Mô tả', current_date, current_date + 90, 'full_time', 'HD', 'hd@test.local', $6, now(), now()) returning id`, [reg.id, term.id, mine, reg.profile_id, company, placement])).rows[0].id;
    if (extra.score) await query(`insert into internship_evaluations(placement_id, criteria_scores, score, hire_recommendation, evaluator_name, evaluator_email, submitted_at) values ($1, '{}', $2, $3, 'HD', 'hd@test.local', now())`, [pl, extra.score, extra.hire]);
    if (extra.final) await query(`insert into internship_grades(placement_id, final_score, letter_grade, published_at) values ($1, $2, 'A', now())`, [pl, extra.final]);
  };
  await register("s1", "completed", "completed", { score: 9, hire: "yes", final: 8.5 });
  await register("s2", "placed", "confirmed");
  await register("s3", "eligible", "pending");
  await register("s4", "submitted");

  const interns = (await call("GET", `/school/analytics/internships?${range}`, "dean")).body;
  assert.deepEqual(interns.steps.map((s: any) => s.count), [4, 3, 3, 2, 1, 1], JSON.stringify(interns.totals));
  assert.deepEqual([interns.totals.placement_rate, interns.totals.completion_rate, interns.totals.unplaced, interns.totals.average_final_score, interns.totals.recommendation_rate, interns.totals.hired_by_host], [66.67, 50, 1, 8.5, 100, 0]);
  assert.equal(interns.by_major.reduce((n: number, m: any) => n + m.registered, 0), 4);
  assert.deepEqual([interns.by_company[0].confirmed, interns.by_company[0].completed], [2, 1]);
  assert.equal((await call("GET", `/school/analytics/internships?from=2020-01-01&to=2020-01-31`, "dean")).body.totals.registered, 0);
  assert.equal((await call("GET", `/school/analytics/internships?from=2020-01-01&to=2020-01-31&term_id=${term.public_id}`, "dean")).body.totals.registered, 4, "chọn đợt thì lấy cả đợt");
  assert.equal((await call("GET", `/school/analytics/internships?${range}&term_id=${term.public_id}`, "otherdean")).body.totals.registered, 0, "đợt của trường khác không cho ra số liệu");

  // ── Việc làm của sinh viên ──
  const job = async (as: string, path: string, extra = {}) => {
    const made = await call("POST", path, as, { kind: "job", title: "Lập trình viên mới ra trường", provinceId: 1, level: "fresher", workMode: "onsite", description: "Phát triển phần mềm cùng đội kỹ thuật của đơn vị.", requirements: "Biết lập trình cơ bản.", ...extra });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    assert.equal((await call("POST", `/v2/employer/job-postings/${made.body.publicId}/status`, as, { status: "published" })).body.status, "published");
    return made.body.publicId as string;
  };
  const j1 = await job("boss", `/v2/employer/companies/${company}/job-postings`), j2 = await job("boss", `/v2/employer/companies/${company}/job-postings`), own = await job("dean", `/v2/school/${mine}/job-postings`, { headcount: 1 });
  const apply = async (who: string, id: string) => (await call("POST", `/v2/job-postings/${id}/apply`, who, {})).body.publicId as string;
  const s1 = await apply("s1", j1); await apply("s1", j2); await apply("s2", j1); const s5 = await apply("s5", own);
  assert.equal((await call("PATCH", `/v2/employer/applications/${s1}`, "boss", { status: "hired" })).status, 200);
  assert.equal((await call("PATCH", `/v2/employer/applications/${s5}`, "dean", { status: "offer_sent" })).status, 200);
  const careers = (await call("GET", `/school/analytics/careers?${range}`, "dean")).body;
  assert.deepEqual([careers.totals.students_with_profile, careers.totals.applications, careers.totals.applied, careers.totals.offered, careers.totals.hired, careers.totals.started, careers.totals.hire_rate], [5, 4, 3, 2, 1, 0, 33.33], JSON.stringify(careers.totals));
  assert.deepEqual(careers.by_major.map((m: any) => [m.major, m.applied, m.students_with_profile]).sort(), [["Công nghệ thông tin", 2, 2], ["Marketing", 1, 1]]);
  assert.equal(careers.by_company[0].hired, 1);
  // Người nộp hồ sơ từ trước được tuyển trong kỳ: là một người được tuyển, nhưng không nâng tỷ lệ của những người nộp trong kỳ.
  await query(`update job_applications set applied_at = applied_at - interval '60 days' where public_id = $1`, [s1]);
  await query(`update application_milestones set reached_at = reached_at - interval '60 days' where event_name = 'application_submitted' and application_id = (select id from job_applications where public_id = $1)`, [s1]);
  const later = (await call("GET", `/school/analytics/careers?${range}`, "dean")).body.totals;
  assert.deepEqual([later.hired, later.hire_rate], [1, 0]);
  await query(`update job_applications set applied_at = now() where public_id = $1`, [s1]);
  await query(`update application_milestones set reached_at = now() where event_name = 'application_submitted' and application_id = (select id from job_applications where public_id = $1)`, [s1]);
  assert.deepEqual([careers.by_month.length, careers.by_month[5].applied, careers.by_month[5].hired], [6, 3, 1]);
  const placedNow = (await call("GET", `/school/analytics/internships?${range}`, "dean")).body;
  assert.deepEqual([placedNow.by_month.length, placedNow.by_month[5].registered, placedNow.by_month[5].confirmed], [6, placedNow.totals.registered, placedNow.totals.confirmed]);
  assert.equal(placedNow.waiting_now["0_3"], placedNow.totals.unplaced);
  assert.equal((await call("GET", `/school/analytics/internships?${range}`, "dean")).body.totals.hired_by_host, 1, "thực tập xong được chính nơi đó tuyển");

  // ── Tuyển sinh: thí sinh bỏ cuộc vẫn được tính ở các bước đã qua ──
  const program = (await query(`insert into programs(school_id, program_code, program_name, degree_level, training_type, status, hierarchy_level) values ($1, '7480201', 'Công nghệ thông tin', 'bachelor', 'regular', 'active', 1) returning id`, [mine])).rows[0].id;
  const ask = async (name: string, source: string) => {
    const row = (await query(`insert into admission_inquiries(school_id, name, phone, source, program_ids) values ($1, $2, '0900000000', $3, array[$4::uuid]) returning public_id`, [mine, name, source, program])).rows[0];
    return (stage: string) => call("PATCH", `/v2/school/${mine}/admission-inquiries/${row.public_id}`, "officer", { stage });
  };
  const [q1, q2, , q4] = [await ask("A", "school_page"), await ask("B", "school_page"), await ask("C", "scores"), await ask("D", "scores")];
  assert.equal((await q1("enrolled")).status, 200);
  await q2("applied"); await q2("dropped");
  await q4("admitted"); await q4("contacted");
  const admissions = (await call("GET", `/school/analytics/admissions?${range}`, "officer")).body;
  assert.deepEqual(admissions.steps.map((s: any) => s.count), [4, 3, 2, 1, 1], JSON.stringify(admissions.totals));
  assert.deepEqual([admissions.totals.dropped, admissions.totals.appointment, admissions.totals.waiting_now, admissions.totals.enrollment_rate, admissions.totals.average_reply_hours], [1, 0, 1, 25, null]);
  assert.deepEqual(admissions.by_source.map((r: any) => [r.source, r.inquiries]).sort(), [["school_page", 2], ["scores", 2]]);
  assert.equal(admissions.by_program[0].inquiries, 4);
  assert.deepEqual([admissions.by_month.length, admissions.by_month[5].inquiries, admissions.by_month[5].enrolled, admissions.waiting_ages["0_3"]], [6, 4, 1, 1]);

  // ── Sự kiện ──
  const event = (await query(`insert into org_events(school_id, slug, title, event_type, mode, starts_at, ends_at, capacity, description, status) values ($1, $2, 'Ngày hội việc làm', 'job_fair', 'onsite', now(), now() + interval '2 hours', 10, 'x', 'published') returning id`, [mine, `su-kien-${randomUUID()}`])).rows[0].id;
  await query(`insert into org_event_registrations(event_id, user_id, full_name, email) select $1, id, full_name, email from users where email in ('s1@test.local', 's2@test.local')`, [event]);
  const events = (await call("GET", `/school/analytics/activities?${range}`, "dean")).body;
  assert.deepEqual([events.totals.events, events.totals.registrations, events.totals.fill_rate, events.totals.attended], [1, 2, 20, null]);

  // ── Tổng quan khớp với từng phần; tin của trường dùng chung cách tính với doanh nghiệp ──
  const overview = (await call("GET", `/school/analytics/overview?${range}`, "dean")).body;
  assert.deepEqual([overview.students.total_students, overview.students.activated_students, overview.students.activation_rate, overview.students.students_with_profile], [5, 4, 80, 5]);
  assert.deepEqual([overview.internships.confirmed, overview.careers.hired, overview.admissions.enrolled, overview.events.registrations, overview.postings.total_applications, overview.postings.offers_sent], [2, 1, 1, 2, 1, 1]);
  const recruitment = (await call("GET", `/school/analytics/recruitment/overview?${range}`, "dean")).body;
  assert.deepEqual([recruitment.school_id, recruitment.current.total_jobs, recruitment.overview.total_applications], [mine, 1, 1]);
  const owned = (await call("GET", `/school/analytics/recruitment/jobs?${range}`, "dean")).body.items;
  assert.deepEqual(owned.map((j: any) => j.job_id), [own]);
  assert.equal((await call("GET", `/school/analytics/recruitment/candidates?${range}`, "dean")).body.by_source[0].source, "zalo");
  assert.equal((await call("GET", `/school/analytics/recruitment/efficiency?${range}`, "dean")).body.efficiency.total_cost, null);
  assert.equal((await call("GET", `/school/analytics/recruitment/overview?${range}&job_id=${j1}`, "dean")).status, 404);
  const listed = (await call("GET", `/admin/analytics/schools?${range}&q=${encodeURIComponent("thong ke kiem thu")}`)).body.items;
  const row = listed.find((r: any) => r.school_id === mine);
  assert.deepEqual([row.internships.confirmed, row.careers.hired, row.admissions.inquiries], [2, 1, 4]);
  assert.deepEqual((await call("GET", `/admin/analytics/school/${mine}/overview?${range}`)).body.internships, overview.internships);

  const compared = (await call("GET", `/admin/analytics/benchmark/school/${mine}?${range}`)).body.items;
  const placed = compared.find((x: any) => x.key === "placement_rate");
  assert.deepEqual([placed.own, placed.peer], [overview.internships.placement_rate, null], "chưa đủ ba trường khác thì không có mặt bằng");

  // ── Tách dữ liệu ──
  for (const path of ["overview", "internships", "careers", "admissions", "activities", "filters", "recruitment/overview", "recruitment/dashboard", "recruitment/jobs", "recruitment/funnel", "recruitment/events"]) {
    assert.equal((await call("GET", `/school/analytics/${path}?${range}`)).status, 401, path);
    assert.equal((await call("GET", `/school/analytics/${path}?${range}`, "s1")).status, 403, path);
    assert.equal((await call("GET", `/school/analytics/${path}?${range}&school_id=${mine}`, "otherdean")).status, 403, path);
    const theirs = await call("GET", `/school/analytics/${path}?${range}`, "otherdean");
    assert.equal(theirs.status, 200, path);
    assert.equal(JSON.stringify(theirs.body).includes(own), false, path);
    if (path !== "admissions") assert.equal((await call("GET", `/school/analytics/${path}?${range}`, "officer")).status, 403, `cán bộ tuyển sinh chỉ xem phần tuyển sinh: ${path}`);
  }
  const empty = (await call("GET", `/school/analytics/overview?${range}`, "otherdean")).body;
  assert.deepEqual([empty.internships.registered, empty.careers.students_with_profile ?? empty.students.students_with_profile, empty.admissions.inquiries, empty.postings.total_applications, empty.internships.placement_rate], [0, 0, 0, 0, null]);
});
