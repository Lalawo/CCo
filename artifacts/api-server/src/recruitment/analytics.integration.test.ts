/**
 * Thống kê tuyển dụng ba cấp (specs/10-thong-ke-tuyen-dung.md) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0032 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import { applicationSteps, bucketsOf, conversionRates, emptyCounts, funnelSteps, periodOf, previousPeriod, vietnamToday } from "./analytics-kpi";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
delete process.env.SMTP_HOST;

let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });
const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1";

async function call(method: string, path: string, as?: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", "user-agent": PHONE, ...(as ? { "x-test-user": as } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body),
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
});
after(() => close());

test("KPI formulas: no denominator means no figure, not zero", () => {
  assert.deepEqual([...new Set(Object.values(conversionRates(emptyCounts())))], [null]);
  const c = { ...emptyCounts(), unique_viewers: 1250, unique_applicants: 146, impressions: 10_000, clicks: 850, total_applications: 150, valid_applications: 90, interview_attended: 0, offers_sent: 3 };
  const r = conversionRates(c);
  assert.deepEqual([r.view_to_apply_rate, r.impression_ctr, r.valid_cv_rate, r.hire_rate, r.offer_rate, r.probation_success_rate], [11.68, 8.5, 60, 0, null, null]);
  const steps = funnelSteps(c);
  assert.equal(steps.length, 10);
  assert.deepEqual([steps[1]!.percent_of_viewers, steps[1]!.drop_off_rate, steps[6]!.drop_off_rate], [11.68, 88.32, null]);
  assert.deepEqual(applicationSteps(c).map((x) => [x.step, x.count, x.percent_of_first, x.drop_off_rate]), [["sent", 150, 100, null], ["valid", 90, 60, 40], ["interviewed", 0, 0, 100], ["offered", 3, 2, null], ["hired", 0, 0, 100]], "cùng một đơn vị là hồ sơ từ đầu đến cuối");
});

test("periods follow the Vietnamese calendar", () => {
  const march = periodOf("2028-03-01", "2028-03-31");
  assert.equal(march.start.toISOString(), "2028-02-29T17:00:00.000Z");
  assert.equal(march.end.toISOString(), "2028-03-31T17:00:00.000Z");
  assert.deepEqual([previousPeriod(march).from, previousPeriod(march).to], ["2028-02-01", "2028-02-29"]);
  assert.deepEqual([previousPeriod(periodOf("2028-01-01", "2028-03-31")).from, previousPeriod(periodOf("2028-01-01", "2028-03-31")).to], ["2027-10-01", "2027-12-31"]);
  assert.deepEqual([previousPeriod(periodOf("2028-03-05", "2028-03-10")).from, previousPeriod(periodOf("2028-03-05", "2028-03-10")).to], ["2028-02-28", "2028-03-04"]);
  assert.equal(vietnamToday(new Date("2028-03-31T17:30:00Z")), "2028-04-01");
  assert.deepEqual(bucketsOf(periodOf("2027-11-15", "2028-02-02"), "month"), ["2027-11", "2027-12", "2028-01", "2028-02"]);
  assert.equal(bucketsOf(march, "day").length, 31);
});

test("three levels: tracking, statuses, figures, corrections and company isolation", { skip: !url }, async () => {
  const today = vietnamToday();
  const range = `from=${today}&to=${today}`;
  const company = async (owner: string, tax: string) => {
    const made = await call("POST", "/v2/employer/companies", owner, { name: `Công ty ${owner}`, taxCode: tax, industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử thống kê." });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    await query(`update companies set status = 'active' where id = $1`, [made.body.id]);
    return made.body.id as number;
  };
  const a = await company("owna", "9900000101"), b = await company("ownb", "9900000102");
  const posting = async (owner: string, companyId: number, extra: object = {}) => {
    const made = await call("POST", `/v2/employer/companies/${companyId}/job-postings`, owner, {
      kind: "job", title: `Kỹ sư phần mềm ${owner}`, provinceId: 1, level: "middle", workMode: "hybrid", description: "Phát triển API cho nền tảng tuyển dụng quy mô lớn.", requirements: "Thành thạo Node.js.", ...extra,
    });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    const published = await call("POST", `/v2/employer/job-postings/${made.body.publicId}/status`, owner, { status: "published" });
    assert.equal(published.body.status, "published", JSON.stringify(published.body));
    return made.body.publicId as string;
  };
  const a1 = await posting("owna", a, { headcount: 2, department: "Kỹ thuật" }), a2 = await posting("owna", a, { department: "kỹ thuật" }), b1 = await posting("ownb", b);
  assert.equal((await query(`select count(*)::int as n from company_departments where company_id = $1`, [a])).rows[0].n, 1, "một phòng ban dù viết hoa khác nhau");

  // ── Ghi nhận sự kiện ──
  const visitor = randomUUID();
  const from = (id: string, source = "website") => ({ "x-cc-visit": `${id};${source}` });
  const send = (events: [string, string][], as?: string, headers: Record<string, string> = from(visitor)) =>
    call("POST", "/v2/events", as, { events: events.map(([name, jobId]) => ({ eventId: randomUUID(), name, jobId })) }, headers);
  const count = async (where: string) => (await query(`select count(*)::int as n from recruitment_events e join job_postings jp on jp.id = e.job_id where ${where}`)).rows[0].n as number;

  assert.equal((await send([["job_impression", a1], ["job_impression", a2], ["job_click", a1], ["job_view", a1]])).status, 204);
  await send([["job_view", a1], ["job_impression", a1]]);
  assert.equal(await count(`e.event_name = 'job_view'`), 1, "tải lại trang ngay không tính thêm lượt xem");
  await query(`update recruitment_events set created_at = created_at - interval '10 minutes' where event_name = 'job_view'`);
  await send([["job_view", a1], ["apply_click", a1]]);
  assert.equal(await count(`e.event_name = 'job_view'`), 2, "quay lại sau đó là lượt xem mới");
  assert.equal((await query(`select view_count from job_postings where public_id = $1`, [a1])).rows[0].view_count, 2);
  await call("GET", `/v2/job-postings/${a1}`);
  assert.equal((await query(`select view_count from job_postings where public_id = $1`, [a1])).rows[0].view_count, 2, "gọi API đọc tin không làm tăng lượt xem");

  const before = await count("true");
  await send([["job_view", a1]], "owna", from(randomUUID()));
  await send([["job_view", a1]], undefined, { ...from(randomUUID()), "user-agent": "Googlebot/2.1" });
  await send([["job_view", a1]], undefined, {});
  await send([["job_view", randomUUID()]]);
  assert.equal(await count("true"), before, "chủ tin, bot, khách không có mã và tin không tồn tại đều không tính");
  assert.equal((await send([["job_save", a1]])).status, 400, "trình duyệt không tự khai lượt lưu");
  assert.equal((await send([["candidate_hired", a1]])).status, 400);

  // Cùng một mã sự kiện gửi lại chỉ ghi một lần; hai nguồn khác nhau tách riêng.
  const repeated = { events: [{ eventId: randomUUID(), name: "job_view", jobId: a2 }] };
  const second = randomUUID();
  await call("POST", "/v2/events", undefined, repeated, from(second, "facebook"));
  await query(`update recruitment_events set created_at = created_at - interval '1 hour' where event_id = $1`, [repeated.events[0]!.eventId]);
  await call("POST", "/v2/events", undefined, repeated, from(second, "facebook"));
  assert.equal(await count(`e.event_id = '${repeated.events[0]!.eventId}'`), 1);

  // Khách đăng nhập: vẫn là một người xem.
  await send([["job_view", a1]], "c1", from(visitor));
  await query(`update recruitment_events set created_at = now() - interval '10 minutes' where event_name = 'job_view'`);
  await send([["job_view", a1]], "c1", from(visitor));
  assert.equal((await query(`select count(distinct viewer_key)::int as n from recruitment_events e join job_postings jp on jp.id = e.job_id where event_name = 'job_view' and jp.public_id = $1`, [a1])).rows[0].n, 1);
  await call("PUT", `/v2/me/saved-jobs/${a1}`, "c1", undefined, from(visitor));
  await call("PUT", `/v2/me/saved-jobs/${a1}`, "c1", undefined, from(visitor));
  assert.equal(await count(`e.event_name = 'job_save'`), 1);

  // ── Ứng tuyển và trạng thái ──
  const apply = async (who: string, job: string, source = "website") => {
    const made = await call("POST", `/v2/job-postings/${job}/apply`, who, {}, from(randomUUID(), source));
    assert.equal(made.status, 201, JSON.stringify(made.body));
    return made.body.publicId as string;
  };
  const set = async (id: string, body: object, owner = "owna", status = 200) => {
    const done = await call("PATCH", `/v2/employer/applications/${id}`, owner, body);
    assert.equal(done.status, status, JSON.stringify(done.body));
    return done.body;
  };
  const c1a1 = await apply("c1", a1), c1a2 = await apply("c1", a2, "facebook"), c2a1 = await apply("c2", a1, "google"), c3a1 = await apply("c3", a1), c4a1 = await apply("c4", a1), c1b1 = await apply("c1", b1);

  // c1/a1 đi hết hành trình; bấm lại một trạng thái không tính hai lần.
  await set(c1a1, { status: "qualified" }); await set(c1a1, { status: "shortlisted" });
  const start = new Date(Date.now() + 86_400_000);
  const interview = await call("POST", `/v2/employer/applications/${c1a1}/interviews`, "owna", { scheduledStart: start.toISOString(), scheduledEnd: new Date(start.getTime() + 3_600_000).toISOString(), mode: "video", location: "https://meet.example.com/a" });
  assert.equal(interview.status, 201, JSON.stringify(interview.body));
  const mine = await call("GET", `/v2/me/applications/${c1a1}`, "c1");
  assert.equal(mine.body.status, "interview_scheduled");
  await set(c1a1, { status: "interviewed" }); await set(c1a1, { status: "interview_passed" }); await set(c1a1, { status: "offer_sent" }); await set(c1a1, { status: "offer_sent" });
  assert.equal((await call("POST", `/v2/me/applications/${c1a1}/offer`, "c2", { accept: true })).status, 409, "không trả lời thay người khác");
  assert.equal((await call("POST", `/v2/me/applications/${c1a1}/offer`, "c1", { accept: true })).body.status, "offer_accepted");
  assert.equal((await call("POST", `/v2/me/applications/${c1a1}/offer`, "c1", { accept: false })).status, 409, "chỉ trả lời một lần");
  await set(c1a1, { status: "hired" });
  const at = async (job = "") => (await call("GET", `/company/analytics/overview?${range}${job && `&job_id=${job}`}`, "owna")).body;
  assert.deepEqual([(await at()).overview.hired, (await at()).overview.started], [1, 0], "nhận việc và đã đi làm là hai số khác nhau");
  await set(c1a1, { status: "started", occurredOn: "2020-01-01" }, "owna", 400);
  await set(c1a1, { status: "started", occurredOn: today });

  await set(c1a2, { status: "rejected", rejectionReason: "Chưa phù hợp" });
  await set(c2a1, { stage: "interview" });                       // màn hình cũ chỉ gửi stage
  await set(c2a1, { status: "interview_failed" });
  await set(c3a1, { status: "offer_sent" });                     // offer không qua phỏng vấn
  assert.equal((await call("POST", `/v2/me/applications/${c3a1}/offer`, "c3", { accept: false })).body.stage, "withdrawn");
  await set(c4a1, { contacted: true }); await set(c4a1, { contacted: true });
  assert.equal((await call("POST", `/v2/me/applications/${c4a1}/withdraw`, "c4")).status, 200);
  await set(c4a1, { status: "qualified" }, "owna", 409);
  await set(c1b1, { stage: "hired" }, "ownb");

  const whole = await at();
  const o = whole.overview;
  assert.deepEqual({ v: o.total_views, u: o.unique_viewers, i: o.impressions, c: o.clicks, s: o.saved_count, k: o.apply_clicks }, { v: 4, u: 2, i: 2, c: 1, s: 1, k: 1 }, JSON.stringify(o));
  assert.deepEqual(
    [o.total_applications, o.unique_applicants, o.valid_applications, o.rejected_applications, o.shortlisted, o.interview_invited, o.interview_attended, o.interview_passed, o.interview_failed, o.offers_sent, o.offers_accepted, o.offers_declined, o.hired, o.started, o.withdrawn],
    [5, 4, 3, 2, 3, 2, 2, 1, 1, 2, 1, 1, 1, 1, 1], JSON.stringify(o));
  assert.equal(o.contacted_candidates, 2, "mời phỏng vấn cũng là một lần liên hệ");
  assert.deepEqual([whole.conversion.view_to_apply_rate, whole.conversion.interview_pass_rate, whole.conversion.offer_acceptance_rate, whole.conversion.probation_success_rate], [200, 50, 50, null]);
  assert.equal(whole.company_id, a);
  assert.deepEqual(whole.current.applications_by_status, { started: 1, rejected: 1, interview_failed: 1, offer_declined: 1, withdrawn: 1 });
  assert.deepEqual([whole.current.total_jobs, whole.current.active_jobs], [2, 2]);

  // ── Ba cấp khớp nhau ──
  const jobs = (await call("GET", `/company/analytics/jobs?${range}`, "owna")).body.items as any[];
  assert.deepEqual(jobs.map((j) => j.job_id).sort(), [a1, a2].sort());
  const admin = (await call("GET", `/admin/analytics/overview?${range}`)).body;
  const adminJobs = (await call("GET", `/admin/analytics/jobs?${range}`)).body.items as any[];
  const adminCompanies = (await call("GET", `/admin/analytics/companies?${range}`)).body.items as any[];
  const adminOfA = (await call("GET", `/admin/analytics/company/${a}/overview?${range}`)).body;
  assert.deepEqual(adminOfA.overview, o);
  const sources = (await call("GET", `/company/analytics/candidates?${range}`, "owna")).body.by_source as any[];
  for (const key of ["total_applications", "total_views", "impressions", "rejected_applications", "offers_sent", "hired", "started"]) {
    const sum = (items: any[]) => items.reduce((n, item) => n + item.metrics[key], 0);
    assert.equal(sum(jobs), o[key], `tin → doanh nghiệp: ${key}`);
    assert.equal(sum(sources), o[key], `nguồn → doanh nghiệp: ${key}`);
    assert.equal(sum(adminJobs), admin.overview[key], `tin → hệ thống: ${key}`);
    assert.equal(sum(adminCompanies), admin.overview[key], `doanh nghiệp → hệ thống: ${key}`);
    assert.deepEqual((await at(a1)).overview[key], jobs.find((j) => j.job_id === a1).metrics[key], `chi tiết tin: ${key}`);
  }
  assert.equal(admin.overview.unique_applicants, 4, "một người nộp hai công ty vẫn là một người");
  assert.equal(admin.companies.paid_companies, null);
  assert.deepEqual([admin.jobs.current.total_jobs, admin.jobs.period.new_jobs], [3, 3]);
  assert.equal((await call("GET", `/admin/analytics/revenue?${range}`)).body.revenue.total_revenue, null);
  assert.equal(sources.find((s) => s.source === "facebook").metrics.total_applications, 1);
  assert.equal((await call("GET", `/company/analytics/overview?${range}&source=google`, "owna")).body.overview.total_applications, 1);
  const log = (await call("GET", `/company/analytics/events?${range}&event_name=application_submitted&job_id=${a1}`, "owna")).body;
  assert.deepEqual([log.total, log.items.length], [4, 4], "từng con số truy được về sự kiện");
  assert.equal((await call("GET", `/company/analytics/events?${range}&event_name=job_view`, "owna")).body.items.some((e: any) => e.candidate_name), false, "không lộ tên người xem");

  // ── Tách dữ liệu ──
  assert.equal((await call("GET", `/company/analytics/overview?${range}`)).status, 401);
  assert.equal((await call("GET", `/company/analytics/overview?${range}`, "c1")).status, 403);
  for (const path of ["overview", "dashboard", "jobs", "funnel", "candidates", "conversion", "efficiency", "events", "filters", "costs"]) {
    assert.equal((await call("GET", `/company/analytics/${path}?${range}&company_id=${a}`, "ownb")).status, 403, path);
    const own = await call("GET", `/company/analytics/${path}?${range}`, "ownb");
    assert.equal(own.status, 200, path);
    assert.equal(JSON.stringify(own.body).includes(a1), false, `${path} không chứa tin của công ty khác`);
  }
  assert.equal((await call("GET", `/company/analytics/overview?${range}&job_id=${a1}`, "ownb")).status, 404);
  assert.equal((await call("GET", `/company/analytics/overview?${range}`, "ownb")).body.overview.total_applications, 1);

  // ── Sửa nhầm, lịch sử giữ nguyên ──
  await set(c1b1, { stage: "interview" }, "ownb");
  const corrected = (await call("GET", `/company/analytics/overview?${range}`, "ownb")).body.overview;
  assert.deepEqual([corrected.hired, corrected.offers_sent, corrected.interview_invited], [0, 0, 1], "lùi trạng thái là sửa nhầm nên không còn tính tuyển được");
  assert.equal((await query(`select count(*)::int as n from application_stage_history h join job_applications j on j.id = h.application_id where j.public_id = $1`, [c1b1])).rows[0].n, 3);

  // ── Chi phí và hiệu quả ──
  assert.equal((await call("POST", "/company/analytics/costs", "ownb", { job_id: a1, category: "advertising", amount: 1, spent_on: today })).status, 404);
  const spent = await call("POST", "/company/analytics/costs", "owna", { job_id: a1, category: "advertising", amount: 1_000_000, spent_on: today });
  assert.equal(spent.status, 201, JSON.stringify(spent.body));
  assert.equal((await call("DELETE", `/company/analytics/costs/${spent.body.id}`, "ownb")).status, 404);
  const e = (await call("GET", `/company/analytics/efficiency?${range}`, "owna")).body.efficiency;
  assert.deepEqual([e.total_cost, e.cost_per_application, e.cost_per_hire, e.job_fulfillment_rate, e.jobs_in_period, e.applications_per_job], [1_000_000, 200_000, 1_000_000, 50, 2, 2.5], JSON.stringify(e));
  assert.equal((await call("GET", `/company/analytics/efficiency?${range}`, "ownb")).body.efficiency.cost_per_hire, null, "chưa nhập chi phí thì không phải 0 đồng");

  // ── Ranh giới ngày theo giờ Việt Nam; "hồ sơ nộp trong kỳ" khác "phát sinh trong kỳ" ──
  await query(`update job_applications set applied_at = '2026-03-31T16:59:59Z' where public_id = $1`, [c1a1]);
  await query(`update application_milestones m set reached_at = x.at::timestamptz from job_applications j, (values ('application_submitted', '2026-03-31T16:59:59Z'), ('candidate_hired', '2026-03-31T17:00:00Z')) x(name, at)
    where j.id = m.application_id and j.public_id = $1 and m.event_name = x.name`, [c1a1]);
  const month = async (m: string, last: number, basis = "period") => (await call("GET", `/company/analytics/overview?from=${m}-01&to=${m}-${last}&basis=${basis}`, "owna")).body.overview;
  const [march, april, cohort] = [await month("2026-03", 31), await month("2026-04", 30), await month("2026-03", 31, "cohort")];
  assert.deepEqual([march.total_applications, march.hired, april.total_applications, april.hired], [1, 0, 0, 1]);
  assert.deepEqual([cohort.total_applications, cohort.hired, cohort.started], [1, 1, 1]);
  const conv = (await call("GET", "/company/analytics/conversion?from=2026-04-01&to=2026-04-30", "owna")).body;
  assert.deepEqual([conv.by_month.length, conv.by_month[4].month, conv.by_month[4].metrics.total_applications, conv.by_month[5].metrics.hired, conv.tracking.complete], [6, "2026-03", 1, 1, false]);
  assert.equal((await call("GET", "/company/analytics/funnel?from=2026-03-01&to=2026-03-31&basis=cohort", "owna")).body.steps[8].count, 1);

  for (const bad of ["from=2026-05-01&to=2026-04-01", "from=2020-01-01&to=2026-04-01", "from=x", "source=abc", "job_id=1"]) assert.equal((await call("GET", `/company/analytics/overview?${bad}`, "owna")).status, 400, bad);

  // ── Bộ lọc toàn hệ thống: các nhóm cộng lại bằng tổng, và lọc theo nhóm nào ra đúng nhóm đó ──
  await query(`update companies set industry_id = (select id from job_industries order by id limit 1), province_id = 1 where id = $1`, [a]);
  await query(`update companies set industry_id = (select id from job_industries order by id offset 1 limit 1), province_id = 2 where id = $1`, [b]);
  const { rows: [{ first, other }] } = await query(`select (select industry_id from companies where id = $1) as first, (select industry_id from companies where id = $2) as other`, [a, b]);
  const system = async (extra = "") => (await call("GET", `/admin/analytics/overview?${range}${extra}`)).body;
  const everyone = (await system()).overview;
  for (const by of ["industry", "province", "kind"]) {
    const items = (await call("GET", `/admin/analytics/breakdown?${range}&by=${by}`)).body.items as any[];
    for (const key of ["total_applications", "total_views", "hired", "offers_sent"]) assert.equal(items.reduce((n, item) => n + item.metrics[key], 0), everyone[key], `${by} → hệ thống: ${key}`);
  }
  const [ofA, ofB] = [await system(`&industry_id=${first}`), await system("&province_id=2")];
  assert.equal(ofA.companies.total_companies, (await query(`select count(*)::int as n from companies where industry_id = $1 and not is_sample`, [first])).rows[0].n);
  assert.equal(ofA.jobs.current.total_jobs, 2);
  assert.deepEqual(ofA.overview, (await call("GET", `/company/analytics/overview?${range}`, "owna")).body.overview);
  assert.deepEqual(ofB.overview, (await call("GET", `/company/analytics/overview?${range}`, "ownb")).body.overview);
  assert.equal(ofA.growth.points[0].new_candidates, null, "ứng viên không thuộc ngành của doanh nghiệp nào");
  assert.equal((await system("&owner=school")).overview.total_applications, 0);
  assert.equal((await system("&kind=internship")).jobs.current.total_jobs, 0);
  const listedIds = (await call("GET", `/admin/analytics/companies?${range}&industry_id=${other}`)).body.items.map((c: any) => c.company_id);
  assert.deepEqual([listedIds.includes(b), listedIds.includes(a)], [true, false]);
  assert.equal((await call("GET", `/admin/analytics/overview?${range}&owner=x`)).status, 400);
  assert.deepEqual((await call("GET", `/company/analytics/overview?${range}&industry_id=${other}&owner=school`, "owna")).body.overview, ofA.overview, "bộ lọc của quản trị không mở rộng phạm vi của doanh nghiệp");
  const partners = (await call("GET", `/admin/analytics/partners?q=${encodeURIComponent("cong ty owna")}`)).body.items;
  assert.deepEqual(partners.map((x: any) => [x.type, x.id]), [["company", a]]);

  // ── So với mặt bằng: không đủ ba doanh nghiệp khác thì không hiện, để không lộ số của một đối thủ ──
  const compare = async () => (await call("GET", `/admin/analytics/benchmark/company/${a}?${range}`)).body;
  const alone = await compare();
  assert.deepEqual([alone.peers, alone.items.every((x: any) => x.peer === null)], [1, true]);
  for (const [n, owner] of ["ownc", "ownd"].entries()) {
    const id = await company(owner, `990000011${n}`);
    const job = await posting(owner, id);
    const sent = await apply("c2", job);
    if (n === 0) await set(sent, { status: "hired" }, owner);
  }
  const crowd = await compare();
  assert.deepEqual([crowd.peers, crowd.group], [3, "all"]);
  assert.equal(crowd.items.find((x: any) => x.key === "hire_rate").peer, 33.33, "một trong ba hồ sơ của các doanh nghiệp khác được tuyển");
  await query(`update companies set industry_id = $1 where id <> $2 and tax_code like '99%'`, [first, a]);
  assert.equal((await compare()).group, "industry");

  // ── Bảng điều khiển theo vai trò: cùng số với các báo cáo khác, thêm tháng, thời gian từng bước và việc đang chờ ──
  const [board, figures] = [(await call("GET", `/company/analytics/dashboard?${range}`, "owna")).body, (await call("GET", `/company/analytics/overview?${range}`, "owna")).body];
  assert.deepEqual([board.metrics, board.previous, board.conversion], [figures.overview, figures.previous, figures.conversion]);
  assert.deepEqual(board.steps, (await call("GET", `/company/analytics/funnel?${range}`, "owna")).body.steps);
  assert.deepEqual([board.by_month.length, board.by_month[5].applications, board.by_month[5].hired], [6, figures.overview.total_applications, figures.overview.hired]);
  assert.deepEqual([board.offers.sent, board.by_month[5].offers_sent, board.by_month[5].offers_taken <= board.by_month[5].offers_sent], [figures.overview.offers_sent, figures.overview.offers_sent, true]);
  assert.equal(board.demand.by_job.length, 1, "tin không ghi số lượng thì không đo được");
  assert.deepEqual([board.demand.by_department[0].name, board.demand.by_department[0].needed, board.demand.by_level[0].name], ["Kỹ thuật", 2, "middle"]);
  const waiting = async () => (await call("GET", `/company/analytics/dashboard?${range}`, "owna")).body.workload;
  const calm = await waiting();
  const open = Object.entries(figures.current.applications_by_status as Record<string, number>).filter(([status]) => !["hired", "started", "probation_passed", "probation_failed", "rejected", "interview_failed", "withdrawn", "offer_declined"].includes(status)).reduce((n, [, x]) => n + x, 0);
  assert.equal(calm.backlog.reduce((n: number, r: any) => n + r["0_3"] + r["4_7"] + r["8_14"] + r["15_plus"], 0), open, "hồ sơ đang chờ khớp với tình trạng hiện tại");
  assert.equal(calm.jobs.total, 0);
  const newcomer = await apply("c3", a2);
  await query(`update job_applications set applied_at = now() - interval '5 days', status_changed_at = now() - interval '5 days' where public_id = $1`, [newcomer]);
  await query(`update job_postings set expires_at = now() + interval '2 days' where public_id = $1`, [a2]);
  const busy = await waiting();
  assert.deepEqual([busy.now.unread - calm.now.unread, busy.now.unread_late - calm.now.unread_late, busy.backlog[0]["4_7"]], [1, 1, 1]);
  assert.deepEqual(busy.jobs.items.map((j: any) => [j.job_id, j.unread_late, j.reasons]), [[a2, 1, ["unread", "expiring"]]]);
  // Mốc suy ra từ bước sau không có thời gian riêng nên không tính vào thời gian từng bước.
  await query(`update application_milestones set inferred = true where event_name = 'application_shortlisted'`);
  const times = (await call("GET", `/company/analytics/dashboard?${range}`, "owna")).body.step_times;
  assert.deepEqual([times.length, times.find((t: any) => t.step === "to_shortlist").median_days, times.find((t: any) => t.step === "to_shortlist").applications], [5, null, 0]);

  // ── Quản trị: doanh nghiệp cần liên hệ, tốc độ duyệt tin và xử lý hồ sơ ──
  const platform = (await call("GET", `/admin/analytics/dashboard?${range}`)).body;
  assert.deepEqual(platform.metrics, (await system()).overview);
  const accounts = (await call("GET", `/admin/analytics/accounts?${range}`)).body;
  assert.equal(accounts.by_state.reduce((n: number, x: any) => n + x.companies, 0), accounts.total, "mỗi doanh nghiệp nằm ở đúng một nhóm");
  const state = (id: number) => accounts.items.find((x: any) => x.company_id === id);
  assert.deepEqual([state(a).expiring_jobs, state(a).active_jobs, state(b).state], [1, 2, "steady"]);
  const slow = (await call("GET", `/admin/analytics/operations?${range}`)).body;
  assert.deepEqual(slow.slow_companies.map((c: any) => [c.company_id, c.unread_late, c.oldest_days]), [[a, 1, 5]]);
  const pendingNow = (await query(`select count(*)::int as n from job_postings where status = 'pending_review' and deleted_at is null`)).rows[0].n;
  assert.equal(Object.values(slow.pending_jobs as Record<string, number>).reduce((x, y) => x + y, 0), pendingNow);

  // ── Tin thu thập từ website khác: doanh nghiệp chưa có tài khoản nên không ai mở được hồ sơ ──
  const read = async (path: string) => (await call("GET", `/admin/analytics/${path}${path.includes("?") ? "&" : "?"}${range}`)).body;
  const looks = async () => { const [d, o, s, r] = [await read("dashboard"), await read("overview"), await read("service"), await read("operations")]; return { d, o, s, r }; };
  const was = await looks();
  const [{ id: crawled }] = (await query(`insert into companies(name, industry, province, description, size, status, tax_code) values ('Công ty thu thập', 'CNTT', 'Hà Nội', 'Từ website khác', '50-199', 'active', '9900000199') returning id`)).rows;
  const [{ public_id: outside }] = (await query(`insert into job_postings(slug, title, description, requirements, kind, status, published_at, expires_at, company_id, province_id, headcount, source, source_url)
    values ('thu-thap-1', 'Kỹ sư phần mềm', 'x', 'x', 'job', 'published', now(), now() + interval '30 days', $1, 1, 9, 'crawler', 'https://example.test/1') returning public_id`, [crawled])).rows;
  await apply("c3", outside);
  const is = await looks();
  assert.equal(is.o.overview.total_applications, was.o.overview.total_applications + 1, "vẫn là một hồ sơ ứng tuyển trên C-Co");
  assert.deepEqual([is.o.companies.total_companies, is.o.companies.new_companies, is.o.jobs.current.published_jobs, is.o.jobs.current.managed_jobs],
    [was.o.companies.total_companies + 1, was.o.companies.new_companies, was.o.jobs.current.published_jobs + 1, was.o.jobs.current.managed_jobs], "chưa phải khách hàng mới");
  assert.equal(is.o.growth.points.at(-1).new_companies, is.o.companies.new_companies, "biểu đồ và thẻ cùng một số");
  assert.deepEqual([is.d.workload, is.d.efficiency.job_fulfillment_rate, is.d.demand, is.d.cohort, is.s.response, is.r.slow_companies], [was.d.workload, was.d.efficiency.job_fulfillment_rate, was.d.demand, was.d.cohort, was.s.response, was.r.slow_companies], "không làm xấu số đo cách nhà tuyển dụng làm việc");
  const waitingFor = await read("unclaimed");
  assert.deepEqual([waitingFor.companies, waitingFor.applications, waitingFor.waiting, waitingFor.items[0].company_id, waitingFor.items[0].active_jobs], [1, 1, 1, crawled, 1]);
  assert.equal((await read("overview?managed=1")).overview.total_applications, was.o.overview.total_applications);
  // Khi doanh nghiệp nhận trang của mình, tin được tính như mọi tin khác và doanh nghiệp là khách mới của hôm đó.
  await query(`update companies set created_at = now() - interval '400 days' where id = $1`, [crawled]);
  await query(`insert into company_memberships(company_id, user_id, role) select $1, id, 'OWNER' from users where email = 'ownd@test.local'`, [crawled]);
  const joined = await looks();
  assert.deepEqual([joined.o.companies.new_companies, joined.d.workload.now.unread, (await read("unclaimed")).companies], [was.o.companies.new_companies + 1, was.d.workload.now.unread + 1, 0]);

  // Tin này tuyển vượt không bù cho chỗ còn trống ở tin khác.
  await query(`update job_postings set headcount = 1 where public_id = $1`, [outside]);
  const need = (await read("dashboard")).demand.by_job;
  const filled = need.reduce((n: number, j: any) => n + Math.min(j.hired, j.needed), 0), needed = need.reduce((n: number, j: any) => n + j.needed, 0);
  assert.equal((await read("dashboard")).efficiency.job_fulfillment_rate, Math.round((filled / needed) * 10_000) / 100);
});
