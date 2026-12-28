/**
 * Thị trường, marketing, tìm ứng viên, người tuyển dụng, chỉ số tổng hợp (specs/10-thong-ke-tuyen-dung.md, phần G) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0036 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import { competitionIndex, latencyBucket, percentileEdge, vietnamToday, weightedIndex } from "./analytics-kpi";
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
  await query(`delete from school_memberships where user_id = 'test_mkroot'`);
  await query(`truncate site_visits, site_daily, marketing_costs, api_latency, page_events, page_daily, job_crawler_runs, match_push_log restart identity`);
  await query(`update analytics_meta set market_since = now() - interval '200 days', growth_since = now() - interval '200 days'`);
});
after(() => close());

test("KPI definitions of phase two are all described", () => {
  assert.equal(new Set(KPI_DEFINITIONS.map((d) => d.code)).size, KPI_DEFINITIONS.length);
  for (const code of "USR-08 LMI-03 LMI-04 LMI-07 LMI-08 LMI-09 LMI-10 LMI-11 JOB-09 CAN-03 CAN-06 TAL-01 TAL-02 TAL-08 TAL-09 BRD-06 BRD-07 MAR-01 MAR-02 MAR-04 SYS-04 SYS-07 SYS-08 PLI RSI E2E".split(" ")) assert.ok(KPI_DEFINITIONS.some((d) => d.code === code && d.formula), code);
});
test("competition: fifty when supply equals demand, nothing on small groups", () => {
  assert.deepEqual([competitionIndex(20, 20), competitionIndex(30, 90), competitionIndex(4, 90), competitionIndex(30, 19)], [50, 25, null, null]);
});
test("latency: the 95th percentile never looks better than it was", () => {
  assert.deepEqual([latencyBucket(1), latencyBucket(50), latencyBucket(51), latencyBucket(99_999)], [25, 50, 100, 30_000]);
  assert.equal(percentileEdge([{ upper_ms: 1000, requests: 5 }, { upper_ms: 50, requests: 95 }], 0.95), 50);
  assert.equal(percentileEdge([{ upper_ms: 50, requests: 94 }, { upper_ms: 1000, requests: 6 }], 0.95), 1000);
  assert.equal(percentileEdge([], 0.95), null);
});
test("indexes: one missing part shares its weight, two leave no score, parts stop at 100", () => {
  const part = (key: string, weight: number, value: number | null, subjects = 50) => ({ key, weight, value, subjects });
  assert.deepEqual([weightedIndex([part("a", 0.4, 50), part("b", 0.25, 160), part("c", 0.35, 80)]).score], [73]);
  const one = weightedIndex([part("a", 0.4, 50), part("b", 0.25, 100, 19), part("c", 0.35, 80)]);
  assert.deepEqual([one.score, one.reweighted, one.parts.map((p) => p.used_weight)], [64, true, [53.3, 0, 46.7]]);
  const two = weightedIndex([part("a", 0.4, 50), part("b", 0.25, null), part("c", 0.35, null)]);
  assert.deepEqual([two.score, two.reweighted], [null, false]);
});

test("market, talent, recruiters, acquisition, health, saved reports", { skip: !url }, async () => {
  const { countResponse, flushLatency } = await import("./analytics-recording");
  const today = vietnamToday(), range = `from=${today}&to=${today}`;
  const back = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10), wide = `from=${back(59)}&to=${today}`;
  const get = async (path: string, as?: string) => { const res = await call("GET", path, as); assert.equal(res.status, 200, `${path} ${JSON.stringify(res.body)}`); return res.body; };
  const admin = (path: string, r = range) => get(`/admin/analytics${path}?${r}`, "mkroot");
  const industry = (await query(`select id from job_industries order by id limit 1`)).rows[0].id as number;
  const company = async (owner: string, tax: string) => {
    const made = await call("POST", "/v2/employer/companies", owner, { name: `Công ty ${owner}`, taxCode: tax, industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử thị trường." });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    await query(`update companies set status = 'active', industry_id = $2 where id = $1`, [made.body.id, industry]);
    return made.body.id as number;
  };

  // ── Lượt ghé và nguồn đăng ký ──
  const visitor = randomUUID();
  const land = (body: object = {}, v: string = randomUUID(), as?: string, agent?: string) => call("POST", "/v2/visits", as, body, v, agent);
  assert.equal((await land({ medium: "cpc", campaign: "Tuyen-Dung-T12" }, visitor)).status, 204);
  await land({ medium: "cpc", campaign: "tuyen-dung-t12" }, visitor); await land({}, randomUUID(), undefined, "Googlebot/2.1"); await land();
  await query(`insert into schools(name, province, description, type, profile_verification_status) values ('Trường Thị Trường', 'Hà Nội', 'x', 'university', 'verified') on conflict do nothing`);
  const school = (await query(`select id from schools where name = 'Trường Thị Trường' limit 1`)).rows[0].id as number;
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_mkroot', 'SUPER_ADMIN')`, [school]);
  await call("GET", "/v2/me", "mkroot"); await land({}, randomUUID(), "mkroot");
  await call("GET", "/v2/me", "s1", undefined, visitor); await call("GET", "/v2/me", "s2");
  assert.deepEqual((await query(`select u.email, ua.source, ua.medium, ua.campaign from user_acquisition ua join users u on u.id = ua.user_id where u.email like 's_@%' order by 1`)).rows, [
    { email: "s1@test.local", source: "facebook", medium: "cpc", campaign: "tuyen-dung-t12" }, { email: "s2@test.local", source: "facebook", medium: "", campaign: "" }]);
  await query(`update users set referred_by = (select id from users where email = 's1@test.local') where email = 's2@test.local'`);
  const cost = (body: object, as = "mkroot") => call("POST", "/admin/analytics/marketing-costs", as, { source: "facebook", campaign: "Tuyen-dung-T12", amount: 300_000, spent_on: today, ...body });
  const spent = await cost({}); assert.equal(spent.status, 201); await cost({ category: "sales", amount: 9_000_000 });
  assert.equal((await cost({ amount: 0 })).status, 400); assert.equal((await cost({ spent_on: "2999-01-01" })).status, 400);
  let from = await admin("/acquisition");
  assert.deepEqual([from.totals.visits, from.totals.signups, from.totals.cost, from.totals.cost_per_signup, from.totals.referred.part], [2, 3, 300_000, 100_000, 1], "bot, quản trị nền tảng và lần ghé lặp trong ngày không tính; chi phí bán hàng để riêng");
  assert.deepEqual(from.by_campaign, [{ campaign: "tuyen-dung-t12", sources: ["facebook"], visits: 1, signups: 1, signup_rate: 100, cost: 300_000, cost_per_signup: 300_000 }]);
  assert.equal((await call("DELETE", `/admin/analytics/marketing-costs/${spent.body.id}`, "mkroot")).status, 204);
  from = await admin("/acquisition");
  assert.deepEqual([from.totals.cost, from.totals.cost_per_signup, from.points.at(-1)], [null, null, { bucket: today, visits: 2, signups: 3 }], "chưa nhập chi phí thì không phải 0 đồng");

  // ── Thị trường: ba doanh nghiệp, chỗ tuyển và người tìm việc ──
  const a = await company("mka", "9900000401"), b = await company("mkb", "9900000402"), c = await company("mkc", "9900000403"), d = await company("mkd", "9900000404");
  const role = async (who: string, companyId: number, name: string) => { await call("GET", "/v2/me", who); await query(`insert into company_memberships(company_id, user_id, role) select $1, id, $2 from users where email = $3`, [companyId, name, `${who}@test.local`]); };
  await role("mkrec", a, "RECRUITER"); await role("mkview", a, "VIEWER");
  const fn = (await query(`select id from job_functions where parent_id is not null order by id limit 1`)).rows[0].id;
  const posting = async (owner: string, companyId: number, headcount: number, salary: number, provinceId = 1) => {
    const made = await call("POST", `/v2/employer/companies/${companyId}/job-postings`, owner, { kind: "job", title: `Kế toán ${owner} ${headcount}`, workMode: "onsite", provinceId, jobFunctionId: fn, industryId: industry, headcount, salaryMin: salary, salaryMax: salary, salaryNegotiable: false, skills: ["Excel thị trường"], description: "Mô tả công việc đủ dài cho kiểm thử thị trường.", requirements: "Yêu cầu kiểm thử." });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    assert.equal((await call("POST", `/v2/employer/job-postings/${made.body.publicId}/status`, owner, { status: "published" })).body.status, "published");
    return made.body.publicId as string;
  };
  const j1 = await posting("mka", a, 10, 10_000_000), j2 = await posting("mkb", b, 10, 12_000_000); await posting("mkc", c, 10, 14_000_000); await posting("mkd", d, 3, 9_000_000, 2);
  await query(`insert into skills(name, slug) values ('Excel thị trường', 'excel-thi-truong') on conflict do nothing`);
  await query(`insert into job_posting_skills(job_posting_id, skill_id, required) select jp.id, s.id, true from job_postings jp, skills s where s.slug = 'excel-thi-truong' on conflict do nothing`);
  // 30 người tiếp cận được ở Hà Nội, một người ẩn hồ sơ, một người lâu không vào, một người không tìm việc.
  await query(`insert into users(auth_provider_id, email, full_name, account_type, last_active_on) select 'test_m' || n, 'm' || n || '@test.local', 'Người ' || n, 'candidate', $1::date - case when n = 32 then 40 else 1 end from generate_series(1, 33) n`, [today]);
  await query(`insert into candidate_profiles(user_id, province_id, completeness, desired_industry_ids, expected_salary_min_vnd, years_experience, visibility, job_seeking_status)
    select id, 1, 80, array[$1::int], 15000000, substring(email from '\\d+')::int % 4, case when email = 'm31@test.local' then 'hidden' else 'employers_only' end, case when email = 'm33@test.local' then 'not_looking' else 'open' end from users where email like 'm%@test.local' and email ~ '^m\\d+@'`, [industry]);
  await query(`insert into candidate_skills(profile_id, skill_id) select cp.id, s.id from candidate_profiles cp join users u on u.id = cp.user_id, skills s where s.slug = 'excel-thi-truong' and u.email in ('m1@test.local', 'm2@test.local', 'm31@test.local')`);
  const province = async (path: string, as: string) => get(`${path}/market/balance?by=job_province`, as);
  const market = await province("/admin/analytics", "mkroot"), hanoi = market.items.find((i: any) => i.key === "1");
  assert.deepEqual([hanoi.openings, hanoi.reachable_candidates, hanoi.candidates_per_opening, hanoi.competition, hanoi.salary_median, hanoi.expected_salary_median, hanoi.salary_gap], [30, 30, 1, 50, 12_000_000, 15_000_000, 25]);
  assert.deepEqual([market.total.openings, market.items.find((i: any) => i.key === "2").competition], [33, null], "ít chỗ và ít ứng viên thì chưa có chỉ số");
  assert.equal(market.supply.by_experience.reduce((n: number, x: any) => n + x.candidates, 0), 30);
  const seen = await province("/company/analytics", "mkview");
  assert.deepEqual([seen.items.some((i: any) => i.key === "2"), seen.hidden_groups, seen.items.find((i: any) => i.key === "1").openings], [false, 1, 30], "nhóm chỉ có một doanh nghiệp đăng thì doanh nghiệp khác không thấy");
  const skills = (await get("/admin/analytics/market/skills", "mkroot")).items;
  assert.deepEqual(skills, [{ slug: "excel-thi-truong", name: "Excel thị trường", openings: 33, jobs: 4, candidates: 2, gap: 31 }]);
  assert.equal((await get("/company/analytics/market/skills?job_province_id=2", "mka")).items.length, 0);
  assert.equal((await call("GET", "/admin/analytics/market/balance?by=company", "mkroot")).status, 400);

  // ── Tìm ứng viên, điểm phù hợp, gợi ý, quay lại ứng tuyển ──
  const search = (as: string, q = "") => call("GET", `/v2/employer/companies/${a}/candidates${q}`, as);
  assert.equal((await search("mka", "?provinceId=1")).body.items[0].found, undefined);
  await search("mka", "?provinceId=1"); await search("mka", "?provinceId=1&page=2"); await search("mkrec", "?q=khong-co-ai");
  const profile = async (who: string) => Number((await query(`select cp.id from candidate_profiles cp join users u on u.id = cp.user_id where u.email = $1`, [`${who}@test.local`])).rows[0].id);
  const applied = async (who: string, job: string, daysAgo = 0) => { const made = await call("POST", `/v2/job-postings/${job}/apply`, who, {}); assert.equal(made.status, 201, JSON.stringify(made.body)); await query(`update job_applications set applied_at = applied_at - make_interval(days => $2) where public_id = $1`, [made.body.publicId, daysAgo]); return made.body.publicId as string; };
  assert.equal((await call("POST", `/v2/employer/job-postings/${j1}/invitations`, "mkrec", { profileId: await profile("m1") })).status, 201);
  const first = await applied("m1", j1); await applied("m1", j2, 3); const third = await applied("m3", j1);
  assert.equal((await query(`select count(*)::int as n from application_match_scores where score between 0 and 100`)).rows[0].n, 3);
  await query(`update application_match_scores set score = case when application_id = (select id from job_applications where public_id = $1) then 85 else 30 end`, [first]);
  for (const id of [first, third]) assert.equal((await call("PATCH", `/v2/employer/applications/${id}`, "mkrec", { status: "hired" })).status, 200);
  const talent = await get(`/company/analytics/talent?${range}`, "mka");
  assert.deepEqual(talent.searches, { total: 2, without_result: 1, searchers: 2, companies: 1, average_results: 15.5 }, "sang trang và tìm lại y hệt không phải lượt mới");
  assert.deepEqual([talent.suggested_hires.part, talent.suggested_hires.whole, talent.match_scores.bands], [1, 2, [{ key: "80_100", applications: 1 }, { key: "60_79", applications: 0 }, { key: "40_59", applications: 0 }, { key: "0_39", applications: 1 }]]);
  // ── Từ học vấn đến ngành và kết quả: bằng cao nhất, mỗi hồ sơ một đường ──
  const paths = async (extra = "") => admin("/pathways", `${wide}${extra}`), before = await paths();
  const sent = (await query(`select count(*)::int as n from job_applications a join job_postings jp on jp.id = a.job_posting_id where a.applied_at >= now() - interval '58 days'`)).rows[0].n as number;
  assert.ok(sent > 0); assert.equal(before.total, sent); assert.equal(before.items.reduce((n: number, x: any) => n + x.applications, 0), sent);
  await query(`insert into candidate_educations(profile_id, school_name, degree) select p.id, 'Trường Thị Trường', d from (select min(profile_id) as id from job_applications) p, unnest(array['Cao đẳng', 'Thạc sĩ', 'Bằng lạ']) d`);
  const own = (await query(`select count(*)::int as n from job_applications where profile_id = (select min(profile_id) from job_applications)`)).rows[0].n as number;
  assert.equal((await paths()).items.filter((x: any) => x.degree === "Thạc sĩ").reduce((n: number, x: any) => n + x.applications, 0), own, "chỉ tính bằng cao nhất");
  assert.equal((await paths()).total, sent, "nhiều bằng không làm một hồ sơ bị đếm hai lần");
  assert.equal((await paths("&job_province_id=34")).total, 0);
  await query(`delete from candidate_educations where school_name = 'Trường Thị Trường'`);

  const every = await admin("/talent", wide);
  assert.deepEqual([every.returning_applicants.part, every.returning_applicants.whole], [1, 2]);

  // ── Người tuyển dụng: chủ thấy tất cả, người khác chỉ thấy dòng của mình ──
  const team = await get(`/company/analytics/recruiters?${range}`, "mka");
  const line = team.items.find((i: any) => i.role === "RECRUITER");
  assert.deepEqual([team.items.length, line.applications, line.invitations, line.searches, line.active_days], [3, 2, 1, 1, 1]);
  const alone = await get(`/company/analytics/recruiters?${range}`, "mkview");
  assert.deepEqual([alone.only_own, alone.items.map((i: any) => i.role)], [true, ["VIEWER"]]);
  assert.equal((await call("GET", `/company/analytics/recruiters?company_id=${a}`, "mkb")).status, 403);

  // ── Thương hiệu: xem trang rồi ứng tuyển, và so với cùng ngành ──
  const look = (as: string, id: number) => call("POST", "/v2/page-views", as, { eventId: randomUUID(), pageType: "company", id });
  await look("m1", a); await look("m5", a); await look("m5", b);
  await query(`update page_events set created_at = now() - interval '1 hour'`);
  const brand = await get(`/company/analytics/branding?${range}`, "mka");
  assert.deepEqual([brand.apply.conversion.part, brand.apply.conversion.whole, brand.apply.running], [1, 2, true]);
  assert.deepEqual([brand.compared.peers, brand.compared.items[0]], [3, { key: "page_views", own: 2, middle: 0 }]);
  await query(`update companies set industry_id = null where id = $1`, [d]);
  assert.deepEqual((await get(`/company/analytics/branding?${range}`, "mka")).compared.peers, null, "dưới ba doanh nghiệp thì không so");

  // ── Chi phí mỗi lượt bấm ──
  await call("POST", "/company/analytics/costs", "mka", { category: "advertising", amount: 500_000, spent_on: today }); await call("POST", "/company/analytics/costs", "mka", { category: "agency", amount: 100_000, spent_on: today });
  assert.equal((await get(`/company/analytics/efficiency?${range}`, "mka")).efficiency.cost_per_click, null);
  for (let i = 0; i < 2; i++) await call("POST", "/v2/events", undefined, { events: [{ eventId: randomUUID(), name: "job_click", jobId: j1 }] });
  assert.equal((await get(`/company/analytics/efficiency?${range}`, "mka")).efficiency.cost_per_click, 250_000);

  // ── Độ trễ, lỗi và thu thập tin ──
  for (let i = 0; i < 19; i++) countResponse(40, 200); countResponse(900, 500); await flushLatency(); countResponse(40, 200); await flushLatency(); await flushLatency();
  await query(`insert into job_crawler_runs(source_key, status) values ('x', 'completed'), ('y', 'completed'), ('z', 'failed'), ('t', 'stopped')`);
  const health = await admin("/health");
  assert.deepEqual([health.api.requests, health.api.errors, health.api.p95_ms, health.api.by_day.length], [21, 1, 50, 1]);
  assert.deepEqual([health.crawler.success.value, health.crawler.success.whole, health.crawler.stopped], [66.67, 3, 1]);

  // ── Ba chỉ số: chưa đủ dữ liệu thì không có điểm, vẫn hiện thành phần ──
  const indexes = await admin("/indexes");
  assert.deepEqual(indexes.items.map((i: any) => [i.key, i.score, i.parts.length]), [["PLI", null, 3], ["RSI", null, 4], ["E2E", null, 4]]);
  assert.equal(indexes.items[0].parts[1].value, Math.round((30 / 99) * 1000) / 10);

  // ── Báo cáo đã lưu ──
  const save = (as: string, body: object, path = "/company/analytics") => call("POST", `${path}/reports`, as, { name: "Tháng này", query: "tab=kenh&ky=month", ...body });
  assert.equal((await save("mkview", {})).status, 201); const shared = await save("mkrec", { name: "Chung", shared: true });
  assert.equal((await save("mka", { query: "//evil.example" })).status, 400); assert.equal((await save("mka", { name: " " })).status, 400);
  const list = async (as: string) => (await get("/company/analytics/reports", as)).items.map((i: any) => [i.name, i.own, i.can_delete]);
  assert.deepEqual(await list("mkview"), [["Chung", false, false], ["Tháng này", true, true]]);
  assert.deepEqual(await list("mka"), [["Chung", false, true]]); assert.deepEqual(await list("mkb"), []);
  assert.deepEqual((await get(`/admin/analytics/company/${a}/reports`, "mkroot")), { can_save: false, items: [] });
  assert.equal((await save("mkroot", {}, "/admin/analytics")).status, 201); assert.equal((await get("/admin/analytics/reports", "mkroot")).items.length, 1);
  assert.equal((await call("DELETE", `/company/analytics/reports/${shared.body.id}`, "mkview")).status, 404);
  assert.equal((await call("DELETE", `/company/analytics/reports/${shared.body.id}`, "mkb")).status, 404);
  assert.equal((await call("DELETE", `/company/analytics/reports/${shared.body.id}`, "mka")).status, 204);
});
