import { asc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { db, JOB_KINDS, socialGroupsTable, socialSettingsTable } from "@workspace/db";
import { HttpError, idParam, parse, plainText, rateLimit, uuidParam } from "./http";
import { POST_MAX, aiConfigured, draftsFor, generateDrafts } from "./page-drafts";
import { postingCardImage } from "./share-card";
import {
  SOURCE_RE, getSettings, markGroupShare, pageBoard, pageConfigured, publishToPage, recordVisit, shareQueue, shareStats, testPage, undoGroupShare, unqueuePagePost,
} from "./social";

/** Any way of writing a group address → https://www.facebook.com/groups/<id or name>. */
export function normalizeGroupUrl(input: string): string | null {
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    if (!/^(?:(?:www|m|web|mbasic)\.)?(?:facebook|fb)\.com$/i.test(url.hostname)) return null;
    const id = /^\/groups\/([A-Za-z0-9.]+)/.exec(url.pathname)?.[1];
    return id ? `https://www.facebook.com/groups/${id}` : null;
  } catch { return null; }
}

const groupInput = z.object({
  name: z.string().transform(plainText).pipe(z.string().min(2).max(200)),
  url: z.string().trim().max(500),
  provinceIds: z.array(z.number().int().positive()).max(40).default([]),
  areaKeywords: z.array(z.string().trim().min(2).max(60)).max(20).default([]),
  functionIds: z.array(z.number().int().positive()).max(40).default([]),
  kinds: z.array(z.enum(JOB_KINDS)).max(2).default([]),
  dailyLimit: z.number().int().min(1).max(50).default(5),
  active: z.boolean().default(true),
}).transform((g, ctx) => {
  const url = normalizeGroupUrl(g.url);
  if (!url) { ctx.addIssue({ code: "custom", path: ["url"], message: "link phải có dạng facebook.com/groups/..." }); return z.NEVER; }
  return { ...g, url };
});

/** Mounted under /admin/recruitment/social, behind the platform admin guard. */
export function socialAdminRoutes(): Router {
  const router = Router();
  const pair = z.object({ publicId: z.uuid(), groupId: z.number().int().positive() });

  router.get("/queue", async (_req, res) => { res.json(await shareQueue()); });
  router.post("/shares", async (req, res) => {
    const body = parse(pair.extend({ status: z.enum(["posted", "skipped"]) }), req.body);
    await markGroupShare(body.publicId, body.groupId, body.status);
    res.json({ ok: true });
  });
  router.post("/shares/undo", async (req, res) => {
    const body = parse(pair, req.body);
    await undoGroupShare(body.publicId, body.groupId);
    res.json({ ok: true });
  });

  router.get("/groups", async (_req, res) => {
    res.json(await db.select().from(socialGroupsTable).orderBy(asc(socialGroupsTable.name)));
  });
  /** Adds many groups at once; addresses that are already in the list are left as they are. */
  router.post("/groups", async (req, res) => {
    const { groups } = parse(z.object({ groups: z.array(groupInput).min(1).max(300) }), req.body);
    const unique = [...new Map(groups.map((g) => [g.url, g])).values()];
    const added = await db.insert(socialGroupsTable).values(unique).onConflictDoNothing().returning({ id: socialGroupsTable.id });
    res.status(201).json({ added: added.length, existing: groups.length - added.length });
  });
  router.post("/groups/:id", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const [row] = await db.update(socialGroupsTable).set(parse(groupInput, req.body)).where(eq(socialGroupsTable.id, id)).returning();
    if (!row) throw new HttpError(404, "Không tìm thấy group.");
    res.json(row);
  });

  router.get("/page", async (_req, res) => {
    const [settings, postings] = await Promise.all([getSettings(), pageBoard()]);
    res.json({ configured: pageConfigured(), aiConfigured: aiConfigured(), settings, postings });
  });
  router.post("/page/settings", async (req, res) => {
    const body = parse(z.object({
      autoDraft: z.boolean(), pageDailyLimit: z.number().int().min(1).max(50), pageGapMinutes: z.number().int().min(5).max(1440),
      footer: z.string().transform(plainText).pipe(z.string().max(500)).nullable(),
    }), req.body);
    await db.insert(socialSettingsTable).values({ id: 1, ...body, footer: body.footer || null })
      .onConflictDoUpdate({ target: socialSettingsTable.id, set: { ...body, footer: body.footer || null, updatedAt: sql`now()` } });
    res.json(await getSettings());
  });
  router.post("/page/test", async (_req, res) => { res.json(await testPage()); });
  router.post("/page/postings/:publicId", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    // text null: the standard text. Otherwise the version the admin picked, as they left it after editing.
    const body = parse(z.object({ text: z.string().transform(plainText).pipe(z.string().min(20).max(POST_MAX)).nullable(), when: z.enum(["now", "queue"]) }), req.body);
    await publishToPage(publicId, body.text, body.when);
    res.json({ ok: true });
  });
  router.post("/page/postings/:publicId/unqueue", async (req, res) => {
    await unqueuePagePost(parse(uuidParam, req.params).publicId);
    res.json({ ok: true });
  });
  router.get("/page/postings/:publicId/drafts", async (req, res) => { res.json(await draftsFor(parse(uuidParam, req.params).publicId)); });
  router.post("/page/postings/:publicId/drafts", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    await generateDrafts(publicId);
    res.json(await draftsFor(publicId));
  });

  router.get("/stats", async (_req, res) => { res.json(await shareStats()); });
  return router;
}

export function socialPublicRoutes(): Router {
  const router = Router();
  // One bucket for the whole site: behind the hosting proxy every visitor shares an address.
  const limit = rateLimit({ windowMs: 60_000, max: 1200, key: () => "visits" });
  router.post("/social/visits", limit, async (req, res) => {
    const body = parse(z.object({ publicId: z.uuid(), source: z.string().regex(SOURCE_RE) }), req.body);
    await recordVisit(body.publicId, body.source);
    res.status(204).end();
  });
  /** Preview picture of a posting, used by Facebook and Zalo and offered as a download to the admin. */
  router.get("/share-cards/:file", async (req, res) => {
    const id = /^([0-9a-f-]{36})\.png$/i.exec(String(req.params.file))?.[1];
    const png = id ? await postingCardImage(id) : null;
    if (!png) throw new HttpError(404, "Không tìm thấy ảnh.");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.type("png").send(png);
  });
  return router;
}
