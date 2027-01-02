/**
 * Báo cáo tương tác (specs/10-thong-ke-tuyen-dung.md, phần L) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0041 applied.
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

let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });
async function call(method: string, path: string, as?: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", "x-cc-visit": `${randomUUID()};website`, ...(as ? { "x-test-user": as } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body),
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
  await query(`truncate users, job_postings, job_search_events restart identity cascade`);
  await query(`delete from companies where tax_code like '99%'`);
  await query(`delete from school_memberships where user_id = 'test_mdroot'`);
});
after(() => close());

type Table = { columns: string[]; rows: (string | number | null)[][] };
/** Adds a measure up over the rows that have these values. */
const add = (t: Table, measure: string, where: Record<string, string | number | null> = {}) =>
  t.rows.filter((r) => Object.entries(where).every(([c, v]) => { assert.ok(t.columns.includes(c), c); return r[t.columns.indexOf(c)] === v; })).reduce((n, r) => n + (r[t.columns.indexOf(measure)] as number), 0);

test("one model: agrees with the other reports, keeps the period before apart, hides rare terms, isolates companies", { skip: !url }, async () => {
  const today = vietnamToday(), range = `from=${today}&to=${today}`;
  const [it, sales] = (await query(`select id from job_industries order by id limit 2`)).rows.map((r) => r.id as number);
  const web = (await query(`select id, parent_id from job_functions where parent_id is not null order by id limit 1`)).rows[0];
  const company = async (owner: string, tax: string) => {
    const made = await call("POST", "/v2/employer/companies", owner, { name: `Công ty ${owner}`, taxCode: tax, industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử báo cáo tương tác." });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    await query(`update companies set status = 'active', industry_id = $2 where id = $1`, [made.body.id, it]);
    return made.body.id as number;
  };
  const a = await company("mda", "9900000501"), b = await company("mdb", "9900000502");
  const posting = async (owner: string, companyId: number, extra: object) => {
    const made = await call("POST", `/v2/employer/companies/${companyId}/job-postings`, owner, { kind: "job", title: `Tin thử của ${owner}`, workMode: "onsite", description: "Mô tả công việc đủ dài cho kiểm thử thống kê.", requirements: "Yêu cầu kiểm thử.", ...extra });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    assert.equal((await call("POST", `/v2/employer/job-postings/${made.body.publicId}/status`, owner, { status: "published" })).body.status, "published");
    return made.body.publicId as string;
  };
  const M = 1_000_000;
  const a1 = await posting("mda", a, { industryId: it, jobFunctionId: web.id, provinceId: 1, level: "middle", headcount: 3, salaryMin: 10 * M, salaryMax: 20 * M });
  const a2 = await posting("mda", a, { salaryNegotiable: true });
  const b1 = await posting("mdb", b, { industryId: sales, provinceId: 26, level: "fresher", headcount: 4, salaryMin: 30 * M });
  const apply = async (who: string, job: string) => { const made = await call("POST", `/v2/job-postings/${job}/apply`, who, {}); assert.equal(made.status, 201, JSON.stringify(made.body)); return made.body.publicId as string; };
  const hired = await apply("m1", a1); await apply("m2", a1); await apply("m2", a2); await apply("m1", b1);
  const earlier = await apply("m3", b1);
  assert.equal((await call("PATCH", `/v2/employer/applications/${hired}`, "mda", { status: "hired" })).status, 200);
  await query(`update job_applications set applied_at = now() - interval '1 day' where public_id = $1`, [earlier]);
  await query(`update application_milestones set reached_at = now() - interval '1 day' where application_id = (select id from job_applications where public_id = $1)`, [earlier]);

  const admin = async (path: string) => { const r = await call("GET", `/admin/analytics${path}${path.includes("?") ? "&" : "?"}${range}`); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
  const first = await admin("/model"), { applications, demand, postings } = first.facts, overview = (await admin("/overview")).overview;

  // ── Cùng số với các báo cáo khác ──
  assert.deepEqual([add(applications, "applications", { now: 1 }), add(applications, "hired", { now: 1 })], [overview.total_applications, overview.hired]);
  assert.deepEqual([add(applications, "applications", { now: 1 }), add(applications, "applications", { now: 0 })], [4, 1], "kỳ trước để riêng, không cộng lẫn");
  assert.deepEqual([add(applications, "applications", { now: 1, industry: it }), add(applications, "applications", { now: 1, group: web.parent_id, province: 1, level: "middle" })], [3, 2], "tin không ghi ngành lấy ngành của doanh nghiệp");
  assert.equal(add(applications, "applications", { now: 1, outcome: "hired" }), 1);
  assert.equal(add(demand, "openings"), (await admin("/market/balance?by=job_industry")).total.openings);
  assert.deepEqual([add(demand, "openings", { salary_band: "15_20" }), add(demand, "openings", { salary_band: "none" }), add(demand, "openings", { salary_band: "30_plus" })], [3, 0, 4], "mức lương là điểm giữa khoảng lương");
  assert.deepEqual([add(demand, "jobs"), add(postings, "jobs", { now: 1 })], [3, 3]);
  assert.equal(first.dimensions.province.find((p: any) => p.id === 26).region, "southeast");

  // ── Ghi nhận lượt tìm việc ──
  const [school] = (await query(`insert into schools(name, province, description, type, profile_verification_status) values ('Trường Mô Hình', 'Hà Nội', 'x', 'university', 'verified') returning id`)).rows;
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_mdroot', 'SUPER_ADMIN')`, [school.id]);
  await call("GET", "/v2/me", "mdroot");
  const search = async (params: string, visitor: string = randomUUID(), { as, asked = "1", agent = "Mozilla/5.0" }: { as?: string; asked?: string; agent?: string } = {}) =>
    assert.equal((await call("GET", `/v2/job-postings?${params}`, as, undefined, { "x-cc-visit": `${visitor};google`, "x-cc-search": asked, "user-agent": agent })).status, 200);
  const one = randomUUID();
  await search("q=K%E1%BA%BF%20to%C3%A1n", one); await search("q=k%E1%BA%BF%20%20to%C3%A1n", one); // Cùng một lượt, khác chữ hoa và dấu cách.
  await search("q=ke%20toan"); await search("q=K%E1%BA%BF%20to%C3%A1n");
  await search("q=t%C3%AAn%20ri%C3%AAng", one); await search("q=t%C3%AAn%20ri%C3%AAng");
  await search(`provinceIds=26&industryIds=${sales}`); await search(`provinceIds=1,26`);
  // Không tính: trang sau, không có điều kiện, bot, quản trị nền tảng, trang khác chỉ liệt kê tin.
  await search("q=xyz&page=2"); await search("sort=newest"); await search("q=xyz", randomUUID(), { agent: "Googlebot/2.1" }); await search("q=xyz", randomUUID(), { as: "mdroot" }); await search("q=xyz", randomUUID(), { asked: "0" });
  let recorded = 0;
  for (let i = 0; i < 40 && recorded < 7; i++) { await new Promise((r) => setTimeout(r, 50)); recorded = (await query(`select count(*)::int as n from job_search_events`)).rows[0].n; }
  await new Promise((r) => setTimeout(r, 200));
  assert.equal((await query(`select count(*)::int as n from job_search_events`)).rows[0].n, 7);

  const again = await call("GET", `/admin/analytics/model?${range}`, undefined, undefined, { "x-report-refresh": "1" });
  const { searches: table, supply } = again.body.facts as Record<"searches" | "supply", Table>;
  assert.deepEqual([add(table, "searches", { now: 1 }), add(table, "typed"), add(table, "empty")], [7, 5, 5]);
  assert.deepEqual(new Set(table.rows.map((r) => r[table.columns.indexOf("term")])), new Set(["kế toán", null]), "từ khóa chỉ hai người tìm thì không hiện");
  assert.equal(add(table, "searches", { term: "kế toán" }), 3, "có dấu hay không dấu là một từ khóa");
  assert.deepEqual([add(table, "searches", { province: 26 }), add(table, "searches", { province: 26, industry: sales, source: "google" })], [1, 1], "chọn hai tỉnh thì không gán cho tỉnh nào");
  assert.equal(add(supply, "people"), (await admin("/market/balance?by=job_industry")).total.reachable_candidates);

  // ── Doanh nghiệp chỉ thấy tin của mình, không có lượt tìm và số ứng viên của toàn nền tảng ──
  const own = await call("GET", `/company/analytics/model?${range}&company=${b}`, "mda");
  assert.equal(own.status, 200, JSON.stringify(own.body));
  assert.deepEqual(Object.keys(own.body.facts).sort(), ["applications", "demand", "engagement", "postings"]);
  assert.deepEqual([add(own.body.facts.applications, "applications", { now: 1 }), add(own.body.facts.demand, "jobs"), add(own.body.facts.applications, "applications", { industry: sales })], [3, 2, 0]);
  assert.equal((await call("GET", `/company/analytics/model?${range}&company_id=${b}`, "mda")).status, 403);
  assert.equal((await call("GET", `/company/analytics/model?${range}`, "m1")).status, 403);
});
