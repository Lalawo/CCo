/** "Báo cáo tin" (CAT-12): a signed-in person says a posting looks wrong; a platform admin looks at it and answers. */
import { and, desc, eq, isNull } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { companiesTable, db, jobPostingsTable, notificationsTable, postingReportsTable, REPORT_REASONS, schoolsTable, usersTable } from "@workspace/db";
import { moderatePosting } from "./admin-activity-routes";
import { HttpError, parse, plainText, rateLimit, uuidParam } from "./http";
import { userOf, type createAuth } from "./identity";
import { publicPostingCondition } from "./job-search";

const r = postingReportsTable, p = jobPostingsTable;
const text = (max: number) => z.string().trim().max(max).transform(plainText);

export function postingReportRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const limit = rateLimit({ windowMs: 86_400_000, max: 20, key: (_req, res) => `rp:${userOf(res).id}` });
  router.post("/job-postings/:publicId/report", auth.requireUser, limit, async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const body = parse(z.object({ reason: z.enum(REPORT_REASONS), detail: text(1000).nullable().optional() })
      .refine((v) => v.reason !== "other" || (v.detail?.length ?? 0) >= 10, { message: "Hãy mô tả điều bạn thấy bất thường", path: ["detail"] }), req.body);
    const [posting] = await db.select({ id: p.id }).from(p).leftJoin(companiesTable, eq(companiesTable.id, p.companyId)).where(and(eq(p.publicId, publicId), publicPostingCondition));
    if (!posting) throw new HttpError(404, "Tin tuyển dụng không tồn tại hoặc đã hết hạn.");
    const [row] = await db.insert(r).values({ jobPostingId: posting.id, reporterUserId: userOf(res).id, reason: body.reason, detail: body.detail || null }).onConflictDoNothing().returning({ id: r.id });
    if (!row) throw new HttpError(409, "Bạn đã báo cáo tin này. Quản trị viên đang xem xét.");
    res.status(201).json({ received: true });
  });
  return router;
}

/** Under /admin/recruitment/reports. One card per posting: several people may report the same one. */
export function postingReportAdminRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  router.get("/", async (_req, res) => {
    const open = await db.select({
      id: r.id, reason: r.reason, detail: r.detail, createdAt: r.createdAt, reporterName: usersTable.fullName, reporterEmail: usersTable.email,
      publicId: p.publicId, slug: p.slug, kind: p.kind, title: p.title, status: p.status, companyName: companiesTable.name, companyStatus: companiesTable.status, schoolName: schoolsTable.name,
    }).from(r).innerJoin(p, eq(p.id, r.jobPostingId)).innerJoin(usersTable, eq(usersTable.id, r.reporterUserId))
      .leftJoin(companiesTable, eq(companiesTable.id, p.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, p.schoolId))
      .where(and(eq(r.status, "open"), isNull(p.deletedAt))).orderBy(desc(r.createdAt)).limit(500);
    const cards = new Map<string, Record<string, unknown> & { reports: object[] }>();
    for (const { id, reason, detail, createdAt, reporterName, reporterEmail, ...posting } of open) {
      const card = cards.get(posting.publicId) ?? { ...posting, reports: [] };
      card.reports.push({ id, reason, detail, createdAt, reporterName, reporterEmail });
      cards.set(posting.publicId, card);
    }
    // The posting most people complain about first.
    res.json([...cards.values()].sort((x, y) => y.reports.length - x.reports.length));
  });

  router.post("/:publicId/decision", async (req, res) => {
    const admin = userOf(res), { publicId } = parse(uuidParam, req.params);
    const { action, note } = parse(z.object({ action: z.enum(["dismiss", "take_down"]), note: text(1000).nullable().optional() })
      .refine((v) => v.action === "dismiss" || (v.note?.length ?? 0) >= 5, { message: "Cần ghi lý do để người đăng biết", path: ["note"] }), req.body);
    const [posting] = await db.select({ id: p.id, title: p.title, status: p.status }).from(p).where(eq(p.publicId, publicId));
    if (!posting) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    const open = await db.$count(r, and(eq(r.jobPostingId, posting.id), eq(r.status, "open")));
    if (!open) throw new HttpError(409, "Báo cáo này đã được xử lý.");
    // Already off the site (closed, expired, taken down): only the reports are left to answer.
    if (action === "take_down" && ["published", "paused", "pending_review"].includes(posting.status)) await moderatePosting(publicId, { action: "reject", note: note! });
    const closed = await db.update(r).set({ status: action === "dismiss" ? "dismissed" : "taken_down", resolutionNote: note || null, resolvedBy: admin.id, resolvedAt: new Date() })
      .where(and(eq(r.jobPostingId, posting.id), eq(r.status, "open"))).returning({ userId: r.reporterUserId });
    const people = [...new Set(closed.map((c) => c.userId))];
    if (people.length) await db.insert(notificationsTable).values(people.map((userId) => ({
      userId, type: "report_resolved", title: `Báo cáo của bạn về tin "${posting.title}" đã được xem xét`,
      body: action === "dismiss" ? "Quản trị viên chưa thấy vi phạm, tin vẫn hiển thị. Cảm ơn bạn đã báo." : "Tin đã được gỡ khỏi trang công khai. Cảm ơn bạn đã báo.",
    })));
    res.json({ closed: closed.length });
  });
  return router;
}
