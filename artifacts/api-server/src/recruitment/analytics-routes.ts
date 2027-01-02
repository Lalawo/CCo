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
  COST_CATEGORIES, EVENT_SOURCES, JOB_LEVELS, companiesTable, companyDepartmentsTable, companyMembershipDepartmentsTable, companyMembershipsTable, db, jobPostingsTable, recruitmentCostsTable, schoolMembershipsTable, schoolsTable,
} from "@workspace/db";
import { conversionRates, funnelSteps, lastMonths, bucketsOf, emptyCounts, periodOf, previousPeriod, vietnamToday } from "./analytics-kpi";
import {
  DIMENSIONS, breakdown, candidateKpis, companyBenchmark, companyKpis, companyTable, countMetrics, currentState, efficiency, eventLog, growth, jobKpis, jobTable, series, sourceTable, totals, trackingInfo, withdrawals, type Dimension, type Scope,
} from "./analytics-queries";
import { accounts, dashboard, operations, unclaimed } from "./analytics-dashboard";
import { companyActivity, crossReport, dimensionReport, dimensionTrend, performance } from "./analytics-dimensions";
import { MARKET_BY, acquisition, brandConversion, brandingPeers, marketBalance, marketSkills, recruiters, strategicIndexes, talent } from "./analytics-market";
import { analyticsModel } from "./analytics-model";
import { pathways } from "./analytics-pathways";
import { adminCustomerRoutes, companyCustomerRoutes, paidCompanies, revenueReport, satisfaction, supportFigures } from "./analytics-customers";
import { outcomeReport } from "./analytics-outcomes";
import { marketingCostRoutes, savedReportRoutes, type ReportOwner } from "./analytics-saved";
import { apiHealth, branding, brandingTable, connections, customers, jobAges, jobGrades, pageViews, serviceLevels, uptime, userActivity, userRetention } from "./analytics-growth";
import { listTargets, saveTarget, type TargetOwner } from "./analytics-targets";
import { definitionsFor, type KpiLevel } from "./kpi-definitions";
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
/** What the postings are about. Anyone may narrow their own postings with these. */
const dimensionFilters = z.object({
  job_industry_id: z.coerce.number().int().positive().optional(), function_id: z.coerce.number().int().positive().optional(), level: z.enum(JOB_LEVELS).optional(),
  job_province_id: z.coerce.number().int().positive().max(32_767).optional(), region: z.string().regex(/^[a-z-]{1,40}$/).optional(),
});
const only = (query: unknown, shape: z.ZodObject) => Object.fromEntries(Object.entries(query as Record<string, unknown>).filter(([key]) => key in shape.shape));
/** Defaults to the current month so far. */
type Owner = { companyId: number; departmentIds?: number[] } | { schoolId: number };
function scopeOf(query: unknown, owner?: Owner): Scope {
  const f = parse(filters, query), d = parse(dimensionFilters, only(query, dimensionFilters));
  const to = f.to ?? vietnamToday();
  const from = f.from ?? `${to.slice(0, 7)}-01`;
  if (from > to) throw new HttpError(400, "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
  const period = periodOf(from, to);
  if (period.end.getTime() - period.start.getTime() > MAX_DAYS * 86_400_000) throw new HttpError(400, "Khoảng thời gian tối đa là 3 năm.");
  return {
    period, ...owner, jobId: f.job_id, departmentId: f.department_id, source: f.source, kind: f.kind, basis: f.basis,
    jobIndustryId: d.job_industry_id, functionId: d.function_id, level: d.level, jobProvinceId: d.job_province_id, region: d.region,
  };
}
/** Platform reports can also be narrowed to a group of companies and schools. */
const groupFilters = z.object({ /** "1" leaves out postings nobody on C-Co looks after. */ managed: z.literal("1").optional(), company: z.coerce.number().int().positive().optional(), owner: z.enum(["company", "school"]).optional(), industry_id: z.coerce.number().int().positive().optional(), province_id: z.coerce.number().int().positive().max(32_767).optional() });
function platformScope(query: unknown): Scope {
  const g = parse(groupFilters, query);
  return { ...scopeOf(query), companyId: g.company, managedOnly: !!g.managed, owner: g.owner, industryId: g.industry_id, provinceId: g.province_id };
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
/** `departmentIds`: set when the reader is limited to some departments. */
type CompanyAccess = { companyId: number; canEdit: boolean; /** Owners and admins of the company set its targets. */ canSetTargets: boolean; departmentIds?: number[]; /** The member who is reading; not set for a platform admin. */ userId?: number };
const pairOf = (dimensions: readonly Dimension[]) => { const one = z.enum(dimensions as [Dimension, ...Dimension[]]); return z.object({ row: one, column: one }).refine((x) => x.row !== x.column, "Hãy chọn hai chiều khác nhau."); };
/** One dimension, its last twelve months for the largest groups, or two dimensions at once. */
function dimensionRoutes(report: (path: string, build: (s: Scope, req: Request) => Promise<unknown>) => void, dimensions: readonly Dimension[]) {
  report("/cross", async (s, req) => {
    const { row, column } = parse(pairOf(dimensions), { row: req.query["row"], column: req.query["column"] });
    return { ...(await head(s)), ...(await crossReport(s, row, column)) };
  });
  // `trend=0`: a screen that only draws the groups leaves out the twelve months behind them.
  report("/dimensions/:by", async (s, req) => {
    const { by } = parse(z.object({ by: z.enum(dimensions as [Dimension, ...Dimension[]]) }), { by: req.params["by"] });
    const before = previousPeriod(s.period);
    const [info, found] = await Promise.all([head(s), dimensionReport(s, by)]);
    const top = [...found.items].filter((i) => i.key).sort((a, b) => b.new_openings - a.new_openings || b.new_jobs - a.new_jobs || b.openings - a.openings).slice(0, 5).map((i) => i.key!);
    return { ...info, previous_period: { from: before.from, to: before.to }, ...found, ...(req.query["trend"] === "0" ? {} : { trend: { keys: top, months: await dimensionTrend(s, by, top) } }) };
  });
}
const costBody = z.object({
  job_id: z.uuid().nullable().optional(), category: z.enum(COST_CATEGORIES), amount: z.number().int().min(1).max(100_000_000_000),
  spent_on: z.iso.date(), note: z.string().trim().max(300).transform(plainText).nullable().optional(),
});

/** Answering in time, and which postings are old or do worse than comparable ones. */
const serviceOf = async (s: Scope) => {
  const [levels, ages, grades] = await Promise.all([serviceLevels(s), jobAges(s), jobGrades(s)]);
  return { ...levels, job_ages: ages, job_grades: grades };
};
const marketBy = z.object({ by: z.enum(MARKET_BY).default("job_industry") });
/** Definitions and targets are the same three calls at every level; only the owner and who may write differ. */
function targetRoutes(router: Router, level: KpiLevel, resolve: (req: Request, res: Response) => Promise<{ owner: TargetOwner; canSet: boolean; userId: number | null }>) {
  router.get("/definitions", async (req, res) => { await resolve(req, res); res.json({ items: definitionsFor(level) }); });
  router.get("/targets", async (req, res) => {
    const { owner, canSet } = await resolve(req, res);
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ can_set: canSet, items: await listTargets(owner) });
  });
  router.put("/targets", async (req, res) => {
    const { owner, canSet, userId } = await resolve(req, res);
    if (!canSet) throw new HttpError(403, "Bạn không có quyền đặt mục tiêu.");
    await saveTarget(owner, req.body, userId);
    res.sendStatus(204);
  });
}

/** Reports on the postings of one owner. `resolve` decides which owner, from the session and never from an unchecked parameter. */
function postingReports(resolve: Resolve<Owner>): Router {
  const router = Router({ mergeParams: true });
  const report = (path: string, build: (s: Scope, req: Request) => Promise<unknown>) => router.get(path, async (req, res) => {
    const owner = await resolve(req, res);
    const scope = scopeOf(req.query, owner);
    if (scope.jobId) {
      const own = "companyId" in owner ? eq(jobPostingsTable.companyId, owner.companyId) : eq(jobPostingsTable.schoolId, owner.schoolId);
      const [posting] = await db.select({ departmentId: jobPostingsTable.departmentId }).from(jobPostingsTable).where(and(eq(jobPostingsTable.publicId, scope.jobId), own));
      if (!posting || (scope.departmentIds && !scope.departmentIds.includes(posting.departmentId ?? 0))) throw new HttpError(404, "Không tìm thấy tin tuyển dụng của đơn vị.");
    }
    res.setHeader("Cache-Control", "private, no-store");
    res.json(await build(scope, req));
  });

  report("/overview", overviewOf);
  report("/dashboard", async (s) => ({ ...(await head(s)), ...(await dashboard(s)) }));
  report("/jobs", async (s) => ({ ...(await head(s)), items: await jobTable(s) }));
  report("/model", (s) => analyticsModel(s, false));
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
  report("/service", async (s) => ({ ...(await head(s)), ...(await serviceOf(s)) }));
  report("/talent", async (s) => ({ ...(await head(s)), ...(await talent(s)) }));
  report("/performance", async (s) => ({ ...(await head(s)), ...(await performance(s)) }));
  // Nothing to compare between companies here: every figure is of this owner's own postings.
  dimensionRoutes(report, DIMENSIONS.filter((d) => d !== "company"));
  report("/events", async (s, req) => {
    const q = parse(z.object({ event_name: z.string().max(40).optional(), page: z.coerce.number().int().min(1).max(1000).default(1) }), req.query);
    return { ...(await head(s)), ...(await eventLog(s, { eventName: q.event_name, page: q.page })) };
  });

  return router;
}

const postingChoices = (own: SQL) => db.select({ job_id: jobPostingsTable.publicId, title: jobPostingsTable.title }).from(jobPostingsTable)
  .where(and(own, sql`${jobPostingsTable.publishedAt} is not null`)).orderBy(desc(jobPostingsTable.publishedAt)).limit(300);

/** The catalogue behind the filters on industry, position and location. Kept in the database, so a changed province needs no release. */
async function dimensionChoices() {
  const [industries, functions, provinces] = await Promise.all([
    db.execute(sql`select id, label as name from job_industries where active order by sort_order, label`),
    db.execute(sql`select f.id, f.label as name, f.parent_id from job_functions f left join job_functions g on g.id = f.parent_id where f.active order by coalesce(g.sort_order, f.sort_order), coalesce(f.parent_id, f.id), f.parent_id nulls first, f.sort_order, f.label`),
    db.execute(sql`select id, name, region from provinces order by name`),
  ]);
  return { industries: industries.rows, functions: functions.rows, provinces: provinces.rows };
}

/** Everything a company sees: reports on its postings, choices for the filters, and the costs it records. */
function companyReports(resolve: Resolve<CompanyAccess>): Router {
  const router = Router({ mergeParams: true });
  router.use(postingReports(async (req, res) => { const { companyId, departmentIds } = await resolve(req, res); return { companyId, departmentIds }; }));
  targetRoutes(router, "company", async (req, res) => {
    const { companyId, canSetTargets, departmentIds } = await resolve(req, res);
    if (departmentIds) throw new HttpError(403, "Mục tiêu là số của cả doanh nghiệp, bạn đang được phân quyền theo phòng ban.");
    return { owner: { companyId }, canSet: canSetTargets, userId: userOf(res)?.id ?? null };
  });
  /** The public page of the company: who reads it, follows it and reviews it. */
  router.get("/branding", async (req, res) => {
    const { companyId } = await resolve(req, res);
    const s = scopeOf(req.query, { companyId });
    const [page, brand, conversion, compared] = await Promise.all([pageViews({ type: "company", id: companyId }, s.period), branding(s), brandConversion({ period: s.period, basis: "period", companyId }), brandingPeers(companyId, s.period)]);
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ company_id: companyId, period: span(s), page, ...brand, apply: conversion, compared });
  });
  savedReportRoutes(router, resolve);
  companyCustomerRoutes(router, resolve);
  /** What candidates of this company answered. Only the average, and only from enough of them. */
  router.get("/satisfaction", async (req, res) => {
    const { companyId } = await resolve(req, res), s = scopeOf(req.query, { companyId });
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ period: span(s), candidate: await satisfaction("candidate", s, "company") });
  });
  /** The whole market, never one competitor: groups with fewer than three employers are left out. */
  router.get("/market/balance", async (req, res) => {
    await resolve(req, res);
    res.setHeader("Cache-Control", "private, no-store");
    res.json(await marketBalance(scopeOf(req.query), parse(marketBy, only(req.query, marketBy)).by, true));
  });
  router.get("/market/skills", async (req, res) => {
    await resolve(req, res);
    res.setHeader("Cache-Control", "private, no-store");
    res.json(await marketSkills(scopeOf(req.query), true));
  });
  /** Owners and admins see everybody; the others see their own line. */
  router.get("/recruiters", async (req, res) => {
    const { companyId, canSetTargets, userId } = await resolve(req, res);
    const s = scopeOf(req.query, { companyId });
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ period: span(s), ...(await recruiters(companyId, s.period, canSetTargets || !userId ? undefined : userId)) });
  });

  /** Choices for the filter row. */
  router.get("/filters", async (req, res) => {
    const { companyId, canEdit, departmentIds } = await resolve(req, res);
    const [[company], departments, jobs] = await Promise.all([
      db.select({ id: companiesTable.id, name: companiesTable.name }).from(companiesTable).where(eq(companiesTable.id, companyId)),
      db.select({ id: companyDepartmentsTable.id, name: companyDepartmentsTable.name }).from(companyDepartmentsTable).where(and(eq(companyDepartmentsTable.companyId, companyId), departmentIds ? inArray(companyDepartmentsTable.id, departmentIds) : undefined)).orderBy(companyDepartmentsTable.name),
      postingChoices(and(eq(jobPostingsTable.companyId, companyId), departmentIds ? inArray(jobPostingsTable.departmentId, departmentIds) : undefined)!),
    ]);
    if (!company) throw new HttpError(404, "Không tìm thấy doanh nghiệp.");
    res.json({ company, departments, jobs, sources: EVENT_SOURCES, can_edit: canEdit, limited: !!departmentIds, ...(await dimensionChoices()) });
  });

  // ── Chi phí tuyển dụng do doanh nghiệp tự nhập ──
  const cost = recruitmentCostsTable;
  router.get("/costs", async (req, res) => {
    const { companyId, departmentIds } = await resolve(req, res);
    if (departmentIds) throw new HttpError(403, "Chi phí tuyển dụng là số của cả doanh nghiệp, bạn đang được phân quyền theo phòng ban.");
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
    // Read from the membership on every request; nothing the browser sends can widen it.
    const limits = membership.role === "HIRING_MANAGER" ? await db.select({ id: companyMembershipDepartmentsTable.departmentId }).from(companyMembershipDepartmentsTable).where(eq(companyMembershipDepartmentsTable.membershipId, membership.membershipId)) : [];
    return { companyId, departmentIds: limits.length ? limits.map((d) => d.id) : undefined, canEdit: ["OWNER", "ADMIN", "RECRUITER"].includes(membership.role), canSetTargets: ["OWNER", "ADMIN"].includes(membership.role), userId: user.id };
  }));
  return router;
}

// ── Trường ──────────────────────────────────────────────────────────────────
const outcomeYear = z.object({ year: z.coerce.number().int().min(1990).max(2100).optional() });
type SchoolArea = "all" | "admissions";
function schoolReports(resolve: (req: Request, res: Response, area: SchoolArea) => Promise<{ schoolId: number; canSetTargets: boolean; userId?: number }>): Router {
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
  // By graduation year, not by the chosen period: a class is surveyed months after it leaves.
  report("/outcomes", "all", (s, req) => outcomeReport(s.schoolId, parse(outcomeYear, only(req.query, outcomeYear)).year));
  report("/admissions", "admissions", (s) => admissionReport(s.schoolId, s.period));
  report("/page-views", "all", (s) => pageViews({ type: "school", id: s.schoolId }, s.period));
  targetRoutes(router, "school", async (req, res) => { const { schoolId, canSetTargets } = await resolve(req, res, "all"); return { owner: { schoolId }, canSet: canSetTargets, userId: userOf(res)?.id ?? null }; });
  savedReportRoutes(router, (req, res) => resolve(req, res, "all"));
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
    return { schoolId, canSetTargets: true, userId: user.id };
  }));
  return router;
}

export function adminAnalyticsRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use((_req, res, next) => { res.setHeader("Cache-Control", "private, no-store"); next(); });
  router.use("/company/:companyId", companyReports(async (req) => ({ companyId: parse(z.object({ companyId: z.coerce.number().int().positive() }), req.params).companyId, canEdit: false, canSetTargets: false })));

  router.use("/school/:schoolId", schoolReports(async (req) => ({ schoolId: parse(z.object({ schoolId: z.coerce.number().int().positive() }), req.params).schoolId, canSetTargets: false })));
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
    res.json(await dimensionChoices());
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

  // ── Theo chiều: ngành, vị trí, địa điểm, doanh nghiệp ──
  dimensionRoutes((path, build) => router.get(path, async (req, res) => { res.json(await build(platformScope(req.query), req)); }), DIMENSIONS);
  router.get("/performance", async (req, res) => {
    const s = platformScope(req.query);
    res.json({ ...(await head(s)), ...(await performance(s)) });
  });
  router.get("/company-activity", async (req, res) => {
    const s = platformScope(req.query);
    res.json({ period: span(s), previous_period: span({ ...s, period: previousPeriod(s.period) }), ...(await companyActivity(s)) });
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
  router.get("/unclaimed", async (req, res) => {
    const s = platformScope(req.query);
    res.json({ period: span(s), ...(await unclaimed({ ...s, owner: "company", basis: "period" })) });
  });
  router.get("/operations", async (req, res) => {
    const s = platformScope(req.query);
    res.json({ period: span(s), ...(await operations(s)) });
  });

  // ── Tăng trưởng, thương hiệu, khách hàng, vận hành (phần F) ──
  targetRoutes(router, "platform", async (req, res) => ({ owner: null, canSet: true, userId: (await auth.currentUser(req, res))?.id ?? null }));
  const about = (path: string, build: (s: Scope) => Promise<object>) => router.get(path, async (req, res) => { const s = platformScope(req.query); res.json({ period: span(s), ...(await build(s)) }); });
  about("/connections", (s) => connections(s.period));
  about("/users/activity", (s) => userActivity(s.period));
  about("/users/retention", (s) => userRetention(s.period));
  about("/service", serviceOf);
  about("/customers", customers);
  about("/health", async (s) => { const [up, api] = await Promise.all([uptime(s.period), apiHealth(s.period)]); return { ...up, ...api }; });
  about("/talent", talent);
  about("/pathways", pathways);
  about("/model", (s) => analyticsModel(s, true));
  about("/indexes", (s) => strategicIndexes(s.period.to));
  about("/acquisition", (s) => acquisition(s.period));
  router.get("/market/balance", async (req, res) => { res.json(await marketBalance(platformScope(req.query), parse(marketBy, only(req.query, marketBy)).by, false)); });
  router.get("/market/skills", async (req, res) => { res.json(await marketSkills(platformScope(req.query), false)); });
  const signedIn = async (req: Request, res: Response) => { const user = await auth.currentUser(req, res); if (!user) throw new HttpError(401, "Vui lòng đăng nhập để tiếp tục."); return user; };
  savedReportRoutes(router, async (req, res): Promise<ReportOwner> => ({ canSetTargets: true, userId: (await signedIn(req, res)).id }));
  marketingCostRoutes(router, async (req, res) => (await signedIn(req, res)).id);
  adminCustomerRoutes(router, async (req, res) => (await signedIn(req, res)).id);
  router.get("/outcomes", async (req, res) => { res.json(await outcomeReport(undefined, parse(outcomeYear, only(req.query, outcomeYear)).year)); });
  about("/care", async (s) => {
    const [candidate, employer, support] = await Promise.all([satisfaction("candidate", s, "platform"), satisfaction("employer", s, "platform"), supportFigures(s.period)]);
    return { candidate, employer, support };
  });
  about("/branding", async (s) => {
    const [page, brand, companies, conversion] = await Promise.all([pageViews({ type: "company", within: s }, s.period), branding(s), brandingTable(s), brandConversion(s)]);
    return { page, ...brand, companies, apply: conversion };
  });

  const companiesOf = async (s: Scope) => { const kpis = await companyKpis(s.period, s); return { ...kpis, ...(await paidCompanies(s.period, s, kpis.registered_companies)) }; };
  router.get("/overview", async (req, res) => {
    const s = platformScope(req.query);
    const [base, companies, candidates, growing] = await Promise.all([overviewOf(s), companiesOf(s), candidateKpis(s.period), growth(s)]);
    res.json({ ...base, growth: growing, companies, candidates, jobs: await jobKpis(s.period, companies.total_companies, s) });
  });
  router.get("/companies", async (req, res) => {
    const s = platformScope(req.query);
    const { q } = parse(z.object({ q: z.string().trim().max(100).optional() }), req.query);
    const [info, kpis, previous, items] = await Promise.all([head(s), companiesOf(s), companyKpis(previousPeriod(s.period), s), companyTable(s, q || undefined)]);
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
  about("/revenue", revenueReport);
  return router;
}
