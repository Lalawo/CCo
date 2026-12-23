/**
 * ADS-20: quản trị nền tảng đối chiếu điểm với thông báo gốc của trường, duyệt hoặc trả lại cả bảng một lần.
 * Mounted under /admin/recruitment/admission-scores. The API guard already limits /admin/* to platform admins; the role is
 * checked again here because the reviewer's identity is written on every score.
 */
import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { admissionScoresTable, admissionScoreSourceHostsTable, auditLogsTable, db, notificationsTable, programsTable, schoolsTable } from "@workspace/db";
import { publicAdmissionScoreIssue } from "../lib/admissionScorePolicy";
import { isPlatformAdmin } from "./access";
import { HttpError, parse, plainText } from "./http";
import { userOf, type createAuth } from "./identity";

const S = admissionScoresTable;
const H = admissionScoreSourceHostsTable;
const reviewBody = z.object({
  schoolId: z.number().int().positive(), decision: z.enum(["approve", "return"]), note: z.string().trim().max(1000).transform(plainText).optional(),
  items: z.array(z.object({ id: z.uuid(), revision: z.uuid() })).min(1).max(500),
}).refine((b) => b.decision === "approve" || (b.note?.length ?? 0) >= 5, { path: ["note"], message: "Ghi lý do để trường biết cần sửa gì" });

export function admissionsReviewRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser, async (_req, res, next) => {
    if (!(await isPlatformAdmin(userOf(res)))) throw new HttpError(403, "Chỉ quản trị nền tảng duyệt được điểm tuyển sinh.");
    next();
  });

  /** Chỉ điểm có đủ thông báo gốc mới vào hàng chờ; điểm thiếu nguồn vẫn là việc của trường. */
  router.get("/", async (_req, res) => {
    res.json(await db.select({
      id: S.id, revision: S.revision, schoolId: S.schoolId, schoolName: schoolsTable.name, schoolWebsite: schoolsTable.website, programCode: programsTable.programCode, programName: programsTable.programName,
      admissionYear: S.admissionYear, scoreType: S.scoreType, methodCode: S.methodCode, methodLabel: S.methodLabel, combinationCode: S.combinationCode, scaleMaximum: sql<number>`${S.scaleMaximum}::float`, score: sql<number>`${S.score}::float`,
      scoringBasis: S.scoringBasis, sourceUrl: S.sourceUrl, sourceTitle: S.sourceTitle, sourceDate: S.sourceDate, sourceExcerpt: S.sourceExcerpt, hostname: H.hostname, hostStatus: H.status, updatedAt: S.updatedAt,
    }).from(S).innerJoin(schoolsTable, eq(schoolsTable.id, S.schoolId)).innerJoin(programsTable, eq(programsTable.id, S.programId)).innerJoin(H, eq(H.id, S.sourceHostId))
      .where(and(eq(S.status, "UNVERIFIED"), isNotNull(S.score), isNotNull(S.sourceTitle), isNotNull(S.sourceDate), isNotNull(S.sourceExcerpt)))
      .orderBy(asc(S.updatedAt), asc(programsTable.programName)).limit(2000));
  });

  router.post("/review", async (req, res) => {
    const user = userOf(res);
    const body = parse(reviewBody, req.body);
    const result = await db.transaction(async (tx) => {
      const rows = await tx.select().from(S).where(and(eq(S.schoolId, body.schoolId), inArray(S.id, body.items.map((i) => i.id)))).for("update");
      const revision = new Map(body.items.map((i) => [i.id, i.revision]));
      if (rows.length !== revision.size || rows.some((r) => r.status !== "UNVERIFIED" || r.revision !== revision.get(r.id))) throw new HttpError(409, "Trường vừa sửa điểm trong bảng này. Hãy tải lại rồi đối chiếu bản mới.");
      const approve = body.decision === "approve";
      const now = new Date();
      const hosts = await tx.select().from(H).where(and(eq(H.schoolId, body.schoolId), inArray(H.id, [...new Set(rows.map((r) => r.sourceHostId).filter((v): v is string => !!v))]))).for("update");
      if (approve) {
        for (const host of hosts.filter((h) => h.status === "pending")) {
          // Duyệt thông báo cũng là xác nhận trang này là của trường.
          const [after] = await tx.update(H).set({ status: "active", verifiedAt: now, verifiedBy: user.authProviderId }).where(eq(H.id, host.id)).returning();
          await tx.insert(auditLogsTable).values({ schoolId: body.schoolId, actorUserId: user.authProviderId, entityType: "admission_source_host", entityId: host.id, action: "approved", beforeJson: host, afterJson: after });
          Object.assign(host, after);
        }
      }
      for (const before of rows) {
        if (approve) {
          const host = hosts.find((h) => h.id === before.sourceHostId);
          const issue = publicAdmissionScoreIssue({ ...before, status: "PUBLISHED", permissionToPublish: true, verifiedAt: now, trustedSourceHost: host?.hostname ?? null, sourceHostVerifiedAt: host?.verifiedAt ?? null, sourceHostStatus: host?.status ?? null });
          if (issue || !before.sourceExcerpt?.trim()) throw new HttpError(409, "Có điểm thiếu thông báo gốc hoặc trang nguồn đã bị ngừng dùng nên chưa công bố được.");
        }
        const [after] = await tx.update(S).set({
          status: approve ? "PUBLISHED" : "RETRACTED", permissionToPublish: approve, verifiedAt: approve ? now : null, verifiedBy: approve ? user.authProviderId : null,
          ...(approve ? {} : { notes: body.note }), revision: randomUUID(), updatedAt: now,
        }).where(eq(S.id, before.id)).returning();
        await tx.insert(auditLogsTable).values({ schoolId: body.schoolId, actorUserId: user.authProviderId, entityType: "admission_score", entityId: before.id, action: "reviewed", beforeJson: before, afterJson: after });
      }
      const title = approve ? `${rows.length} điểm tuyển sinh đã được công khai` : `${rows.length} điểm tuyển sinh cần sửa lại`;
      await tx.execute(sql`
        insert into ${notificationsTable} (user_id, type, title, body, link)
        select distinct u.id, 'admission_scores_reviewed', ${title}, ${approve ? rows[0]!.sourceTitle : body.note}, '/school-admin/admission-scores'
        from school_memberships m join users u on u.auth_provider_id = m.user_id where m.school_id = ${body.schoolId} and m.role in ('SCHOOL_ADMIN', 'ADMISSION_OFFICER')`);
      return rows.length;
    });
    res.json({ reviewed: result });
  });

  return router;
}
