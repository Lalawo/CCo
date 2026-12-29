/**
 * Doanh thu, khách hàng, khảo sát hài lòng và hỗ trợ (phần G). Orders and leads are entered by platform admins: the site takes no payment itself.
 * While no order was ever entered every money figure is null, because "nothing recorded" is not "no revenue".
 */
import { and, desc, eq, sql, type SQL } from "drizzle-orm";
import type { Request, Response, Router } from "express";
import { z } from "zod/v4";
import {
  LEAD_STATUSES, ORDER_PRODUCTS, ORDER_STATUSES, TICKET_TOPICS, analyticsSettingsTable, companiesTable, db, jobApplicationsTable, jobPostingsTable, notificationsTable, salesLeadsTable, satisfactionResponsesTable, serviceOrdersTable, supportTicketsTable,
} from "@workspace/db";
import { bucketsOf, lastMonths, percent, periodOf, ratio, vietnamToday, type Period } from "./analytics-kpi";
import { companyIs, type Scope } from "./analytics-queries";
import { HttpError, idParam, parse, plainText } from "./http";

type Row = Record<string, unknown>;
const orders = serviceOrdersTable, leads = salesLeadsTable, tickets = supportTicketsTable, settings = analyticsSettingsTable, answers = satisfactionResponsesTable;

/** Days a company has to buy again after a plan ends before the plan counts as not renewed. */
export const RENEWAL_DAYS = 30;
export const SUPPORT_WORKING_DAYS = 2;
/** Fewer answers than this and a company could tell who said what. */
export const MIN_ANSWERS = 5;

const within = (day: SQL, p: Period) => sql`${day} between ${p.from}::date and ${p.to}::date`;
/** Orders of the companies in scope; alias `o`. */
const scoped = (s: Partial<Scope>) => (s.companyId || s.industryId || s.provinceId ? sql`exists (select 1 from companies c where c.id = o.company_id and ${companyIs(s)})` : sql`true`);
/** Paid and not refunded in full. Somebody who got everything back is not a customer. */
const kept = sql`o.status = 'paid' and o.refunded_vnd < o.amount_vnd`;
/** Plans run for a while and can be renewed; a single posting or a banner cannot. */
const plan = sql`o.product in ('vip', 'subscription')`;
const customer = sql`coalesce(o.company_id::text, lower(o.company_name))`;
const activeOn = (day: SQL) => sql`${kept} and ${day} between o.starts_on and o.ends_on`;

export const anyOrder = async () => (await db.execute<{ found: boolean } & Row>(sql`select exists (select 1 from service_orders) as found`)).rows[0]!.found;

/** The part of the company figures that comes from orders. */
export async function paidCompanies(p: Period, s: Partial<Scope>, registered: number) {
  if (!(await anyOrder())) return { paid_companies: null, free_companies: null, renewed_companies: null, churned_companies: null };
  const [paying, held] = await Promise.all([payingCompanies(p, s), retention(p, s)]);
  return { paid_companies: paying, free_companies: Math.max(0, registered - paying), renewed_companies: held.renewed_companies, churned_companies: held.churned };
}

async function payingCompanies(p: Period, s: Partial<Scope>) {
  const { rows: [row] } = await db.execute<{ n: number } & Row>(sql`select count(distinct ${customer})::int as n from service_orders o where ${kept} and o.starts_on <= ${p.to}::date and o.ends_on >= ${p.from}::date and ${scoped(s)}`);
  return row!.n;
}

/** Renewal by plan, churn by company. A plan that ended a few days ago is still waiting, so it is counted apart. */
async function retention(p: Period, s: Partial<Scope>) {
  const today = vietnamToday(), end = p.to < today ? p.to : today;
  const again = sql`exists (select 1 from service_orders n where n.status = 'paid' and n.refunded_vnd < n.amount_vnd and n.product in ('vip', 'subscription') and n.id <> o.id
    and coalesce(n.company_id::text, lower(n.company_name)) = ${customer} and n.ends_on > o.ends_on and n.starts_on <= o.ends_on + ${RENEWAL_DAYS}::int)`;
  const [plans, churn] = await Promise.all([
    db.execute<Record<"due" | "renewed" | "waiting" | "renewed_companies", number> & Row>(sql`select count(*) filter (where closed)::int as due, count(*) filter (where closed and again)::int as renewed, count(*) filter (where not closed and not again)::int as waiting,
        count(distinct who) filter (where again)::int as renewed_companies
      from (select o.ends_on + ${RENEWAL_DAYS}::int < ${today}::date as closed, ${again} as again, ${customer} as who from service_orders o where ${kept} and ${plan} and ${within(sql`o.ends_on`, p)} and o.ends_on < ${today}::date and ${scoped(s)}) x`),
    db.execute<Record<"at_start" | "churned", number> & Row>(sql`select count(*)::int as at_start, count(*) filter (where not still)::int as churned from (
      select who, exists (select 1 from service_orders o where ${customer} = b.who and ${activeOn(sql`${end}::date`)}) as still from (select distinct ${customer} as who from service_orders o where ${activeOn(sql`${p.from}::date`)} and ${scoped(s)}) b) x`),
  ]);
  const a = plans.rows[0]!, b = churn.rows[0]!;
  return { plans_due: a.due, plans_renewed: a.renewed, plans_waiting: a.waiting, renewed_companies: a.renewed_companies, renewal_rate: percent(a.renewed, a.due), paying_at_start: b.at_start, churned: b.churned, churn_rate: percent(b.churned, b.at_start) };
}

/** Paid minus refunded, each on the day the money moved. */
const money = sql`(select o.*, o.paid_on as moved_on, o.amount_vnd as moved from service_orders o where o.status = 'paid' union all select o.*, o.refunded_on, -o.refunded_vnd from service_orders o where o.refunded_vnd > 0)`;

const settingOf = async (key: "gross_margin" | "hire_value", companyId: number | null) =>
  (await db.select({ value: settings.value, updated_at: settings.updatedAt }).from(settings).where(and(eq(settings.key, key), companyId ? eq(settings.companyId, companyId) : sql`${settings.companyId} is null`)))[0] ?? null;

export async function revenueReport(s: Scope) {
  const p = s.period, today = vietnamToday(), end = p.to < today ? p.to : today, year = lastMonths(end, 12);
  const available = await anyOrder(), margin = await settingOf("gross_margin", null);
  const pipeline = await leadFigures(p);
  if (!available) {
    return {
      available, reason: "Chưa có đơn hàng nào được nhập. Các số về doanh thu hiện ra sau khi nhập đơn hàng đầu tiên.", gross_margin: margin?.value ?? null, leads: pipeline, by_month: [], retention: null, customers: null,
      revenue: { total_revenue: null, job_posting_revenue: null, vip_revenue: null, subscription_revenue: null, advertising_revenue: null, other_revenue: null, total_orders: null, paid_orders: null, pending_payments: null, refunded_amount: null, average_revenue_per_company: null, mrr: null, paid_companies: null },
    };
  }
  const [byProduct, count, months, paying, held, firsts, cost] = await Promise.all([
    db.execute<{ product: string; revenue: number; refunded: number } & Row>(sql`select o.product, sum(o.moved)::float8 as revenue, coalesce(-sum(o.moved) filter (where o.moved < 0), 0)::float8 as refunded from ${money} o where ${within(sql`o.moved_on`, p)} and ${scoped(s)} group by 1`),
    db.execute<Record<"total_orders" | "paid_orders" | "pending_payments", number> & Row>(sql`select count(*) filter (where o.status <> 'cancelled' and ${within(sql`o.ordered_on`, p)})::int as total_orders,
      count(*) filter (where o.status = 'paid' and ${within(sql`o.paid_on`, p)})::int as paid_orders, coalesce(sum(o.amount_vnd) filter (where o.status = 'pending'), 0)::float8 as pending_payments from service_orders o where ${scoped(s)}`),
    db.execute<Record<"mrr" | "revenue" | "plan_companies" | "at_start" | "lost", number> & { month: string }>(sql`
      with m as (select to_char(d, 'YYYY-MM') as month, d::date as first, least((d + interval '1 month - 1 day')::date, ${end}::date) as last from generate_series(date_trunc('month', ${year.from}::date), ${end}::date, interval '1 month') d)
      select m.month, coalesce((select round(sum((o.amount_vnd - o.refunded_vnd) * 30.0 / (o.ends_on - o.starts_on + 1))) from service_orders o where ${plan} and ${activeOn(sql`m.last`)} and ${scoped(s)}), 0)::float8 as mrr,
        coalesce((select sum(o.moved) from ${money} o where o.moved_on between m.first and m.last and ${scoped(s)}), 0)::float8 as revenue,
        (select count(distinct ${customer})::int from service_orders o where ${plan} and ${activeOn(sql`m.last`)} and ${scoped(s)}) as plan_companies,
        b.at_start, b.lost
      from m cross join lateral (select count(*)::int as at_start, count(*) filter (where not exists (select 1 from service_orders o where ${plan} and ${customer} = x.who and ${activeOn(sql`m.last`)}))::int as lost
        from (select distinct ${customer} as who from service_orders o where ${plan} and ${activeOn(sql`m.first`)} and ${scoped(s)}) x) b order by 1`),
    payingCompanies(p, s), retention(p, s),
    db.execute<{ n: number } & Row>(sql`select count(*)::int as n from (select ${customer} as who, min(o.paid_on) as first from service_orders o where ${kept} and ${scoped(s)} group by 1) x where ${within(sql`x.first`, p)}`),
    db.execute<{ total: number | null } & Row>(sql`select sum(amount_vnd)::float8 as total from marketing_costs where ${within(sql`spent_on`, p)}`),
  ]);
  const of = (product: string) => byProduct.rows.find((r) => r.product === product)?.revenue ?? 0;
  const total = byProduct.rows.reduce((n, r) => n + r.revenue, 0), series = months.rows;
  // Whole-platform spending cannot be split over a filtered group of companies.
  const narrowed = !!(s.companyId || s.industryId || s.provinceId), spent = narrowed ? null : cost.rows[0]!.total, newCustomers = firsts.rows[0]!.n;
  const sum = (key: "mrr" | "plan_companies" | "at_start" | "lost") => series.reduce((n, m) => n + m[key], 0);
  const monthlyArpa = ratio(sum("mrr"), sum("plan_companies"), 0), monthlyChurn = percent(sum("lost"), sum("at_start"));
  return {
    available, reason: null, gross_margin: margin?.value ?? null, leads: pipeline, by_month: bucketsOf(year, "month").map((month) => { const m = series.find((x) => x.month === month); return { month, mrr: m?.mrr ?? 0, revenue: m?.revenue ?? 0, plan_companies: m?.plan_companies ?? 0 }; }),
    revenue: {
      total_revenue: total, job_posting_revenue: of("posting"), vip_revenue: of("vip"), subscription_revenue: of("subscription"), advertising_revenue: of("advertising"), other_revenue: of("other"),
      ...count.rows[0]!, refunded_amount: byProduct.rows.reduce((n, r) => n + r.refunded, 0), average_revenue_per_company: ratio(total, paying, 0), mrr: series.at(-1)?.mrr ?? 0, paid_companies: paying,
    },
    retention: held,
    customers: {
      new_customers: newCustomers, acquisition_cost: spent, cac: spent == null ? null : ratio(spent, newCustomers, 0), monthly_arpa: monthlyArpa, monthly_churn: monthlyChurn,
      // No churn yet means no end to the customer's life, so there is nothing to divide by.
      ltv: margin && monthlyArpa != null && monthlyChurn ? Math.round((monthlyArpa * (margin.value / 100)) / (monthlyChurn / 100)) : null,
    },
  };
}

/** Leads by the day they came in; a lead converts with the first order its company pays from that day on. */
async function leadFigures(p: Period) {
  const bought = sql`l.company_id is not null and exists (select 1 from service_orders o where o.company_id = l.company_id and ${kept} and o.paid_on >= l.opened_on)`;
  const group = (key: SQL) => db.execute<{ key: string; leads: number; converted: number } & Row>(sql`select ${key} as key, count(*)::int as leads, count(*) filter (where ${bought})::int as converted from sales_leads l where ${within(sql`l.opened_on`, p)} group by 1 order by leads desc, 1`);
  const [byStatus, bySource, linked] = await Promise.all([group(sql`l.status`), group(sql`l.source`), db.execute<{ n: number } & Row>(sql`select count(*)::int as n from sales_leads l where l.company_id is null and ${within(sql`l.opened_on`, p)}`)]);
  const total = byStatus.rows.reduce((n, r) => n + r.leads, 0), converted = byStatus.rows.reduce((n, r) => n + r.converted, 0);
  return { total, converted, conversion_rate: percent(converted, total), not_linked: linked.rows[0]!.n, by_status: byStatus.rows, by_source: bySource.rows };
}

// ── Hài lòng, hỗ trợ ────────────────────────────────────────────────────────
type Side = "candidate" | "employer";
/** Average of a one-question survey. A company sees the figure only once enough people answered, and never the comments. */
export async function satisfaction(side: Side, s: Scope, reader: "platform" | "company") {
  const own = s.companyId ? sql`jp.company_id = ${s.companyId}` : s.schoolId ? sql`jp.school_id = ${s.schoolId}` : sql`true`;
  const base = sql`from satisfaction_responses r join job_applications a on a.id = r.application_id join job_postings jp on jp.id = a.job_posting_id where r.audience = ${side} and r.created_at >= ${s.period.start} and r.created_at < ${s.period.end} and ${own}`;
  const [score, latest] = await Promise.all([
    db.execute<Record<"n" | "one" | "two" | "three" | "four" | "five", number> & { average: number | null } & Row>(sql`select count(*)::int as n, round(avg(r.score), 2)::float8 as average, ${sql.join(["one", "two", "three", "four", "five"].map((name, i) => sql`count(*) filter (where r.score = ${i + 1})::int as ${sql.raw(name)}`), sql`, `)} ${base}`),
    reader === "platform" ? db.execute<Row>(sql`select r.score, r.comment, r.created_at, a.stage ${base} and r.comment is not null order by r.created_at desc limit 20`) : null,
  ]);
  const r = score.rows[0]!, enough = reader === "platform" || r.n >= MIN_ANSWERS;
  return { answers: r.n, min_answers: MIN_ANSWERS, average: enough ? r.average : null, satisfied_rate: enough ? percent(r.four + r.five, r.n) : null, by_score: enough ? [r.one, r.two, r.three, r.four, r.five] : null, comments: latest?.rows ?? [] };
}
export async function supportFigures(p: Period) {
  const { rows: [r] } = await db.execute<Record<"opened" | "closed" | "on_time" | "open_now" | "overdue_now", number> & { median_hours: number | null } & Row>(sql`select
    count(*) filter (where created_at >= ${p.start} and created_at < ${p.end})::int as opened, count(*) filter (where closed_at >= ${p.start} and closed_at < ${p.end})::int as closed,
    count(*) filter (where closed_at >= ${p.start} and closed_at < ${p.end} and closed_at <= due_at)::int as on_time, count(*) filter (where status = 'open')::int as open_now, count(*) filter (where status = 'open' and due_at < now())::int as overdue_now,
    (percentile_cont(0.5) within group (order by extract(epoch from closed_at - created_at) / 3600) filter (where closed_at >= ${p.start} and closed_at < ${p.end}))::float8 as median_hours from support_tickets`);
  return { ...r!, median_hours: r!.median_hours == null ? null : Math.round(r!.median_hours * 10) / 10, on_time_rate: percent(r!.on_time, r!.closed), working_days: SUPPORT_WORKING_DAYS };
}

export async function saveSatisfaction(side: Side, application: { id: number; stage: string }, userId: number, input: unknown) {
  const body = parse(z.object({ score: z.number().int().min(1).max(5), comment: z.string().trim().max(500).transform(plainText).nullable().optional() }), input);
  if (!(side === "candidate" ? ["hired", "rejected"] : ["hired"]).includes(application.stage)) throw new HttpError(409, side === "candidate" ? "Bạn đánh giá được sau khi đơn có kết quả." : "Bạn đánh giá được sau khi tuyển được ứng viên.");
  const [row] = await db.insert(answers).values({ audience: side, applicationId: application.id, userId, score: body.score, comment: body.comment || null }).onConflictDoNothing().returning({ id: answers.id });
  if (!row) throw new HttpError(409, "Bạn đã trả lời câu hỏi này rồi.");
}
/** The answer already given, if any, for the screen that asks. */
export const satisfactionOf = async (side: Side, applicationId: number) =>
  (await db.select({ score: answers.score }).from(answers).where(and(eq(answers.audience, side), eq(answers.applicationId, applicationId))))[0]?.score ?? null;

/** Saturday and Sunday do not count, in Vietnam time. */
export function supportDue(from: Date, days = SUPPORT_WORKING_DAYS): Date {
  const at = new Date(from.getTime() + 7 * 3_600_000);
  for (let left = days; left > 0;) { at.setUTCDate(at.getUTCDate() + 1); if (at.getUTCDay() % 6) left--; }
  return new Date(at.getTime() - 7 * 3_600_000);
}
const ticketBody = z.object({ topic: z.enum(TICKET_TOPICS), subject: z.string().trim().max(150).transform(plainText).pipe(z.string().min(3, "Hãy ghi tiêu đề.")), body: z.string().trim().max(3000).transform(plainText).pipe(z.string().min(5, "Hãy mô tả điều bạn cần hỗ trợ.")) });
const ticketFields = { id: tickets.id, topic: tickets.topic, subject: tickets.subject, body: tickets.body, status: tickets.status, due_at: tickets.dueAt, reply: tickets.reply, closed_at: tickets.closedAt, created_at: tickets.createdAt };
const MAX_OPEN_TICKETS = 20;

type Member = (req: Request, res: Response) => Promise<{ companyId: number; userId?: number; canEdit: boolean; departmentIds?: number[] }>;
/** A company's own requests to the platform, and what one hire is worth to it. */
export function companyCustomerRoutes(router: Router, resolve: Member) {
  router.get("/support-tickets", async (req, res) => {
    const { companyId } = await resolve(req, res);
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ working_days: SUPPORT_WORKING_DAYS, items: await db.select(ticketFields).from(tickets).where(eq(tickets.companyId, companyId)).orderBy(sql`${tickets.status} = 'closed'`, desc(tickets.createdAt)).limit(100) });
  });
  router.post("/support-tickets", async (req, res) => {
    const { companyId, userId } = await resolve(req, res);
    if (!userId) throw new HttpError(403, "Chỉ người của doanh nghiệp gửi được yêu cầu hỗ trợ.");
    const input = parse(ticketBody, req.body);
    if ((await db.$count(tickets, and(eq(tickets.companyId, companyId), eq(tickets.status, "open")))) >= MAX_OPEN_TICKETS) throw new HttpError(429, "Doanh nghiệp đang có nhiều yêu cầu chưa xử lý xong. Vui lòng chờ phản hồi.");
    const [row] = await db.insert(tickets).values({ companyId, createdBy: userId, ...input, dueAt: supportDue(new Date()) }).returning({ id: tickets.id, due_at: tickets.dueAt });
    res.status(201).json(row);
  });
  /** What the company bought, as the platform recorded it. The platform's own note stays with the platform. */
  router.get("/orders", async (req, res) => {
    const { companyId } = await resolve(req, res), o = orders;
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ items: await db.select({
      id: o.id, product: o.product, plan_name: o.planName, amount: o.amount, refunded: o.refunded, refunded_on: o.refundedOn, status: o.status, ordered_on: o.orderedOn, paid_on: o.paidOn, starts_on: o.startsOn, ends_on: o.endsOn,
    }).from(o).where(eq(o.companyId, companyId)).orderBy(desc(o.orderedOn), desc(o.id)).limit(200) });
  });
  /** JOB-14: what the hires of postings with recorded costs are worth, against those costs. Needs the company's own estimate. */
  router.get("/posting-return", async (req, res) => {
    const { companyId, departmentIds } = await resolve(req, res);
    if (departmentIds) throw new HttpError(403, "Hiệu quả chi phí là số của cả doanh nghiệp, bạn đang được phân quyền theo phòng ban.");
    const q = parse(z.object({ from: z.iso.date(), to: z.iso.date() }), { from: req.query["from"], to: req.query["to"] }), p = periodOf(q.from, q.to);
    const value = (await settingOf("hire_value", companyId))?.value ?? null;
    const { rows } = await db.execute<{ job_id: string; title: string; cost: number; hired: number } & Row>(sql`select jp.public_id as job_id, jp.title, x.cost, (select count(*)::int from application_milestones m join job_applications a on a.id = m.application_id where a.job_posting_id = jp.id and m.event_name = 'candidate_hired') as hired
      from (select job_posting_id, sum(amount_vnd)::float8 as cost from recruitment_costs where company_id = ${companyId} and job_posting_id is not null and ${within(sql`spent_on`, p)} group by 1) x join job_postings jp on jp.id = x.job_posting_id order by x.cost desc limit 100`);
    const back = (cost: number, hired: number) => (value == null ? null : percent(hired * value - cost, cost));
    res.setHeader("Cache-Control", "private, no-store");
    const cost = rows.reduce((n, r) => n + r.cost, 0), hired = rows.reduce((n, r) => n + r.hired, 0);
    res.json({ hire_value: value, cost, hired, roi: back(cost, hired), items: rows.map((r) => ({ ...r, roi: back(r.cost, r.hired) })) });
  });
  router.put("/hire-value", async (req, res) => {
    const { companyId, canEdit, departmentIds, userId } = await resolve(req, res);
    if (!canEdit || departmentIds) throw new HttpError(403, "Bạn không có quyền sửa giá trị này.");
    await saveSetting("hire_value", companyId, parse(z.object({ value: z.number().positive().max(100_000_000_000).nullable() }), req.body).value, userId ?? null);
    res.sendStatus(204);
  });
}
async function saveSetting(key: "gross_margin" | "hire_value", companyId: number | null, value: number | null, updatedBy: number | null) {
  const is = and(eq(settings.key, key), companyId ? eq(settings.companyId, companyId) : sql`${settings.companyId} is null`);
  await db.transaction(async (tx) => { await tx.delete(settings).where(is); if (value != null) await tx.insert(settings).values({ key, companyId, value, updatedBy }); });
}

const day = z.iso.date();
const text = (max: number) => z.string().trim().max(max).transform(plainText);
const orderBody = z.object({
  company_id: z.number().int().positive(), product: z.enum(ORDER_PRODUCTS), plan_name: text(120).pipe(z.string().min(2, "Hãy ghi tên gói.")), amount: z.number().int().min(1).max(100_000_000_000),
  status: z.enum(ORDER_STATUSES).default("pending"), ordered_on: day, paid_on: day.nullable().default(null), starts_on: day, ends_on: day, refunded: z.number().int().min(0).default(0), refunded_on: day.nullable().default(null), note: text(300).nullable().optional(),
}).superRefine((v, ctx) => {
  const wrong = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (v.ends_on < v.starts_on) wrong("ends_on", "Ngày hết hạn phải từ ngày bắt đầu trở đi.");
  if ((v.status === "paid") !== !!v.paid_on) wrong("paid_on", "Đơn đã thanh toán cần ngày thu tiền; đơn khác thì để trống.");
  if (v.refunded > v.amount) wrong("refunded", "Tiền hoàn không vượt số tiền của đơn.");
  if (v.refunded > 0 !== !!v.refunded_on) wrong("refunded_on", "Có hoàn tiền thì cần ngày hoàn.");
  if (v.refunded > 0 && v.status !== "paid") wrong("refunded", "Chỉ đơn đã thanh toán mới có hoàn tiền.");
  if (v.refunded_on && v.paid_on && v.refunded_on < v.paid_on) wrong("refunded_on", "Ngày hoàn tiền phải từ ngày thu tiền trở đi.");
  const today = vietnamToday();
  if ([v.ordered_on, v.paid_on, v.refunded_on].some((d) => d && d > today)) wrong("ordered_on", "Ngày đặt, ngày thu và ngày hoàn không được ở tương lai.");
});
const leadBody = z.object({ company_id: z.number().int().positive().nullable().default(null), company_name: text(200).default(""), contact: text(200).nullable().optional(), source: z.string().regex(/^[a-z_]{1,30}$/).default("other"), status: z.enum(LEAD_STATUSES).default("new"), opened_on: day, note: text(500).nullable().optional() });

/** Only for platform admins: orders, leads, the margin, and answering companies. */
export function adminCustomerRoutes(router: Router, userId: (req: Request, res: Response) => Promise<number>) {
  const idOf = (req: Request) => parse(idParam, { id: req.params["id"] }).id;
  const range = (req: Request) => { const q = parse(z.object({ from: day, to: day }), { from: req.query["from"], to: req.query["to"] }); return periodOf(q.from, q.to); };
  const nameOf = async (companyId: number) => {
    const [company] = await db.select({ name: companiesTable.name }).from(companiesTable).where(eq(companiesTable.id, companyId));
    if (!company) throw new HttpError(404, "Không tìm thấy doanh nghiệp.");
    return company.name;
  };
  const orderValues = async (input: unknown) => {
    const v = parse(orderBody, input);
    return { companyId: v.company_id, companyName: await nameOf(v.company_id), product: v.product, planName: v.plan_name, amount: v.amount, status: v.status, orderedOn: v.ordered_on, paidOn: v.paid_on, startsOn: v.starts_on, endsOn: v.ends_on, refunded: v.refunded, refundedOn: v.refunded_on, note: v.note || null };
  };
  /** Everything that touches the period: ordered, paid, refunded or running in it. Unpaid orders always show. */
  router.get("/orders", async (req, res) => {
    const p = range(req), o = orders;
    res.json({ items: await db.select({
      id: o.id, company_id: o.companyId, company_name: o.companyName, product: o.product, plan_name: o.planName, amount: o.amount, refunded: o.refunded, refunded_on: o.refundedOn, status: o.status, ordered_on: o.orderedOn, paid_on: o.paidOn, starts_on: o.startsOn, ends_on: o.endsOn, note: o.note,
    }).from(o).where(sql`${o.status} = 'pending' or ${within(sql`${o.orderedOn}`, p)} or ${within(sql`${o.paidOn}`, p)} or ${within(sql`${o.refundedOn}`, p)} or (${o.startsOn} <= ${p.to}::date and ${o.endsOn} >= ${p.from}::date)`).orderBy(desc(o.orderedOn), desc(o.id)).limit(500) });
  });
  router.post("/orders", async (req, res) => {
    const by = await userId(req, res), [row] = await db.insert(orders).values({ ...(await orderValues(req.body)), createdBy: by }).returning({ id: orders.id });
    res.status(201).json(row);
  });
  router.put("/orders/:id", async (req, res) => {
    await userId(req, res);
    const [row] = await db.update(orders).set({ ...(await orderValues(req.body)), updatedAt: new Date() }).where(eq(orders.id, idOf(req))).returning({ id: orders.id });
    if (!row) throw new HttpError(404, "Không tìm thấy đơn hàng.");
    res.sendStatus(204);
  });
  /** Only what never became money can go. A paid order stays, with a refund if need be, so past revenue does not change. */
  router.delete("/orders/:id", async (req, res) => {
    await userId(req, res);
    const [order] = await db.select({ status: orders.status }).from(orders).where(eq(orders.id, idOf(req)));
    if (!order) throw new HttpError(404, "Không tìm thấy đơn hàng.");
    if (order.status === "paid") throw new HttpError(409, "Đơn đã thanh toán không xóa được. Hãy ghi hoàn tiền, hoặc sửa đơn nếu nhập sai.");
    await db.delete(orders).where(and(eq(orders.id, idOf(req)), sql`${orders.status} <> 'paid'`));
    res.sendStatus(204);
  });

  const leadValues = async (input: unknown) => {
    const v = parse(leadBody, input), companyName = v.company_id ? await nameOf(v.company_id) : v.company_name;
    if (companyName.length < 2) throw new HttpError(400, "Hãy chọn doanh nghiệp hoặc ghi tên.");
    if (v.opened_on > vietnamToday()) throw new HttpError(400, "Ngày tiếp nhận không được ở tương lai.");
    return { companyId: v.company_id, companyName, contact: v.contact || null, source: v.source, status: v.status, openedOn: v.opened_on, note: v.note || null };
  };
  router.get("/leads", async (req, res) => {
    const p = range(req), l = leads;
    res.json({ items: await db.select({ id: l.id, company_id: l.companyId, company_name: l.companyName, contact: l.contact, source: l.source, status: l.status, opened_on: l.openedOn, note: l.note }).from(l)
      .where(within(sql`${l.openedOn}`, p)).orderBy(desc(l.openedOn), desc(l.id)).limit(500) });
  });
  router.post("/leads", async (req, res) => {
    const by = await userId(req, res), [row] = await db.insert(leads).values({ ...(await leadValues(req.body)), createdBy: by }).returning({ id: leads.id });
    res.status(201).json(row);
  });
  router.put("/leads/:id", async (req, res) => {
    await userId(req, res);
    const [row] = await db.update(leads).set({ ...(await leadValues(req.body)), updatedAt: new Date() }).where(eq(leads.id, idOf(req))).returning({ id: leads.id });
    if (!row) throw new HttpError(404, "Không tìm thấy khách hàng tiềm năng.");
    res.sendStatus(204);
  });
  router.delete("/leads/:id", async (req, res) => {
    await userId(req, res);
    const [row] = await db.delete(leads).where(eq(leads.id, idOf(req))).returning({ id: leads.id });
    if (!row) throw new HttpError(404, "Không tìm thấy khách hàng tiềm năng.");
    res.sendStatus(204);
  });
  router.put("/gross-margin", async (req, res) => {
    const by = await userId(req, res);
    await saveSetting("gross_margin", null, parse(z.object({ value: z.number().positive().max(100).nullable() }), req.body).value, by);
    res.sendStatus(204);
  });
  router.get("/support-tickets", async (req, res) => {
    const { status } = parse(z.object({ status: z.enum(["open", "closed"]).default("open") }), { status: req.query["status"] });
    res.json({ items: await db.select({ ...ticketFields, company_id: tickets.companyId, company_name: companiesTable.name }).from(tickets).innerJoin(companiesTable, eq(companiesTable.id, tickets.companyId))
      .where(eq(tickets.status, status)).orderBy(status === "open" ? tickets.dueAt : desc(tickets.closedAt)).limit(200) });
  });
  router.post("/support-tickets/:id/close", async (req, res) => {
    const by = await userId(req, res), { reply } = parse(z.object({ reply: text(3000).pipe(z.string().min(5, "Hãy ghi câu trả lời cho doanh nghiệp.")) }), req.body);
    await db.transaction(async (tx) => {
      const [row] = await tx.update(tickets).set({ status: "closed", reply, closedAt: new Date(), closedBy: by }).where(and(eq(tickets.id, idOf(req)), eq(tickets.status, "open"))).returning({ createdBy: tickets.createdBy, subject: tickets.subject });
      if (!row) throw new HttpError(409, "Yêu cầu đã được đóng hoặc không còn.");
      if (row.createdBy) await tx.insert(notificationsTable).values({ userId: row.createdBy, type: "support_reply", title: `Yêu cầu hỗ trợ "${row.subject}" đã có trả lời`, link: "/employer/support" });
    });
    res.sendStatus(204);
  });
}
/** The application a candidate may answer about. */
export async function ownApplication(publicId: string, profileId: number) {
  const a = jobApplicationsTable;
  const [app] = await db.select({ id: a.id, stage: a.stage }).from(a).innerJoin(jobPostingsTable, eq(jobPostingsTable.id, a.jobPostingId)).where(and(eq(a.publicId, publicId), eq(a.profileId, profileId)));
  if (!app) throw new HttpError(404, "Không tìm thấy đơn ứng tuyển.");
  return app;
}
