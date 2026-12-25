/**
 * Ghép hai chiều và đẩy tin (thiết kế "Thuật toán kết nối và đẩy tin").
 * The scoring tests are pure and always run; the API tests need RECRUITMENT_TEST_DATABASE_URL (see recruitment.integration.test.ts).
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import type { PostingFacts, ProfileFacts } from "./matching";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
// Loaded after DATABASE_URL is set: the scorer reads level names from @workspace/db.
const scorer = () => import("./matching");

// ── Bộ chấm ──────────────────────────────────────────────────────────────────
const today = new Date("2026-12-25T00:00:00Z");
const skill = (name: string) => ({ slug: name.toLowerCase(), name });
const lan: ProfileFacts = {
  skills: ["Excel", "Thue", "MISA"].map(skill), yearsExperience: 0, headline: "Kế toán tổng hợp", currentLevel: "junior",
  experiences: [{ title: "Kế toán viên", startDate: "2023-06-01", endDate: null }, { title: "Thực tập kế toán", startDate: "2023-01-01", endDate: "2023-07-01" }],
  desiredTitles: ["Kế toán tổng hợp"], provinceId: 79, desiredProvinceIds: [79], regions: ["southeast"], expectedSalaryMin: 15_000_000, desiredIndustryIds: [],
};
const posting: PostingFacts = {
  title: "Kế toán tổng hợp", requiredSkills: ["Excel", "Thue", "MISA"].map(skill), preferredSkills: [skill("Tieng-anh")], minYearsExperience: 2,
  level: "junior", provinceId: 79, region: "southeast", workMode: "onsite", salaryMin: 15_000_000, salaryMax: 20_000_000, salaryNegotiable: false,
  industryId: null, provinceName: "TP. Hồ Chí Minh",
};

test("experience: overlapping jobs are counted once", async () => {
  const { monthsOfExperience, rerank, scorePair, titlesAlike } = await scorer();
  assert.equal(monthsOfExperience([{ title: "a", startDate: "2020-01-01", endDate: "2021-01-01" }, { title: "b", startDate: "2020-07-01", endDate: "2021-07-01" }], today), 18);
});

test("titles: shared meaningful words, not filler", async () => {
  const { monthsOfExperience, rerank, scorePair, titlesAlike } = await scorer();
  assert.ok(titlesAlike("Kế toán tổng hợp", "Ke toan tong hop"));
  assert.ok(!titlesAlike("Nhân viên kinh doanh", "Nhân viên kế toán"), "'nhân viên' alone does not make two titles alike");
});

test("score: a candidate who fits and wants the job is a strong match with reasons", async () => {
  const { monthsOfExperience, rerank, scorePair, titlesAlike } = await scorer();
  const m = scorePair(lan, posting, today);
  assert.equal(m.tier, "strong", JSON.stringify(m));
  assert.ok(m.reasons.some((r) => r.startsWith("Khớp 3/3 kỹ năng bắt buộc")));
  assert.ok(m.reasons.some((r) => r.includes("Đủ 2 năm")));
  assert.deepEqual(m.missingSkills, ["Tieng-anh"]);
});

test("score: both sides must agree (salary far below what the candidate wants)", async () => {
  const { monthsOfExperience, rerank, scorePair, titlesAlike } = await scorer();
  const m = scorePair({ ...lan, expectedSalaryMin: 40_000_000 }, posting, today);
  assert.notEqual(m.tier, "strong");
  assert.ok(m.gaps.includes("Lương thấp hơn mức bạn mong muốn"));
  assert.ok(m.score < scorePair(lan, posting, today).score);
});

test("score: missing two required skills is never strong", async () => {
  const { monthsOfExperience, rerank, scorePair, titlesAlike } = await scorer();
  const m = scorePair({ ...lan, skills: [skill("Excel")] }, posting, today);
  assert.notEqual(m.tier, "strong");
});

test("rerank: at most two items of one company in the first ten", async () => {
  const { monthsOfExperience, rerank, scorePair, titlesAlike } = await scorer();
  const strong = scorePair(lan, posting, today);
  const items = Array.from({ length: 20 }, (_, i) => ({ id: i, match: { ...strong, score: 90 - i }, publishedAt: null, group: i < 5 ? 1 : i }));
  const top = rerank(items, 2, today).slice(0, 10);
  assert.equal(top.filter((x) => x.group === 1).length, 2);
});

// ── API ──────────────────────────────────────────────────────────────────────
let base = "";
let close: () => Promise<void> = async () => {};
async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

before(async () => {
  if (!url) return;
  const { createRecruitmentRouter } = await import("./index");
  const { pool } = await import("@workspace/db");
  const router = createRecruitmentRouter(async (req) => {
    const id = req.header("x-test-user");
    return id ? { authId: `test_${id}`, isGone: async () => false, loadProfile: async () => ({ email: `${id}@test.local`, emailVerified: true, fullName: `User ${id}`, avatarUrl: null }) } : null;
  });
  const app = express();
  app.use(express.json());
  app.use("/api", router);
  const server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = async () => { server.close(); await pool.end(); };
  await pool.query(`truncate users, job_postings, match_queue, match_push_log restart identity cascade`);
  await pool.query(`delete from companies where tax_code like '98%'`);
});
after(() => close());

test("matching: a new posting reaches the candidate who fits, once, and the recruiter hears about the profile", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  const { runMatchingOnce } = await import("./match-push");
  const [{ id: hcm }] = (await pool.query(`select id from provinces order by id limit 1`)).rows;

  // Two job seekers: one accountant, one designer.
  for (const who of ["lan", "minh"]) assert.equal((await call("POST", "/v2/me/onboarding", who, { accountType: "candidate" })).status, 200);
  const lanBody = {
    fullName: "Trần Thị Lan", phone: "0901234567", headline: "Kế toán tổng hợp", summary: "Ba năm kế toán tại doanh nghiệp sản xuất, quen MISA và quyết toán thuế.",
    provinceId: hcm, desiredProvinceIds: [hcm], yearsExperience: 3, currentLevel: "junior", desiredTitles: ["Kế toán tổng hợp"], expectedSalaryMin: 15_000_000,
    skills: ["MS Excel", "Thuế", "MISA"], experiences: [{ companyName: "Cty A", title: "Kế toán viên", startDate: "2022-06-01" }],
    educations: [{ schoolName: "ĐH Kinh tế", major: "Kế toán" }],
  };
  const saved = await call("PUT", "/v2/me/profile", "lan", lanBody);
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.ok(saved.body.skills.some((s: { name: string }) => s.name === "Excel"), "\"MS Excel\" is saved as the skill Excel");
  await call("PUT", "/v2/me/profile", "minh", {
    fullName: "Lê Minh", phone: "0907654321", headline: "Thiết kế đồ họa", summary: "Thiết kế ấn phẩm và nhận diện thương hiệu cho các thương hiệu bán lẻ.",
    provinceId: hcm, yearsExperience: 2, currentLevel: "junior", desiredTitles: ["Thiết kế đồ họa"], expectedSalaryMin: 12_000_000,
    skills: ["Photoshop", "Illustrator", "Figma"], experiences: [{ companyName: "Studio B", title: "Designer", startDate: "2023-01-01" }],
    educations: [{ schoolName: "ĐH Mỹ thuật", major: "Thiết kế" }],
  });
  await runMatchingOnce();

  // A verified company posts an accountant job; "Excel" typed by the employer and "MS Excel" by Lan are one skill.
  const company = await call("POST", "/v2/employer/companies", "hoa", { name: "Công ty Sản Xuất Thử", taxCode: "9800000001", industry: "Sản xuất", province: "TP. Hồ Chí Minh", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử ghép." });
  assert.equal(company.status, 201, JSON.stringify(company.body));
  await pool.query(`update companies set status = 'active' where id = $1`, [company.body.id]);
  const draft = await call("POST", `/v2/employer/companies/${company.body.id}/job-postings`, "hoa", {
    title: "Kế toán tổng hợp", provinceId: hcm, level: "junior", minYearsExperience: 2, salaryMin: 15_000_000, salaryMax: 20_000_000,
    description: "Phụ trách sổ sách, báo cáo thuế hằng tháng và quyết toán năm cho nhà máy.", requirements: "Hai năm kế toán, dùng MISA.",
    skills: ["Excel", "Thuế", "MISA"], preferredSkills: ["Tiếng Anh"],
  });
  assert.equal(draft.status, 201, JSON.stringify(draft.body));
  const edit = await call("GET", `/v2/employer/job-postings/${draft.body.publicId}`, "hoa");
  assert.deepEqual(edit.body.skills.map((s: { required: boolean }) => s.required), [true, true, true, false]);
  assert.equal((await call("POST", `/v2/employer/job-postings/${draft.body.publicId}/status`, "hoa", { status: "published" })).body.status, "published");
  await runMatchingOnce();

  const lanNotes = (await pool.query(`select n.type, n.title, n.link from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_lan' and n.type like 'job_match%'`)).rows;
  assert.equal(lanNotes.length, 1, JSON.stringify(lanNotes));
  assert.match(lanNotes[0].title, /Kế toán tổng hợp/);
  const minhNotes = (await pool.query(`select 1 from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_minh' and n.type like 'job_match%'`)).rows;
  assert.equal(minhNotes.length, 0, "the designer is not pushed an accountant job");

  const hoaNotes = (await pool.query(`select n.title, n.link from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_hoa' and n.type = 'candidate_match_digest'`)).rows;
  assert.equal(hoaNotes.length, 1);
  assert.match(hoaNotes[0].title, /1 hồ sơ mới rất phù hợp/);
  assert.equal(hoaNotes[0].link, `/employer/candidates?tin=${draft.body.publicId}`);

  // Lists: the candidate sees why; the recruiter sees the profile without contact details.
  const recommended = await call("GET", "/v2/me/recommended-jobs", "lan");
  assert.equal(recommended.body.items[0].tier, "strong", JSON.stringify(recommended.body));
  assert.ok(recommended.body.items[0].reasons.some((r: string) => r.startsWith("Khớp 3/3")));
  const candidates = await call("GET", `/v2/employer/job-postings/${draft.body.publicId}/recommended-candidates`, "hoa");
  assert.equal(candidates.status, 200, JSON.stringify(candidates.body));
  assert.equal(candidates.body.items[0].fullName, "Trần Thị Lan");
  assert.equal(candidates.body.items[0].tier, "strong");
  assert.equal(candidates.body.items[0].email, undefined);
  assert.equal((await call("GET", `/v2/employer/job-postings/${draft.body.publicId}/recommended-candidates`, "minh")).status, 403);

  // The same pair is never pushed twice, even when both sides are queued again.
  assert.equal((await call("PUT", "/v2/me/profile", "lan", lanBody)).status, 200);
  await call("POST", `/v2/employer/job-postings/${draft.body.publicId}/status`, "hoa", { status: "paused" });
  await call("POST", `/v2/employer/job-postings/${draft.body.publicId}/status`, "hoa", { status: "published" });
  await runMatchingOnce();
  const again = (await pool.query(`select count(*)::int as n from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_lan' and n.type like 'job_match%'`)).rows[0].n;
  assert.equal(again, 1);

  // Turning matches off stops the next push.
  const prefs = await call("PUT", "/v2/me/notification-preferences", "lan", { jobMatches: "off", jobMatchEmail: false, candidateMatches: "daily" });
  assert.equal(prefs.body.jobMatches, "off");
  const second = await call("POST", `/v2/employer/companies/${company.body.id}/job-postings`, "hoa", {
    title: "Kế toán tổng hợp (ca chiều)", provinceId: hcm, level: "junior", minYearsExperience: 1, salaryMin: 16_000_000, salaryMax: 18_000_000,
    description: "Phụ trách sổ sách và báo cáo thuế hằng tháng cho chi nhánh mới.", requirements: "Một năm kế toán.", skills: ["Excel", "Thuế"],
  });
  await call("POST", `/v2/employer/job-postings/${second.body.publicId}/status`, "hoa", { status: "published" });
  await runMatchingOnce();
  const afterOff = (await pool.query(`select count(*)::int as n from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_lan' and n.type like 'job_match%'`)).rows[0].n;
  assert.equal(afterOff, 1, "no push once the candidate turned matches off");
});

test("internship requests share the title matcher: the wanted position counts", async () => {
  const { matchListing } = await import("./internship-listing-match");
  const listing = { major: "Quản trị kinh doanh", position: "Thực tập marketing số", skills: [], provinceIds: [1], remoteOk: false, startDate: "2027-03-01", purpose: "course" };
  const want = { title: "Thực tập sinh Marketing số", majors: [], skills: [], provinceId: 1, startDate: null, startFlexible: true, types: [], remote: false };
  const m = matchListing(listing, { majors: [], provinceId: 1, postings: [want] });
  assert.equal(m.tier, "good", JSON.stringify(m));
  assert.ok(m.reasons.some((r) => r.startsWith("Vị trí muốn làm hợp với tin")));
  assert.equal(matchListing({ ...listing, position: "Kế toán" }, { majors: [], provinceId: 1, postings: [want] }).tier, "other");
});

test("matching, round two: invitations, internships for students, slowing down, metrics", { skip: !url }, async () => {
  const { pool } = await import("@workspace/db");
  const { runMatchingOnce, enqueueMatch, IGNORED_BEFORE_SLOWDOWN } = await import("./match-push");
  const [{ id: hcm }] = (await pool.query(`select id from provinces order by id limit 1`)).rows;
  const profileOf = async (who: string) => Number((await pool.query(`select cp.id from candidate_profiles cp join users u on u.id = cp.user_id where u.auth_provider_id = $1`, [`test_${who}`])).rows[0].id);
  const live = (await pool.query(`select public_id, title from job_postings where status = 'published' order by id`)).rows as { public_id: string; title: string }[];
  const [first, second] = [live[0]!.public_id, live[1]!.public_id];

  // ── Invitations: one per posting and person, answered by applying or declining ──
  const lan = await profileOf("lan");
  const minh = await profileOf("minh");
  const invite = (publicId: string, profileId: number, as = "hoa") => call("POST", `/v2/employer/job-postings/${publicId}/invitations`, as, { profileId, message: "Chị thấy hồ sơ em rất hợp, em ứng tuyển nhé." });
  assert.equal((await invite(second, lan, "minh")).status, 403, "only the company's recruiters invite");
  const sent = await invite(second, lan);
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  assert.equal((await invite(second, lan)).status, 409, "no second invitation for the same posting");
  const note = (await pool.query(`select n.title, n.link from notifications n join users u on u.id = n.user_id where u.auth_provider_id = 'test_lan' and n.type = 'job_invitation'`)).rows;
  assert.equal(note.length, 1, "an invitation reaches the candidate even with match pushes turned off");
  assert.match(note[0].link, /^\/viec-lam\//);
  const mine = await call("GET", "/v2/me/job-invitations", "lan");
  assert.equal(mine.body.length, 1);
  assert.equal(mine.body[0].status, "sent");
  assert.equal(mine.body[0].posting.open, true);
  const listed = await call("GET", `/v2/employer/job-postings/${second}/recommended-candidates`, "hoa");
  assert.equal(listed.body.items.find((c: { profileId: number }) => c.profileId === lan)?.invitation, "sent");
  assert.equal((await call("POST", `/v2/job-postings/${second}/apply`, "lan", {})).status, 201);
  assert.equal((await call("GET", "/v2/me/job-invitations", "lan")).body[0].status, "applied", "applying answers the invitation");

  assert.equal((await invite(first, minh)).status, 201);
  const minhInvite = (await call("GET", "/v2/me/job-invitations", "minh")).body[0];
  assert.equal((await call("POST", `/v2/me/job-invitations/${minhInvite.publicId}/decline`, "minh")).body.status, "declined");
  assert.equal((await call("POST", `/v2/me/job-invitations/${minhInvite.publicId}/decline`, "minh")).status, 404);
  assert.equal((await invite(first, minh)).status, 409, "a declined invitation is not sent again");

  // ── Internship postings reach students only; someone ignoring pushes gets the digest instead ──
  const student = {
    phone: "0911111111", headline: "Sinh viên kế toán", summary: "Sinh viên năm cuối ngành kế toán, đã làm sổ sách cho câu lạc bộ và quen MISA.",
    provinceId: hcm, desiredProvinceIds: [hcm], yearsExperience: 0, currentLevel: "intern", desiredTitles: ["Thực tập kế toán"],
    skills: ["Excel", "Thuế", "MISA"], experiences: [{ companyName: "CLB Kế toán", title: "Thủ quỹ", startDate: "2025-09-01" }],
    educations: [{ schoolName: "ĐH Kinh tế", major: "Kế toán" }],
  };
  for (const [who, name, phone] of [["an", "Phạm Văn An", "0911111111"], ["binh", "Võ Thị Bình", "0922222222"]] as const) {
    assert.equal((await call("POST", "/v2/me/onboarding", who, { accountType: "student" })).status, 200);
    const r = await call("PUT", "/v2/me/profile", who, { ...student, fullName: name, phone });
    assert.equal(r.status, 200, JSON.stringify(r.body));
  }
  await runMatchingOnce();
  await pool.query(`insert into notifications (user_id, type, title, created_at) select u.id, 'job_match', 'Tin cũ chưa mở', now() - interval '1 day' from users u, generate_series(1, ${IGNORED_BEFORE_SLOWDOWN}) where u.auth_provider_id = 'test_binh'`);

  const company = Number((await pool.query(`select id from companies where tax_code = '9800000001'`)).rows[0].id);
  const intern = await call("POST", `/v2/employer/companies/${company}/job-postings`, "hoa", {
    kind: "internship", title: "Thực tập kế toán", provinceId: hcm, level: "intern", employmentType: "internship", workMode: "onsite", salaryNegotiable: true,
    description: "Hỗ trợ kế toán tổng hợp nhập chứng từ, đối chiếu công nợ và làm báo cáo thuế hằng tháng.", requirements: "Sinh viên năm cuối ngành kế toán.",
    skills: ["Excel", "Thuế", "MISA"],
  });
  assert.equal(intern.status, 201, JSON.stringify(intern.body));
  const internId = Number((await pool.query(`update job_postings set status = 'published', published_at = now(), expires_at = now() + interval '30 days' where public_id = $1 returning id`, [intern.body.publicId])).rows[0].id);
  await enqueueMatch("posting", internId);
  await runMatchingOnce();
  const notes = async (who: string, type: string) => (await pool.query(`select n.title, n.link from notifications n join users u on u.id = n.user_id where u.auth_provider_id = $1 and n.type = $2 and n.title <> 'Tin cũ chưa mở'`, [`test_${who}`, type])).rows;
  const anNotes = await notes("an", "job_match");
  assert.ok(anNotes.some((n) => n.link.startsWith("/thuc-tap/") && /^Tin thực tập rất phù hợp/.test(n.title)), JSON.stringify(anNotes));
  assert.equal((await notes("binh", "job_match")).filter((n) => n.link.startsWith("/thuc-tap/")).length, 0, "no instant push for someone who left the last ones unread");
  assert.equal((await notes("binh", "job_match_digest")).length, 1, "the digest still tells them");
  const toLan = (await pool.query(`select 1 from match_push_log l join users u on u.id = l.recipient_id where l.audience = 'candidate' and u.auth_provider_id = 'test_lan' and l.subject_id = $1`, [internId])).rows;
  assert.equal(toLan.length, 0, "an internship is not pushed to a job seeker who is not a student");

  // ── Metrics for the admin ──
  const metrics = await call("GET", "/admin/recruitment/matching?days=30");
  assert.equal(metrics.status, 200, JSON.stringify(metrics.body));
  assert.deepEqual(metrics.body.invitations, { sent: 2, applied: 1, declined: 1 });
  assert.ok(metrics.body.pushes.candidate >= 3, JSON.stringify(metrics.body));
  assert.ok(metrics.body.instant.sent >= 2);
  assert.equal(metrics.body.annoyance.turnedOff, 1);
  assert.equal(metrics.body.annoyance.slowedDown, 1);
  assert.equal(metrics.body.enoughData, false);
  assert.equal((await call("GET", "/admin/recruitment/matching?days=5")).status, 400);
});
