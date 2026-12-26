/**
 * Thống kê theo chiều (specs/10-thong-ke-tuyen-dung.md, phần E) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0034 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import { growthRate, vietnamToday } from "./analytics-kpi";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
delete process.env.SMTP_HOST;

let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });
async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", "x-cc-visit": `${randomUUID()};website`, ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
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

test("growth from nothing has no percentage", () => {
  assert.deepEqual([growthRate(5, 0), growthRate(0, 0), growthRate(3, 2), growthRate(0, 4)], [null, null, 50, -100]);
});

test("dimensions: groups, salaries, crossing, filters, isolation and department limits", { skip: !url }, async () => {
  const today = vietnamToday(), range = `from=${today}&to=${today}`;
  const [[it, sales], [web, data], [office]] = await Promise.all([
    query(`select id, default_job_function_id as fn from job_industries where default_job_function_id is not null order by id limit 2`).then((r) => r.rows),
    query(`select id, parent_id from job_functions where parent_id = (select parent_id from job_functions where parent_id is not null group by 1 having count(*) > 1 order by 1 limit 1) order by id limit 2`).then((r) => r.rows),
    query(`select id from job_functions where parent_id is not null and parent_id <> (select parent_id from job_functions where parent_id is not null group by 1 having count(*) > 1 order by 1 limit 1) order by id limit 1`).then((r) => r.rows),
  ]);
  const company = async (owner: string, tax: string, industryId: number) => {
    const made = await call("POST", "/v2/employer/companies", owner, { name: `Công ty ${owner}`, taxCode: tax, industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử thống kê theo chiều." });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    await query(`update companies set status = 'active', industry_id = $2 where id = $1`, [made.body.id, industryId]);
    return made.body.id as number;
  };
  const a = await company("dima", "9900000201", it.id), b = await company("dimb", "9900000202", sales.id);
  const posting = async (owner: string, companyId: number, extra: object) => {
    const made = await call("POST", `/v2/employer/companies/${companyId}/job-postings`, owner, { kind: "job", title: `Tin thử của ${owner}`, workMode: "onsite", description: "Mô tả công việc đủ dài cho kiểm thử thống kê.", requirements: "Yêu cầu kiểm thử.", ...extra });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    assert.equal((await call("POST", `/v2/employer/job-postings/${made.body.publicId}/status`, owner, { status: "published" })).body.status, "published");
    return made.body.publicId as string;
  };
  const M = 1_000_000;
  const a1 = await posting("dima", a, { industryId: it.id, jobFunctionId: web.id, provinceId: 1, level: "middle", headcount: 3, salaryMin: 10 * M, salaryMax: 20 * M, department: "Kỹ thuật" });
  const a2 = await posting("dima", a, { industryId: it.id, jobFunctionId: data.id, provinceId: 26, level: "senior", headcount: 2, salaryMin: 30 * M, department: "Dữ liệu" });
  const a3 = await posting("dima", a, { salaryNegotiable: true });
  const b1 = await posting("dimb", b, { industryId: it.id, jobFunctionId: web.id, provinceId: 1, level: "middle", headcount: 1, salaryMin: 20 * M, salaryMax: 40 * M });
  const b2 = await posting("dimb", b, { industryId: sales.id, jobFunctionId: office.id, provinceId: 26, level: "fresher", headcount: 4 });
  const apply = async (who: string, job: string) => { const made = await call("POST", `/v2/job-postings/${job}/apply`, who, {}); assert.equal(made.status, 201, JSON.stringify(made.body)); return made.body.publicId as string; };
  await apply("d1", a1); await apply("d1", a2); await apply("d1", b1); await apply("d2", a3);
  const hired = await apply("d2", a1);
  assert.equal((await call("PATCH", `/v2/employer/applications/${hired}`, "dima", { status: "hired" })).status, 200);
  // Nộp bốn ngày trước, được tuyển hôm nay: hồ sơ thuộc kỳ trước, người được tuyển thuộc kỳ này.
  await query(`update job_applications set applied_at = now() - interval '4 days' where public_id = $1`, [hired]);
  await query(`update application_milestones set reached_at = now() - interval '4 days' where event_name = 'application_submitted' and application_id = (select id from job_applications where public_id = $1)`, [hired]);

  const admin = async (path: string) => { const r = await call("GET", `/admin/analytics${path}${path.includes("?") ? "&" : "?"}${range}`); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
  const pick = (items: any[], key: unknown) => items.find((i) => i.key === (key === null ? null : String(key)));

  // ── Một nguồn số: mọi chiều khớp với tổng của toàn hệ thống ──
  const overview = (await admin("/overview")).overview;
  for (const by of ["job_industry", "function_group", "function", "level", "job_province", "region", "company"]) {
    const d = await admin(`/dimensions/${by}`);
    assert.deepEqual(d.total.metrics, overview, by);
    for (const key of ["jobs", "openings", "new_jobs", "active_jobs"]) assert.equal(d.items.reduce((n: number, i: any) => n + i[key], 0), d.total[key], `${by}: ${key}`);
    for (const key of ["total_applications", "hired"]) assert.equal(d.items.reduce((n: number, i: any) => n + i.metrics[key], 0), overview[key], `${by}: ${key}`);
    assert.equal(d.trend.months.length, 12);
    assert.equal(d.trend.months.at(-1).groups[d.trend.keys[0]].new_openings, pick(d.items, d.trend.keys[0]).new_openings, "tháng cuối của xu hướng khớp với bảng");
  }
  const groups = await admin("/dimensions/function_group"), group = pick(groups.items, web.parent_id);
  assert.deepEqual([group.jobs, group.openings, group.metrics.total_applications, group.metrics.unique_applicants], [3, 6, 3, 1], "một người nộp ba tin cùng nhóm vẫn là một người");
  assert.deepEqual([group.salary_min, group.salary_max, group.salary_median, group.salary_average, group.salary_jobs], [10 * M, 40 * M, 30 * M, 25 * M, 3], "lương của từng tin là điểm giữa khoảng lương");
  const position = pick((await admin("/dimensions/function")).items, web.id);
  assert.deepEqual([position.companies, position.jobs, position.openings, position.salary_median, position.metrics.hired, position.metrics.started], [2, 2, 4, 22.5 * M, 1, 0]);
  assert.ok(position.name && position.parent);

  // ── Tin thiếu mã ngành lấy ngành của doanh nghiệp, tin thiếu địa điểm vẫn được đếm ──
  const industries = await admin("/dimensions/job_industry");
  assert.deepEqual([pick(industries.items, it.id).jobs, pick(industries.items, sales.id).jobs], [4, 1], "ngành là của tin, không phải của doanh nghiệp");
  assert.deepEqual([industries.coverage.jobs, industries.coverage.industry, industries.coverage.industry_inferred, industries.coverage.province, industries.coverage.openings, industries.coverage.salary], [5, 5, 1, 4, 4, 3]);
  assert.deepEqual((await admin("/dimensions/job_province")).items.map((i: any) => [i.key, i.jobs]).sort(), [["1", 2], ["26", 2], [null, 1]].sort());
  assert.equal(pick(industries.items, sales.id).growth.openings, null, "kỳ trước chưa có thì không có phần trăm");
  assert.equal(pick(industries.items, sales.id).salary_median, null);

  // ── Lọc kết hợp và phân tích chéo ra cùng một số ──
  const cross = await admin("/cross?row=function&column=job_province");
  const cell = cross.cells.find((c: any) => c.row === String(web.id) && c.column === "1");
  assert.deepEqual([cell.companies, cell.jobs, cell.openings, cell.total_applications, cell.hired, cell.salary_median, cell.average_time_to_hire], [2, 2, 4, 2, 1, 22.5 * M, 4]);
  const filtered = (await admin(`/dimensions/level?function_id=${web.id}&job_province_id=1&job_industry_id=${it.id}`)).total;
  assert.deepEqual([filtered.companies, filtered.jobs, filtered.openings, filtered.metrics.total_applications, filtered.metrics.hired, filtered.salary_median, filtered.average_time_to_hire], [2, 2, 4, 2, 1, 22.5 * M, 4]);
  assert.equal((await admin(`/dimensions/level?function_id=${web.parent_id}`)).total.jobs, 3, "chọn nhóm vị trí thì gồm mọi vị trí trong nhóm");
  assert.equal((await admin(`/dimensions/level?company=${b}&region=southeast`)).total.jobs, 1);
  assert.equal((await admin(`/recruitment?level=senior`)).metrics.total_applications, 1, "bộ lọc theo chiều áp dụng cho cả phễu");
  assert.equal((await call("GET", `/admin/analytics/cross?row=level&column=level&${range}`)).status, 400);
  assert.equal((await call("GET", `/admin/analytics/dimensions/x?${range}`)).status, 400);
  assert.equal((await call("GET", `/admin/analytics/dimensions/level?level=boss&${range}`)).status, 400);

  // ── Tín hiệu: thiếu ứng viên, nhu cầu tăng nhanh hơn nguồn ──
  assert.deepEqual(pick(industries.items, sales.id).signals, [], "nhóm quá nhỏ thì không kết luận");
  await query(`update job_postings set headcount = 9 where public_id = $1`, [b2]);
  assert.deepEqual(pick((await admin("/dimensions/job_industry")).items, sales.id).signals, ["shortage"]);
  const older = await posting("dimb", b, { industryId: sales.id, jobFunctionId: office.id, provinceId: 26, headcount: 2 });
  await query(`update job_postings set published_at = published_at - interval '1 day' where public_id = $1`, [older]);
  const rising = pick((await admin("/dimensions/job_industry")).items, sales.id);
  assert.deepEqual([rising.new_openings, rising.previous.new_openings, rising.growth.openings, rising.signals], [9, 2, 350, ["shortage", "demand_ahead"]]);

  // ── Hiệu quả tuyển dụng: thời gian từ lúc nộp hồ sơ, việc đang dở, vắng phỏng vấn ──
  const slow = await admin("/performance");
  assert.deepEqual(slow.times.map((t: any) => t.step), ["to_apply", "to_screen", "to_interview", "to_offer", "to_hire"]);
  assert.deepEqual([slow.times[4].median_days, slow.now, slow.no_show.rate], [4, { offers_pending: 0, waiting_to_start: 1, in_probation: 0 }, null]);

  // ── Doanh nghiệp ngừng tuyển ──
  await query(`update job_postings set status = 'closed', published_at = now() - interval '80 days' where company_id = $1`, [b]);
  await query(`update posting_status_history set changed_at = now() - interval '70 days' where job_posting_id in (select id from job_postings where company_id = $1)`, [b]);
  const activity = await admin("/company-activity");
  assert.equal(activity.by_state.reduce((n: number, x: any) => n + x.companies, 0), activity.total);
  assert.deepEqual(activity.idle.map((c: any) => [c.company_id, c.state, c.idle_days]), [[b, "60_89", 70]]);
  assert.deepEqual([activity.rising.map((c: any) => [c.company_id, c.change]), activity.falling], [[[a, 5]], []]);

  // ── Doanh nghiệp chỉ thấy tin của mình, dù tự gửi mã của doanh nghiệp khác ──
  const own = async (as: string, path: string) => call("GET", `/company/analytics${path}${path.includes("?") ? "&" : "?"}${range}`, as);
  const mine = (await own("dima", `/dimensions/function?company=${b}`)).body;
  assert.deepEqual([mine.total.jobs, pick(mine.items, web.id).companies, pick(mine.items, web.id).salary_median], [3, 1, 15 * M], "không lẫn tin của doanh nghiệp khác cùng vị trí");
  assert.equal((await own("dima", "/dimensions/company")).status, 400);
  assert.equal((await own("dima", "/cross?row=company&column=level")).status, 400);
  assert.equal((await own("dima", `/dimensions/function?company_id=${b}`)).status, 403);
  assert.equal((await own("d1", "/dimensions/function")).status, 403, "ứng viên không xem được số liệu nội bộ");

  // ── Phụ trách chuyên môn được phân quyền theo phòng ban ──
  const added = await call("POST", `/v2/employer/companies/${a}/members`, "dima", { email: "lead@test.local", fullName: "Phụ trách kỹ thuật", role: "HIRING_MANAGER" });
  const limit = (departmentIds: number[], as = "dima", member = added.body.id, company = a) => call("PUT", `/v2/employer/companies/${company}/members/${member}/departments`, as, { departmentIds });
  const departments = (await call("GET", `/v2/employer/companies/${a}/departments`, "dima")).body as { id: number; name: string }[];
  const tech = departments.find((d) => d.name === "Kỹ thuật")!.id, dataTeam = departments.find((d) => d.name === "Dữ liệu")!.id;
  assert.equal((await own("lead", "/overview")).body.overview.total_applications, 3, "chưa giới hạn thì xem cả doanh nghiệp");
  assert.equal((await limit([tech], "lead")).status, 403, "không tự đổi phạm vi của mình");
  assert.equal((await limit([tech], "dimb")).status, 403);
  assert.equal((await limit([tech], "dimb", added.body.id, b)).status, 404, "không sửa thành viên của doanh nghiệp khác");
  const { rows: [foreign] } = await query(`insert into company_departments (company_id, name) values ($1, 'Phòng của B') returning id`, [b]);
  assert.equal((await limit([foreign.id])).status, 404);
  assert.deepEqual((await limit([tech])).body.departmentIds, [tech]);
  assert.equal((await own("lead", "/overview")).body.overview.total_applications, 1);
  assert.equal((await own("lead", `/overview?department_id=${dataTeam}`)).body.overview.total_applications, 0);
  assert.equal((await own("lead", `/overview?job_id=${a2}`)).status, 404);
  assert.deepEqual((await own("lead", "/jobs")).body.items.map((j: any) => j.job_id), [a1]);
  assert.equal((await own("lead", "/dimensions/level")).body.total.jobs, 1);
  const choices = (await own("lead", "/filters")).body;
  assert.deepEqual([choices.limited, choices.departments.map((d: any) => d.id), choices.jobs.map((j: any) => j.job_id)], [true, [tech], [a1]]);
  assert.equal((await own("lead", "/costs")).status, 403);
  assert.equal((await own("dima", "/overview")).body.overview.total_applications, 3);
  assert.deepEqual((await call("GET", `/v2/employer/companies/${a}/members`, "dima")).body.find((m: any) => m.id === added.body.id).departmentIds, [tech]);
  assert.equal((await call("DELETE", `/v2/employer/companies/${a}/members/${added.body.id}`, "dima")).status, 204);
  assert.equal((await own("lead", "/overview")).status, 403);
  assert.equal((await query(`select count(*)::int as n from company_membership_departments`)).rows[0].n, 0);
});
