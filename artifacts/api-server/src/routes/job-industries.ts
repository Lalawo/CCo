import { Router, type IRouter } from "express";
import { and, asc, count, eq } from "drizzle-orm";
import { companiesTable, db, internshipsTable, jobIndustriesTable, jobsTable } from "@workspace/db";
import { publicJobCondition } from "../services/job-visibility";

const router: IRouter = Router();

router.get("/job-industries", async (req, res): Promise<void> => {
  const includeInactive = req.query.includeInactive === "true";
  const rows = await db.select({
    id: jobIndustriesTable.id,
    label: jobIndustriesTable.label,
    slug: jobIndustriesTable.slug,
    active: jobIndustriesTable.active,
    sortOrder: jobIndustriesTable.sortOrder,
    count: count(jobsTable.id),
  }).from(jobIndustriesTable)
    .leftJoin(jobsTable, and(eq(jobsTable.industry, jobIndustriesTable.label), publicJobCondition))
    .where(includeInactive ? undefined : eq(jobIndustriesTable.active, true))
    .groupBy(jobIndustriesTable.id)
    .orderBy(asc(jobIndustriesTable.sortOrder), asc(jobIndustriesTable.label));
  res.json(rows.map(row => ({ ...row, count: Number(row.count) })));
});

router.post("/admin/job-industries", async (req, res): Promise<void> => {
  const label = typeof req.body?.label === "string" ? req.body.label.trim() : "";
  const slug = typeof req.body?.slug === "string" ? req.body.slug.trim() : "";
  if (!label || !slug) {
    res.status(400).json({ error: "Tên và slug ngành nghề là bắt buộc" });
    return;
  }
  try {
    const [created] = await db.insert(jobIndustriesTable).values({
      label, slug, active: true,
      sortOrder: Number.isInteger(req.body?.sortOrder) ? req.body.sortOrder : 0,
    }).returning();
    res.status(201).json({ ...created, count: 0 });
  } catch {
    res.status(409).json({ error: "Tên hoặc slug ngành nghề đã tồn tại" });
  }
});

router.patch("/admin/job-industries/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "ID ngành nghề không hợp lệ" });
    return;
  }
  const values: { label?: string; slug?: string; active?: boolean; sortOrder?: number; updatedAt: Date } = { updatedAt: new Date() };
  if (typeof req.body?.label === "string" && req.body.label.trim()) values.label = req.body.label.trim();
  if (typeof req.body?.slug === "string" && req.body.slug.trim()) values.slug = req.body.slug.trim();
  if (typeof req.body?.active === "boolean") values.active = req.body.active;
  if (Number.isInteger(req.body?.sortOrder)) values.sortOrder = req.body.sortOrder;
  const [existing] = await db.select().from(jobIndustriesTable).where(eq(jobIndustriesTable.id, id)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Không tìm thấy ngành nghề" });
    return;
  }
  const updated = await db.transaction(async tx => {
    const [row] = await tx.update(jobIndustriesTable).set(values).where(eq(jobIndustriesTable.id, id)).returning();
    if (values.label && values.label !== existing.label) {
      await Promise.all([
        tx.update(jobsTable).set({ industry: values.label }).where(eq(jobsTable.industry, existing.label)),
        tx.update(internshipsTable).set({ industry: values.label }).where(eq(internshipsTable.industry, existing.label)),
        tx.update(companiesTable).set({ industry: values.label }).where(eq(companiesTable.industry, existing.label)),
      ]);
    }
    return row;
  });
  if (!updated) {
    res.status(404).json({ error: "Không tìm thấy ngành nghề" });
    return;
  }
  res.json(updated);
});

router.delete("/admin/job-industries/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = Number(rawId);
  const [industry] = await db.select().from(jobIndustriesTable).where(eq(jobIndustriesTable.id, id)).limit(1);
  if (!industry) {
    res.status(404).json({ error: "Không tìm thấy ngành nghề" });
    return;
  }
  const [usage] = await db.select({ value: count() }).from(jobsTable).where(eq(jobsTable.industry, industry.label));
  if (Number(usage.value) > 0) {
    res.status(409).json({ error: `Ngành nghề đang được dùng bởi ${usage.value} tin tuyển dụng. Hãy ẩn thay vì xóa.` });
    return;
  }
  const [companies] = await db.select({ value: count() }).from(companiesTable).where(eq(companiesTable.industryId, id));
  if (Number(companies.value) > 0) {
    res.status(409).json({ error: `Ngành nghề đang được dùng bởi ${companies.value} doanh nghiệp. Hãy ẩn thay vì xóa.` });
    return;
  }
  await db.delete(jobIndustriesTable).where(eq(jobIndustriesTable.id, id));
  res.sendStatus(204);
});

export default router;