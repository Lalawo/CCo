/**
 * Tăng trưởng, thương hiệu, mục tiêu và vận hành (specs/10-thong-ke-tuyen-dung.md, phần F) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0035 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import { targetState, vietnamToday } from "./analytics-kpi";
import { KPI_DEFINITIONS } from "./kpi-definitions";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
delete process.env.SMTP_HOST;

let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });
async function call(method: string, path: string, as?: string, body?: unknown, visitor: string = randomUUID(), agent = "Mozilla/5.0 (Windows NT 10.0) Chrome/140"): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", "x-cc-visit": `${visitor};facebook`, "user-agent": agent, ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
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
  await query(`truncate users, job_postings restart identity cascade`);
  await query(`delete from companies where tax_code like '99%'`);
  await query(`delete from companies where name = '[Mẫu] Tăng trưởng'`);
  await query(`delete from school_memberships where user_id in ('test_grodean', 'test_groofficer', 'test_grootherdean', 'test_gorroot')`);
  await query(`truncate page_events, page_daily, kpi_targets, uptime_checks`);
  await query(`update analytics_meta set growth_since = now() - interval '200 days'`);
});
after(() => close());

test("KPI definitions: one row per code, and only what can be computed takes a target", () => {
  assert.equal(new Set(KPI_DEFINITIONS.map((d) => d.code)).size, KPI_DEFINITIONS.length);
  const phaseOne = "PLT-01 PLT-02 PLT-07 USR-01 USR-03 USR-04 USR-05 USR-06 USR-07 EMP-07 EMP-09 JOB-11 JOB-13 CAN-04 CAN-05 BRD-01 BRD-02 BRD-03 BRD-04 BRD-05 MAR-06 CSM-03 CSM-04 SYS-06".split(" ");
  assert.equal(phaseOne.length, 24);
  for (const code of phaseOne) assert.ok(KPI_DEFINITIONS.some((d) => d.code === code && d.formula), code);
});

test("target states: counts grow through the period, rates are compared as they stand", () => {
  const count = { unit: "count", better: "higher" as const, target: 100 }, days = { unit: "days", better: "lower" as const, target: 10 };
  assert.deepEqual([[50, 0.5], [49, 0.5], [100, 0.5], [99, 1], [100, 1], [null, 0.5], [null, 0]].map(([actual, elapsed]) => targetState({ ...count, actual: actual as number | null, elapsed: elapsed as number })), ["on_track", "behind", "reached", "missed", "reached", "no_data", "not_started"]);
  assert.deepEqual([[9, 0.2], [11, 0.2], [10, 1], [11, 1]].map(([actual, elapsed]) => targetState({ ...days, actual: actual!, elapsed: elapsed! })), ["on_track", "behind", "reached", "missed"]);
});

test("users, pages, followers, service levels, targets, customers and uptime", { skip: !url }, async () => {
  const today = vietnamToday(), range = `from=${today}&to=${today}`;
  const back = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
  const wide = `from=${back(59)}&to=${today}`;
  const admin = async (path: string, r = range) => { const res = await call("GET", `/admin/analytics${path}?${r}`); assert.equal(res.status, 200, JSON.stringify(res.body)); return res.body; };
  const company = async (owner: string, tax: string) => {
    const made = await call("POST", "/v2/employer/companies", owner, { name: `Công ty ${owner}`, taxCode: tax, industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử tăng trưởng." });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    await query(`update companies set status = 'active' where id = $1`, [made.body.id]);
    return made.body.id as number;
  };
  const a = await company("groa", "9900000301"), b = await company("grob", "9900000302"), c = await company("groc", "9900000303");
  const role = async (who: string, companyId: number, name: string) => { await call("GET", "/v2/me", who); await query(`insert into company_memberships(company_id, user_id, role) select $1, id, $2 from users where email = $3`, [companyId, name, `${who}@test.local`]); };
  await role("rec", a, "RECRUITER"); await role("view", a, "VIEWER"); await role("lead", a, "HIRING_MANAGER");
  const [school, otherSchool] = (await query(`insert into schools(name, province, description, type, profile_verification_status) values ('Trường Tăng Trưởng', 'Hà Nội', 'x', 'university', 'verified'), ('Trường Khác', 'Hà Nội', 'x', 'university', 'verified') returning id`)).rows.map((r) => r.id as number);
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_grodean', 'SCHOOL_ADMIN'), ($1, 'test_groofficer', 'ADMISSION_OFFICER'), ($2, 'test_grootherdean', 'SCHOOL_ADMIN'), ($2, 'test_gorroot', 'SUPER_ADMIN')`, [school, otherSchool]);
  for (const who of ["grodean", "gorroot"]) await call("GET", "/v2/me", who);

  // ── Lượt xem trang: gửi lại, tải lại, bot và người của đơn vị không tính ──
  const reader = randomUUID(), eventId = randomUUID();
  const view = (id: number, o: { as?: string; visitor?: string; agent?: string; eventId?: string; pageType?: string } = {}) => call("POST", "/v2/page-views", o.as, { eventId: o.eventId ?? randomUUID(), pageType: o.pageType ?? "company", id }, o.visitor ?? randomUUID(), o.agent);
  assert.equal((await view(a, { visitor: reader, eventId })).status, 204);
  await view(a, { visitor: reader, eventId }); await view(a, { visitor: reader });
  await view(a, { agent: "Googlebot/2.1" }); await view(a, { as: "groa" }); await view(a, { as: "view" }); await view(a, { as: "gorroot" });
  await view(999_999_999);
  await view(a, { as: "p1" }); await view(b); await view(school, { pageType: "school" }); await view(school, { pageType: "school", as: "grodean" });
  const sample = (await query(`insert into companies(name, industry, province, description, size, is_sample) values ('[Mẫu] Tăng trưởng', 'CNTT', 'Hà Nội', 'x', '1-10', true) returning id`)).rows[0].id as number;
  await view(sample);
  assert.equal((await view(a, { pageType: "job" })).status, 400);
  let brand = (await call("GET", `/company/analytics/branding?${range}`, "groa")).body;
  assert.deepEqual([brand.page.views, brand.page.viewers, brand.page.by_source], [2, 2, [{ source: "facebook", views: 2 }]]);
  await call("GET", "/v2/me", "p9", undefined, reader); await view(b, { as: "p9", visitor: reader });
  assert.equal((await query(`select count(*)::int as n from page_events where session_id = $1 and user_id is null`, [reader])).rows[0].n, 0, "đăng nhập rồi thì lượt xem trước đó là của người ấy");
  const all = await admin("/branding");
  assert.deepEqual([all.page.views, all.companies.map((x: any) => [x.company_id, x.views])], [4, [[a, 2], [b, 2]]]);
  assert.equal((await admin("/branding", `${range}&company=${b}`)).page.views, 2);
  assert.equal((await call("GET", `/school/analytics/page-views?${range}`, "grodean")).body.views, 1);
  assert.equal((await call("GET", `/school/analytics/page-views?${range}`, "groofficer")).status, 403);

  // ── Theo dõi: chỉ ghi khi có thay đổi ──
  for (const who of ["p1", "p2", "p3"]) for (let i = 0; i < 2; i++) assert.equal((await call("PUT", `/v2/me/followed-companies/${a}`, who)).status, 204);
  await call("DELETE", `/v2/me/followed-companies/${a}`, "p2"); await call("DELETE", `/v2/me/followed-companies/${a}`, "p2");
  // ── Đánh giá: dưới ba đánh giá đã duyệt thì chưa có điểm ──
  const review = async (who: string, stars: number, recommend: boolean | null, status = "approved") => query(`insert into company_reviews(company_id, user_id, employment_status, rating_overall, pros, cons, recommend, moderation_status) select $1, id, 'former', $2, 'x', 'x', $3, $4 from users where email = $5`, [a, stars, recommend, status, `${who}@test.local`]);
  await review("p1", 5, true); await review("p2", 4, null);
  brand = (await call("GET", `/company/analytics/branding?${range}`, "groa")).body;
  assert.deepEqual(brand.followers, { now: 2, at_end: 2, followed: 3, unfollowed: 1, gained: 2 });
  assert.deepEqual([brand.reviews.total, brand.reviews.average], [2, null]);
  await review("p3", 3, false); await review("p9", 1, false, "pending");
  brand = (await call("GET", `/company/analytics/branding?${range}`, "groa")).body;
  assert.deepEqual([brand.reviews.average, brand.reviews.waiting, brand.reviews.recommend.value, brand.reviews.recommend.whole, brand.reviews.recommend.small_sample, brand.by_month.at(-1).average_rating], [4, 1, 50, 2, true, 4]);

  // ── Mức phản hồi ──
  const fn = (await query(`select id from job_functions where parent_id is not null order by id limit 1`)).rows[0].id;
  const posting = async (owner: string, companyId: number, title: string) => {
    const made = await call("POST", `/v2/employer/companies/${companyId}/job-postings`, owner, { kind: "job", title, workMode: "onsite", provinceId: 1, jobFunctionId: fn, headcount: 2, description: "Mô tả công việc đủ dài cho kiểm thử tăng trưởng.", requirements: "Yêu cầu kiểm thử." });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    assert.equal((await call("POST", `/v2/employer/job-postings/${made.body.publicId}/status`, owner, { status: "published" })).body.status, "published");
    return made.body.publicId as string;
  };
  const j1 = await posting("groa", a, "Tin một của A"), j2 = await posting("groa", a, "Tin hai của A"), j3 = await posting("grob", b, "Tin của B"), j4 = await posting("groc", c, "Tin một của C"), j5 = await posting("groc", c, "Tin hai của C");
  const apply = async (who: string, job: string, daysAgo: number, answeredAfter?: number, status = "rejected") => {
    const made = await call("POST", `/v2/job-postings/${job}/apply`, who, {}); assert.equal(made.status, 201, JSON.stringify(made.body));
    const id = made.body.publicId as string, at = (n: number) => `now() - interval '${n} days'`;
    if (answeredAfter != null) await query(`update job_applications set status = $2 where public_id = $1`, [id, status]);
    await query(`update job_applications set applied_at = ${at(daysAgo)} where public_id = $1`, [id]);
    await query(`update application_milestones set reached_at = ${at(daysAgo)} where event_name = 'application_submitted' and application_id = (select id from job_applications where public_id = $1)`, [id]);
    if (answeredAfter != null) await query(`update application_milestones set reached_at = ${at(daysAgo - answeredAfter)} where event_name <> 'application_submitted' and application_id = (select id from job_applications where public_id = $1)`, [id]);
    return id;
  };
  await apply("p1", j1, 40, 2); await apply("p2", j1, 35, 5); await apply("p3", j1, 33); await apply("p1", j2, 5, 1); await apply("p9", j1, 1);
  await apply("p1", j3, 10, 1); await apply("p2", j4, 10); await apply("p3", j5, 10);
  const service = (await call("GET", `/company/analytics/service?${wide}`, "groa")).body;
  assert.deepEqual([service.response.part, service.response.whole, service.response.value], [2, 4, 50], "hồ sơ mới nộp chưa đủ 3 ngày thì chưa xét");
  assert.deepEqual([service.reply.part, service.reply.whole], [2, 3]);
  assert.deepEqual([service.result.part, service.result.whole, service.result.value], [2, 3, 66.67]);
  assert.deepEqual([service.applications_per_applicant, service.applicants, service.unknown_source.whole], [1.25, 4, 5]);
  const everyone = await admin("/service", wide), ofB = await admin("/service", `${wide}&company=${b}`), ofC = await admin("/service", `${wide}&company=${c}`);
  assert.equal(service.response.whole + ofB.response.whole + ofC.response.whole, everyone.response.whole, "các doanh nghiệp cộng lại bằng toàn hệ thống");
  assert.equal((await call("GET", `/company/analytics/service?${range}&source=google`, "groa")).body.response.value, null, "không có hồ sơ thì không ghi 0%");

  // ── Tuổi tin và xếp loại ──
  for (const [job, age] of [[j1, 50], [j2, 20], [j3, 20], [j4, 10], [j5, 10]] as const) await query(`update job_postings set published_at = now() - make_interval(days => $2) where public_id = $1`, [job, age]);
  assert.deepEqual((await admin("/service", wide)).job_ages, [{ key: "0_7", jobs: 0 }, { key: "8_14", jobs: 2 }, { key: "15_30", jobs: 2 }, { key: "31_45", jobs: 0 }, { key: "46_plus", jobs: 1 }]);
  const graded = (await admin("/service", wide)).job_grades;
  assert.deepEqual(graded.counts, [{ grade: "high", jobs: 1 }, { grade: "normal", jobs: 4 }, { grade: "low", jobs: 0 }, { grade: "unrated", jobs: 0 }]);
  assert.deepEqual([graded.high[0].job_id, graded.high[0].applications, graded.high[0].middle], [j1, 4, 1]);
  const own = (await call("GET", `/company/analytics/service?${wide}`, "groa")).body.job_grades;
  assert.deepEqual([own.counts.map((x: any) => x.jobs), "middle" in own.high[0]], [[1, 1, 0, 0], false], "doanh nghiệp không thấy mức của nơi khác");
  await query(`update job_postings set deleted_at = now() where public_id = $1`, [j5]);
  await query(`update job_postings set published_at = now() - interval '1 day' where public_id = $1`, [j5]);
  assert.equal((await admin("/service", wide)).job_grades.counts[3].jobs, 4, "ít tin để so thì chưa xếp loại");

  // ── Kết nối thành công: mỗi người một lần ──
  await query(`update job_applications set status = 'hired' where job_posting_id = (select id from job_postings where public_id = $1) and profile_id = (select cp.id from candidate_profiles cp join users u on u.id = cp.user_id where u.email = 'p1@test.local')`, [j3]);
  await query(`update application_milestones set reached_at = now() where event_name = 'candidate_hired'`);
  const term = (await query(`insert into internship_terms(school_id, name, academic_year, semester, kind, registration_deadline, start_date, end_date, min_weeks, status, contact_name, contact_email)
    values ($1, 'Thực tập', '2026-2027', 'HK2', 'graduation', current_date + 10, current_date + 20, current_date + 120, 10, 'open', 'Phòng', 'a@truong.test') returning id`, [school])).rows[0].id;
  const intern = async (who: string, status: string) => {
    const reg = (await query(`insert into internship_registrations(term_id, profile_id, route, available_from, available_to, work_schedule, status, emergency_contact) select $1, cp.id, 'self_arranged', current_date, current_date + 100, 'full_time', 'eligible', '{}' from candidate_profiles cp join users u on u.id = cp.user_id where u.email = $2 returning id, profile_id`, [term, `${who}@test.local`])).rows[0];
    await query(`insert into internship_placements(registration_id, term_id, school_id, profile_id, route, company_id, company_name, position, start_date, end_date, mentor_name, mentor_email, status, school_decided_at, company_decided_at) values ($1, $2, $3, $4, 'self_arranged', $5, 'x', 'x', current_date, current_date + 90, 'x', 'x@test.local', $6, now(), now())`, [reg.id, term, school, reg.profile_id, b, status]);
  };
  await intern("p1", "confirmed"); await intern("p2", "confirmed"); await intern("p3", "pending");
  const linked = await admin("/connections");
  assert.deepEqual([linked.total, linked.hired, linked.interns, linked.by_month.length, linked.by_month.at(-1).total], [2, 1, 2, 12, 2]);

  // ── Hoạt động và giữ chân ──
  const joined = async (who: string, daysAgo: number, returned: number[]) => {
    await query(`update users set created_at = ($2::date + time '12:00') at time zone 'Asia/Ho_Chi_Minh' where email = $1`, [`${who}@test.local`, back(daysAgo)]);
    for (const n of returned) await query(`insert into user_activity_days(user_id, day) select id, $2::date from users where email = $1 on conflict do nothing`, [`${who}@test.local`, back(daysAgo - n)]);
  };
  await query(`delete from user_activity_days`);
  await joined("p1", 100, [0, 3, 20, 50]); await joined("p2", 100, [0, 9]); await joined("p3", 10, [0, 10]); await joined("p9", 2, [0, 1]); await joined("gorroot", 2, [2]);
  const users = await admin("/users/activity");
  assert.deepEqual([users.active.daily.total, users.active.weekly.total, users.active.monthly.total, users.active.monthly_complete], [1, 2, 2, true], "quản trị nền tảng không tính");
  assert.equal(users.active.stickiness, Math.round((4 / 30 / 2) * 10_000) / 100);
  assert.equal(users.accounts.by_type.employer, 6); assert.equal(users.accounts.by_type.school, 2);
  assert.equal(users.accounts.total, Object.values(users.accounts.by_type as Record<string, number>).reduce((x, y) => x + y, 0));
  assert.equal(users.profiles.total, users.profiles.complete.whole);
  const kept = await admin("/users/retention");
  // Chủ các công ty đăng ký hôm nay nên chưa ai qua đủ 7 ngày.
  assert.deepEqual([kept.total.d7.part, kept.total.d7.whole, kept.total.d30.part, kept.total.d30.whole, kept.total.d90.part, kept.total.d90.whole], [1, 3, 2, 2, 1, 2]);
  assert.equal(kept.cohorts.length, 6);
  // Bảng theo tháng: ai đăng ký tháng nào thì tính ở dòng đó, tháng đang chạy được đánh dấu.
  const dated = (n: number) => back(n).slice(0, 7), first = kept.monthly.find((r: any) => r.month === dated(100)), here = dated(0);
  assert.ok(first && first.users >= 2);
  const index = (month: string) => { const at = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5)); return at(month) - at(dated(100)) - 1; };
  // p1 quay lại sau 3, 20, 50 ngày; p2 sau 9 ngày. Hai người trong cùng một tháng chỉ đếm mỗi người một lần.
  const seen = new Map<string, Set<string>>();
  for (const [who, days] of [["p1", [3, 20, 50]], ["p2", [9]]] as const) for (const n of days) if (dated(100 - n) !== dated(100)) seen.set(dated(100 - n), (seen.get(dated(100 - n)) ?? new Set()).add(who));
  first.back.forEach((b: any, i: number) => { const month = [...seen.keys()].find((m) => index(m) === i); assert.equal(b.users, month ? seen.get(month)!.size : 0); assert.equal(b.rate, Math.round((b.users / first.users) * 10_000) / 100); });
  assert.equal(first.back.length, index(here) + 1); assert.deepEqual(first.back.map((b: any) => b.running), first.back.map((_: any, i: number) => i === index(here)));
  await query(`update analytics_meta set growth_since = now() - interval '5 days'`);
  const early = await admin("/users/activity");
  assert.deepEqual([early.active.stickiness, early.active.monthly_complete, early.recorded.since], [null, false, back(5)], "chưa đủ 30 ngày ghi nhận thì chưa tính độ gắn bó");
  assert.equal((await admin("/users/retention")).total.d7.value, null);
  await query(`delete from user_activity_days`);

  // ── Mục tiêu: ai đặt được, ai không ──
  const put = (path: string, as: string | undefined, target: number | null, extra: object = {}) => call("PUT", `${path}/targets`, as, { kpi_code: "PLT-04", period_start: back(59), period_end: today, target, ...extra });
  assert.equal((await put("/company/analytics", "groa", 10)).status, 204);
  assert.equal((await put("/company/analytics", "groa", 5)).status, 204);
  for (const who of ["rec", "view", "lead"]) assert.equal((await put("/company/analytics", who, 1)).status, 403, who);
  assert.equal((await call("PUT", `/company/analytics/targets?company_id=${a}`, "grob", { kpi_code: "PLT-04", period_start: today, period_end: today, target: 1 })).status, 403);
  assert.equal((await call("GET", `/company/analytics/branding?company_id=${a}&${range}`, "grob")).status, 403);
  const targets = (await call("GET", "/company/analytics/targets", "view")).body;
  assert.deepEqual([targets.can_set, targets.items.length, targets.items[0].target, targets.items[0].actual, targets.items[0].achievement, targets.items[0].state], [false, 1, 5, 5, 100, "reached"]);
  assert.deepEqual((await call("GET", "/company/analytics/targets", "grob")).body.items, []);
  assert.equal((await put("/company/analytics", "groa", 1, { kpi_code: "PLT-01" })).status, 400, "chỉ tiêu của nền tảng");
  assert.equal((await put("/company/analytics", "groa", 101, { kpi_code: "EMP-07" })).status, 400);
  assert.equal((await put("/company/analytics", "groa", 1, { period_start: today, period_end: back(3) })).status, 400);
  assert.equal((await put("/school/analytics", "grodean", 80, { kpi_code: "INT-02" })).status, 204);
  assert.equal((await put("/school/analytics", "groofficer", 80, { kpi_code: "INT-02" })).status, 403);
  assert.deepEqual((await call("GET", "/school/analytics/targets", "grootherdean")).body.items, []);
  assert.equal((await call("GET", `/school/analytics/targets?school_id=${school}`, "grootherdean")).status, 403);
  assert.equal((await put("/admin/analytics", "gorroot", 3, { kpi_code: "PLT-01" })).status, 204);
  assert.deepEqual((await call("GET", "/admin/analytics/targets")).body.items.map((t: any) => [t.code, t.actual, t.achievement]), [["PLT-01", 2, 66.67]]);
  assert.equal((await call("GET", `/admin/analytics/company/${a}/targets`)).body.can_set, false);
  assert.equal((await put(`/admin/analytics/company/${a}`, "gorroot", 3)).status, 403);
  await put("/company/analytics", "groa", null);
  assert.deepEqual((await call("GET", "/company/analytics/targets", "groa")).body.items, []);
  const codes = (await call("GET", "/company/analytics/definitions", "view")).body.items.map((d: any) => d.code);
  assert.ok(codes.includes("BRD-01") && !codes.includes("USR-03"));
  assert.equal((await call("GET", "/company/analytics/definitions")).status, 401);
  // Người bị giới hạn phòng ban không xem số chung của công ty.
  const dept = (await query(`insert into company_departments(company_id, name) values ($1, 'Kinh doanh') returning id`, [a])).rows[0].id;
  await query(`insert into company_membership_departments(membership_id, department_id) select m.id, $1 from company_memberships m join users u on u.id = m.user_id where u.email = 'lead@test.local'`, [dept]);
  assert.equal((await call("GET", "/company/analytics/targets", "lead")).status, 403);
  assert.equal((await call("GET", `/company/analytics/service?${wide}`, "lead")).body.response.whole, 0);

  // ── Khách hàng doanh nghiệp ──
  const now = await admin("/customers");
  assert.deepEqual([now.retention.whole, now.retention.value], [0, null]);
  await query(`update posting_status_history set changed_at = now() - interval '1 day' where job_posting_id in (select id from job_postings where company_id = $1)`, [b]);
  const later = await admin("/customers");
  assert.deepEqual([later.retention.part, later.retention.whole], [0, 1]);
  await query(`update companies set created_at = now() - interval '12 days' where id = $1`, [c]);
  assert.deepEqual((await admin("/customers", wide)).first_posting, { median_days: 2, companies: 1 }, "tin có trước ngày tạo doanh nghiệp thì bỏ qua");

  // ── Uptime: khoảng không có lần kiểm tra là lúc máy chủ không chạy ──
  assert.equal((await admin("/health", wide)).uptime, null);
  await query(`insert into uptime_checks select to_timestamp(floor(extract(epoch from now()) / 300) * 300 - 300 * n), n <> 2, case when n <> 2 then 20 end from generate_series(1, 10) n where n <> 5`);
  const health = await admin("/health", wide);
  assert.deepEqual([health.checks, health.failed, health.uptime, health.down_minutes, health.average_latency_ms], [10, 2, 80, 10, 20]);
  const { recordUptime } = await import("./analytics-tracking");
  await recordUptime(false, null); await recordUptime(true, 12); await recordUptime(false, null);
  assert.deepEqual((await query(`select ok, latency_ms from uptime_checks order by checked_at desc limit 1`)).rows, [{ ok: true, latency_ms: 12 }], "một lần tốt trong khoảng là đủ");
});
