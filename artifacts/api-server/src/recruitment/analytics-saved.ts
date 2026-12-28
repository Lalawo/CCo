/** Báo cáo đã lưu của ba góc nhìn, và chi phí marketing của nền tảng (phần G). */
import { and, desc, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import type { Request, Response, Router } from "express";
import { z } from "zod/v4";
import { EVENT_SOURCES, MARKETING_COST_CATEGORIES, db, marketingCostsTable, savedReportsTable, usersTable } from "@workspace/db";
import { periodOf, vietnamToday } from "./analytics-kpi";
import { HttpError, idParam, parse, plainText } from "./http";

/** Whose portal the views belong to. Without a company and a school: the platform. Without `userId` the reader is a visitor from another portal. */
export type ReportOwner = { companyId?: number; schoolId?: number; canSetTargets: boolean; userId?: number };
const r = savedReportsTable;
const MAX_REPORTS = 50;
const ownerIs = (o: ReportOwner) => and(o.companyId ? eq(r.companyId, o.companyId) : isNull(r.companyId), o.schoolId ? eq(r.schoolId, o.schoolId) : isNull(r.schoolId))!;
/** The address part of a report page: names and plain values only, so a saved view can never lead anywhere else. */
const queryText = z.string().max(500).regex(/^[a-z_]+=[\w%.,-]*(&[a-z_]+=[\w%.,-]*)*$/i, "Bộ lọc không hợp lệ.").or(z.literal(""));
const body = z.object({ name: z.string().trim().max(80).transform(plainText).pipe(z.string().min(2, "Hãy đặt tên cho báo cáo.")), query: queryText, shared: z.boolean().default(false) });

export function savedReportRoutes(router: Router, resolve: (req: Request, res: Response) => Promise<ReportOwner>) {
  router.get("/reports", async (req, res) => {
    const owner = await resolve(req, res);
    res.setHeader("Cache-Control", "private, no-store");
    if (!owner.userId) return void res.json({ can_save: false, items: [] });
    const items = await db.select({ id: r.id, name: r.name, query: r.query, shared: r.shared, created_at: r.createdAt, owner_name: usersTable.fullName, own: sql<boolean>`${r.ownerId} = ${owner.userId}` }).from(r)
      .innerJoin(usersTable, eq(usersTable.id, r.ownerId)).where(and(ownerIs(owner), or(eq(r.ownerId, owner.userId), r.shared))).orderBy(r.name, r.id).limit(200);
    res.json({ can_save: true, items: items.map((i) => ({ ...i, can_delete: i.own || owner.canSetTargets })) });
  });
  router.post("/reports", async (req, res) => {
    const owner = await resolve(req, res);
    if (!owner.userId) throw new HttpError(403, "Bạn không lưu được báo cáo ở đây.");
    const input = parse(body, req.body);
    const mine = await db.$count(r, and(ownerIs(owner), eq(r.ownerId, owner.userId)));
    if (mine >= MAX_REPORTS) throw new HttpError(400, `Mỗi người lưu tối đa ${MAX_REPORTS} báo cáo. Hãy xóa bớt báo cáo cũ.`);
    const [row] = await db.insert(r).values({ ownerId: owner.userId, companyId: owner.companyId ?? null, schoolId: owner.schoolId ?? null, ...input }).returning({ id: r.id });
    res.status(201).json(row);
  });
  router.delete("/reports/:id", async (req, res) => {
    const owner = await resolve(req, res), { id } = parse(idParam, { id: req.params["id"] });
    if (!owner.userId) throw new HttpError(403, "Bạn không xóa được báo cáo ở đây.");
    const may: SQL | undefined = owner.canSetTargets ? or(eq(r.ownerId, owner.userId), r.shared) : eq(r.ownerId, owner.userId);
    const [row] = await db.delete(r).where(and(eq(r.id, id), ownerIs(owner), may)).returning({ id: r.id });
    if (!row) throw new HttpError(404, "Không tìm thấy báo cáo đã lưu.");
    res.sendStatus(204);
  });
}

const costBody = z.object({
  category: z.enum(MARKETING_COST_CATEGORIES).default("marketing"), source: z.enum(EVENT_SOURCES).default("other"), campaign: z.string().trim().max(100).transform((v) => plainText(v).toLowerCase()).default(""),
  amount: z.number().int().min(1).max(100_000_000_000), spent_on: z.iso.date(), note: z.string().trim().max(300).transform(plainText).nullable().optional(),
});
export function marketingCostRoutes(router: Router, userId: (req: Request, res: Response) => Promise<number>) {
  const c = marketingCostsTable;
  router.get("/marketing-costs", async (req, res) => {
    const q = parse(z.object({ from: z.iso.date(), to: z.iso.date() }), { from: req.query["from"], to: req.query["to"] }), p = periodOf(q.from, q.to);
    res.json({ items: await db.select({ id: c.id, category: c.category, source: c.source, campaign: c.campaign, amount: c.amount, spent_on: c.spentOn, note: c.note }).from(c)
      .where(sql`${c.spentOn} between ${p.from} and ${p.to}`).orderBy(desc(c.spentOn), desc(c.id)).limit(500) });
  });
  router.post("/marketing-costs", async (req, res) => {
    const input = parse(costBody, req.body);
    if (input.spent_on > vietnamToday()) throw new HttpError(400, "Ngày chi không được ở tương lai.");
    const [row] = await db.insert(c).values({ category: input.category, source: input.source, campaign: input.campaign, amount: input.amount, spentOn: input.spent_on, note: input.note || null, createdBy: await userId(req, res) }).returning({ id: c.id });
    res.status(201).json(row);
  });
  router.delete("/marketing-costs/:id", async (req, res) => {
    await userId(req, res);
    const [row] = await db.delete(c).where(eq(c.id, parse(idParam, { id: req.params["id"] }).id)).returning({ id: c.id });
    if (!row) throw new HttpError(404, "Không tìm thấy khoản chi.");
    res.sendStatus(204);
  });
}
