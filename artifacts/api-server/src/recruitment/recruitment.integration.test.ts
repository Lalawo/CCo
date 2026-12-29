/**
 * End-to-end test of the recruitment API against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database that already has
 * the legacy schema + drizzle/0003_recruitment_core.sql applied. Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";

type Json = Record<string, any>;
const goneAccounts = new Set<string>();
let base = "";
let close: () => Promise<void> = async () => {};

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
  // Test identities: header "x-test-user: <id>" stands in for the identity provider.
  const router = createRecruitmentRouter(async (req) => {
    const id = req.header("x-test-user");
    // "x-test-login: 2" is the same person after their provider account was deleted and created again.
    const login = req.header("x-test-login");
    return id ? { authId: `test_${id}${login ? `_${login}` : ""}`, isGone: async (other: string) => goneAccounts.has(other), loadProfile: async () => ({ email: `${id}@test.local`, emailVerified: true, fullName: `User ${id}`, avatarUrl: null }) } : null;
  });
  const app = express();
  app.use(express.json());
  app.use("/api", router);
  const server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = async () => { server.close(); await pool.end(); };

  await pool.query(`truncate users, job_postings, skills restart identity cascade`);
  await pool.query(`delete from companies where tax_code like '99%'`);
  await pool.query(`delete from school_memberships where user_id like 'test_%'`);
  await pool.query(`delete from schools where name = 'Trường Kiểm Thử'`);
  await pool.query(`insert into job_industries(label, slug) values ('CNTT (test)', 'cntt-test') on conflict do nothing`);
});
after(() => close());

test("recruitment flow: employer posts, candidate applies, ownership is enforced", { skip: !url }, async () => {
  // Anonymous users can browse but not act.
  assert.equal((await call("GET", "/v2/meta")).status, 200);
  assert.equal((await call("GET", "/v2/me")).status, 401);
  assert.equal((await call("GET", "/v2/employer/companies/1/overview")).status, 401);

  // Employer registers a company (pending verification) and drafts a posting.
  const company = await call("POST", "/v2/employer/companies", "boss", {
    name: "Công ty Kiểm Thử", taxCode: "9900000001", industry: "CNTT", province: "Hà Nội", size: "50-199",
    description: "Doanh nghiệp dùng cho kiểm thử tích hợp.",
  });
  assert.equal(company.status, 201, JSON.stringify(company.body));
  const companyId = company.body.id as number;
  assert.equal(company.body.status, "pending");
  assert.equal((await call("POST", "/v2/employer/companies", "other", { ...{ name: "Trùng MST", taxCode: "9900000001", industry: "x", province: "x", size: "1-9", description: "Mô tả đủ dài để hợp lệ nhé." } })).status, 409);

  const draft = {
    kind: "job", title: "Kỹ sư phần mềm Backend (Node.js)", provinceId: 1, level: "middle", workMode: "hybrid",
    salaryMin: 20_000_000, salaryMax: 35_000_000, minYearsExperience: 2,
    description: "Phát triển API cho nền tảng tuyển dụng quy mô lớn, tối ưu truy vấn PostgreSQL.",
    requirements: "Thành thạo Node.js, PostgreSQL. Ưu tiên có kinh nghiệm Kế toán doanh nghiệp.",
    skills: ["Node.js", "PostgreSQL"],
  };
  assert.equal((await call("POST", `/v2/employer/companies/${companyId}/job-postings`, "stranger", draft)).status, 403);
  assert.equal((await call("POST", `/v2/employer/companies/${companyId}/job-postings`, "boss", { ...draft, salaryMax: 1 })).status, 400);
  const posting = await call("POST", `/v2/employer/companies/${companyId}/job-postings`, "boss", draft);
  assert.equal(posting.status, 201, JSON.stringify(posting.body));
  const postingId = posting.body.publicId as string;

  // Unverified company: publishing goes to moderation and stays invisible.
  const pending = await call("POST", `/v2/employer/job-postings/${postingId}/status`, "boss", { status: "published" });
  assert.equal(pending.body.status, "pending_review");
  assert.equal((await call("GET", `/v2/job-postings/${postingId}`)).status, 404);

  // Platform approves company + posting (done directly in SQL; admin routes sit behind the global /admin guard).
  const { pool } = await import("@workspace/db");
  await pool.query(`update companies set status = 'active' where id = $1`, [companyId]);
  await pool.query(`update job_postings set status = 'published', published_at = now() where public_id = $1`, [postingId]);

  // Search: accent-insensitive, filters, pagination contract.
  for (const q of ["ky su phan mem", "Kỹ sư", "node.js", "ke toan"]) {
    const found = await call("GET", `/v2/job-postings?q=${encodeURIComponent(q)}`);
    assert.equal(found.status, 200);
    assert.equal(found.body.total, 1, `query "${q}" should match`);
  }
  assert.equal((await call("GET", "/v2/job-postings?q=khong-ton-tai-xyz")).body.total, 0);
  assert.equal((await call("GET", "/v2/job-postings?provinceIds=1&levels=middle&workModes=hybrid&salaryMin=30000000")).body.total, 1);
  assert.equal((await call("GET", "/v2/job-postings?provinceIds=26")).body.total, 0);
  assert.equal((await call("GET", "/v2/job-postings?salaryMin=40000000")).body.total, 0);
  assert.equal((await call("GET", "/v2/job-postings?page=999&pageSize=50")).status, 400);
  assert.equal((await call("GET", "/v2/job-postings?pageSize=500")).status, 400);
  const listed = (await call("GET", "/v2/job-postings")).body.items[0] as Json;
  assert.deepEqual(listed.skills.map((s: Json) => s.name).sort(), ["Node.js", "PostgreSQL"]);
  assert.equal("id" in listed, false, "internal numeric ids must not leak");
  assert.deepEqual((await call("GET", "/v2/job-postings/suggest?q=ky%20su")).body.titles, [draft.title]);

  // Candidate: onboarding, profile, CV, save, apply.
  assert.equal((await call("POST", `/v2/job-postings/${postingId}/apply`, undefined, {})).status, 401);
  assert.equal((await call("POST", "/v2/me/onboarding", "an", { accountType: "candidate" })).status, 200);
  const profile = await call("PUT", "/v2/me/profile", "an", {
    fullName: "<script>alert(1)</script>An", phone: "0901234567", headline: "Backend Developer", provinceId: 1, yearsExperience: 3, currentLevel: "middle",
    desiredTitles: ["Backend Developer"], skills: ["Node.js", "Docker"],
    experiences: [{ companyName: "ACME", title: "Developer", startDate: "2023-01-01" }],
    educations: [{ schoolName: "ĐH Bách Khoa", major: "CNTT", gpa: 3.4, gpaScale: 4 }],
  });
  assert.equal(profile.status, 200, JSON.stringify(profile.body));
  assert.equal(profile.body.skills.length, 2);
  assert.ok(profile.body.profile.completeness > 0);
  assert.equal(profile.body.user.fullName, "alert(1)An", "HTML tags are stripped from user text");

  const resume = await call("POST", "/v2/me/resumes", "an", { title: "CV Backend", data: { summary: "3 năm kinh nghiệm" } });
  assert.equal(resume.status, 201);
  assert.equal(resume.body.isDefault, true);

  const recommended = await call("GET", "/v2/me/recommended-jobs", "an");
  assert.deepEqual(recommended.body.items[0].matchedSkills, ["Node.js"]);
  assert.deepEqual(recommended.body.items[0].missingSkills, ["PostgreSQL"]);

  assert.equal((await call("PUT", `/v2/me/saved-jobs/${postingId}`, "an")).status, 204);
  assert.deepEqual((await call("GET", "/v2/me/saved-jobs/ids", "an")).body, [postingId]);

  const applied = await call("POST", `/v2/job-postings/${postingId}/apply`, "an", { coverLetter: "Tôi rất quan tâm vị trí này." });
  assert.equal(applied.status, 201, JSON.stringify(applied.body));
  const applicationId = applied.body.publicId as string;
  assert.equal((await call("POST", `/v2/job-postings/${postingId}/apply`, "an", {})).status, 409, "duplicate apply is rejected");
  const detail = await call("GET", `/v2/job-postings/${postingId}`, "an");
  assert.equal(detail.body.viewer.saved, true);
  assert.equal(detail.body.viewer.application.stage, "new");
  assert.equal(detail.body.applyCount, 1);

  // Another candidate cannot read or withdraw An's application; another company cannot see it.
  assert.equal((await call("GET", `/v2/me/applications/${applicationId}`, "binh")).status, 404);
  assert.equal((await call("POST", `/v2/me/applications/${applicationId}/withdraw`, "binh")).status, 404);
  assert.equal((await call("GET", `/v2/employer/applications/${applicationId}`, "stranger")).status, 403);
  assert.equal((await call("GET", `/v2/employer/companies/${companyId}/applications`, "an")).status, 403);

  // Employer works the pipeline.
  const inbox = await call("GET", `/v2/employer/companies/${companyId}/applications`, "boss");
  assert.equal(inbox.body.items.length, 1);
  assert.equal(inbox.body.stageCounts.new, 1);
  const opened = await call("GET", `/v2/employer/applications/${applicationId}`, "boss");
  assert.equal(opened.body.candidate.fullName, "alert(1)An");
  assert.equal(opened.body.resumeSnapshot.title, "CV Backend");
  assert.equal((await call("POST", `/v2/employer/applications/${applicationId}/notes`, "boss", { note: "Ứng viên tiềm năng, ghi chú nội bộ." })).status, 201);
  const start = new Date(Date.now() + 3 * 86_400_000);
  const interview = await call("POST", `/v2/employer/applications/${applicationId}/interviews`, "boss", {
    mode: "video", scheduledStart: start.toISOString(), scheduledEnd: new Date(start.getTime() + 3_600_000).toISOString(), locationOrLink: "https://meet.example/abc",
  });
  assert.equal(interview.status, 201, JSON.stringify(interview.body));
  assert.equal((await call("PATCH", `/v2/employer/applications/${applicationId}`, "boss", { stage: "offer", rating: 5, messageToCandidate: "Chúc mừng bạn!" })).body.stage, "offer");

  // Candidate sees progress, never the private note; gets notifications and the interview.
  const mine = await call("GET", `/v2/me/applications/${applicationId}`, "an");
  assert.equal(mine.body.stage, "offer");
  assert.ok(mine.body.employerViewedAt);
  assert.equal(JSON.stringify(mine.body).includes("ghi chú nội bộ"), false);
  assert.equal(mine.body.interviews.length, 1);
  const me = await call("GET", "/v2/me", "an");
  assert.equal(me.body.unreadNotifications, 2);
  assert.equal((await call("GET", "/v2/me/profile-views", "an")).body[0].views, 1);
  assert.equal((await call("POST", "/v2/me/notifications/read", "an", {})).status, 204);
  assert.equal((await call("GET", "/v2/me", "an")).body.unreadNotifications, 0);
  assert.equal((await call("GET", "/v2/me", "boss")).body.unreadNotifications, 1);

  // Team: invite by e-mail; the invitee gets access on first sign-in; viewers cannot change the pipeline.
  assert.equal((await call("POST", `/v2/employer/companies/${companyId}/members`, "boss", { email: "hr@test.local", fullName: "HR", role: "VIEWER" })).status, 201);
  assert.equal((await call("GET", `/v2/employer/companies/${companyId}/overview`, "hr")).status, 200);
  assert.equal((await call("PATCH", `/v2/employer/applications/${applicationId}`, "hr", { stage: "hired" })).status, 403);

  // Talent search hides people who opted out.
  assert.equal((await call("GET", `/v2/employer/companies/${companyId}/candidates?level=middle`, "boss")).body.items.length, 1);
  await call("PUT", "/v2/me/profile", "an", { fullName: "Nguyễn Văn An", visibility: "hidden" });
  assert.equal((await call("GET", `/v2/employer/companies/${companyId}/candidates`, "boss")).body.items.length, 0);

  // Community content is moderated; salary aggregates need a minimum sample.
  assert.equal((await call("POST", `/v2/companies/${companyId}/reviews`, "an", { employmentStatus: "interviewed", ratingOverall: 4, pros: "Quy trình phỏng vấn rõ ràng, phản hồi nhanh.", cons: "Văn phòng hơi xa trung tâm thành phố." })).status, 201);
  assert.equal((await call("GET", `/v2/companies/${companyId}/reviews`)).body.items.length, 0, "pending reviews are not public");
  for (const who of ["s1", "s2"]) await call("POST", "/v2/salary-reports", who, { jobTitle: "Backend Developer", level: "middle", monthlyGross: 30_000_000 });
  await pool.query(`update salary_reports set moderation_status = 'approved'`);
  assert.equal((await call("GET", "/v2/salaries?title=backend")).body.levels.length, 0, "2 reports < minimum sample of 3");

  // Job alerts: a due alert turns new matching postings into one in-app notification, and only once.
  const { runJobAlerts } = await import("./alert-worker");
  assert.equal((await call("POST", "/v2/me/job-alerts", "an", { name: "Việc Node.js", frequency: "daily", criteria: { q: "node.js" } })).status, 201);
  assert.equal((await call("POST", "/v2/me/job-alerts", "an", { name: "Việc bếp", frequency: "daily", criteria: { q: "dau bep" } })).status, 201);
  await pool.query(`update job_alerts set created_at = now() - interval '2 days'`);
  assert.equal(await runJobAlerts(), 2);
  const alertNotes = (await call("GET", "/v2/me/notifications", "an")).body.filter((n: Json) => n.type === "job_alert");
  assert.equal(alertNotes.length, 1, "only the alert with matches notifies");
  assert.match(alertNotes[0].link, /^\/viec-lam\?q=node\.js/);
  assert.equal(await runJobAlerts(), 0, "not due again until the next day");

  // Closing the posting removes it from public search; soft delete keeps the application readable.
  assert.equal((await call("DELETE", `/v2/employer/job-postings/${postingId}`, "boss")).status, 204);
  assert.equal((await call("GET", "/v2/job-postings")).body.total, 0);
  assert.equal((await call("GET", "/v2/me/applications", "an")).body.length, 1);
});

test("self-service flows: company profile, moderation feedback, school postings, engagement", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  const { onCompanyReviewed } = await import("./access");
  const { expireDuePostings } = await import("./alert-worker");
  const notes = async (who: string, type: string) => (await call("GET", "/v2/me/notifications", who)).body.filter((n: Json) => n.type === type);

  // Company registers, then completes its own profile. Tax code stays what was registered.
  const company = await call("POST", "/v2/employer/companies", "ceo", {
    name: "Công ty Tự Phục Vụ", taxCode: "9900000002", industry: "CNTT", province: "Đà Nẵng", size: "10-49", description: "Doanh nghiệp kiểm thử quy trình tự phục vụ.",
  });
  const companyId = company.body.id as number;
  const profile = { name: "Công ty Tự Phục Vụ", industry: "CNTT", province: "Đà Nẵng", size: "50-199", description: "Giới thiệu đầy đủ hơn về doanh nghiệp kiểm thử.", website: "https://example.vn", contactPhone: "0900000000", establishedYear: "2015" };
  assert.equal((await call("PUT", `/v2/employer/companies/${companyId}`, "stranger", profile)).status, 403);
  assert.equal((await call("PUT", `/v2/employer/companies/${companyId}`, "ceo", { ...profile, website: "javascript:alert(1)" })).status, 400);
  const saved = await call("PUT", `/v2/employer/companies/${companyId}`, "ceo", { ...profile, taxCode: "0000000000" });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal(saved.body.size, "50-199");
  assert.equal(saved.body.taxCode, "9900000002");

  // Posting: publish gets a default deadline and waits for moderation; rejection needs a reason the poster can read.
  const draft = { kind: "job", title: "Nhân viên kinh doanh phần mềm", provinceId: 1, salaryNegotiable: true, description: "Tư vấn và bán giải pháp phần mềm cho doanh nghiệp vừa và nhỏ.", requirements: "Giao tiếp tốt, chủ động.", skills: ["Bán hàng"] };
  const first = (await call("POST", `/v2/employer/companies/${companyId}/job-postings`, "ceo", draft)).body.publicId as string;
  const second = (await call("POST", `/v2/employer/companies/${companyId}/job-postings`, "ceo", { ...draft, title: "Chuyên viên chăm sóc khách hàng" })).body.publicId as string;
  const submitted = await call("POST", `/v2/employer/job-postings/${first}/status`, "ceo", { status: "published" });
  assert.equal(submitted.body.status, "pending_review");
  assert.ok(new Date(submitted.body.expiresAt).getTime() > Date.now() + 50 * 86_400_000, "default deadline applied");
  await call("POST", `/v2/employer/job-postings/${second}/status`, "ceo", { status: "published" });
  assert.equal((await call("POST", `/admin/recruitment/job-postings/${first}/decision`, undefined, { decision: "rejected" })).status, 400);
  assert.equal((await call("POST", `/admin/recruitment/job-postings/${first}/decision`, undefined, { decision: "rejected", note: "Thiếu mức lương và địa chỉ làm việc." })).body.status, "rejected");
  assert.equal((await notes("ceo", "posting_rejected")).length, 1);
  assert.equal((await call("GET", `/v2/employer/job-postings/${first}`, "ceo")).body.moderationNote, "Thiếu mức lương và địa chỉ làm việc.");

  // A follower hears about postings released when the company is verified; the rejected one is not released.
  assert.equal((await call("PUT", `/v2/me/followed-companies/${companyId}`, "fan")).status, 204);
  await pool.query(`update companies set status = 'active', review_decision = 'approved' where id = $1`, [companyId]);
  await onCompanyReviewed(companyId, "approved", null);
  assert.equal((await call("GET", `/v2/job-postings/${second}`)).status, 200);
  assert.equal((await call("GET", `/v2/job-postings/${first}`)).status, 404);
  assert.equal((await notes("fan", "followed_company_posting")).length, 1);
  assert.equal((await notes("ceo", "company_reviewed")).length, 1);
  // Resubmitting a rejected posting is always re-checked, even for a verified company.
  assert.equal((await call("POST", `/v2/employer/job-postings/${first}/status`, "ceo", { status: "published" })).body.status, "pending_review");
  assert.equal((await call("POST", `/admin/recruitment/job-postings/${first}/decision`, undefined, { decision: "approved" })).body.status, "published");
  assert.equal((await notes("ceo", "posting_approved")).length, 1);
  assert.equal((await notes("fan", "followed_company_posting")).length, 2);

  const page = await call("GET", `/v2/companies/${companyId}/profile`, "fan");
  assert.equal(page.body.verified, true);
  assert.equal(page.body.followers, 1);
  assert.equal(page.body.openPostings, 2);
  assert.equal(page.body.viewer.following, true);
  assert.equal(page.body.responseRate, null, "no rate without enough applications");
  assert.equal("taxCode" in page.body, false);

  // Deadline passes: posting leaves the feed and the poster is told.
  // One catalogue: the posting had a mirror row for legacy readers (home page, public search), now closed with it.
  const mirror = await pool.query(`select j.status from jobs j join job_postings p on p.legacy_job_id = j.id where p.public_id = $1`, [second]);
  assert.equal(mirror.rows[0]?.status, "active");
  await pool.query(`update job_postings set expires_at = now() - interval '1 hour' where public_id = $1`, [second]);
  // CAT-13: lists drop it at once; a direct link and the saved list still show it, flagged as expired, and it takes no applications.
  const inFeed = async () => (await call("GET", "/v2/job-postings?pageSize=50")).body.items.some((i: Json) => i.publicId === second);
  await call("PUT", `/v2/me/saved-jobs/${second}`, "fan");
  const { publicJobCondition } = await import("../services/job-visibility");
  const { db, jobsTable } = await import("@workspace/db");
  const legacyListed = async () => (await db.select({ title: jobsTable.title }).from(jobsTable).where(publicJobCondition)).some((j) => j.title === expiring.title);
  const [expiring] = (await pool.query(`select title from job_postings where public_id = $1`, [second])).rows;
  const checkExpired = async () => {
    assert.equal(await inFeed(), false);
    assert.equal(await legacyListed(), false);
    const opened = await call("GET", `/v2/job-postings/${second}`);
    assert.deepEqual([opened.status, opened.body.expired], [200, true]);
    assert.equal((await call("GET", "/v2/me/saved-jobs", "fan")).body.find((i: Json) => i.publicId === second).expired, true);
    assert.equal((await call("POST", `/v2/job-postings/${second}/apply`, "fan", {})).status, 404);
  };
  await checkExpired();
  assert.equal(await expireDuePostings(), 1);
  await checkExpired();
  assert.equal((await call("GET", `/v2/employer/job-postings/${second}`, "ceo")).body.status, "expired");
  assert.equal((await pool.query(`select j.status from jobs j join job_postings p on p.legacy_job_id = j.id where p.public_id = $1`, [second])).rows[0].status, "closed");
  // ...and a posting created through a legacy path (crawler, admin form) shows up in v2 search.
  await pool.query(`insert into jobs(title, company_id, location, province, industry, description, requirements) values ('Thủ kho xưởng gỗ', $1, 'KCN', 'Hà Nội', 'x', 'Quản lý xuất nhập kho.', 'Cẩn thận.')`, [companyId]);
  assert.equal((await call("GET", "/v2/job-postings?q=thu%20kho")).body.total, 1);
  await pool.query(`delete from jobs where title = 'Thủ kho xưởng gỗ'`);
  assert.equal((await call("GET", "/v2/job-postings?q=thu%20kho")).body.total, 0);
  assert.equal((await notes("ceo", "posting_expired")).length, 1);

  // School: only its administrators post for it; applications are handled through the same pipeline.
  const school = await pool.query(`insert into schools(name, province, description, type) values ('Trường Kiểm Thử', 'Hà Nội', 'Trường dùng cho kiểm thử', 'university') returning id`);
  const schoolId = school.rows[0].id as number;
  await call("GET", "/v2/me", "dean");
  await pool.query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_dean', 'SCHOOL_ADMIN')`, [schoolId]);
  assert.equal((await call("GET", "/v2/school/mine", "dean")).body[0].schoolId, schoolId);
  const schoolDraft = {
    ...draft, kind: "internship", internshipTrack: "graduation_project", title: "Thực tập tốt nghiệp phòng Công nghệ thông tin", durationWeeks: 12,
    // INT-11: what a school and a student need before an internship can be published.
    internshipStartDate: "2027-03-01", minWeeks: 10, workSchedule: "full_time", acceptedMajors: ["Công nghệ thông tin"],
    acceptedInternshipTypes: ["graduation"], signsSchoolForms: true, mentor: { name: "Trần Hướng Dẫn", title: "Trưởng phòng CNTT", email: "mentor@truong.test" },
  };
  assert.equal((await call("POST", `/v2/school/${schoolId}/job-postings`, "ceo", schoolDraft)).status, 403);
  const schoolPosting = await call("POST", `/v2/school/${schoolId}/job-postings`, "dean", schoolDraft);
  assert.equal(schoolPosting.status, 201, JSON.stringify(schoolPosting.body));
  const schoolPostingId = schoolPosting.body.publicId as string;
  assert.equal((await call("PUT", `/v2/employer/job-postings/${schoolPostingId}`, "ceo", schoolDraft)).status, 403);
  const incomplete = await call("POST", `/v2/school/${schoolId}/job-postings`, "dean", { ...schoolDraft, mentor: null, acceptedMajors: [] });
  const incompletePublish = await call("POST", `/v2/employer/job-postings/${incomplete.body.publicId}/status`, "dean", { status: "published" });
  assert.equal(incompletePublish.status, 400, "INT-11: internship without mentor and majors cannot be published");
  assert.match(incompletePublish.body.error, /người hướng dẫn/);
  assert.equal((await call("POST", `/v2/employer/job-postings/${schoolPostingId}/status`, "dean", { status: "published" })).body.status, "pending_review", "unverified school is moderated");
  await call("POST", `/admin/recruitment/job-postings/${schoolPostingId}/decision`, undefined, { decision: "approved" });
  const listed = await call("GET", "/v2/job-postings?kind=internship&internshipTrack=graduation_project");
  assert.equal(listed.body.items[0].schoolName, "Trường Kiểm Thử");

  await call("PUT", "/v2/me/profile", "sv", { fullName: "Sinh Viên A", phone: "0911111111", headline: "Sinh viên CNTT năm cuối", skills: ["Java", "SQL", "Git"] });
  const applied = await call("POST", `/v2/job-postings/${schoolPostingId}/apply`, "sv", {});
  assert.equal(applied.status, 201, JSON.stringify(applied.body));
  const inbox = await call("GET", `/v2/school/${schoolId}/applications`, "dean");
  assert.equal(inbox.body.items.length, 1);
  const applicationId = inbox.body.items[0].publicId as string;
  assert.equal((await call("GET", `/v2/employer/applications/${applicationId}`, "ceo")).status, 403);
  assert.equal((await call("PATCH", `/v2/employer/applications/${applicationId}`, "dean", { stage: "screening" })).body.stage, "screening");

  // The student confirms the interview, then withdraws; after that the school cannot move the application.
  const when = new Date(Date.now() + 3 * 86_400_000);
  const slot = await call("POST", `/v2/employer/applications/${applicationId}/interviews`, "dean", { mode: "onsite", scheduledStart: when.toISOString(), scheduledEnd: new Date(when.getTime() + 3_600_000).toISOString(), locationOrLink: "Phòng A1" });
  assert.equal(slot.status, 201, JSON.stringify(slot.body));
  assert.equal((await call("POST", `/v2/me/interviews/${slot.body.id}/answer`, "ceo", { answer: "confirmed" })).status, 404, "only the candidate confirms");
  assert.equal((await call("POST", `/v2/me/interviews/${slot.body.id}/answer`, "sv", { answer: "confirmed" })).status, 200);
  assert.ok((await call("GET", "/v2/me/interviews", "sv")).body[0].candidateConfirmedAt);
  assert.equal((await call("POST", `/v2/me/applications/${applicationId}/withdraw`, "sv")).status, 200);
  assert.equal((await call("PATCH", `/v2/employer/applications/${applicationId}`, "dean", { stage: "offer" })).status, 409);

  // Engagement: badges come from real activity, streak starts at 1, referral is one-time and never self.
  const achievements = await call("GET", "/v2/me/achievements", "sv");
  assert.equal(achievements.body.streakDays, 1);
  assert.equal(achievements.body.badges.find((b: Json) => b.key === "first_application").earned, true);
  assert.equal(achievements.body.badges.find((b: Json) => b.key === "offer").earned, false);
  assert.equal(achievements.body.steps.find((s: Json) => s.key === "skills").done, true);
  assert.equal(achievements.body.steps.find((s: Json) => s.key === "education").done, false);
  const code = (await call("GET", "/v2/me/referral", "sv")).body.code as string;
  assert.match(code, /^[A-Z2-9]{8}$/);
  assert.equal((await call("GET", "/v2/me/referral", "sv")).body.code, code, "code is stable");
  assert.equal((await call("POST", "/v2/me/referral/claim", "sv", { code })).status, 404);
  assert.equal((await call("POST", "/v2/me/referral/claim", "friend", { code: code.toLowerCase() })).status, 200);
  assert.equal((await call("POST", "/v2/me/referral/claim", "friend", { code })).status, 409);
  assert.equal((await call("GET", "/v2/me/referral", "sv")).body.invited, 1);
});

test("portal workflows: school verifies education, sees outcomes; admin overview has real counts", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  const school = await pool.query(`select id from schools where name = 'Trường Kiểm Thử'`);
  const schoolId = school.rows[0].id as number;
  const education = (major: string) => ({ schoolId, schoolName: "Trường Kiểm Thử", major, degree: "Cử nhân", startYear: 2022, endYear: 2026 });
  const profile = { fullName: "Sinh Viên B", headline: "Sinh viên Kế toán", skills: ["Excel", "SAP", "Kế toán"] };
  assert.equal((await call("PUT", "/v2/me/profile", "svb", { ...profile, educations: [education("Kế toán"), education("Kiểm toán")] })).status, 200);

  // Only the school's own staff see the queue.
  assert.equal((await call("GET", `/v2/school/${schoolId}/education-verifications`, "svb")).status, 403);
  const queue = await call("GET", `/v2/school/${schoolId}/education-verifications`, "dean");
  assert.equal(queue.status, 200, JSON.stringify(queue.body));
  const rows = queue.body.items.filter((r: Json) => r.candidateName === "Sinh Viên B");
  assert.equal(rows.length, 2);
  const accounting = rows.find((r: Json) => r.major === "Kế toán").id;
  const audit = rows.find((r: Json) => r.major === "Kiểm toán").id;

  // Declining needs a reason; both decisions notify the student.
  assert.equal((await call("POST", `/v2/school/${schoolId}/education-verifications/${audit}`, "dean", { decision: "rejected" })).status, 400);
  assert.equal((await call("POST", `/v2/school/${schoolId}/education-verifications/${audit}`, "dean", { decision: "rejected", note: "Không có ngành Kiểm toán khóa 2022." })).body.status, "rejected");
  assert.equal((await call("POST", `/v2/school/${schoolId}/education-verifications/${accounting}`, "dean", { decision: "verified" })).body.status, "verified");
  const notes = (await call("GET", "/v2/me/notifications", "svb")).body as Json[] | { items: Json[] };
  const list = Array.isArray(notes) ? notes : notes.items;
  assert.ok(list.some((n) => n.type === "education_verified"));
  assert.ok(list.some((n) => n.type === "education_rejected"));

  // Saving the profile unchanged keeps both decisions: the verified row stays, the declined one does not re-enter the queue.
  const mine = (await call("GET", "/v2/me/profile", "svb")).body;
  assert.equal(mine.educations.find((x: Json) => x.major === "Kế toán").verifiedBySchool, true);
  const selfDeclared = mine.educations.filter((x: Json) => !x.verifiedBySchool).map(({ id: _i, verifiedBySchool: _v, verificationStatus: _s, verificationNote: _n, verifiedAt: _a, verifiedBy: _b, profileId: _p, ...x }: Json) => x);
  assert.equal((await call("PUT", "/v2/me/profile", "svb", { ...profile, educations: selfDeclared })).status, 200);
  const after = await call("GET", `/v2/school/${schoolId}/education-verifications`, "dean");
  assert.equal(after.body.items.filter((r: Json) => r.candidateName === "Sinh Viên B").length, 0);
  assert.equal(after.body.counts.verified >= 1 && after.body.counts.rejected >= 1, true);

  const outcomes = await call("GET", `/v2/school/${schoolId}/career-outcomes`, "dean");
  assert.equal(outcomes.status, 200, JSON.stringify(outcomes.body));
  assert.ok(outcomes.body.summary.students >= 1);
  assert.ok(outcomes.body.summary.verified >= 1);
  assert.equal((await call("GET", `/v2/school/${schoolId}/career-outcomes`, "svb")).status, 403);

  const overview = await call("GET", "/admin/recruitment/overview");
  assert.equal(overview.status, 200, JSON.stringify(overview.body));
  assert.equal(overview.body.daily.length, 14);
  assert.ok(overview.body.totals.verified_educations >= 1);
  assert.equal(typeof overview.body.totals.pending_postings, "number");
});

test("sample postings are labelled, refuse applications and can be removed together", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  const { rows: [company] } = await pool.query(`insert into companies (name, industry, province, description, size, status, is_sample)
    values ('[Mẫu] Công ty Minh Họa', 'CNTT (test)', 'Hà Nội', 'Doanh nghiệp giả định', '10-49', 'active', true) returning id`);
  const { rows: [posting] } = await pool.query(`insert into job_postings (slug, company_id, title, province_id, description, requirements, status, source, published_at)
    values ('tin-mau-kiem-thu', $1, 'Tin mẫu kiểm thử', 1, 'Mô tả', 'Yêu cầu', 'published', 'sample', now()) returning public_id`, [company.id]);

  const detail = await call("GET", `/v2/job-postings/${posting.public_id}`);
  assert.equal(detail.body.isSample, true);
  assert.equal(detail.body.companyVerified, false, "a fictional company is never shown as verified");
  assert.equal((await call("GET", `/v2/companies/${company.id}/profile`)).body.isSample, true);

  await call("POST", "/v2/me/onboarding", "mau", { accountType: "candidate" });
  assert.equal((await call("POST", `/v2/job-postings/${posting.public_id}/apply`, "mau", {})).status, 409);
  assert.equal((await pool.query(`select 1 from job_applications a join job_postings p on p.id = a.job_posting_id where p.company_id = $1`, [company.id])).rowCount, 0);

  const before = (await pool.query(`select count(*)::int as n from job_postings p join companies c on c.id = p.company_id where not c.is_sample`)).rows[0].n;
  await pool.query(`select * from cc_remove_sample_data()`);
  assert.equal((await call("GET", `/v2/job-postings/${posting.public_id}`)).status, 404);
  assert.equal((await pool.query(`select 1 from companies where is_sample`)).rowCount, 0);
  assert.equal((await pool.query(`select 1 from jobs where company_id = $1`, [company.id])).rowCount, 0);
  assert.equal((await pool.query(`select count(*)::int as n from job_postings p join companies c on c.id = p.company_id where not c.is_sample`)).rows[0].n, before, "real postings stay");
});

test("a school account gets access only after a platform admin approves it", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  const { rows: [school] } = await pool.query(`insert into schools(name, province, description, type) values ('Trường Xin Quyền', 'Hà Nội', 'Kiểm thử', 'university') returning id`);
  const body = { schoolId: school.id, position: "Phòng Đào tạo", phone: "0901234567" };

  assert.equal((await call("POST", "/v2/me/school-access", undefined, body)).status, 401);
  assert.deepEqual((await call("GET", "/v2/me/school-access", "truong")).body, { hasAccess: false, request: null });
  assert.equal((await call("POST", "/v2/me/school-access", "truong", { ...body, phone: "x" })).status, 400);
  assert.equal((await call("POST", "/v2/me/school-access", "truong", { ...body, schoolId: 2_000_000_000 })).status, 404);
  assert.equal((await call("POST", "/v2/me/school-access", "truong", body)).status, 201);
  assert.equal((await call("POST", "/v2/me/school-access", "truong", body)).status, 409);
  // Asking grants nothing.
  assert.equal((await call("GET", `/v2/school/${school.id}/job-postings`, "truong")).status, 403);

  const queue = await call("GET", "/admin/recruitment/school-access", "duyet");
  const item = queue.body.find((r: Json) => r.schoolId === school.id);
  assert.equal(item.email, "truong@test.local");
  assert.equal((await call("POST", `/admin/recruitment/school-access/${item.id}/decision`, "duyet", { decision: "rejected" })).status, 400);
  assert.equal((await call("POST", `/admin/recruitment/school-access/${item.id}/decision`, "duyet", { decision: "rejected", note: "Cần email của trường" })).status, 200);
  assert.equal((await call("GET", "/v2/me/school-access", "truong")).body.request.decisionNote, "Cần email của trường");

  const again = await call("POST", "/v2/me/school-access", "truong", body);
  assert.equal(again.status, 201);
  assert.equal((await call("POST", `/admin/recruitment/school-access/${again.body.id}/decision`, "duyet", { decision: "approved" })).status, 200);
  assert.equal((await call("POST", `/admin/recruitment/school-access/${again.body.id}/decision`, "duyet", { decision: "approved" })).status, 404);
  assert.equal((await call("GET", `/v2/school/${school.id}/job-postings`, "truong")).status, 200);
  assert.equal((await call("GET", "/v2/me/school-access", "truong")).body.hasAccess, true);
});

test("logos and covers uploaded at registration appear wherever the company or school is shown", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  const send = async (body: Uint8Array | string, as?: string) => {
    const response = await fetch(`${base}/v2/images`, { method: "POST", headers: { "content-type": "application/octet-stream", ...(as ? { "x-test-user": as } : {}) }, body });
    return { status: response.status, body: await response.json() as Json };
  };
  const png = (fill: number) => Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.alloc(300, fill)]);
  assert.equal((await send(png(1))).status, 401);
  assert.equal((await send("<svg onload='x'></svg>", "anh")).status, 400);
  assert.equal((await send("{}", "anh")).status, 400);
  assert.equal((await send(Buffer.concat([png(1), Buffer.alloc(3 * 1024 * 1024)]), "anh")).status, 413);
  const logo = (await send(png(1), "anh")).body.url as string, cover = (await send(png(2), "anh")).body.url as string;
  assert.equal((await send(png(1), "khac")).body.url, logo, "the same picture is stored once");
  const read = await fetch(`${base}${logo.replace(/^\/api/, "")}`);
  assert.deepEqual([read.status, read.headers.get("content-type"), read.headers.get("x-content-type-options")], [200, "image/png", "nosniff"]);
  assert.ok(Buffer.from(await read.arrayBuffer()).equals(png(1)));
  assert.equal((await call("GET", `/v2/images/${"0".repeat(64)}`)).status, 404);

  const profile = { name: "Công ty Có Logo", industry: "CNTT", province: "Hà Nội", size: "10-49", description: "Doanh nghiệp tự đăng ký kèm logo và ảnh bìa." };
  const register = (extra: Json) => call("POST", "/v2/employer/companies", "anh", { ...profile, taxCode: "9900000077", ...extra });
  assert.equal((await register({ logo: "javascript:alert(1)" })).status, 400);
  const { status, body: { id } } = await register({ logo, coverImage: cover });
  assert.equal(status, 201);
  assert.equal((await call("GET", "/v2/me", "anh")).body.companies[0].logo, logo, "employer portal");
  const page = (await call("GET", `/v2/companies/${id}/profile`)).body;
  assert.deepEqual([page.logo, page.coverImage], [logo, cover], "public company page");
  // A logo copied by the job crawler must survive the employer saving the profile.
  const crawled = `/api/companies/${id}/logo?v=0123456789ab`;
  assert.equal((await call("PUT", `/v2/employer/companies/${id}`, "anh", { ...profile, logo: crawled, coverImage: null })).body.logo, crawled);

  const { rows: [school] } = await pool.query(`insert into schools(name, province, description, type, cover_image) values ('Trường Có Logo', 'Hà Nội', 'Kiểm thử', 'university', 'https://truong.vn/cu.jpg') returning id`);
  const asked = await call("POST", "/v2/me/school-access", "truonganh", { schoolId: school.id, position: "Truyền thông", phone: "0901234567", logo, coverImage: cover });
  assert.equal(asked.status, 201);
  const current = async () => (await pool.query("select logo, cover_image from schools where id = $1", [school.id])).rows[0];
  assert.equal((await current()).logo, null, "a request changes nothing by itself");
  const item = (await call("GET", "/admin/recruitment/school-access", "duyet")).body.find((r: Json) => r.id === asked.body.id);
  assert.deepEqual([item.logo, item.coverImage, item.schoolLogo], [logo, cover, null]);
  await call("POST", `/admin/recruitment/school-access/${asked.body.id}/decision`, "duyet", { decision: "approved" });
  assert.deepEqual(await current(), { logo, cover_image: "https://truong.vn/cu.jpg" }, "fills the gap, keeps what is there");
});

test("an account follows its owner to a new sign-in only when the old one is gone", { skip: !url }, async () => {
  const second = (path: string) => fetch(`${base}${path}`, { headers: { "x-test-user": "truong", "x-test-login": "2" } });
  const before = (await call("GET", "/v2/me", "truong")).body.user.publicId;
  // The first sign-in still exists: the second one must not take the account over.
  assert.equal((await second("/v2/me")).status, 409);
  goneAccounts.add("test_truong");
  const moved = await second("/v2/me");
  assert.equal(moved.status, 200);
  assert.equal((await moved.json() as Json).user.publicId, before);
  assert.equal(((await (await second("/v2/me/school-access")).json()) as Json).hasAccess, true);
});

test("company directory: catalogue links, keyword, Ngành nghề and province filters", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  await pool.query(`delete from job_postings where company_id in (select id from companies where name like 'DBDN %')`);
  await pool.query(`delete from jobs where company_id in (select id from companies where name like 'DBDN %')`);
  await pool.query(`delete from companies where name like 'DBDN %'`);
  const add = async (name: string, industry: string, province: string, status = "active") => (await pool.query(
    `insert into companies (name, industry, province, description, size, status) values ($1, $2, $3, 'Mô tả', '50-199', $4) returning id, industry_id, province_id`, [name, industry, province, status])).rows[0];
  const functionId = async (slug: string) => (await pool.query(`select id from job_functions where slug = $1`, [slug])).rows[0].id as number;
  const bank = await add("DBDN Ngân hàng Á Đông", "Tài chính - Ngân hàng", "Hồ Chí Minh");
  const clinic = await add("DBDN Phòng khám An Tâm", "Y tế", "Nam Định");
  const odd = await add("DBDN Tên Lạ", "Ngành chưa có", "Toàn quốc");
  await add("DBDN Bị Từ Chối", "Bảo hiểm", "Hà Nội", "inactive");
  const provinceId = async (name: string) => (await pool.query(`select id from provinces where name = $1`, [name])).rows[0].id as number;

  // Free text resolves to the shared catalogues, old province names included.
  assert.equal(bank.province_id, await provinceId("TP.HCM"));
  assert.equal(clinic.province_id, await provinceId("Ninh Bình"));
  assert.ok(clinic.industry_id, "short industry name is recognised");
  assert.deepEqual([odd.industry_id, odd.province_id], [null, null]);

  const it = await functionId("cong-nghe-thong-tin-vien-thong"), finance = await functionId("ngan-hang-dich-vu-tai-chinh");
  const software = await functionId("cong-nghe-thong-tin-vien-thong--phan-mem-may-tinh");
  const post = (slug: string, expires: string) => pool.query(`insert into job_postings (slug, company_id, title, province_id, job_function_id, description, requirements, status, published_at, expires_at)
    values ($1, $2, 'Lập trình viên Java', 1, $3, 'Mô tả', 'Yêu cầu', 'published', now(), now() + $4::interval)`, [slug, bank.id, software, expires]);
  await post("dbdn-live", "10 days");
  const names = async (query: string): Promise<string[]> => {
    const found = await call("GET", `/v2/companies?pageSize=50&${query}`);
    assert.equal(found.status, 200, JSON.stringify(found.body));
    return found.body.items.map((c: Json) => c.name).filter((n: string) => n.startsWith("DBDN"));
  };

  assert.deepEqual(await names("q=dbdn ngan hang"), ["DBDN Ngân hàng Á Đông"], "accents are optional");
  assert.deepEqual(await names("q=a dong ngan hang dbdn"), ["DBDN Ngân hàng Á Đông"], "word order does not matter");
  assert.ok((await names("q=lap trinh vien java")).includes("DBDN Ngân hàng Á Đông"), "found by an open position");
  assert.deepEqual(await names("q=%25"), []);
  assert.ok((await names(`functionIds=${finance}`)).includes("DBDN Ngân hàng Á Đông"), "by its own field");
  assert.ok((await names(`functionIds=${it}`)).includes("DBDN Ngân hàng Á Đông"), "group matches a posting in a specialisation");
  assert.ok((await names(`functionIds=${software}`)).includes("DBDN Ngân hàng Á Đông"));
  assert.ok((await names("provinceIds=1")).includes("DBDN Ngân hàng Á Đông"), "hires in Hà Nội");
  assert.ok((await names(`functionIds=${await functionId("khac")}`)).includes("DBDN Tên Lạ"), "unknown fields are under Khác");
  assert.ok((await names("industry=Y tế - Dược")).includes("DBDN Phòng khám An Tâm"));
  assert.ok(!(await names("q=dbdn")).includes("DBDN Bị Từ Chối"));
  const [hit] = (await call("GET", `/v2/companies?q=dbdn&functionIds=${it}`)).body.items;
  assert.equal(hit.matchedPostings, 1);
  assert.equal(hit.contactEmail, undefined);

  // Every group is offered, and each number equals what picking it returns.
  const facets = (await call("GET", "/v2/companies/facets?q=dbdn")).body;
  assert.equal(facets.groups.length, 29);
  for (const group of facets.groups) {
    for (const node of [group, ...group.children]) assert.equal((await call("GET", `/v2/companies?q=dbdn&functionIds=${node.id}`)).body.total, node.count, node.label);
  }
  for (const p of facets.provinces) assert.equal((await call("GET", `/v2/companies?q=dbdn&provinceIds=${p.id}`)).body.total, p.count, p.name);

  // An expired posting no longer links the company.
  await pool.query(`update job_postings set expires_at = now() - interval '1 day' where slug = 'dbdn-live'`);
  assert.ok(!(await names(`functionIds=${it}`)).includes("DBDN Ngân hàng Á Đông"));
  // Adding the missing field in the admin catalogue links the companies that already use its name.
  await pool.query(`delete from job_industries where slug = 'nganh-chua-co'`);
  const added = (await pool.query(`insert into job_industries (label, slug) values ('Ngành chưa có', 'nganh-chua-co') returning id`)).rows[0].id;
  assert.equal((await pool.query(`select industry_id from companies where id = $1`, [odd.id])).rows[0].industry_id, added);
  await pool.query(`delete from job_industries where id = $1`, [added]);
});
