import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, jobPostingsTable, jobPostingSkillsTable, jobApplicationsTable, candidateProfilesTable,
  provincesTable, jobIndustriesTable, schoolMembershipsTable, schoolsTable, APPLICATION_STAGES, JOB_KINDS,
} from "@workspace/db";
import { HttpError, parse, rateLimit, slugify } from "./http";
import { userOf, type createAuth } from "./identity";
import { requireSchoolAccess } from "./access";
import { normalizePosting, postingBody, resolveSkillIds } from "./employer-routes";

const p = jobPostingsTable;
const a = jobApplicationsTable;
const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });

/**
 * School-owned postings (the school hires, or relays an opening to its students).
 * Reading, editing, publishing and handling applications of one posting go through
 * /v2/employer/job-postings/:publicId and /v2/employer/applications/:publicId, which accept school owners too.
 */
export function schoolRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `s:${userOf(res).id}` });
  router.use((req, res, next) => (req.method === "GET" ? next() : writeLimit(req, res, next)));

  /** Schools the signed-in user administers. */
  router.get("/mine", async (_req, res) => {
    const user = userOf(res);
    if (!user.authProviderId) { res.json([]); return; }
    res.json(await db.selectDistinct({ schoolId: schoolsTable.id, name: schoolsTable.name, logo: schoolsTable.logo, verified: sql<boolean>`${schoolsTable.profileVerificationStatus} = 'verified'` })
      .from(schoolMembershipsTable).innerJoin(schoolsTable, eq(schoolsTable.id, schoolMembershipsTable.schoolId))
      .where(and(eq(schoolMembershipsTable.userId, user.authProviderId), eq(schoolMembershipsTable.role, "SCHOOL_ADMIN"))));
  });

  router.get("/:schoolId/job-postings", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const school = await requireSchoolAccess(userOf(res), schoolId);
    const query = parse(z.object({ status: z.string().optional(), kind: z.enum(JOB_KINDS).optional(), page: z.coerce.number().int().min(1).max(500).default(1) }), req.query);
    const where = and(eq(p.schoolId, schoolId), isNull(p.deletedAt), query.status ? eq(p.status, query.status) : undefined, query.kind ? eq(p.kind, query.kind) : undefined);
    const [items, [total]] = await Promise.all([
      db.select({
        publicId: p.publicId, slug: p.slug, kind: p.kind, internshipTrack: p.internshipTrack, title: p.title, status: p.status, moderationNote: p.moderationNote,
        provinceName: provincesTable.name, industryName: jobIndustriesTable.label, level: p.level, salaryMin: p.salaryMin, salaryMax: p.salaryMax,
        publishedAt: p.publishedAt, expiresAt: p.expiresAt, viewCount: p.viewCount, applyCount: p.applyCount, createdAt: p.createdAt,
        newApplications: sql<number>`(select count(*)::int from job_applications ja where ja.job_posting_id = ${p.id} and ja.stage = 'new')`,
      }).from(p).leftJoin(provincesTable, eq(provincesTable.id, p.provinceId)).leftJoin(jobIndustriesTable, eq(jobIndustriesTable.id, p.industryId))
        .where(where).orderBy(desc(p.createdAt)).limit(20).offset((query.page - 1) * 20),
      db.select({ n: sql<number>`count(*)::int` }).from(p).where(where),
    ]);
    res.json({ school: { id: schoolId, name: school.schoolName, verified: school.verified }, items, total: total?.n ?? 0, page: query.page, pageSize: 20 });
  });

  router.post("/:schoolId/job-postings", async (req, res) => {
    const user = userOf(res);
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(user, schoolId);
    const body = parse(postingBody, req.body);
    const values = normalizePosting(body);
    const [today] = await db.select({ n: sql<number>`count(*)::int` }).from(p).where(and(eq(p.schoolId, schoolId), sql`${p.createdAt} > now() - interval '1 day'`));
    if ((today?.n ?? 0) >= 50) throw new HttpError(429, "Mỗi trường tạo tối đa 50 tin trong 24 giờ.");
    const created = await db.transaction(async (tx) => {
      const [row] = await tx.insert(p).values({
        ...values, schoolId, createdBy: user.id, status: "draft",
        slug: `${slugify(body.title) || "tin-tuyen-dung"}-${crypto.randomUUID().slice(0, 8)}`,
      }).returning();
      const skillIds = await resolveSkillIds(tx, body.skills);
      if (skillIds.length) await tx.insert(jobPostingSkillsTable).values(skillIds.map((skillId) => ({ jobPostingId: row!.id, skillId })));
      return row!;
    });
    res.status(201).json({ publicId: created.publicId, slug: created.slug, status: created.status });
  });

  router.get("/:schoolId/applications", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const query = parse(z.object({ posting: z.uuid().optional(), stage: z.enum(APPLICATION_STAGES).optional(), page: z.coerce.number().int().min(1).max(500).default(1) }), req.query);
    const scope = and(eq(p.schoolId, schoolId), query.posting ? eq(p.publicId, query.posting) : undefined);
    const [items, counts] = await Promise.all([
      db.select({
        publicId: a.publicId, stage: a.stage, rating: a.rating, appliedAt: a.appliedAt, employerViewedAt: a.employerViewedAt,
        postingPublicId: p.publicId, postingTitle: p.title, candidateName: usersTable.fullName, candidateAvatar: usersTable.avatarUrl,
        headline: candidateProfilesTable.headline, yearsExperience: candidateProfilesTable.yearsExperience, provinceName: provincesTable.name,
      }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, a.profileId))
        .innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(provincesTable, eq(provincesTable.id, candidateProfilesTable.provinceId))
        .where(and(scope, query.stage ? eq(a.stage, query.stage) : undefined)).orderBy(desc(a.appliedAt)).limit(50).offset((query.page - 1) * 50),
      db.select({ stage: a.stage, n: sql<number>`count(*)::int` }).from(a).innerJoin(p, eq(p.id, a.jobPostingId)).where(scope).groupBy(a.stage),
    ]);
    res.json({ items, stageCounts: Object.fromEntries(counts.map((c) => [c.stage, c.n])), page: query.page, pageSize: 50 });
  });

  return router;
}
