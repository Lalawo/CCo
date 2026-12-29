import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, candidateProfilesTable, candidateExperiencesTable, candidateEducationsTable, candidateSkillsTable,
  skillsTable, resumesTable, jobPostingsTable, jobPostingSkillsTable, jobApplicationsTable, applicationEventsTable,
  interviewsTable, resumeFilesTable, savedJobsTable, jobAlertsTable, notificationsTable, companyFollowersTable, companiesTable,
  companyMembershipsTable, companyReviewsTable, salaryReportsTable, profileViewsTable, provincesTable, schoolsTable,
  notificationPreferencesTable, CANDIDATE_MATCH_FREQUENCIES, JOB_KINDS, JOB_LEVELS, JOB_MATCH_FREQUENCIES, WORK_MODES,
} from "@workspace/db";
import { setFollowing } from "./analytics-tracking";
import { SOURCE_RE } from "./social";
import { recordEvents, visitOf } from "./analytics-events";
import { ownApplication, satisfactionOf, saveSatisfaction } from "./analytics-customers";
import { recordMatchScore } from "./analytics-recording";
import { HttpError, idParam, parse, plainText, rateLimit, slugify, uuidParam } from "./http";
import { getOrCreateProfile, userOf, type createAuth } from "./identity";
import { attachSkills, postingListQuery, publicPostingCondition } from "./job-search";
import { applicationLink, isPlatformAdmin, notifyPostingOwners } from "./access";
import { dropUnusedResumeFile } from "./application-routes";
import { touchStreak } from "./engagement-routes";
import { activateStudentByEmail } from "./admissions-routes";
import { resolveSkillIds } from "./skills";
import { recommendPostings } from "./match-data";
import { enqueueMatch, preferencesOf } from "./match-push";
import { markInvitationApplied } from "./job-invitation-routes";

/** Completeness from which a saved profile is matched against open postings and may be pushed to employers. */
const MATCH_READY_COMPLETENESS = 60;

const p = jobPostingsTable;
const text = (max: number) => z.string().trim().max(max).transform(plainText);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const salary = z.number().int().min(0).max(2_000_000_000);

const profileBody = z.object({
  fullName: text(120).pipe(z.string().min(2)),
  phone: z.string().trim().regex(/^[0-9+\s().-]{8,20}$/).nullable().optional(),
  headline: text(160).nullable().optional(),
  summary: text(4000).nullable().optional(),
  dateOfBirth: isoDate.nullable().optional(),
  provinceId: z.number().int().positive().nullable().optional(),
  yearsExperience: z.number().min(0).max(60).default(0),
  currentLevel: z.enum(JOB_LEVELS).nullable().optional(),
  expectedSalaryMin: salary.nullable().optional(),
  expectedSalaryMax: salary.nullable().optional(),
  desiredTitles: z.array(text(80)).max(5).default([]),
  desiredProvinceIds: z.array(z.number().int().positive()).max(5).default([]),
  desiredIndustryIds: z.array(z.number().int().positive()).max(5).default([]),
  jobSeekingStatus: z.enum(["actively_looking", "open", "not_looking"]).default("open"),
  visibility: z.enum(["public", "employers_only", "hidden"]).default("employers_only"),
  experiences: z.array(z.object({
    companyName: text(160).pipe(z.string().min(1)), title: text(160).pipe(z.string().min(1)),
    startDate: isoDate, endDate: isoDate.nullable().optional(), description: text(3000).nullable().optional(),
  })).max(20).default([]),
  educations: z.array(z.object({
    schoolId: z.number().int().positive().nullable().optional(), schoolName: text(200).pipe(z.string().min(1)),
    major: text(160).nullable().optional(), degree: text(60).nullable().optional(),
    gpa: z.number().min(0).max(10).nullable().optional(), gpaScale: z.union([z.literal(4), z.literal(10)]).nullable().optional(),
    startYear: z.number().int().min(1950).max(2100).nullable().optional(), endYear: z.number().int().min(1950).max(2100).nullable().optional(),
  })).max(10).default([]),
  /** Existing skill ids and/or new names typed by the user. */
  skills: z.array(z.union([z.number().int().positive(), text(40).pipe(z.string().min(1))])).max(30).default([]),
});

const resumeBody = z.object({
  title: text(120).pipe(z.string().min(1)),
  template: z.enum(["classic", "modern", "compact"]).default("classic"),
  data: z.record(z.string(), z.unknown()).refine((v) => JSON.stringify(v).length <= 100_000, "CV quá lớn"),
});

const alertBody = z.object({
  name: text(80).pipe(z.string().min(1)),
  frequency: z.enum(["instant", "daily", "weekly"]).default("daily"),
  active: z.boolean().default(true),
  criteria: z.object({
    q: text(100).optional(), kind: z.enum(JOB_KINDS).optional(), provinceId: z.number().int().positive().optional(),
    industryId: z.number().int().positive().optional(), level: z.enum(JOB_LEVELS).optional(),
    workMode: z.enum(WORK_MODES).optional(), salaryMin: salary.optional(),
  }),
});

function completenessOf(input: z.infer<typeof profileBody>): number {
  const checks = [
    !!input.phone, !!input.headline, !!input.summary && input.summary.length >= 50, !!input.provinceId,
    !!input.currentLevel, input.experiences.length > 0, input.educations.length > 0, input.skills.length >= 3,
    input.desiredTitles.length > 0, input.expectedSalaryMin != null,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

async function loadFullProfile(userId: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  const [profile] = await db.select().from(candidateProfilesTable).where(eq(candidateProfilesTable.userId, userId));
  if (!profile) return { user, profile: null, experiences: [], educations: [], skills: [] };
  const [experiences, educations, skills] = await Promise.all([
    db.select().from(candidateExperiencesTable).where(eq(candidateExperiencesTable.profileId, profile.id)).orderBy(desc(candidateExperiencesTable.startDate)),
    db.select().from(candidateEducationsTable).where(eq(candidateEducationsTable.profileId, profile.id)).orderBy(desc(candidateEducationsTable.endYear)),
    db.select({ id: skillsTable.id, name: skillsTable.name }).from(candidateSkillsTable)
      .innerJoin(skillsTable, eq(skillsTable.id, candidateSkillsTable.skillId)).where(eq(candidateSkillsTable.profileId, profile.id)),
  ]);
  return { user, profile, experiences, educations, skills };
}

export async function notify(userId: number, n: { type: string; title: string; body?: string; link?: string }) {
  await db.insert(notificationsTable).values({ userId, ...n });
}

export function meRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `w:${userOf(res).id}` });
  const applyLimit = rateLimit({ windowMs: 3_600_000, max: 40, key: (_req, res) => `a:${userOf(res).id}` });
  router.use((req, res, next) => (req.method === "GET" ? next() : writeLimit(req, res, next)));

  // ── Session ──────────────────────────────────────────────────────────────
  router.get("/me", async (_req, res) => {
    const user = userOf(res);
    // ADS-14: signing in with the e-mail the school recorded links the student record once.
    if (await activateStudentByEmail(user) && !user.accountType) user.accountType = "student";
    const [companies, [profile], [unread]] = await Promise.all([
      db.select({ companyId: companiesTable.id, name: companiesTable.name, logo: companiesTable.logo, status: companiesTable.status, role: companyMembershipsTable.role })
        .from(companyMembershipsTable).innerJoin(companiesTable, eq(companiesTable.id, companyMembershipsTable.companyId))
        .where(and(eq(companyMembershipsTable.userId, user.id), eq(companyMembershipsTable.status, "active"))),
      db.select({ id: candidateProfilesTable.id, completeness: candidateProfilesTable.completeness, headline: candidateProfilesTable.headline })
        .from(candidateProfilesTable).where(eq(candidateProfilesTable.userId, user.id)),
      db.select({ n: sql<number>`count(*)::int` }).from(notificationsTable).where(and(eq(notificationsTable.userId, user.id), isNull(notificationsTable.readAt))),
    ]);
    const [streak, platformAdmin] = await Promise.all([touchStreak(user), isPlatformAdmin(user)]);
    res.json({
      user: { publicId: user.publicId, email: user.email, fullName: user.fullName, avatarUrl: user.avatarUrl, phone: user.phone, accountType: user.accountType },
      profile: profile ?? null,
      companies,
      streakDays: streak.streakDays,
      isPlatformAdmin: platformAdmin,
      unreadNotifications: unread?.n ?? 0,
    });
  });

  router.post("/me/onboarding", async (req, res) => {
    const user = userOf(res);
    const { accountType } = parse(z.object({ accountType: z.enum(["student", "candidate", "employer"]) }), req.body);
    const [updated] = await db.update(usersTable).set({ accountType }).where(eq(usersTable.id, user.id)).returning();
    if (accountType !== "employer") await getOrCreateProfile(user);
    res.json({ accountType: updated!.accountType });
  });

  // ── Profile ──────────────────────────────────────────────────────────────
  router.get("/me/profile", async (_req, res) => {
    res.json(await loadFullProfile(userOf(res).id));
  });

  router.put("/me/profile", async (req, res) => {
    const user = userOf(res);
    const body = parse(profileBody, req.body);
    if (body.expectedSalaryMin != null && body.expectedSalaryMax != null && body.expectedSalaryMax < body.expectedSalaryMin) {
      throw new HttpError(400, "Mức lương tối đa phải lớn hơn hoặc bằng mức tối thiểu.");
    }
    for (const e of body.experiences) {
      if (e.endDate && e.endDate < e.startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
    }
    const profile = await getOrCreateProfile(user);
    await db.transaction(async (tx) => {
      await tx.update(usersTable).set({ fullName: body.fullName, phone: body.phone ?? null }).where(eq(usersTable.id, user.id));
      await tx.update(candidateProfilesTable).set({
        headline: body.headline ?? null, summary: body.summary ?? null, dateOfBirth: body.dateOfBirth ?? null,
        provinceId: body.provinceId ?? null, yearsExperience: body.yearsExperience, currentLevel: body.currentLevel ?? null,
        expectedSalaryMin: body.expectedSalaryMin ?? null, expectedSalaryMax: body.expectedSalaryMax ?? null,
        desiredTitles: body.desiredTitles, desiredProvinceIds: body.desiredProvinceIds, desiredIndustryIds: body.desiredIndustryIds,
        jobSeekingStatus: body.jobSeekingStatus, visibility: body.visibility, completeness: completenessOf(body),
      }).where(eq(candidateProfilesTable.id, profile.id));

      await tx.delete(candidateExperiencesTable).where(eq(candidateExperiencesTable.profileId, profile.id));
      if (body.experiences.length) {
        await tx.insert(candidateExperiencesTable).values(body.experiences.map((e) => ({ ...e, endDate: e.endDate ?? null, profileId: profile.id })));
      }
      // School-verified rows are owned by the school: keep them, replace only self-declared ones.
      // A row the school already declined keeps its decision while the candidate leaves it unchanged,
      // so it does not re-enter the school's queue on every profile save.
      const declined = await tx.select().from(candidateEducationsTable)
        .where(and(eq(candidateEducationsTable.profileId, profile.id), eq(candidateEducationsTable.verificationStatus, "rejected")));
      const sameRow = (x: { schoolId?: number | null; schoolName: string; major?: string | null; startYear?: number | null; endYear?: number | null }, y: typeof declined[number]) =>
        (x.schoolId ?? null) === y.schoolId && x.schoolName === y.schoolName && (x.major ?? null) === y.major && (x.startYear ?? null) === y.startYear && (x.endYear ?? null) === y.endYear;
      await tx.delete(candidateEducationsTable).where(and(eq(candidateEducationsTable.profileId, profile.id), eq(candidateEducationsTable.verifiedBySchool, false)));
      if (body.educations.length) {
        await tx.insert(candidateEducationsTable).values(body.educations.map((e) => {
          const previous = declined.find((d) => sameRow(e, d));
          return previous
            ? { ...e, profileId: profile.id, verifiedBySchool: false, verificationStatus: "rejected", verificationNote: previous.verificationNote, verifiedAt: previous.verifiedAt, verifiedBy: previous.verifiedBy }
            : { ...e, profileId: profile.id, verifiedBySchool: false };
        }));
      }

      const skillIds = await resolveSkillIds(tx, body.skills);
      await tx.delete(candidateSkillsTable).where(eq(candidateSkillsTable.profileId, profile.id));
      if (skillIds.length) await tx.insert(candidateSkillsTable).values(skillIds.map((skillId) => ({ profileId: profile.id, skillId })));
    });
    // A profile complete enough to judge is matched against open postings; pairs already pushed are skipped.
    if (completenessOf(body) >= MATCH_READY_COMPLETENESS && body.jobSeekingStatus !== "not_looking" && body.visibility !== "hidden") await enqueueMatch("profile", profile.id);
    res.json(await loadFullProfile(user.id));
  });

  router.get("/me/profile-views", async (_req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const rows = await db.select({
      companyId: companiesTable.id, companyName: companiesTable.name, companyLogo: companiesTable.logo,
      views: sql<number>`count(*)::int`, lastViewedAt: sql<string>`max(${profileViewsTable.viewedAt})`,
    }).from(profileViewsTable).innerJoin(companiesTable, eq(companiesTable.id, profileViewsTable.viewerCompanyId))
      .where(and(eq(profileViewsTable.profileId, profile.id), sql`${profileViewsTable.viewedAt} > now() - interval '90 days'`))
      .groupBy(companiesTable.id).orderBy(sql`max(${profileViewsTable.viewedAt}) desc`).limit(50);
    res.json(rows);
  });

  // ── Resumes ──────────────────────────────────────────────────────────────
  router.get("/me/resumes", async (_req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const rows = await db.select({ resume: resumesTable, name: resumeFilesTable.filename, size: resumeFilesTable.size, contentType: resumeFilesTable.contentType }).from(resumesTable)
      .leftJoin(resumeFilesTable, eq(resumeFilesTable.id, resumesTable.fileId)).where(eq(resumesTable.profileId, profile.id)).orderBy(desc(resumesTable.isDefault), desc(resumesTable.updatedAt));
    res.json(rows.map(({ resume, name, size, contentType }) => ({ ...resume, file: name ? { name, size, contentType } : null })));
  });

  router.post("/me/resumes", async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const body = parse(resumeBody, req.body);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(resumesTable).where(eq(resumesTable.profileId, profile.id)) as [{ n: number }];
    if (n >= 10) throw new HttpError(409, "Mỗi tài khoản lưu tối đa 10 CV.");
    const [row] = await db.insert(resumesTable).values({ ...body, profileId: profile.id, isDefault: n === 0 }).returning();
    res.status(201).json(row);
  });

  router.put("/me/resumes/:id", async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const { id } = parse(idParam, req.params);
    const [row] = await db.update(resumesTable).set(parse(resumeBody, req.body))
      .where(and(eq(resumesTable.id, id), eq(resumesTable.profileId, profile.id))).returning();
    if (!row) throw new HttpError(404, "Không tìm thấy CV.");
    res.json(row);
  });

  router.post("/me/resumes/:id/default", async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const { id } = parse(idParam, req.params);
    await db.transaction(async (tx) => {
      const [own] = await tx.select({ id: resumesTable.id }).from(resumesTable).where(and(eq(resumesTable.id, id), eq(resumesTable.profileId, profile.id)));
      if (!own) throw new HttpError(404, "Không tìm thấy CV.");
      await tx.update(resumesTable).set({ isDefault: false }).where(eq(resumesTable.profileId, profile.id));
      await tx.update(resumesTable).set({ isDefault: true }).where(eq(resumesTable.id, id));
    });
    res.sendStatus(204);
  });

  router.delete("/me/resumes/:id", async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const { id } = parse(idParam, req.params);
    const [row] = await db.delete(resumesTable).where(and(eq(resumesTable.id, id), eq(resumesTable.profileId, profile.id))).returning();
    if (!row) throw new HttpError(404, "Không tìm thấy CV.");
    if (row.fileId) await dropUnusedResumeFile(row.fileId);
    // Quick apply uses the default CV, so there is always one while any CV is left.
    if (row.isDefault) await db.execute(sql`update resumes set is_default = true where id = (select id from resumes where profile_id = ${profile.id} order by updated_at desc limit 1)`);
    res.sendStatus(204);
  });

  // ── Apply & track applications ───────────────────────────────────────────
  router.post("/job-postings/:publicId/apply", applyLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const body = parse(z.object({ resumeId: z.number().int().positive().nullable().optional(), coverLetter: text(4000).nullable().optional(), source: z.string().regex(SOURCE_RE).optional() }), req.body ?? {});
    const [posting] = await db.select({ id: p.id, title: p.title, companyId: p.companyId, schoolId: p.schoolId, isSample: companiesTable.isSample }).from(p)
      .leftJoin(companiesTable, eq(companiesTable.id, p.companyId)).where(and(eq(p.publicId, publicId), publicPostingCondition));
    if (!posting) throw new HttpError(404, "Tin tuyển dụng không tồn tại hoặc đã hết hạn.");
    if (posting.isSample) throw new HttpError(409, "Đây là tin mẫu để minh họa, không nhận hồ sơ ứng tuyển.");
    const profile = await getOrCreateProfile(user);

    let resume: typeof resumesTable.$inferSelect | undefined;
    if (body.resumeId) {
      [resume] = await db.select().from(resumesTable).where(and(eq(resumesTable.id, body.resumeId), eq(resumesTable.profileId, profile.id)));
      if (!resume) throw new HttpError(400, "CV không hợp lệ.");
    } else {
      [resume] = await db.select().from(resumesTable).where(and(eq(resumesTable.profileId, profile.id), eq(resumesTable.isDefault, true)));
    }
    // No CV yet: freeze the profile itself so the employer still receives something to read.
    const [file] = resume?.fileId ? await db.select({ id: resumeFilesTable.id, name: resumeFilesTable.filename, size: resumeFilesTable.size, contentType: resumeFilesTable.contentType }).from(resumeFilesTable).where(eq(resumeFilesTable.id, resume.fileId)) : [];
    const snapshot = resume ? { title: resume.title, template: resume.template, data: resume.data, ...(file ? { file: { name: file.name, size: file.size, contentType: file.contentType } } : {}) } : { fromProfile: true, ...(await loadFullProfile(user.id)) };

    const created = await db.transaction(async (tx) => {
      const [row] = await tx.insert(jobApplicationsTable).values({
        jobPostingId: posting.id, profileId: profile.id, resumeId: resume?.id ?? null, resumeFileId: file?.id ?? null,
        resumeSnapshot: snapshot as Record<string, unknown>, coverLetter: body.coverLetter ?? null, source: body.source ?? null,
        channel: body.source ? "facebook" : visitOf(req).source,
      }).onConflictDoNothing().returning();
      if (!row) return null;
      await tx.insert(applicationEventsTable).values({ applicationId: row.id, actorUserId: user.id, eventType: "applied", toStage: "new" });
      return row;
    });
    if (!created) throw new HttpError(409, "Bạn đã ứng tuyển vị trí này rồi.");
    await Promise.all([markInvitationApplied(posting.id, profile.id), recordMatchScore(created.id, posting.id, profile.id)]);

    if (posting.companyId) {
      const recruiters = await db.select({ userId: companyMembershipsTable.userId }).from(companyMembershipsTable)
        .where(and(eq(companyMembershipsTable.companyId, posting.companyId), eq(companyMembershipsTable.status, "active"))).limit(20);
      if (recruiters.length) {
        await db.insert(notificationsTable).values(recruiters.map((r) => ({
          userId: r.userId, type: "application_received", title: `Ứng viên mới: ${posting.title}`,
          body: `${user.fullName} vừa ứng tuyển.`, link: `/employer/applications?application=${created.publicId}`,
        })));
      }
    } else {
      await notifyPostingOwners(posting.id, { type: "application_received", title: `Ứng viên mới: ${posting.title}`, body: `${user.fullName} vừa ứng tuyển.`, link: applicationLink({ publicId: created.publicId, schoolId: posting.schoolId }) });
    }
    res.status(201).json({ publicId: created.publicId, stage: created.stage, appliedAt: created.appliedAt });
  });

  router.get("/me/applications", async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const { page } = parse(z.object({ page: z.coerce.number().int().min(1).max(100).default(1) }), req.query);
    const a = jobApplicationsTable;
    const rows = await db.select({
      publicId: a.publicId, stage: a.stage, status: a.status, appliedAt: a.appliedAt, updatedAt: a.updatedAt, employerViewedAt: a.employerViewedAt,
      postingPublicId: p.publicId, postingSlug: p.slug, postingTitle: p.title, postingKind: p.kind, postingStatus: p.status,
      companyId: companiesTable.id, companyName: companiesTable.name, companyLogo: companiesTable.logo,
      schoolName: schoolsTable.name, provinceName: provincesTable.name,
      unreadMessages: sql<number>`(select count(*)::int from application_messages am where am.application_id = ${a.id} and am.side = 'employer' and am.read_at is null)`,
    }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
      .leftJoin(companiesTable, eq(companiesTable.id, p.companyId))
      .leftJoin(schoolsTable, eq(schoolsTable.id, p.schoolId))
      .leftJoin(provincesTable, eq(provincesTable.id, p.provinceId))
      .where(eq(a.profileId, profile.id)).orderBy(desc(a.appliedAt)).limit(50).offset((page - 1) * 50);
    res.json(rows);
  });

  router.get("/me/applications/:publicId", async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const { publicId } = parse(uuidParam, req.params);
    const a = jobApplicationsTable;
    const [app] = await db.select({ id: a.id, publicId: a.publicId, stage: a.stage, status: a.status, appliedAt: a.appliedAt, coverLetter: a.coverLetter, employerViewedAt: a.employerViewedAt, postingTitle: p.title, postingSlug: p.slug, postingKind: p.kind, cvFileId: a.resumeFileId, resumeTitle: sql<string | null>`${a.resumeSnapshot} ->> 'title'` })
      .from(a).innerJoin(p, eq(p.id, a.jobPostingId)).where(and(eq(a.publicId, publicId), eq(a.profileId, profile.id)));
    if (!app) throw new HttpError(404, "Không tìm thấy đơn ứng tuyển.");
    const [events, interviews] = await Promise.all([
      db.select({ eventType: applicationEventsTable.eventType, fromStage: applicationEventsTable.fromStage, toStage: applicationEventsTable.toStage, note: applicationEventsTable.note, createdAt: applicationEventsTable.createdAt })
        .from(applicationEventsTable)
        .where(and(eq(applicationEventsTable.applicationId, app.id), eq(applicationEventsTable.isPrivate, false))).orderBy(applicationEventsTable.createdAt),
      db.select().from(interviewsTable).where(eq(interviewsTable.applicationId, app.id)).orderBy(interviewsTable.scheduledStart),
    ]);
    const { id, ...rest } = app;
    res.json({ ...rest, events, interviews, satisfaction: await satisfactionOf("candidate", id) });
  });

  /** One question, once, after the application has a result. The company only ever sees an average. */
  router.post("/me/applications/:publicId/satisfaction", async (req, res) => {
    const user = userOf(res), profile = await getOrCreateProfile(user);
    await saveSatisfaction("candidate", await ownApplication(parse(uuidParam, req.params).publicId, profile.id), user.id, req.body);
    res.sendStatus(204);
  });

  router.post("/me/applications/:publicId/withdraw", async (req, res) => {
    const user = userOf(res);
    const profile = await getOrCreateProfile(user);
    const { publicId } = parse(uuidParam, req.params);
    const a = jobApplicationsTable;
    const [app] = await db.select({ id: a.id, stage: a.stage, jobPostingId: a.jobPostingId, schoolId: p.schoolId, title: p.title }).from(a).innerJoin(p, eq(p.id, a.jobPostingId)).where(and(eq(a.publicId, publicId), eq(a.profileId, profile.id)));
    if (!app) throw new HttpError(404, "Không tìm thấy đơn ứng tuyển.");
    if (["hired", "rejected", "withdrawn"].includes(app.stage)) throw new HttpError(409, "Đơn ứng tuyển đã kết thúc, không thể rút.");
    await db.transaction(async (tx) => {
      await tx.update(a).set({ stage: "withdrawn" }).where(eq(a.id, app.id));
      await tx.update(interviewsTable).set({ status: "cancelled", cancelReason: "Ứng viên rút đơn" })
        .where(and(eq(interviewsTable.applicationId, app.id), eq(interviewsTable.status, "scheduled"), sql`${interviewsTable.scheduledStart} > now()`));
      await tx.insert(applicationEventsTable).values({ applicationId: app.id, actorUserId: user.id, eventType: "withdrawn", fromStage: app.stage, toStage: "withdrawn" });
    });
    await notifyPostingOwners(app.jobPostingId, { type: "application_withdrawn", title: `${user.fullName} đã rút đơn ứng tuyển`, body: app.title, link: applicationLink({ publicId, schoolId: app.schoolId }) });
    res.json({ stage: "withdrawn" });
  });

  /** The candidate's own answer to an offer. */
  router.post("/me/applications/:publicId/offer", async (req, res) => {
    const user = userOf(res);
    const profile = await getOrCreateProfile(user);
    const { publicId } = parse(uuidParam, req.params);
    const { accept } = parse(z.object({ accept: z.boolean() }), req.body);
    const a = jobApplicationsTable;
    const status = accept ? "offer_accepted" as const : "offer_declined" as const;
    const answered = await db.transaction(async (tx) => {
      const [row] = await tx.update(a).set({ status }).where(and(eq(a.publicId, publicId), eq(a.profileId, profile.id), eq(a.status, "offer_sent")))
        .returning({ id: a.id, stage: a.stage, jobPostingId: a.jobPostingId });
      if (!row) return null;
      await tx.insert(applicationEventsTable).values({ applicationId: row.id, actorUserId: user.id, eventType: "status_changed", fromStage: "offer", toStage: row.stage, note: accept ? "Ứng viên chấp nhận đề nghị" : "Ứng viên từ chối đề nghị" });
      return row;
    });
    if (!answered) throw new HttpError(409, "Không có đề nghị làm việc nào đang chờ bạn trả lời.");
    const [posting] = await db.select({ schoolId: p.schoolId, title: p.title }).from(p).where(eq(p.id, answered.jobPostingId));
    await notifyPostingOwners(answered.jobPostingId, { type: "offer_answered", title: `${user.fullName} ${accept ? "đã chấp nhận" : "đã từ chối"} đề nghị làm việc`, body: posting?.title, link: applicationLink({ publicId, schoolId: posting?.schoolId ?? null }) });
    res.json({ stage: answered.stage, status });
  });

  router.get("/me/interviews", async (_req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const rows = await db.select({
      id: interviewsTable.id, mode: interviewsTable.mode, scheduledStart: interviewsTable.scheduledStart, scheduledEnd: interviewsTable.scheduledEnd,
      locationOrLink: interviewsTable.locationOrLink, note: interviewsTable.note, status: interviewsTable.status, candidateConfirmedAt: interviewsTable.candidateConfirmedAt,
      candidateResponse: interviewsTable.candidateResponse, candidateNote: interviewsTable.candidateNote, cancelReason: interviewsTable.cancelReason,
      applicationPublicId: jobApplicationsTable.publicId, postingTitle: p.title, companyName: sql<string | null>`coalesce(${companiesTable.name}, ${schoolsTable.name})`,
    }).from(interviewsTable).innerJoin(jobApplicationsTable, eq(jobApplicationsTable.id, interviewsTable.applicationId))
      .innerJoin(p, eq(p.id, jobApplicationsTable.jobPostingId)).leftJoin(companiesTable, eq(companiesTable.id, p.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, p.schoolId))
      .where(eq(jobApplicationsTable.profileId, profile.id)).orderBy(desc(interviewsTable.scheduledStart)).limit(100);
    res.json(rows);
  });

  // ── Saved jobs ───────────────────────────────────────────────────────────
  router.get("/me/saved-jobs", async (_req, res) => {
    const rows = await postingListQuery().innerJoin(savedJobsTable, eq(savedJobsTable.jobPostingId, p.id))
      .where(eq(savedJobsTable.userId, userOf(res).id)).orderBy(desc(savedJobsTable.createdAt)).limit(200);
    res.json(await attachSkills(rows));
  });

  router.get("/me/saved-jobs/ids", async (_req, res) => {
    const rows = await db.select({ publicId: p.publicId }).from(savedJobsTable).innerJoin(p, eq(p.id, savedJobsTable.jobPostingId))
      .where(eq(savedJobsTable.userId, userOf(res).id)).limit(500);
    res.json(rows.map((r) => r.publicId));
  });

  router.put("/me/saved-jobs/:publicId", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const [posting] = await db.select({ id: p.id }).from(p).where(and(eq(p.publicId, publicId), isNull(p.deletedAt)));
    if (!posting) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(savedJobsTable).where(eq(savedJobsTable.userId, userOf(res).id)) as [{ n: number }];
    if (n >= 500) throw new HttpError(409, "Bạn đã lưu tối đa 500 việc làm.");
    const [added] = await db.insert(savedJobsTable).values({ userId: userOf(res).id, jobPostingId: posting.id }).onConflictDoNothing().returning({ jobPostingId: savedJobsTable.jobPostingId });
    if (added) await recordEvents(visitOf(req), userOf(res), [{ eventId: crypto.randomUUID(), name: "job_save", publicId }]);
    res.sendStatus(204);
  });

  router.delete("/me/saved-jobs/:publicId", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    await db.delete(savedJobsTable).where(and(eq(savedJobsTable.userId, userOf(res).id),
      sql`${savedJobsTable.jobPostingId} = (select id from job_postings where public_id = ${publicId})`));
    res.sendStatus(204);
  });

  // ── Job alerts ───────────────────────────────────────────────────────────
  router.get("/me/job-alerts", async (_req, res) => {
    res.json(await db.select().from(jobAlertsTable).where(eq(jobAlertsTable.userId, userOf(res).id)).orderBy(desc(jobAlertsTable.createdAt)));
  });

  router.post("/me/job-alerts", async (req, res) => {
    const body = parse(alertBody, req.body);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(jobAlertsTable).where(eq(jobAlertsTable.userId, userOf(res).id)) as [{ n: number }];
    if (n >= 10) throw new HttpError(409, "Mỗi tài khoản tạo tối đa 10 thông báo việc làm.");
    const [row] = await db.insert(jobAlertsTable).values({ ...body, userId: userOf(res).id }).returning();
    res.status(201).json(row);
  });

  router.patch("/me/job-alerts/:id", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const body = parse(alertBody.partial(), req.body);
    const [row] = await db.update(jobAlertsTable).set(body).where(and(eq(jobAlertsTable.id, id), eq(jobAlertsTable.userId, userOf(res).id))).returning();
    if (!row) throw new HttpError(404, "Không tìm thấy thông báo việc làm.");
    res.json(row);
  });

  router.delete("/me/job-alerts/:id", async (req, res) => {
    const { id } = parse(idParam, req.params);
    await db.delete(jobAlertsTable).where(and(eq(jobAlertsTable.id, id), eq(jobAlertsTable.userId, userOf(res).id)));
    res.sendStatus(204);
  });

  // ── Notifications ────────────────────────────────────────────────────────
  router.get("/me/notifications", async (_req, res) => {
    res.json(await db.select().from(notificationsTable).where(eq(notificationsTable.userId, userOf(res).id)).orderBy(desc(notificationsTable.createdAt)).limit(100));
  });

  router.post("/me/notifications/read", async (req, res) => {
    const { ids } = parse(z.object({ ids: z.array(z.number().int().positive()).max(100).optional() }), req.body ?? {});
    await db.update(notificationsTable).set({ readAt: new Date() }).where(and(
      eq(notificationsTable.userId, userOf(res).id), isNull(notificationsTable.readAt),
      ids ? inArray(notificationsTable.id, ids) : undefined,
    ));
    res.sendStatus(204);
  });

  // ── Recommendations: two-way match with reasons, no percentage shown ─────
  router.get("/me/recommended-jobs", async (_req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const [[skills], [titles]] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(candidateSkillsTable).where(eq(candidateSkillsTable.profileId, profile.id)),
      db.select({ n: sql<number>`cardinality(${candidateProfilesTable.desiredTitles}) + (${candidateProfilesTable.headline} is not null)::int` }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, profile.id)),
    ]);
    if (!skills?.n && !titles?.n) {
      res.json({ reason: "no_skills", items: [] });
      return;
    }
    const found = await recommendPostings(profile.id, 20);
    if (!found.length) {
      res.json({ reason: "no_match", items: [] });
      return;
    }
    const rows = await attachSkills(await postingListQuery().where(inArray(p.id, found.map((f) => f.postingId))));
    const rank = new Map(found.map((f, i) => [f.publicId, { i, match: f.match }]));
    const items = rows.filter((r) => rank.has(r.publicId)).map((r) => {
      const { match } = rank.get(r.publicId)!;
      return { ...r, tier: match.tier, reasons: match.reasons, gaps: match.gaps, matchedSkills: match.matchedSkills, missingSkills: match.missingSkills };
    }).sort((x, y) => rank.get(x.publicId)!.i - rank.get(y.publicId)!.i);
    res.json({ reason: "match", items });
  });

  // ── Notification preferences for matches ─────────────────────────────────
  router.get("/me/notification-preferences", async (_req, res) => {
    const userId = userOf(res).id;
    res.json((await preferencesOf([userId])).get(userId));
  });
  router.put("/me/notification-preferences", async (req, res) => {
    const userId = userOf(res).id;
    const body = parse(z.object({
      jobMatches: z.enum(JOB_MATCH_FREQUENCIES), jobMatchEmail: z.boolean(), candidateMatches: z.enum(CANDIDATE_MATCH_FREQUENCIES), importantEmail: z.boolean().optional(),
    }), req.body);
    const [row] = await db.insert(notificationPreferencesTable).values({ userId, ...body })
      .onConflictDoUpdate({ target: notificationPreferencesTable.userId, set: { ...body, updatedAt: new Date() } })
      .returning({ jobMatches: notificationPreferencesTable.jobMatches, jobMatchEmail: notificationPreferencesTable.jobMatchEmail, candidateMatches: notificationPreferencesTable.candidateMatches, importantEmail: notificationPreferencesTable.importantEmail });
    res.json(row);
  });

  // ── Follow companies ─────────────────────────────────────────────────────
  router.get("/me/followed-companies", async (_req, res) => {
    res.json(await db.select({ id: companiesTable.id, name: companiesTable.name, logo: companiesTable.logo, industry: companiesTable.industry, province: companiesTable.province })
      .from(companyFollowersTable).innerJoin(companiesTable, eq(companiesTable.id, companyFollowersTable.companyId))
      .where(eq(companyFollowersTable.userId, userOf(res).id)).orderBy(desc(companyFollowersTable.createdAt)).limit(200));
  });

  router.put("/me/followed-companies/:id", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const [company] = await db.select({ id: companiesTable.id }).from(companiesTable).where(eq(companiesTable.id, id));
    if (!company) throw new HttpError(404, "Không tìm thấy doanh nghiệp.");
    await setFollowing(id, userOf(res).id, true);
    res.sendStatus(204);
  });

  router.delete("/me/followed-companies/:id", async (req, res) => {
    const { id } = parse(idParam, req.params);
    await setFollowing(id, userOf(res).id, false);
    res.sendStatus(204);
  });

  // ── Community content (moderated before it becomes public) ───────────────
  router.post("/companies/:id/reviews", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const rating = z.number().int().min(1).max(5);
    const body = parse(z.object({
      employmentStatus: z.enum(["current", "former", "intern", "interviewed"]), jobTitle: text(120).nullable().optional(),
      ratingOverall: rating, ratingSalary: rating.nullable().optional(), ratingCulture: rating.nullable().optional(), ratingManagement: rating.nullable().optional(),
      pros: text(3000).pipe(z.string().min(20)), cons: text(3000).pipe(z.string().min(20)), recommend: z.boolean().nullable().optional(),
    }), req.body);
    const [company] = await db.select({ id: companiesTable.id }).from(companiesTable).where(eq(companiesTable.id, id));
    if (!company) throw new HttpError(404, "Không tìm thấy doanh nghiệp.");
    const [row] = await db.insert(companyReviewsTable).values({ ...body, companyId: id, userId: userOf(res).id }).onConflictDoNothing().returning({ id: companyReviewsTable.id });
    if (!row) throw new HttpError(409, "Bạn đã đánh giá doanh nghiệp này.");
    res.status(201).json({ id: row.id, moderationStatus: "pending" });
  });

  router.post("/salary-reports", async (req, res) => {
    const body = parse(z.object({
      companyId: z.number().int().positive().nullable().optional(), jobTitle: text(120).pipe(z.string().min(2)), level: z.enum(JOB_LEVELS),
      provinceId: z.number().int().positive().nullable().optional(), yearsExperience: z.number().int().min(0).max(50).nullable().optional(),
      monthlyGross: z.number().int().min(1_000_000).max(2_000_000_000),
    }), req.body);
    const [row] = await db.insert(salaryReportsTable).values({ ...body, userId: userOf(res).id }).returning({ id: salaryReportsTable.id });
    res.status(201).json({ id: row!.id, moderationStatus: "pending" });
  });

  return router;
}
