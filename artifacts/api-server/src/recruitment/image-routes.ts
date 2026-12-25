import { createHash } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import express, { Router, type RequestHandler } from "express";
import { z } from "zod/v4";
import { db, uploadedImagesTable } from "@workspace/db";
import { imageType } from "../services/crawler-fetch";
import { HttpError, parse } from "./http";
import { userOf, type createAuth } from "./identity";

const MAX_MB = 3;
const MAX_PER_DAY = 40;

/** A picture a profile may point to: uploaded here, copied by the job crawler, shipped with the site, or on another https site. */
export const imageAddress = z.union([
  z.string().regex(/^\/api\/v2\/images\/[0-9a-f]{64}$/),
  z.string().regex(/^\/api\/companies\/\d+\/logo\?v=[0-9a-f]{12}$/),
  z.string().regex(/^\/logos\/[a-z0-9/-]+\.png$/),
  z.url({ protocol: /^https$/ }).max(500),
]);

const readRaw = express.raw({ type: () => true, limit: MAX_MB * 1024 * 1024 });
const readImage: RequestHandler = (req, res, next) =>
  readRaw(req, res, (err?: any) => next(err?.type === "entity.too.large" ? new HttpError(413, `Ảnh lớn hơn ${MAX_MB} MB. Hãy chọn ảnh nhỏ hơn.`) : err));

/** Any signed-in account may upload, because a company or school needs its logo before it is approved. */
export function imageRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const t = uploadedImagesTable;

  router.get("/images/:id", async (req, res) => {
    const { id } = parse(z.object({ id: z.string().regex(/^[0-9a-f]{64}$/) }), req.params);
    const [image] = await db.select({ data: t.data, contentType: t.contentType }).from(t).where(eq(t.id, id));
    if (!image) throw new HttpError(404, "Không tìm thấy ảnh.");
    res.set({ "Content-Type": image.contentType, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" }).send(image.data);
  });

  router.post("/images", auth.requireUser, readImage, async (req, res) => {
    const contentType = Buffer.isBuffer(req.body) ? imageType(req.body) : null;
    if (!contentType) throw new HttpError(400, "Tệp này không phải ảnh PNG, JPG, WebP hoặc GIF.");
    const data = req.body as Buffer;
    const user = userOf(res);
    const id = createHash("sha256").update(data).digest("hex");
    const [today] = await db.select({ n: sql<number>`count(*)::int` }).from(t).where(and(eq(t.createdBy, user.id), sql`${t.createdAt} > now() - interval '1 day'`));
    if (today!.n >= MAX_PER_DAY) throw new HttpError(429, "Bạn đã tải nhiều ảnh trong ngày. Vui lòng thử lại vào ngày mai.");
    await db.insert(t).values({ id, contentType, data, createdBy: user.id }).onConflictDoNothing();
    res.status(201).json({ url: `/api/v2/images/${id}` });
  });

  return router;
}
