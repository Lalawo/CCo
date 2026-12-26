/**
 * API thống kê tuyển dụng.
 *   /admin/analytics/...            toàn hệ thống (guarded by the global /admin policy), and any one company under /company/:companyId
 *   /company/analytics/...          the signed-in person's own company
 *   /school/analytics/...           the signed-in person's own school: its special work, and its postings under /recruitment
 * Field names are the KPI codes of specs/10-thong-ke-tuyen-dung.md.
 */
import { and, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { Router, type Request, type Response } from "express";
import { z } from "zod/v4";
import {
  COST_CATEGORIES, EVENT_SOURCES, companiesTable, companyDepartmentsTable, companyMembershipsTable, db, jobPostingsTable, recruitmentCostsTable, schoolMembershipsTable, schoolsTable,
} from "@workspace/db";
import { conversionRates, funnelSteps, lastMonths, bucketsOf, emptyCounts, periodOf, previousPeriod, ratio, vietnamToday } from "./analytics-kpi";
import {
  breakdown, candidateKpis, companyBenchmark, companyKpis, companyTable, countMetrics, currentState, efficiency, eventLog, growth, jobKpis, jobTable, series, sourceTable, totals, trackingInfo, withdrawals, type Scope,
} from "./analytics-queries";
import { accounts, dashboard, operations } from "./analytics-dashboard";
import { HttpError, idParam, parse, plainText } from "./http";
import { requireSchoolAccess } from "./access";
import { ADMISSION_ROLES } from "./admissions-routes";
import {
  admissionReport, admissionTotals, careerReport, careerTotals, eventReport, internshipReport, internshipTotals, schoolBenchmark, schoolTable, studentKpis, termChoices,
} from "./school-analytics-queries";
import { requireCompanyRole, userOf, type createAuth } from "./identity";

const MAX_DAYS = 3 * 366;
const filters = z.object({
  from: z.iso.date().optional(), to: z.iso.date().optional(), job_id: z.uuid().optional(), department_id: z.coerce.number().int().positive().optional(),
  source: z.enum(EVENT_SOURCES).optional(), kind: z.enum(["job", "internship"]).optional(), basis: z.enum(["period", "cohort"]).default("period"),
});
/** Defaults to the current month so far. */
type Owner = { companyId: number } | { schoolId: number };
function scopeOf(query: unknown, owner?: Owner): Scope {
  const f = parse(filters, query);
  const to = f.to ?? vietnamToday();
  const from = f.from ?? `${to.slice(0, 7)}-01`;
  if (from > to) throw new HttpError(400, "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
  const period = periodOf(from, to);
  if (period.end.getTime() - period.start.getTime() > MAX_DAYS * 86_400_000) throw new HttpError(400, "Khoảng thời gian tối đa là 3 năm.");
  return { period, ...owner, jobId: f.job_id, departmentId: f.department_id, source: f.source, kind: f.kind, basis: f.basis };
}
/** Platform reports can also be narrowed to a group of companies and schools. */
const groupFilters = z.object({ owner: z.enum(["company", "school"]).optional(), industry_id: z.coerce.number().int().positive().optional(), province_id: z.coerce.number().int().positive().max(32_767).optional() });
function platformScope(query: unknown): Scope {
  const g = parse(groupFilters, query);
  return { ...scopeOf(query), owner: g.owner, industryId: g.industry_id, provinceId: g.province_id };
}
const span = (s: Scope) => ({ from: s.period.from, to: s.period.to });
const head = async (s: Scope) => ({ ...(s.companyId ? { company_id: s.companyId } : {}), ...(s.schoolId ? { school_id: s.schoolId } : {}), period: span(s), basis: s.basis, tracking: await trackingInfo(s.period) });

/** Whole-scope figures with the period before. Used by both dashboards. */
async function overviewOf(s: Scope) {
  const before = { ...s, period: previousPeriod(s.period) };
  const [info, overview, previous, points, current] = await Promise.all([head(s), totals(s), totals(before), series(s), currentState(s)]);
  return { ...info, previous_period: span(before), overview, previous, conversion: conversionRates(overview), current, series: points };
}
async function funnelOf(s: Scope) {
  const [info, counts, left] = await Promise.all([head(s), totals(s), withdrawals(s)]);
  return { ...info, steps: funnelSteps(counts), withdrawals: left };
}
async function conversionOf(s: Scope) {
  const months = { ...s, period: lastMonths(s.period.to, 6) };
  const before = { ...s, period: previousPeriod(s.period) };
  const [info, counts, previous, byMonth] = await Promise.all([head(s), totals(s), totals(before), countMetrics(months, "month")]);
  return {
    ...info, previous_period: span(before), conversion: conversionRates(counts), previous: conversionRates(previous),
    by_month: bucketsOf(months.period, "month").map((month) => { const c = byMonth.get(month) ?? emptyCounts(); return { month, metrics: c, conversion: conversionRates(c) }; }),
  };
}

type Resolve<T> = (req: Request, res: Response) => Promise<T>;
type CompanyAccess = { companyId: number; canEdit: boolean };
const costBody = z.object({
  job_id: z.uuid().nullable().optional(), category: z.enum(COST_CATEGORIES), amount: z.number().int().min(1).max(100_000_000_000),
  spent_on: z.iso.date(), note: z.string().trim().max(300).transform(plainText).nullable().optional(),
});

/** Reports on the postings of one owner. `resolve` decides which owner, from the session and never from an unchecked parameter. */
function postingReports(resolve: Resolve<Owner>): Router {
  const router = Router({ mergeParams: true });
  const report = (path: string, build: (s: Scope, req: Request) => Promise<unknown>) => router.get(path, async (req, res) => {
    const owner = await resolve(req, res);
    const scope = scopeOf(req.query, owner);
    if (scope.jobId) {
      const own = "companyId" in owner ? eq(jobPostingsTable.companyId, owner.companyId) : eq(jobPostingsTable.schoolId, owner.schoolId);
      const [posting] = await db.select({ id: jobPostingsTable.id }).from(jobPostingsTable).where(and(eq(jobPostingsTable.publicId, scope.jobId), own));
      if (!posting) throw new HttpError(404, "Không tìm thấy tin tuyển dụng của đơn vị.");
    }
    res.setHeader("Cache-Control", "private, no-store");
    res.json(await build(scope, req));
  });

  report("/overview", overviewOf);
  report("/dashboard", async (s) => ({ ...(await head(s)), ...(await dashboard(s)) }));
  report("/jobs", async (s) => ({ ...(await head(s)), items: await jobTable(s) }));
  report("/funnel", funnelOf);
  report("/candidates", async (s) => {
    const [info, counts, sources, current] = await Promise.all([head(s), totals(s), sourceTable(s), currentState(s)]);
    return { ...info, total_applications: counts.total_applications, unique_applicants: counts.unique_applicants, by_source: sources, current_by_status: current.applications_by_status };
  });
  report("/conversion", conversionOf);
  report("/efficiency", async (s) => {
    const [info, counts, left] = await Promise.all([head(s), totals(s), withdrawals(s)]);
    return { ...info, efficiency: await efficiency(s, counts), withdrawals: left };
  });
  report("/events", async (s, req) => {
    const q = parse(z.object({ event_name: z.string().max(40).optional(), page: z.coerce.number().int().min(1).max(1000).default(1) }), req.query);
    return { ...(await head(s)), ...(await eventLog(s, { eventName: q.event_name, page: q.page })) };
  });

  return router;
}

const postingChoices = (own: SQL) => db.select({ job_id: jobPostingsTable.publicId, title: jobPostingsTable.title }).from(jobPostingsTable)
  .where(and(own, sql`${jobPostingsTable.publishedAt} is not null`)).orderBy(desc(jobPostingsTable.publishedAt)).limit(300);

/** Everything a company sees: reports on its postings, choices for the filters, and the costs it records. */
function companyReports(resolve: Resolve<CompanyAccess>): Router {
  const router = Router({ mergeParams: true });
  router.use(postingReports(async (req, res) => ({ companyId: (await resolve(req, res)).companyId })));

  /** Choices for the filter row. */
  router.get("/filters", async (req, res) => {
    const { companyId, canEdit } = await resolve(req, res);
    const [[company], departments, jobs] = await Promise.all([
      db.select({ id: companiesTable.id, name: companiesTable.name }).from(companiesTable).where(eq(companiesTable.id, companyId)),
      db.select({ id: companyDepartmentsTable.id, name: companyDepartmentsTable.name }).from(companyDepartmentsTable).where(eq(companyDepartmentsTable.companyId, companyId)).orderBy(companyDepartmentsTable.name),
      postingChoices(eq(jobPostingsTable.companyId, companyId)),
    ]);
    if (!company) throw new HttpError(404, "Không tìm thấy doanh nghiệp.");
    res.json({ company, departments, jobs, sources: EVENT_SOURCES, can_edit: canEdit });
  });

  // ── Chi phí tuyển dụng do doanh nghiệp tự nhập ──
  const cost = recruitmentCostsTable;
  router.get("/costs", async (req, res) => {
    const { companyId } = await resolve(req, res);
    const { period } = scopeOf(req.query, { companyId });
    res.json({ items: await db.select({
      id: cost.id, category: cost.category, amount: cost.amount, spent_on: cost.spentOn, note: cost.note, job_id: jobPostingsTable.publicId, job_title: jobPostingsTable.title,
    }).from(cost).leftJoin(jobPostingsTable, eq(jobPostingsTable.id, cost.jobPostingId))
      .where(and(eq(cost.companyId, companyId), sql`${cost.spentOn} between ${period.from} and ${period.to}`)).orderBy(desc(cost.spentOn), desc(cost.id)).limit(500) });
  });
  router.post("/costs", async (req, res) => {
    const { companyId, canEdit } = await resolve(req, res);
    if (!canEdit) throw new HttpError(403, "Bạn không có quyền nhập chi phí tuyển dụng.");
    const body = parse(costBody, req.body);
    if (body.spent_on > vietnamToday()) throw new HttpError(400, "Ngày chi không được ở tương lai.");
    let jobPostingId: number | null = null;
    if (body.job_id) {
      const [own] = await db.select({ id: jobPostingsTable.id }).from(jobPostingsTable).where(and(eq(jobPostingsTable.publicId, body.job_id), eq(jobPostingsTable.companyId, companyId)));
      if (!own) throw new HttpError(404, "Không tìm thấy tin tuyển dụng của doanh nghiệp.");
      jobPostingId = own.id;
    }
    const [row] = await db.insert(cost).values({ companyId, jobPostingId, category: body.category, amount: body.amount, spentOn: body.spent_on, note: body.note || null, createdBy: userOf(res)?.id ?? null }).returning({ id: cost.id });
    res.status(201).json(row);
  });
  router.delete("/costs/:id", async (req, res) => {
    const { companyId, canEdit } = await resolve(req, res);
    if (!canEdit) throw new HttpError(403, "Bạn không có quyền xóa chi phí tuyển dụng.");
    const { id } = parse(idParam, { id: req.params["id"] });
    const [row] = await db.delete(cost).where(and(eq(cost.id, id), eq(cost.companyId, companyId))).returning({ id: cost.id });
    if (!row) throw new HttpError(404, "Không tìm thấy khoản chi.");
    res.sendStatus(204);
  });
  return router;
}

export function companyAnalyticsRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  router.use(companyReports(async (req, res) => {
    const user = userOf(res);
    // Someone who works for several companies may say which one; the choice only counts if they are a member of it.
    const { company_id: wanted } = parse(z.object({ company_id: z.coerce.number().int().positive().optional() }), { company_id: req.query["company_id"] });
    let companyId = wanted;
    if (!companyId) {
      const [first] = await db.select({ id: companyMembershipsTable.companyId }).from(companyMembershipsTable)
        .where(and(eq(companyMembershipsTable.userId, user.id), eq(companyMembershipsTable.status, "active"))).orderBy(companyMembershipsTable.id).limit(1);
      if (!first) throw new HttpError(403, "Tài khoản chưa thuộc doanh nghiệp nào.");
      companyId = first.id;
    }
    const membership = await requireCompanyRole(user, companyId);
    return { companyId, canEdit: ["OWNER", "ADMIN", "RECRUITER"].includes(membership.role) };
  }));
  return router;
}

// ── Trường ──────────────────────────────────────────────────────────────────
type SchoolArea = "all" | "admissions";
function schoolReports(resolve: (req: Request, res: Response, area: SchoolArea) => Promise<{ schoolId: number }>): Router {
  const router = Router({ mergeParams: true });
  const report = (path: string, area: SchoolArea, build: (s: Scope & { schoolId: number }, req: Request) => Promise<object>) => router.get(path, async (req, res) => {
    const { schoolId } = await resolve(req, res, area);
    const s = { ...scopeOf(req.query, { schoolId }), schoolId };
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ school_id: schoolId, period: span(s), basis: s.basis, ...(await build(s, req)) });
  });
  const headline = async (s: Scope & { schoolId: number }) => {
    const [internships, careers, admissions, events, postings] = await Promise.all([
      internshipTotals(s), careerTotals({ ...s, basis: "period" }), admissionTotals(s.schoolId, s.period), eventReport(s.schoolId, s.period), totals({ ...s, basis: "period" }),
    ]);
    return { internships, careers, admissions, events: events.totals, postings };
  };

  report("/overview", "all", async (s) => {
    const before = previousPeriod(s.period);
    const [students, current, previous] = await Promise.all([studentKpis(s.schoolId, s.period), headline(s), headline({ ...s, period: before })]);
    return { previous_period: { from: before.from, to: before.to }, students, ...current, previous };
  });
  report("/internships", "all", async (s, req) => {
    const { term_id: termId } = parse(z.object({ term_id: z.uuid().optional() }), { term_id: req.query["term_id"] });
    return internshipReport({ schoolId: s.schoolId, period: s.period, termId });
  });
  report("/careers", "all", careerReport);
  report("/admissions", "admissions", (s) => admissionReport(s.schoolId, s.period));
  report("/activities", "all", (s) => eventReport(s.schoolId, s.period));
  router.get("/filters", async (req, res) => {
    const { schoolId } = await resolve(req, res, "all");
    const [[school], terms, jobs] = await Promise.all([
      db.select({ id: schoolsTable.id, name: schoolsTable.name }).from(schoolsTable).where(eq(schoolsTable.id, schoolId)), termChoices(schoolId), postingChoices(eq(jobPostingsTable.schoolId, schoolId)),
    ]);
    if (!school) throw new HttpError(404, "Không tìm thấy trường.");
    res.json({ company: school, departments: [], jobs, terms, can_edit: false });
  });
  router.use("/recruitment", postingReports(async (req, res) => ({ schoolId: (await resolve(req, res, "all")).schoolId })));
  return router;
}

export function schoolAnalyticsRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  router.use(schoolReports(async (req, res, area) => {
    const user = userOf(res);
    const roles = area === "admissions" ? ADMISSION_ROLES : [];
    const { school_id: wanted } = parse(z.object({ school_id: z.coerce.number().int().positive().optional() }), { school_id: req.query["school_id"] });
    let schoolId = wanted;
    if (!schoolId) {
      const [first] = user.authProviderId ? await db.select({ id: schoolMembershipsTable.schoolId }).from(schoolMembershipsTable)
        .where(and(eq(schoolMembershipsTable.userId, user.authProviderId), inArray(schoolMembershipsTable.role, ["SCHOOL_ADMIN", ...roles]))).orderBy(schoolMembershipsTable.createdAt).limit(1) : [];
      if (!first?.id) throw new HttpError(403, "Tài khoản chưa có quyền xem thống kê của trường nào.");
      schoolId = first.id;
    }
    await requireSchoolAccess(user, schoolId, roles);
    return { schoolId };
  }));
  return router;
}

export function adminAnalyticsRoutes(): Router {
  const router = Router();
  router.use((_req, res, next) => { res.setHeader("Cache-Control", "private, no-store"); next(); });
  router.use("/company/:companyId", companyReports(async (req) => ({ companyId: parse(z.object({ companyId: z.coerce.number().int().positive() }), req.params).companyId, canEdit: false })));

  router.use("/school/:schoolId", schoolReports(async (req) => ({ schoolId: parse(z.object({ schoolId: z.coerce.number().int().positive() }), req.params).schoolId })));
  router.get("/schools", async (req, res) => {
    const s = platformScope(req.query);
    const { q } = parse(z.object({ q: z.string().trim().max(100).optional() }), req.query);
    res.json({ period: span(s), items: await schoolTable(s.period, q || undefined, s.provinceId) });
  });
  const companyId = (req: Request) => parse(z.object({ companyId: z.coerce.number().int().positive() }), req.params).companyId;
  // How one partner compares with the others. Only for platform admins: the partner sees it when an admin shares the report.
  router.get("/benchmark/company/:companyId", async (req, res) => {
    const s = scopeOf(req.query);
    res.json({ period: span(s), ...(await companyBenchmark({ ...s, companyId: companyId(req) })) });
  });
  router.get("/benchmark/school/:schoolId", async (req, res) => {
    const s = scopeOf(req.query);
    res.json({ period: span(s), ...(await schoolBenchmark(parse(z.object({ schoolId: z.coerce.number().int().positive() }), req.params).schoolId, s.period)) });
  });

  /** Choices for the filter row. */
  router.get("/filters", async (_req, res) => {
    const [industries, provinces] = await Promise.all([
      db.execute(sql`select id, label as name from job_industries where active order by sort_order, label`), db.execute(sql`select id, name from provinces order by name`),
    ]);
    res.json({ industries: industries.rows, provinces: provinces.rows });
  });
  /** Quick search for one company or school to open its report. */
  router.get("/partners", async (req, res) => {
    const { q } = parse(z.object({ q: z.string().trim().min(2).max(100) }), req.query);
    const like = sql`'%' || cc_unaccent(lower(${q.replace(/[%_\\]/g, "\\$&")})) || '%'`;
    const [companies, schools] = await Promise.all([
      db.execute(sql`select 'company' as type, c.id, c.name, c.province from companies c where not c.is_sample and cc_unaccent(lower(c.name)) like ${like}
        order by exists (select 1 from company_memberships m where m.company_id = c.id and m.status = 'active') desc, length(c.name), c.id limit 8`),
      db.execute(sql`select 'school' as type, s.id, s.name, s.province from schools s where cc_unaccent(lower(s.name)) like ${like}
        order by exists (select 1 from school_memberships m where m.school_id = s.id) desc, length(s.name), s.id limit 8`),
    ]);
    res.json({ items: [...companies.rows, ...schools.rows] });
  });
  router.get("/breakdown", async (req, res) => {
    const s = platformScope(req.query);
    const { by } = parse(z.object({ by: z.enum(["industry", "province", "kind"]) }), req.query);
    res.json({ ...(await head(s)), by, items: await breakdown(s, by) });
  });

  // ── Bảng điều khiển theo vai trò ──
  router.get("/dashboard", async (req, res) => {
    const s = platformScope(req.query);
    res.json({ ...(await head(s)), ...(await dashboard(s)) });
  });
  router.get("/accounts", async (req, res) => {
    const s = platformScope(req.query);
    res.json({ period: span(s), ...(await accounts({ ...s, owner: "company" })) });
  });
  router.get("/operations", async (req, res) => {
    const s = platformScope(req.query);
    res.json({ period: span(s), ...(await operations(s)) });
  });

  router.get("/overview", async (req, res) => {
    const s = platformScope(req.query);
    const [base, companies, candidates, growing] = await Promise.all([overviewOf(s), companyKpis(s.period, s), candidateKpis(s.period), growth(s)]);
    res.json({ ...base, growth: growing, companies, candidates, jobs: await jobKpis(s.period, companies.total_companies, s) });
  });
  router.get("/companies", async (req, res) => {
    const s = platformScope(req.query);
    const { q } = parse(z.object({ q: z.string().trim().max(100).optional() }), req.query);
    const [info, kpis, previous, items] = await Promise.all([head(s), companyKpis(s.period, s), companyKpis(previousPeriod(s.period), s), companyTable(s, q || undefined)]);
    res.json({ ...info, companies: kpis, previous: { new_companies: previous.new_companies, active_companies: previous.active_companies }, items });
  });
  router.get("/jobs", async (req, res) => {
    const s = platformScope(req.query);
    const companies = await companyKpis(s.period, s);
    const [info, kpis, items] = await Promise.all([head(s), jobKpis(s.period, companies.total_companies, s), jobTable(s, 200)]);
    res.json({ ...info, jobs: kpis, items });
  });
  router.get("/recruitment", async (req, res) => {
    const s = platformScope(req.query);
    const [funnel, conversion, counts, sources] = await Promise.all([funnelOf(s), conversionOf(s), totals(s), sourceTable(s)]);
    res.json({ ...conversion, metrics: counts, steps: funnel.steps, withdrawals: funnel.withdrawals, by_source: sources, efficiency: await efficiency(s, counts) });
  });
  /** There is no order or payment data in the system. Everything is null, with the reason, until there is. */
  router.get("/revenue", async (req, res) => {
    const s = platformScope(req.query);
    res.json({
      period: span(s), available: false, reason: "Hệ thống chưa có dữ liệu gói dịch vụ, đơn hàng và thanh toán.",
      revenue: {
        total_revenue: null, job_posting_revenue: null, vip_revenue: null, subscription_revenue: null, advertising_revenue: null,
        total_orders: null, paid_orders: null, pending_payments: null, refunded_amount: null, average_revenue_per_company: ratio(null, 0),
      },
    });
  });
  return router;
}
