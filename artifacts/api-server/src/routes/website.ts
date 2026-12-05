import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, websiteConfigurationTable as table } from "@workspace/db";
import { requireDiscoveryContentSuperAdmin } from "../middlewares/discoveryContentAdmin";
import { initialWebsiteDocument, websiteDocumentSchema, websiteSaveSchema, websitePublishSchema, websiteDocumentIssues, toPublicWebsiteDocument } from "../lib/website-document";

export function createWebsiteRouter(key = "main"): IRouter {
const router: IRouter = Router();
const KEY = key;
const admin = requireDiscoveryContentSuperAdmin();
const adminState = (row: typeof table.$inferSelect) => ({
  revision: row.revision, publishedRevision: row.publishedRevision, draft: websiteDocumentSchema.parse(row.draft),
  updatedAt: row.updatedAt.toISOString(), publishedAt: row.publishedAt?.toISOString() ?? null,
});

router.get("/website", async (_req, res) => {
  const [row] = await db.select().from(table).where(eq(table.id, KEY));
  const document = row ? websiteDocumentSchema.parse(row.published) : initialWebsiteDocument();
  // Private pages and unapproved testimonials never leave the server on the public endpoint.
  res.setHeader("Cache-Control", "no-store");
  res.json({
    revision: row?.publishedRevision ?? 0, publishedAt: row?.publishedAt?.toISOString() ?? null,
    document: toPublicWebsiteDocument(document),
  });
});

router.get("/admin/website", admin, async (_req, res) => {
  const document = initialWebsiteDocument();
  await db.insert(table).values({ id: KEY, draft: document, published: document }).onConflictDoNothing();
  const [row] = await db.select().from(table).where(eq(table.id, KEY));
  res.setHeader("Cache-Control", "no-store");
  res.json(adminState(row));
});

router.put("/admin/website", admin, async (req, res) => {
  const parsed = websiteSaveSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Nội dung website không hợp lệ.", details: parsed.error.flatten() }); return; }
  const { revision, document } = parsed.data;
  const issues = websiteDocumentIssues(document);
  if (issues.length) { res.status(400).json({ error: issues.join(" ") }); return; }
  const initial = initialWebsiteDocument();
  await db.insert(table).values({ id: KEY, draft: initial, published: initial }).onConflictDoNothing();
  const [row] = await db.update(table).set({ draft: document, revision: revision + 1, updatedAt: new Date() })
    .where(and(eq(table.id, KEY), eq(table.revision, revision))).returning();
  if (!row) { res.status(409).json({ error: "Một quản trị viên khác đã cập nhật. Tải bản mới trước khi lưu." }); return; }
  res.json(adminState(row));
});

router.post("/admin/website/publish", admin, async (req, res) => {
  const parsed = websitePublishSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Phiên bản xuất bản không hợp lệ." }); return; }
  const { revision } = parsed.data;
  const [current] = await db.select().from(table).where(eq(table.id, KEY));
  if (!current || current.revision !== revision) { res.status(409).json({ error: "Bản nháp đã thay đổi. Tải lại trước khi xuất bản." }); return; }
  const document = websiteDocumentSchema.parse(current.draft);
  const issues = websiteDocumentIssues(document, true);
  if (issues.length) { res.status(400).json({ error: issues.join(" ") }); return; }
  const [row] = await db.update(table).set({
    published: document, revision: revision + 1, publishedRevision: revision + 1,
    updatedAt: new Date(), publishedAt: new Date(),
  }).where(and(eq(table.id, KEY), eq(table.revision, revision))).returning();
  if (!row) { res.status(409).json({ error: "Bản nháp đã thay đổi. Vui lòng tải lại." }); return; }
  res.json(adminState(row));
});
return router;
}
export default createWebsiteRouter();