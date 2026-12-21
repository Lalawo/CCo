/**
 * End-to-end test of the three-party internship flow (spec INT-01 … INT-07, INT-11) against a real PostgreSQL database.
 * Same requirements as recruitment.integration.test.ts: RECRUITMENT_TEST_DATABASE_URL must point at a DISPOSABLE database
 * with every migration in lib/db/drizzle applied. Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
process.env.SMTP_HOST = "";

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

let shared: { school: number; termId: string; companyId: number; placementPublicId: string; sv2Registration: string } | null = null;
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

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

  await query(`truncate users, job_postings, skills restart identity cascade`);
  await query(`delete from companies where tax_code like '98%'`);
  await query(`delete from school_memberships where user_id like 'test_%'`);
  await query(`delete from students where email like '%@test.local'`);
  await query(`delete from schools where name in ('Trường Thực Tập Kiểm Thử', 'Trường Khác Kiểm Thử')`);
});
after(() => close());

test("internship: term, eligibility, self-arranged placement, mentor link, route A from hiring", { skip: !url }, async () => {
  // ── Setup: a school with its administrator, three students in the school's own data, a verified company ──
  const school = (await query(`insert into schools(name, province, description, type) values ('Trường Thực Tập Kiểm Thử', 'Hà Nội', 'Trường dùng cho kiểm thử thực tập', 'university') returning id`)).rows[0].id as number;
  const other = (await query(`insert into schools(name, province, description, type) values ('Trường Khác Kiểm Thử', 'Hà Nội', 'Trường khác', 'university') returning id`)).rows[0].id as number;
  for (const who of ["dean", "outsider", "sv1", "sv2", "sv3", "hr"]) await call("GET", "/v2/me", who);
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_dean', 'SCHOOL_ADMIN'), ($2, 'test_outsider', 'SCHOOL_ADMIN')`, [school, other]);
  await query(`insert into students(school_id, student_code, full_name, email, major, gpa, credits_earned, academic_year_no, date_of_birth) values
    ($1, 'SV001', 'Sinh Viên Một', 'sv1@test.local', 'Công nghệ thông tin', '3.20', 120, 4, '2004-01-15'),
    ($1, 'SV002', 'Sinh Viên Hai', 'school-sv2@test.local', 'Công nghệ thông tin', '3.50', 118, 4, '2004-05-20'),
    ($1, 'SV003', 'Sinh Viên Ba', 'sv3@test.local', 'Công nghệ thông tin', '2.90', 60, 2, '2006-02-02')`, [school]);

  // ── INT-01: the school drafts a term; students only see it once it is open ──
  const termInput = {
    name: "Thực tập tốt nghiệp HK2 2026-2027", academicYear: "2026-2027", semester: "HK2", kind: "graduation",
    registrationDeadline: day(20), startDate: day(30), endDate: day(30 + 7 * 12), minWeeks: 10, minCredits: 100, minGpa: 2.5, gpaScale: 4,
    contactName: "Phòng Quan hệ doanh nghiệp", contactEmail: "qhdn@truong.test",
  };
  assert.equal((await call("POST", `/v2/school/${school}/internship-terms`, "outsider", termInput)).status, 403, "another school's admin cannot create");
  assert.equal((await call("POST", `/v2/school/${school}/internship-terms`, "dean", { ...termInput, minWeeks: 30 })).status, 400, "term shorter than its minimum weeks");
  const term = await call("POST", `/v2/school/${school}/internship-terms`, "dean", termInput);
  assert.equal(term.status, 201, JSON.stringify(term.body));
  const termId = term.body.publicId as string;

  let mine = await call("GET", "/v2/me/internships", "sv1");
  assert.equal(mine.status, 200, JSON.stringify(mine.body));
  assert.equal(mine.body.student.studentCode, "SV001", "school e-mail links the student record automatically");
  assert.equal(mine.body.openTerms.length, 0, "draft terms are hidden");

  assert.equal((await call("POST", `/v2/school/${school}/internship-terms/${termId}/status`, "dean", { status: "open" })).status, 200);
  mine = await call("GET", "/v2/me/internships", "sv1");
  assert.equal(mine.body.openTerms.length, 1);
  assert.equal(mine.body.openTerms[0].eligibility.result, "eligible");
  const outsiderView = await call("GET", "/v2/me/internships", "hr");
  assert.equal(outsiderView.body.openTerms.length, 0, "a person with no link to the school does not see its terms");

  // ── INT-02: conditions come from the school's data ──
  const sv3View = await call("GET", "/v2/me/internships", "sv3");
  assert.equal(sv3View.body.openTerms[0].eligibility.result, "ineligible");
  const registration = {
    route: "self_arranged", availableFrom: day(30), availableTo: day(30 + 7 * 12), workSchedule: "full_time", provinceIds: [], shareGpa: false,
    emergencyContact: { name: "Nguyễn Văn Bố", relation: "Bố", phone: "0912345678" }, commitment: true,
  };
  const ineligible = await call("POST", `/v2/me/internships/terms/${termId}/register`, "sv3", { ...registration, route: "apply" });
  assert.equal(ineligible.status, 400);
  assert.match(ineligible.body.error, /tín chỉ/);

  // ── Route B: the student declares a place they arranged; it needs the minimum weeks ──
  const place = {
    companyName: "Công ty TNHH Phần Mềm Nhỏ", companyTaxCode: "9800000009", workAddress: "12 Duy Tân, Cầu Giấy, Hà Nội", position: "Thực tập sinh lập trình web",
    jobDescription: "Tham gia phát triển và kiểm thử các tính năng của ứng dụng web nội bộ dưới sự hướng dẫn của trưởng nhóm.",
    startDate: day(30), endDate: day(30 + 7 * 12), mentorName: "Lê Hướng Dẫn", mentorTitle: "Trưởng nhóm", mentorEmail: "mentor@phanmemnho.vn",
  };
  assert.equal((await call("POST", `/v2/me/internships/terms/${termId}/register`, "sv1", { ...registration, placement: { ...place, endDate: day(40) } })).status, 400, "shorter than the term minimum");
  assert.equal((await call("POST", `/v2/me/internships/terms/${termId}/register`, "sv1", { ...registration, commitment: false, placement: place })).status, 400, "commitment is required");
  const reg1 = await call("POST", `/v2/me/internships/terms/${termId}/register`, "sv1", { ...registration, placement: place });
  assert.equal(reg1.status, 201, JSON.stringify(reg1.body));
  assert.equal(reg1.body.status, "eligible");
  assert.equal((await call("POST", `/v2/me/internships/terms/${termId}/register`, "sv1", { ...registration, placement: place })).status, 409, "one registration per term");
  assert.equal((await call("POST", `/v2/me/internships/registrations/${reg1.body.publicId}/placement`, "sv1", place)).status, 409, "INT-03: one live placement");

  // ── School review queue with warnings, then approval issues a one-time mentor link ──
  assert.equal((await call("GET", `/v2/school/${school}/internship-placements`, "outsider")).status, 403);
  const queue = await call("GET", `/v2/school/${school}/internship-placements?view=queue`, "dean");
  assert.equal(queue.body.items.length, 1);
  const placement = queue.body.items[0];
  assert.ok(placement.warnings.some((w: string) => /chưa có trên CareerConnect/.test(w)));
  assert.equal((await call("POST", `/v2/school/${school}/internship-placements/${placement.publicId}/decision`, "dean", { decision: "rejected" })).status, 400, "rejecting needs a reason");
  const approved = await call("POST", `/v2/school/${school}/internship-placements/${placement.publicId}/decision`, "dean", { decision: "approved" });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));
  assert.equal(approved.body.status, "pending", "INT-06: still waiting for the company");
  assert.equal(approved.body.emailDelivery, "not_configured");
  const token = String(approved.body.confirmationUrl).split("/xac-nhan-thuc-tap/")[1]!;

  // ── INT-04: the mentor answers through the link without an account ──
  const info = await call("GET", `/v2/internship-confirmations/${token}`);
  assert.equal(info.status, 200, JSON.stringify(info.body));
  assert.equal(info.body.studentName, "User sv1");
  assert.equal(info.body.gpa, undefined, "GPA is not part of the mentor view");
  assert.equal((await call("POST", `/v2/internship-confirmations/${token}`, undefined, { decision: "confirmed", signerName: "Lê Hướng Dẫn", signerTitle: "Trưởng nhóm" })).status, 400, "authority must be confirmed");
  const confirmed = await call("POST", `/v2/internship-confirmations/${token}`, undefined, { decision: "confirmed", signerName: "Lê Hướng Dẫn", signerTitle: "Trưởng nhóm", authority: true, stipendVnd: 3_000_000 });
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body));
  assert.equal(confirmed.body.status, "confirmed");
  assert.equal((await call("GET", `/v2/internship-confirmations/${token}`)).status, 410, "single use");
  mine = await call("GET", "/v2/me/internships", "sv1");
  assert.equal(mine.body.registrations[0].status, "placed");
  assert.equal(mine.body.registrations[0].placements[0].stipendVnd, 3_000_000);

  // ── Route A (INT-05): the student registers "apply", a company hires them, the school approves ──
  assert.equal((await call("POST", "/v2/me/student-link", "sv2", { schoolId: school, studentCode: "SV002", dateOfBirth: "2004-05-21" })).status, 404, "wrong birth date");
  assert.equal((await call("POST", "/v2/me/student-link", "sv2", { schoolId: school, studentCode: "sv002", dateOfBirth: "2004-05-20" })).status, 200);
  assert.equal((await call("POST", "/v2/me/student-link", "sv1", { schoolId: school, studentCode: "SV002", dateOfBirth: "2004-05-20" })).status, 409, "already linked elsewhere");
  const reg2 = await call("POST", `/v2/me/internships/terms/${termId}/register`, "sv2", { ...registration, route: "apply" });
  assert.equal(reg2.status, 201, JSON.stringify(reg2.body));
  await call("PUT", "/v2/me/profile", "sv2", {
    fullName: "Sinh Viên Hai", phone: "0922222222", headline: "Sinh viên CNTT năm cuối", skills: ["Java", "SQL", "Git"],
    educations: [{ schoolId: school, schoolName: "Trường Thực Tập Kiểm Thử", major: "Công nghệ thông tin", degree: "Cử nhân", gpa: 3.5, gpaScale: 4, startYear: 2022, endYear: 2026 }],
  });

  const company = await call("POST", "/v2/employer/companies", "hr", {
    name: "Công ty Nhận Thực Tập", taxCode: "9800000001", industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp kiểm thử luồng thực tập.",
  });
  assert.equal(company.status, 201, JSON.stringify(company.body));
  const companyId = company.body.id as number;
  await query(`update companies set status = 'active' where id = $1`, [companyId]);
  const internshipDraft = {
    kind: "internship", internshipTrack: "employment", title: "Thực tập sinh kiểm thử phần mềm", provinceId: 1, workMode: "onsite",
    description: "Tham gia viết ca kiểm thử, kiểm thử hồi quy và báo lỗi cho các sản phẩm web của công ty.",
    requirements: "Sinh viên năm 3, 4 ngành CNTT; biết SQL cơ bản.", skills: ["SQL"], salaryMin: 4_000_000,
    internshipStartDate: day(30), internshipEndDate: day(30 + 7 * 12), workSchedule: "full_time", acceptedMajors: ["Công nghệ thông tin"],
    acceptedStudyYears: [3, 4], acceptedInternshipTypes: ["graduation", "employment"], signsSchoolForms: false,
    mentor: { name: "Phạm Mentor", title: "QA Lead", email: "qa.lead@nhanthuctap.vn" },
  };
  const posting = await call("POST", `/v2/employer/companies/${companyId}/job-postings`, "hr", internshipDraft);
  assert.equal(posting.status, 201, JSON.stringify(posting.body));
  const refused = await call("POST", `/v2/employer/job-postings/${posting.body.publicId}/status`, "hr", { status: "published" });
  assert.equal(refused.status, 400, "INT-11: graduation internships need the school's forms signed");
  await call("PUT", `/v2/employer/job-postings/${posting.body.publicId}`, "hr", { ...internshipDraft, signsSchoolForms: true });
  assert.equal((await call("POST", `/v2/employer/job-postings/${posting.body.publicId}/status`, "hr", { status: "published" })).body.status, "published");
  const publicDetail = await call("GET", `/v2/job-postings/${posting.body.publicId}`);
  assert.equal(publicDetail.body.mentorName, "Phạm Mentor");
  assert.equal(publicDetail.body.mentor, undefined, "mentor e-mail is not public");

  const applied = await call("POST", `/v2/job-postings/${posting.body.publicId}/apply`, "sv2", {});
  assert.equal(applied.status, 201, JSON.stringify(applied.body));
  const inbox = await call("GET", `/v2/employer/companies/${companyId}/applications`, "hr");
  const appId = inbox.body.items[0].publicId as string;
  const detail = await call("GET", `/v2/employer/applications/${appId}`, "hr");
  assert.equal(detail.body.internship.termName, termInput.name, "company sees the school term of the applicant");
  assert.equal(detail.body.internship.gpa, null, "INT-07: GPA hidden when the student does not share it");
  assert.ok(detail.body.educations.every((e: any) => e.gpa === null), "INT-07: education GPA hidden too");

  assert.equal((await call("PATCH", `/v2/employer/applications/${appId}`, "hr", { stage: "hired" })).status, 200);
  const companyView = await call("GET", `/v2/employer/companies/${companyId}/internship-placements?view=current`, "hr");
  assert.equal(companyView.body.items.length, 1, "hired intern appears for the company, awaiting the school");
  assert.equal(companyView.body.items[0].companyDecision, "confirmed");
  const queue2 = await call("GET", `/v2/school/${school}/internship-placements?view=queue`, "dean");
  const routeA = queue2.body.items.find((i: any) => i.route === "apply");
  assert.ok(routeA, JSON.stringify(queue2.body));
  const approvedA = await call("POST", `/v2/school/${school}/internship-placements/${routeA.publicId}/decision`, "dean", { decision: "approved" });
  assert.equal(approvedA.body.status, "confirmed", "INT-06: both sides agreed");
  assert.equal(approvedA.body.confirmationUrl, null, "no mentor link when the company already confirmed");

  // Counters on the term list reflect the two placed students.
  const terms = await call("GET", `/v2/school/${school}/internship-terms`, "dean");
  assert.equal(terms.status, 200, JSON.stringify(terms.body));
  assert.equal(terms.body[0].placed, 2);

  // Withdrawing is refused once placed; cancelling by the school frees the registration.
  assert.equal((await call("POST", `/v2/me/internships/registrations/${reg2.body.publicId}/withdraw`, "sv2")).status, 409);
  assert.equal((await call("POST", `/v2/school/${school}/internship-placements/${routeA.publicId}/cancel`, "dean", { reason: "Sinh viên chuyển sang đợt sau" })).status, 200);
  mine = await call("GET", "/v2/me/internships", "sv2");
  assert.equal(mine.body.registrations[0].status, "eligible");
  shared = { school, termId, companyId, placementPublicId: placement.publicId as string, sv2Registration: reg2.body.publicId as string };
});

test("internship operations: weekly logs, mentor evaluation link, grading by weights, publishing, route C allocation", { skip: !url }, async () => {
  assert.ok(shared, "runs after the first internship test");
  const { school, termId, companyId, placementPublicId, sv2Registration } = shared!;
  const { letterGrade, weightedFinal, logWeeks, runInternshipReminders } = await import("./internship-ops-routes");

  // Pure rules first.
  assert.equal(letterGrade(8.5), "A");
  assert.equal(letterGrade(6.9), "C+");
  assert.equal(letterGrade(3.99), "F");
  assert.deepEqual(weightedFinal({ company: 40, advisor: 30, report: 30, defense: 0 }, { company: 9, advisor: 8, report: 7 }), { final: 8.1, missing: [] });
  assert.deepEqual(weightedFinal({ company: 40, advisor: 30, report: 30, defense: 0 }, { company: 9 }).missing, ["điểm giảng viên hướng dẫn", "điểm báo cáo"]);
  assert.deepEqual(logWeeks({ startDate: "2026-01-05", endDate: "2026-03-27" }, [1, 2], "2026-02-09").late, [3], "week 3 is late once weeks 4 and 5 have passed");

  // The internship started five weeks ago (move the dates so the weeks are real).
  await query(`update internship_placements set start_date = $2, end_date = $3 where public_id = $1`, [placementPublicId, day(-35), day(2)]);

  // ── F-SV2: weekly logs; future weeks are refused; strangers cannot read ──
  const logBody = { tasks: "Viết API danh sách đơn hàng và kiểm thử đơn vị cho module thanh toán.", outcomes: "Hoàn thành 2 API", hours: 40 };
  assert.equal((await call("PUT", `/v2/me/internship-placements/${placementPublicId}/logs/1`, "sv2", logBody)).status, 404, "another student");
  assert.equal((await call("PUT", `/v2/me/internship-placements/${placementPublicId}/logs/9`, "sv1", logBody)).status, 400, "week not started");
  assert.equal((await call("PUT", `/v2/me/internship-placements/${placementPublicId}/logs/1`, "sv1", { tasks: "ngắn" })).status, 400);
  assert.equal((await call("PUT", `/v2/me/internship-placements/${placementPublicId}/logs/1`, "sv1", logBody)).status, 200);
  assert.equal((await call("PUT", `/v2/me/internship-placements/${placementPublicId}/logs/2`, "sv1", logBody)).status, 200);
  let mineDetail = await call("GET", `/v2/me/internship-placements/${placementPublicId}`, "sv1");
  assert.equal(mineDetail.status, 200, JSON.stringify(mineDetail.body));
  assert.deepEqual(mineDetail.body.weeks.late, [3], "INT-08: week 3 is late");

  // INT-08: the reminder reaches the student once a week, not on every run.
  const first = await runInternshipReminders(undefined, undefined);
  assert.ok(first.lateLogs >= 1);
  assert.equal((await runInternshipReminders()).lateLogs, 0, "deduplicated");
  const notes = (await call("GET", "/v2/me/notifications", "sv1")).body;
  assert.ok(JSON.stringify(notes).includes("nhật ký thực tập tuần 3"), JSON.stringify(notes).slice(0, 400));

  // The company in the placement is not on the platform (route B without tax match); the school assigns an advisor.
  assert.equal((await call("POST", `/v2/school/${school}/internship-placements/${placementPublicId}/advisor`, "dean", { advisorName: "TS. Giảng Viên", advisorEmail: "gv@truong.test" })).status, 200);

  // ── F-DN2 via link: the reminder already sent the evaluation link (ends in 2 days); the school can issue a new one ──
  const link = await call("POST", `/v2/school/${school}/internship-placements/${placementPublicId}/evaluation-link`, "dean");
  assert.equal(link.status, 200, JSON.stringify(link.body));
  const evalToken = String(link.body.evaluationUrl).split("/danh-gia-thuc-tap/")[1]!;
  const form = await call("GET", `/v2/internship-evaluations/${evalToken}`);
  assert.equal(form.status, 200, JSON.stringify(form.body));
  assert.equal(form.body.criteria.length, 5);
  assert.equal(form.body.advisorEmail, null, "mentor does not see the advisor e-mail");
  assert.equal((await call("GET", `/v2/internship-confirmations/${evalToken}`)).status, 404, "an evaluation link is not a confirmation link");
  const scores = Object.fromEntries(form.body.criteria.map((c: any) => [c.key, 9]));
  assert.equal((await call("POST", `/v2/internship-evaluations/${evalToken}`, undefined, { criteriaScores: { discipline: 9 }, hireRecommendation: "yes", evaluatorName: "Lê Hướng Dẫn" })).status, 400, "every criterion");
  assert.equal((await call("POST", `/v2/internship-evaluations/${evalToken}`, undefined, { criteriaScores: { ...scores, discipline: 11 }, hireRecommendation: "yes", evaluatorName: "Lê Hướng Dẫn" })).status, 400, "above the maximum");
  const evaluated = await call("POST", `/v2/internship-evaluations/${evalToken}`, undefined, { criteriaScores: scores, hireRecommendation: "yes", evaluatorName: "Lê Hướng Dẫn", comment: "Chủ động, tiến bộ nhanh." });
  assert.equal(evaluated.status, 200, JSON.stringify(evaluated.body));
  assert.equal(evaluated.body.score, 9);
  assert.equal((await call("GET", `/v2/internship-evaluations/${evalToken}`)).status, 410, "single use");
  mineDetail = await call("GET", `/v2/me/internship-placements/${placementPublicId}`, "sv1");
  assert.deepEqual(mineDetail.body.evaluation, { submitted: true }, "the student sees scores only after publishing");

  // Report (F-SV3).
  assert.equal((await call("POST", `/v2/me/internship-placements/${placementPublicId}/report`, "sv1", { reportUrl: "http://x.test/a.pdf", summary: "x".repeat(60) })).status, 400, "https only");
  assert.equal((await call("POST", `/v2/me/internship-placements/${placementPublicId}/report`, "sv1", { reportUrl: "https://drive.test/bao-cao.pdf", summary: "Báo cáo về hệ thống thanh toán, các API đã xây dựng và bài học rút ra trong kỳ thực tập." })).status, 200);

  // ── INT-10: weighted grade (company 40, advisor 30, report 30) ──
  const gradeUrl = `/v2/school/${school}/internship-placements/${placementPublicId}/grade`;
  assert.equal((await call("PUT", gradeUrl, "dean", { advisorScore: 8 })).status, 400, "report score missing");
  const graded = await call("PUT", gradeUrl, "dean", { advisorScore: 8, reportScore: 7 });
  assert.equal(graded.status, 200, JSON.stringify(graded.body));
  assert.equal(graded.body.finalScore, 8.1);
  assert.equal(graded.body.letterGrade, "B+");
  const book = await call("GET", `/v2/school/${school}/internship-grades?term=${termId}`, "dean");
  assert.equal(book.status, 200, JSON.stringify(book.body));
  const row = book.body.items.find((i: any) => i.publicId === placementPublicId);
  assert.equal(row.evaluationScore, 9);
  assert.equal(row.grade.publishedAt, null);
  assert.equal((await call("GET", `/v2/school/${school}/internship-grades?term=${termId}`, "outsider")).status, 403);

  // Publishing needs the term in grading; afterwards logs and evaluations are locked.
  assert.equal((await call("POST", `/v2/school/${school}/internship-terms/${termId}/publish-grades`, "dean")).status, 409);
  await call("POST", `/v2/school/${school}/internship-terms/${termId}/status`, "dean", { status: "closed" });

  // ── Route C before grading: a company offers slots, the school allocates an eligible student ──
  const openTerms = await call("GET", "/v2/employer/internship-terms", "hr");
  assert.ok(openTerms.body.some((t: any) => t.publicId === termId), JSON.stringify(openTerms.body));
  const offerInput = {
    termPublicId: termId, position: "Thực tập sinh phân tích dữ liệu", majors: ["Công nghệ thông tin"], slots: 1, workAddress: "1 Phạm Hùng, Hà Nội",
    startDate: day(30), endDate: day(30 + 7 * 12), mentorName: "Trần Dữ Liệu", mentorEmail: "data@nhanthuctap.vn",
  };
  assert.equal((await call("POST", `/v2/employer/companies/${companyId}/internship-offers`, "sv1", offerInput)).status, 403);
  const offer = await call("POST", `/v2/employer/companies/${companyId}/internship-offers`, "hr", offerInput);
  assert.equal(offer.status, 201, JSON.stringify(offer.body));
  await query(`update internship_registrations set route = 'school_assigned' where public_id = $1`, [sv2Registration]);
  const board = await call("GET", `/v2/school/${school}/internship-allocation?term=${termId}`, "dean");
  assert.equal(board.status, 200, JSON.stringify(board.body));
  assert.equal(board.body.candidates.length, 1);
  assert.equal(board.body.offers[0].filled, 0);
  assert.equal(board.body.suggestions[0].matches[0].registrationPublicId, sv2Registration);
  const allocated = await call("POST", `/v2/school/${school}/internship-allocation`, "dean", { registrationPublicId: sv2Registration, offerPublicId: offer.body.publicId });
  assert.equal(allocated.status, 201, JSON.stringify(allocated.body));
  assert.ok(allocated.body.confirmationUrl.includes("/xac-nhan-thuc-tap/"));
  assert.equal((await call("POST", `/v2/school/${school}/internship-allocation`, "dean", { registrationPublicId: sv2Registration, offerPublicId: offer.body.publicId })).status, 409, "slot used and student placed");
  const requests = await call("GET", `/v2/employer/companies/${companyId}/internship-placements?view=requests`, "hr");
  assert.ok(requests.body.items.some((i: any) => i.route === "school_assigned"), "company sees the allocation as a request");

  // ── Publish ──
  await call("POST", `/v2/school/${school}/internship-terms/${termId}/status`, "dean", { status: "grading" });
  const published = await call("POST", `/v2/school/${school}/internship-terms/${termId}/publish-grades`, "dean");
  assert.equal(published.status, 200, JSON.stringify(published.body));
  assert.equal(published.body.published, 1);
  mineDetail = await call("GET", `/v2/me/internship-placements/${placementPublicId}`, "sv1");
  assert.equal(mineDetail.body.status, "completed");
  assert.equal(mineDetail.body.grade.finalScore, 8.1);
  assert.equal(mineDetail.body.evaluation.score, 9, "visible after publishing");
  assert.equal(mineDetail.body.evaluation.hireRecommendation, null, "hire recommendation stays between company and school");
  assert.equal((await call("PUT", `/v2/me/internship-placements/${placementPublicId}/logs/3`, "sv1", logBody)).status, 409, "locked after publishing");
  assert.equal((await call("PUT", gradeUrl, "dean", { advisorScore: 10, reportScore: 10 })).status, 409, "grades are final once published");

  // Documents: the three parties only.
  assert.equal((await call("GET", `/v2/internship-documents/${placementPublicId}`, "sv1")).status, 200);
  assert.equal((await call("GET", `/v2/internship-documents/${placementPublicId}`, "dean")).status, 200);
  assert.equal((await call("GET", `/v2/internship-documents/${placementPublicId}`, "sv3")).status, 404);
});
