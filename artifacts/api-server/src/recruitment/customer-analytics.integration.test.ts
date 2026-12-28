/**
 * Kết quả sau tốt nghiệp, điểm danh, doanh thu, khảo sát hài lòng, hỗ trợ (specs/10-thong-ke-tuyen-dung.md, phần G) against a real PostgreSQL database.
 * Requires RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with migrations up to 0037 applied.
 * Run: pnpm run test:recruitment
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import { vietnamToday } from "./analytics-kpi";
import { KPI_DEFINITIONS } from "./kpi-definitions";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
delete process.env.SMTP_HOST;

let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });
async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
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
  await query(`delete from companies where tax_code like '98%'`);
  await query(`delete from school_memberships where user_id = 'test_curoot'`);
  await query(`truncate service_orders, sales_leads, analytics_settings, support_tickets, marketing_costs restart identity`);
});
after(async () => { if (url) await query(`truncate service_orders, sales_leads, analytics_settings, support_tickets, marketing_costs restart identity`); await close(); });

test("KPI definitions of phases three and four are all described", () => {
  assert.equal(new Set(KPI_DEFINITIONS.map((d) => d.code)).size, KPI_DEFINITIONS.length);
  for (const code of "JOB-14 CAN-07 EDU-09 INT-09 INT-10 REV-01 REV-02 REV-03 REV-04 REV-05 REV-06 REV-07 REV-08 REV-09 REV-10 CSM-05 CSM-06".split(" ")) assert.ok(KPI_DEFINITIONS.some((d) => d.code === code), code);
});

const today = vietnamToday();
const back = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const get = async (path: string, as: string) => { const res = await call("GET", path, as); assert.equal(res.status, 200, `${path} ${JSON.stringify(res.body)}`); return res.body; };
const send = async (method: string, path: string, as: string, body: unknown, status: number) => { const res = await call(method, path, as, body); assert.equal(res.status, status, `${method} ${path} ${JSON.stringify(res.body)}`); return res.body; };

test("outcomes, attendance, satisfaction, support, orders and leads", { skip: !url }, async (t) => {
  const { supportDue } = await import("./analytics-customers");
  const admin = (path: string, range = `from=${today}&to=${today}`) => get(`/admin/analytics${path}?${range}`, "curoot");
  const school = (await query(`insert into schools(name, province, description, type, profile_verification_status) values ('Trường Kết Quả ' || $1, 'Hà Nội', 'x', 'university', 'verified') returning id`, [randomUUID()])).rows[0].id as number;
  const other = (await query(`insert into schools(name, province, description, type, profile_verification_status) values ('Trường Khác ' || $1, 'Hà Nội', 'x', 'university', 'verified') returning id`, [randomUUID()])).rows[0].id as number;
  await query(`delete from school_memberships where user_id in ('test_cudean', 'test_cuother')`);
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_curoot', 'SUPER_ADMIN'), ($1, 'test_cudean', 'SCHOOL_ADMIN'), ($2, 'test_cuother', 'SCHOOL_ADMIN')`, [school, other]);
  for (const who of ["curoot", "cudean", "cuother", "g1", "g2"]) await call("GET", "/v2/me", who);
  const company = async (owner: string, tax: string) => {
    const made = await send("POST", "/v2/employer/companies", owner, { name: `Công ty ${owner}`, taxCode: tax, industry: "CNTT", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử khách hàng." }, 201);
    await query(`update companies set status = 'active' where id = $1`, [made.id]);
    return made.id as number;
  };
  const a = await company("cua", "9800000401"), b = await company("cub", "9800000402"), c = await company("cuc", "9800000403");
  const year = Number(today.slice(0, 4)) - 1;

  // Hồ sơ ứng tuyển: g1 được tuyển, g2 bị từ chối.
  const made = await send("POST", `/v2/employer/companies/${a}/job-postings`, "cua", { kind: "job", title: "Kế toán tổng hợp", workMode: "onsite", provinceId: 1, headcount: 2, salaryNegotiable: true, description: "Làm việc cùng phòng kế toán của công ty.", requirements: "Biết kế toán cơ bản.", deadline: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10) }, 201);
  await send("POST", `/v2/employer/job-postings/${made.publicId}/status`, "cua", { status: "published" }, 200);
  const apply = async (who: string) => (await send("POST", `/v2/job-postings/${made.publicId}/apply`, who, {}, 201)).publicId as string;
  const hired = await apply("g1"), refused = await apply("g2");
  await send("POST", `/v2/me/applications/${hired}/satisfaction`, "g1", { score: 5 }, 409);
  await send("PATCH", `/v2/employer/applications/${hired}`, "cua", { status: "hired" }, 200);
  await send("PATCH", `/v2/employer/applications/${refused}`, "cua", { stage: "rejected", rejectionReason: "Chưa đủ kinh nghiệm" }, 200);

  await t.test("graduates: known, positive, suggested by the platform and never guessed", async () => {
    const base = `/v2/school/${school}/graduate-outcomes`;
    await query(`insert into students(school_id, student_code, full_name, email, major, graduation_year, status, activated_user_id) values
      ($1, 'KQ1', 'Người Một', 'g1@test.local', 'Kế toán', $2, 'active', (select id from users where email = 'g1@test.local')), ($1, 'KQ2', 'Người Hai', 'k2@test.local', 'Kế toán', $2, 'active', null),
      ($1, 'KQ3', 'Người Ba', 'k3@test.local', 'Marketing', $2, 'active', null), ($1, 'KQ4', 'Người Bốn', 'k4@test.local', 'Marketing', $2, 'active', null), ($1, 'KQ5', 'Người Năm', 'k5@test.local', 'Marketing', $2, 'withdrawn', null),
      ($1, 'KQ6', 'Người Sáu', 'k6@test.local', 'Marketing', $3, 'active', null), ($1, 'KQ7', 'Người Bảy', 'k7@test.local', 'Marketing', $2, 'active', null)`, [school, year, year + 5]);
    assert.equal((await call("GET", base, "cuother")).status, 403, "trường khác không xem được");
    let list = await get(base, "cudean");
    assert.deepEqual([list.total, list.suggested, list.years, list.items.filter((i: any) => i.suggested).map((i: any) => i.student_code)], [5, 1, [year], ["KQ1"]], "không tính người thôi học và người chưa tốt nghiệp");
    let report = await get(`/school/analytics/outcomes`, "cudean");
    assert.deepEqual([report.totals.graduates, report.totals.known, report.totals.knowledge_rate, report.totals.outcome_rate], [5, 0, 0, null], "được tuyển trên C-Co chỉ là gợi ý");
    assert.equal((await send("POST", `${base}/from-platform`, "cudean", {}, 200)).saved, 1);
    const loaded = await send("POST", `${base}/import`, "cudean", { rows: [{ student_code: "kq2", status: "seeking" }, { student_code: "KQ3", status: "further_study", same_field: true }, { student_code: "LẠ", status: "employed" }] }, 200);
    assert.deepEqual(loaded, { saved: 2, unknown: ["LẠ"] });
    const id = (await query(`select id from students where school_id = $1 and student_code = 'KQ4'`, [school])).rows[0].id;
    await send("PUT", `${base}/${id}`, "cudean", { status: "not_seeking" }, 204);
    await send("PUT", `/v2/school/${other}/graduate-outcomes/${id}`, "cuother", { status: "employed" }, 404);
    report = await get(`/school/analytics/outcomes`, "cudean");
    assert.deepEqual([report.year, report.totals.known, report.totals.knowledge_rate, report.totals.positive, report.totals.outcome_rate, report.by_school], [year, 4, 80, 2, 66.67, null], "người không tìm việc không nằm trong mẫu số");
    assert.deepEqual(report.by_major.map((m: any) => [m.major, m.graduates, m.outcome_rate]), [["Marketing", 3, 100], ["Kế toán", 2, 50]]);
    assert.equal((await query(`select same_field from graduate_outcomes where student_id = (select id from students where school_id = $1 and student_code = 'KQ3')`, [school])).rows[0].same_field, null, "đúng ngành chỉ hỏi người đi làm");
    assert.equal((await get(`/admin/analytics/outcomes?year=${year}`, "curoot")).by_school.find((s: any) => s.school_id === school).known, 4);
    await send("DELETE", `${base}/${id}`, "cudean", undefined, 204);
    list = await get(`${base}?status=unknown`, "cudean");
    assert.deepEqual(list.items.map((i: any) => i.student_code), ["KQ4", "KQ7"]);
  });

  await t.test("attendance is unknown until somebody is marked", async () => {
    const event = async (start: string) => (await query(`insert into org_events(school_id, slug, title, event_type, mode, starts_at, ends_at, description, status) values ($1, $2, 'Hội thảo', 'workshop', 'onsite', now() + $3::interval, now() + $3::interval + interval '2 hours', 'x', 'published') returning id, public_id`, [school, `su-kien-${randomUUID()}`, start])).rows[0];
    const now = await event("0"), later = await event("2 days"), range = `from=${today}&to=${back(-1)}`;
    for (const e of [now, later]) await query(`insert into org_event_registrations(event_id, user_id, full_name, email) select $1, id, full_name, email from users where email in ('g1@test.local', 'g2@test.local')`, [e.id]);
    const seen = async () => (await get(`/school/analytics/activities?${range}`, "cudean")).totals;
    assert.deepEqual([(await seen()).attended, (await seen()).attendance_rate], [null, null]);
    const path = `/v2/event-management/events/${now.public_id}`, guests = await get(`${path}/registrations`, "cudean");
    const later_guests = await get(`/v2/event-management/events/${later.public_id}/registrations`, "cudean");
    assert.deepEqual(await send("POST", `${path}/attendance`, "cudean", { ids: [guests[0].id, later_guests[0].id], attended: true }, 200), { updated: 1 }, "người của sự kiện khác không bị đụng tới");
    assert.deepEqual([(await seen()).attended, (await seen()).attendance_rate], [1, 50]);
    await send("POST", `/v2/event-management/events/${later.public_id}/attendance`, "cudean", { ids: [later_guests[0].id], attended: true }, 409);
    assert.equal((await call("POST", `${path}/attendance`, "cuother", { ids: [guests[0].id], attended: true })).status, 403);
    await send("POST", `${path}/attendance`, "cudean", { ids: [guests[0].id], attended: false }, 200);
    assert.equal((await seen()).attended, null);
  });

  await t.test("satisfaction: one answer each, companies see only averages of enough answers", async () => {
    await send("POST", `/v2/me/applications/${hired}/satisfaction`, "g1", { score: 5, comment: "Phản hồi nhanh" }, 204);
    await send("POST", `/v2/me/applications/${hired}/satisfaction`, "g1", { score: 1 }, 409);
    await send("POST", `/v2/me/applications/${hired}/satisfaction`, "g2", { score: 1 }, 404);
    await send("POST", `/v2/me/applications/${refused}/satisfaction`, "g2", { score: 2 }, 204);
    await send("POST", `/v2/employer/applications/${refused}/satisfaction`, "cua", { score: 4 }, 409);
    await send("POST", `/v2/employer/applications/${hired}/satisfaction`, "cub", { score: 4 }, 403);
    await send("POST", `/v2/employer/applications/${hired}/satisfaction`, "cua", { score: 4 }, 204);
    assert.equal((await get(`/v2/me/applications/${hired}`, "g1")).satisfaction, 5);
    const detail = await get(`/v2/employer/applications/${hired}`, "cua");
    assert.equal(detail.satisfaction, 4, "doanh nghiệp thấy điểm mình chấm, không thấy điểm của ứng viên");
    const seen = await admin("/care");
    assert.deepEqual([seen.candidate.answers, seen.candidate.average, seen.candidate.satisfied_rate, seen.employer.average, seen.candidate.comments.length], [2, 3.5, 50, 4, 1]);
    const own = (await get(`/company/analytics/satisfaction?from=${today}&to=${today}`, "cua")).candidate;
    assert.deepEqual([own.answers, own.average, own.by_score, own.comments], [2, null, null, []]);
  });

  await t.test("support: due in working days, answered once, seen by its own company", async () => {
    assert.equal(supportDue(new Date("2026-12-25T03:00:00Z")).toISOString(), "2026-12-29T03:00:00.000Z", "thứ Sáu cộng 2 ngày làm việc là thứ Ba");
    const ask = (as: string) => send("POST", "/company/analytics/support-tickets", as, { topic: "posting", subject: "Tin chưa hiển thị", body: "Tin của chúng tôi chưa hiện trên trang chủ." }, 201);
    const first = await ask("cua"), second = await ask("cua");
    assert.equal((await get("/company/analytics/support-tickets", "cub")).items.length, 0);
    await send("POST", `/admin/analytics/support-tickets/${first.id}/close`, "curoot", { reply: "Tin đã được duyệt và hiển thị." }, 204);
    await send("POST", `/admin/analytics/support-tickets/${first.id}/close`, "curoot", { reply: "Trả lời lần hai." }, 409);
    await query(`update support_tickets set due_at = now() - interval '1 hour' where id = $1`, [second.id]);
    let figures = (await admin("/care")).support;
    assert.deepEqual([figures.opened, figures.closed, figures.on_time_rate, figures.open_now, figures.overdue_now], [2, 1, 100, 1, 1]);
    await send("POST", `/admin/analytics/support-tickets/${second.id}/close`, "curoot", { reply: "Xin lỗi vì trả lời trễ." }, 204);
    figures = (await admin("/care")).support;
    assert.equal(figures.on_time_rate, 50);
    assert.equal((await get("/company/analytics/support-tickets", "cua")).items.length, 2);
    assert.equal((await query(`select count(*)::int as n from notifications where type = 'support_reply'`)).rows[0].n, 2);
  });

  await t.test("revenue: nothing entered is not zero, then every figure from the orders", async () => {
    const range = `from=${back(89)}&to=${back(40)}`, revenue = () => admin("/revenue", range);
    const empty = await revenue();
    assert.deepEqual([empty.available, empty.revenue.total_revenue, empty.revenue.mrr, (await admin("/companies", range)).companies.paid_companies], [false, null, null, null]);
    const order = (companyId: number, product: string, amount: number, from: number, to: number, extra: object = {}) =>
      send("POST", "/admin/analytics/orders", "curoot", { company_id: companyId, product, plan_name: `Gói ${product}`, amount, status: "paid", ordered_on: back(from), paid_on: back(from), starts_on: back(from), ends_on: back(to), ...extra }, 201);
    await order(a, "vip", 3_000_000, 120, 61); await order(a, "subscription", 6_000_000, 60, 1); await order(b, "subscription", 1_500_000, 130, 71);
    const posting = await order(c, "posting", 500_000, 50, 21, { refunded: 100_000, refunded_on: back(45) });
    await order(a, "advertising", 200_000, 80, 50, { refunded: 200_000, refunded_on: back(79) });
    const pending = await order(c, "vip", 900_000, 42, 12, { status: "pending", paid_on: null });
    await send("POST", "/admin/analytics/orders", "curoot", { company_id: a, product: "vip", plan_name: "Gói VIP", amount: 1000, status: "paid", ordered_on: today, starts_on: today, ends_on: today }, 400);
    await send("POST", "/admin/analytics/marketing-costs", "curoot", { category: "sales", source: "other", amount: 1_000_000, spent_on: back(70) }, 201);
    const r = await revenue();
    assert.deepEqual([r.revenue.total_revenue, r.revenue.subscription_revenue, r.revenue.job_posting_revenue, r.revenue.advertising_revenue, r.revenue.refunded_amount], [6_400_000, 6_000_000, 400_000, 0, 300_000], "thu ngày nào, hoàn ngày nào thì tính ngày đó");
    assert.deepEqual([r.revenue.total_orders, r.revenue.paid_orders, r.revenue.pending_payments, r.revenue.paid_companies, r.revenue.average_revenue_per_company, r.revenue.mrr], [4, 3, 900_000, 3, 2_133_333, 3_000_000]);
    assert.deepEqual([r.retention.plans_due, r.retention.plans_renewed, r.retention.renewal_rate, r.retention.paying_at_start, r.retention.churned, r.retention.churn_rate], [2, 1, 50, 2, 1, 50]);
    assert.deepEqual([r.customers.new_customers, r.customers.cac, r.customers.ltv], [1, 1_000_000, null], "chưa nhập biên lợi nhuận thì chưa có giá trị vòng đời");
    await send("PUT", "/admin/analytics/gross-margin", "curoot", { value: 60 }, 204); await send("PUT", "/admin/analytics/gross-margin", "curoot", { value: 50 }, 204);
    const priced = await revenue();
    assert.deepEqual([priced.gross_margin, priced.customers.ltv], [50, Math.round(priced.customers.monthly_arpa * 0.5 / (priced.customers.monthly_churn / 100))]);
    assert.equal((await admin("/revenue", `from=${back(5)}&to=${today}`)).retention.plans_waiting, 1, "gói vừa hết hạn chưa bị tính là không gia hạn");
    const companies = (await admin("/companies", range)).companies;
    assert.deepEqual([companies.paid_companies, companies.free_companies, companies.churned_companies], [3, companies.registered_companies - 3, 1]);
    await send("DELETE", `/admin/analytics/orders/${posting.id}`, "curoot", undefined, 409); await send("DELETE", `/admin/analytics/orders/${pending.id}`, "curoot", undefined, 204);

    const lead = (body: object) => send("POST", "/admin/analytics/leads", "curoot", { source: "facebook", status: "won", ...body }, 201);
    await lead({ company_id: c, opened_on: back(55) }); await lead({ company_name: "Công ty Mới", opened_on: back(50) });
    const leads = (await revenue()).leads;
    assert.deepEqual([leads.total, leads.converted, leads.conversion_rate, leads.not_linked, leads.by_source], [2, 1, 50, 1, [{ key: "facebook", leads: 2, converted: 1 }]], "chỉ đơn đã trả tiền mới là chuyển đổi");
    await send("PUT", "/admin/analytics/targets", "curoot", { kpi_code: "REV-03", period_start: back(89), period_end: back(40), target: 12_800_000 }, 204);
    assert.deepEqual((await get("/admin/analytics/targets", "curoot")).items.filter((i: any) => i.code === "REV-03").map((i: any) => [i.actual, i.achievement]), [[6_400_000, 50]]);
  });

  await t.test("return on a posting needs the company's own value of a hire", async () => {
    const range = `from=${today}&to=${today}`, path = `/company/analytics/posting-return?${range}`;
    await send("POST", "/company/analytics/costs", "cua", { job_id: made.publicId, category: "advertising", amount: 2_000_000, spent_on: today }, 201);
    assert.deepEqual([(await get(path, "cua")).cost, (await get(path, "cua")).roi], [2_000_000, null]);
    await send("PUT", "/company/analytics/hire-value", "cua", { value: 5_000_000 }, 204);
    const seen = await get(path, "cua");
    assert.deepEqual([seen.hired, seen.roi, seen.items[0].roi], [1, 150, 150]);
    assert.equal((await get(path, "cub")).hire_value, null);
  });
});
