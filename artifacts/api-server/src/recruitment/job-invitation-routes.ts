/**
 * Lời mời ứng tuyển (đợt 2 của "Thuật toán kết nối và đẩy tin").
 *
 *   POST /v2/employer/job-postings/:publicId/invitations   nhà tuyển dụng mời một ứng viên trong danh sách gợi ý
 *   GET  /v2/me/job-invitations                           ứng viên xem lời mời
 *   POST /v2/me/job-invitations/:publicId/decline         ứng viên báo không quan tâm
 *
 * An invitation carries no contact details either way: the employer only learns who the candidate is once they apply,
 * and applying through the normal route marks the invitation as answered (see markInvitationApplied).
 */
import { and, desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { candidateProfilesTable, companiesTable, db, jobInvitationsTable, jobPostingsTable, notificationsTable } from "@workspace/db";
import { HttpError, parse, plainText, rateLimit, uuidParam } from "./http";
import { getOrCreateProfile, requireCompanyRole, userOf, type createAuth } from "./identity";
import { postingPath } from "./match-push";

/** Invitations one company may send per Vietnam day, so the feature cannot become a mass mailer. */
export const DAILY_COMPANY_INVITATIONS = 30;
const I = jobInvitationsTable;
const P = jobPostingsTable;
const text = (max: number) => z.string().trim().max(max).transform(plainText);

/** Called after a successful application: an open invitation for the same posting counts as accepted. */
export async function markInvitationApplied(postingId: number, profileId: number): Promise<void> {
  await db.update(I).set({ status: "applied", answeredAt: new Date() })
    .where(and(eq(I.jobPostingId, postingId), eq(I.profileId, profileId), eq(I.status, "sent")));
}

/** Invitation status per profile for one posting, for the employer's recommended list. */
export async function invitationStatuses(postingId: number): Promise<Map<number, string>> {
  const rows = await db.select({ profileId: I.profileId, status: I.status }).from(I).where(eq(I.jobPostingId, postingId));
  return new Map(rows.map((r) => [r.profileId, r.status]));
}

export function jobInvitationEmployerRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const limit = rateLimit({ windowMs: 60_000, max: 30, key: (_req, res) => `jinv:${userOf(res).id}` });

  router.post("/job-postings/:publicId/invitations", auth.requireUser, limit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const body = parse(z.object({ profileId: z.number().int().positive(), message: text(500).nullable().optional() }), req.body);
    const [posting] = await db.select({ id: P.id, title: P.title, slug: P.slug, kind: P.kind, status: P.status, companyId: P.companyId, companyName: companiesTable.name })
      .from(P).leftJoin(companiesTable, eq(companiesTable.id, P.companyId)).where(and(eq(P.publicId, publicId), sql`${P.deletedAt} is null`));
    if (!posting?.companyId) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    const membership = await requireCompanyRole(user, posting.companyId, "HIRING_MANAGER");
    if (membership.companyStatus !== "active") throw new HttpError(403, "Doanh nghiệp cần được xác minh trước khi mời ứng viên.");
    if (posting.status !== "published") throw new HttpError(409, "Chỉ mời ứng tuyển vào tin đang đăng.");

    // Same rule as talent search and recommendations: only people who let employers find them.
    const [profile] = await db.select({ id: candidateProfilesTable.id, userId: candidateProfilesTable.userId }).from(candidateProfilesTable)
      .where(and(eq(candidateProfilesTable.id, body.profileId), sql`${candidateProfilesTable.visibility} <> 'hidden'`, sql`${candidateProfilesTable.jobSeekingStatus} <> 'not_looking'`));
    if (!profile) throw new HttpError(404, "Ứng viên không còn nhận lời mời.");
    const applied = await db.execute(sql`select 1 from job_applications where job_posting_id = ${posting.id} and profile_id = ${profile.id}`);
    if (applied.rows.length) throw new HttpError(409, "Ứng viên đã ứng tuyển tin này.");

    const [sentToday] = await db.execute<{ n: number }>(sql`
      select count(*)::int as n from job_invitations i join job_postings jp on jp.id = i.job_posting_id
      where jp.company_id = ${posting.companyId}
        and i.created_at >= (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')`).then((r) => r.rows);
    if ((sentToday?.n ?? 0) >= DAILY_COMPANY_INVITATIONS) throw new HttpError(429, `Mỗi ngày doanh nghiệp gửi tối đa ${DAILY_COMPANY_INVITATIONS} lời mời. Hãy thử lại vào ngày mai.`);

    const [created] = await db.insert(I).values({ jobPostingId: posting.id, profileId: profile.id, invitedBy: user.id, message: body.message || null })
      .onConflictDoNothing().returning();
    if (!created) throw new HttpError(409, "Bạn đã mời ứng viên này vào tin này rồi.");
    await db.insert(notificationsTable).values({
      userId: profile.userId, type: "job_invitation",
      title: `${posting.companyName ?? "Một doanh nghiệp"} mời bạn ứng tuyển: ${posting.title}`,
      body: (body.message || "Nhà tuyển dụng thấy hồ sơ của bạn rất phù hợp với vị trí này.").slice(0, 300),
      link: postingPath(posting),
    });
    res.status(201).json({ publicId: created.publicId, status: created.status });
  });
  return router;
}

export function jobInvitationMeRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use("/me/job-invitations", auth.requireUser);

  router.get("/me/job-invitations", async (_req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const rows = await db.select({
      publicId: I.publicId, status: I.status, message: I.message, createdAt: I.createdAt,
      posting: { publicId: P.publicId, slug: P.slug, kind: P.kind, title: P.title, status: P.status, companyName: companiesTable.name, companyLogo: companiesTable.logo },
    }).from(I).innerJoin(P, eq(P.id, I.jobPostingId)).leftJoin(companiesTable, eq(companiesTable.id, P.companyId))
      .where(eq(I.profileId, profile.id)).orderBy(desc(I.createdAt)).limit(50);
    res.json(rows.map((r) => ({ ...r, posting: { ...r.posting, path: postingPath(r.posting), open: r.posting.status === "published" } })));
  });

  router.post("/me/job-invitations/:publicId/decline", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const profile = await getOrCreateProfile(userOf(res));
    const [row] = await db.update(I).set({ status: "declined", answeredAt: new Date() })
      .where(and(eq(I.publicId, publicId), eq(I.profileId, profile.id), eq(I.status, "sent"))).returning({ status: I.status });
    if (!row) throw new HttpError(404, "Không tìm thấy lời mời đang chờ trả lời.");
    res.json(row);
  });
  return router;
}
