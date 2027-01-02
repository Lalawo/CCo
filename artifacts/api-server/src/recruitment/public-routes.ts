import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, jobPostingsTable, skillsTable, provincesTable, jobIndustriesTable, jobFunctionsTable, companiesTable, schoolsTable,
  companyReviewsTable, salaryReportsTable, savedJobsTable, jobApplicationsTable, candidateProfilesTable,
  JOB_LEVELS, WORK_MODES, EMPLOYMENT_TYPES, APPLICATION_STAGES, JOB_KINDS,
} from "@workspace/db";
import { HttpError, idParam, parse } from "./http";
import { attachSkills, jobSearchQuery, postingListColumns, postingListQuery, publicPostingCondition, searchJobPostings, toPrefixTsQuery, viewablePostingCondition } from "./job-search";
import { companyFacetQuery, companyFacets, companySearchQuery, searchCompanies } from "./company-search";
import type { createAuth } from "./identity";
import { visitOf } from "./analytics-events";
import { recordJobSearch } from "./analytics-recording";

const p = jobPostingsTable;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Fewer reports than this could identify a person, so the aggregate is withheld. */
const MIN_SALARY_SAMPLE = 3;

export function publicRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();

  router.get("/meta", async (_req, res) => {
    const [provinces, industries] = await Promise.all([
      db.select().from(provincesTable).orderBy(asc(provincesTable.name)),
      db.select({ id: jobIndustriesTable.id, label: jobIndustriesTable.label, slug: jobIndustriesTable.slug })
        .from(jobIndustriesTable).where(eq(jobIndustriesTable.active, true)).orderBy(asc(jobIndustriesTable.sortOrder), asc(jobIndustriesTable.label)),
    ]);
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({ provinces, industries, levels: JOB_LEVELS, workModes: WORK_MODES, employmentTypes: EMPLOYMENT_TYPES, kinds: JOB_KINDS, stages: APPLICATION_STAGES });
  });

  // Ngành nghề tree with live counts of public postings. Counting groups every public posting, so the
  // answer is kept for a few minutes per kind instead of being recomputed on every page view.
  const functionCache = new Map<string, { at: number; body: unknown }>();
  router.get("/job-functions", async (req, res) => {
    const { kind } = parse(z.object({ kind: z.enum(JOB_KINDS).optional() }), req.query);
    const key = kind ?? "all";
    const cached = functionCache.get(key);
    if (cached && Date.now() - cached.at < 300_000) { res.setHeader("Cache-Control", "public, max-age=300"); res.json(cached.body); return; }
    const f = jobFunctionsTable;
    const [rows, counts] = await Promise.all([
      db.select({ id: f.id, parentId: f.parentId, label: f.label, slug: f.slug }).from(f).where(eq(f.active, true)).orderBy(asc(f.sortOrder), asc(f.label)),
      db.select({ id: jobPostingsTable.jobFunctionId, n: sql<number>`count(*)::int` }).from(jobPostingsTable)
        .where(and(publicPostingCondition, kind ? eq(jobPostingsTable.kind, kind) : undefined, sql`${jobPostingsTable.jobFunctionId} is not null`))
        .groupBy(jobPostingsTable.jobFunctionId),
    ]);
    const countOf = new Map(counts.map((c) => [c.id!, Number(c.n)]));
    const groups = rows.filter((r) => r.parentId == null).map((g) => {
      const children = rows.filter((r) => r.parentId === g.id).map((c) => ({ id: c.id, label: c.label, slug: c.slug, count: countOf.get(c.id) ?? 0 }));
      return { id: g.id, label: g.label, slug: g.slug, count: (countOf.get(g.id) ?? 0) + children.reduce((sum, c) => sum + c.count, 0), children };
    });
    const body = { groups };
    functionCache.set(key, { at: Date.now(), body });
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(body);
  });

  router.get("/skills", async (req, res) => {
    const { q } = parse(z.object({ q: z.string().trim().max(50).optional() }), req.query);
    const rows = await db.select({ id: skillsTable.id, name: skillsTable.name }).from(skillsTable)
      .where(q ? sql`cc_unaccent(lower(${skillsTable.name})) like '%' || cc_unaccent(lower(${q.replace(/[%_\\]/g, "\\$&")})) || '%'` : undefined)
      .orderBy(asc(skillsTable.name)).limit(20);
    res.json(rows);
  });

  router.get("/job-postings", async (req, res) => {
    const query = parse(jobSearchQuery, req.query), result = await searchJobPostings(query);
    if (result.tooDeep) throw new HttpError(400, "Vui lòng thu hẹp bộ lọc để xem thêm kết quả.");
    res.json(result);
    // Other pages list postings here too. Only the search page says that a person is searching.
    if (req.header("x-cc-search") === "1") void auth.currentUser(req, res).then((user) => recordJobSearch(visitOf(req), user, query, result.total)).catch(() => {});
  });

  /** Autocomplete for the search box: titles + companies, accent-insensitive. */
  router.get("/job-postings/suggest", async (req, res) => {
    const { q } = parse(z.object({ q: z.string().trim().min(2).max(50) }), req.query);
    const tsText = toPrefixTsQuery(q, "A");
    const like = sql`'%' || cc_unaccent(lower(${q.replace(/[%_\\]/g, "\\$&")})) || '%'`;
    // Suggestions come from the 5,000 freshest postings: constant cost however common the word is.
    const recent = db.select({ title: p.title, searchVector: p.searchVector }).from(p).where(publicPostingCondition)
      .orderBy(sql`${p.publishedAt} desc nulls last`, sql`${p.id} desc nulls last`).limit(5000).as("recent");
    const sample = db.select({ title: recent.title }).from(recent)
      .where(tsText ? sql`${recent.searchVector} @@ to_tsquery('simple', ${tsText})` : sql`false`).as("sample");
    const [titles, companies] = await Promise.all([
      db.select({ title: sample.title }).from(sample).groupBy(sample.title).orderBy(sql`count(*) desc`).limit(6),
      db.select({ id: companiesTable.id, name: companiesTable.name, logo: companiesTable.logo }).from(companiesTable)
        .where(and(eq(companiesTable.status, "active"), sql`cc_unaccent(lower(${companiesTable.name})) like ${like}`)).limit(4),
    ]);
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({ titles: titles.map((t) => t.title), companies });
  });

  /** Old numeric URLs (/viec-lam/123, /thuc-tap/45) resolve to the new slug. */
  router.get("/job-postings/legacy/:kind/:id", async (req, res) => {
    const { kind, id } = parse(z.object({ kind: z.enum(JOB_KINDS), id: z.coerce.number().int().positive() }), req.params);
    const [row] = await db.select({ slug: p.slug, publicId: p.publicId }).from(p)
      .where(kind === "job" ? eq(p.legacyJobId, id) : eq(p.legacyInternshipId, id));
    if (!row) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    res.json(row);
  });

  router.get("/job-postings/:ref", async (req, res) => {
    const ref = String(req.params.ref);
    if (ref.length > 200) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    const [row] = await db.select({
      ...postingListColumns,
      id: p.id,
      address: p.address,
      headcount: p.headcount,
      description: p.description,
      requirements: p.requirements,
      benefits: p.benefits,
      jobFunctionName: sql<string | null>`(select label from ${jobFunctionsTable} where ${jobFunctionsTable.id} = ${p.jobFunctionId})`,
      // Internship details (0009). Mentor contact stays private; only name and title are public.
      internshipStartDate: p.internshipStartDate, internshipEndDate: p.internshipEndDate, startFlexible: p.startFlexible, minWeeks: p.minWeeks,
      workSchedule: p.workSchedule, daysPerWeek: p.daysPerWeek, acceptedMajors: p.acceptedMajors, acceptedStudyYears: p.acceptedStudyYears,
      acceptedInternshipTypes: p.acceptedInternshipTypes, signsSchoolForms: p.signsSchoolForms, usesSchoolEvaluation: p.usesSchoolEvaluation,
      supportsThesis: p.supportsThesis, requiresNda: p.requiresNda, perks: p.perks, conversionPossible: p.conversionPossible, selectionSteps: p.selectionSteps,
      mentorName: sql<string | null>`${p.mentor}->>'name'`, mentorTitle: sql<string | null>`${p.mentor}->>'title'`,
      status: p.status,
      viewCount: p.viewCount,
      source: p.source,
      sourceUrl: p.sourceUrl,
      companyDescription: companiesTable.description,
      companySize: companiesTable.size,
      companyWebsite: companiesTable.website,
      companyVerified: sql<boolean>`${companiesTable.status} = 'active' and not ${companiesTable.isSample}`,
    }).from(p)
      .leftJoin(companiesTable, eq(companiesTable.id, p.companyId))
      .leftJoin(schoolsTable, eq(schoolsTable.id, p.schoolId))
      .leftJoin(provincesTable, eq(provincesTable.id, p.provinceId))
      .leftJoin(jobIndustriesTable, eq(jobIndustriesTable.id, p.industryId))
      .where(and(UUID_RE.test(ref) ? eq(p.publicId, ref) : eq(p.slug, ref), viewablePostingCondition));
    if (!row) throw new HttpError(404, "Tin tuyển dụng không tồn tại hoặc đã đóng.");

    const { id, ...posting } = row;
    const user = await auth.currentUser(req, res);
    const [[withSkills], similar, viewerState] = await Promise.all([
      attachSkills([posting]),
      // Same province + industry, newest first: served by job_postings_province (no full sort).
      postingListQuery()
        .where(and(publicPostingCondition, ne(p.id, id), eq(p.kind, posting.kind),
          posting.provinceId ? eq(p.provinceId, posting.provinceId) : undefined,
          posting.industryId ? eq(p.industryId, posting.industryId) : undefined))
        .orderBy(sql`${p.publishedAt} desc nulls last`).limit(6),
      user ? Promise.all([
        db.select({ x: sql`1` }).from(savedJobsTable).where(and(eq(savedJobsTable.userId, user.id), eq(savedJobsTable.jobPostingId, id))),
        db.select({ stage: jobApplicationsTable.stage, publicId: jobApplicationsTable.publicId }).from(jobApplicationsTable)
          .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, jobApplicationsTable.profileId))
          .where(and(eq(candidateProfilesTable.userId, user.id), eq(jobApplicationsTable.jobPostingId, id))),
      ]) : null,
    ]);
    // Views are counted by POST /v2/events, which leaves out bots, reloads and the poster's own visits.
    res.json({
      ...withSkills,
      similar,
      viewer: viewerState ? { saved: viewerState[0].length > 0, application: viewerState[1][0] ?? null } : null,
    });
  });

  // ── Company directory ──
  router.get("/companies", async (req, res) => {
    res.json(await searchCompanies(parse(companySearchQuery, req.query)));
  });
  router.get("/companies/facets", async (req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(await companyFacets(parse(companyFacetQuery, req.query)));
  });

  // ── Company reviews (only moderated ones are public; author is never exposed) ──
  router.get("/companies/:id/reviews", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const approved = and(eq(companyReviewsTable.companyId, id), eq(companyReviewsTable.moderationStatus, "approved"));
    const [items, [summary]] = await Promise.all([
      db.select({
        id: companyReviewsTable.id, employmentStatus: companyReviewsTable.employmentStatus, jobTitle: companyReviewsTable.jobTitle,
        ratingOverall: companyReviewsTable.ratingOverall, ratingSalary: companyReviewsTable.ratingSalary,
        ratingCulture: companyReviewsTable.ratingCulture, ratingManagement: companyReviewsTable.ratingManagement,
        pros: companyReviewsTable.pros, cons: companyReviewsTable.cons, recommend: companyReviewsTable.recommend,
        createdAt: companyReviewsTable.createdAt,
      }).from(companyReviewsTable).where(approved).orderBy(desc(companyReviewsTable.createdAt)).limit(50),
      db.select({
        count: sql<number>`count(*)::int`,
        average: sql<number | null>`round(avg(${companyReviewsTable.ratingOverall})::numeric, 1)::float`,
        recommendPercent: sql<number | null>`round(100.0 * count(*) filter (where ${companyReviewsTable.recommend}) / nullif(count(*) filter (where ${companyReviewsTable.recommend} is not null), 0))::int`,
      }).from(companyReviewsTable).where(approved),
    ]);
    res.json({ summary, items });
  });

  // ── Salary insights: aggregates only, never individual reports ──
  router.get("/salaries", async (req, res) => {
    const query = parse(z.object({
      title: z.string().trim().min(2).max(80),
      provinceId: z.coerce.number().int().positive().optional(),
      level: z.enum(JOB_LEVELS).optional(),
    }), req.query);
    const s = salaryReportsTable;
    const rows = await db.select({
      level: s.level,
      sample: sql<number>`count(*)::int`,
      p25: sql<number>`percentile_cont(0.25) within group (order by ${s.monthlyGross})::float8`,
      median: sql<number>`percentile_cont(0.5) within group (order by ${s.monthlyGross})::float8`,
      p75: sql<number>`percentile_cont(0.75) within group (order by ${s.monthlyGross})::float8`,
    }).from(s).where(and(
      eq(s.moderationStatus, "approved"),
      sql`cc_unaccent(lower(${s.jobTitle})) like '%' || cc_unaccent(lower(${query.title.replace(/[%_\\]/g, "\\$&")})) || '%'`,
      query.provinceId ? eq(s.provinceId, query.provinceId) : undefined,
      query.level ? eq(s.level, query.level) : undefined,
    )).groupBy(s.level).having(sql`count(*) >= ${MIN_SALARY_SAMPLE}`);
    res.json({ minSample: MIN_SALARY_SAMPLE, levels: rows });
  });

  return router;
}
