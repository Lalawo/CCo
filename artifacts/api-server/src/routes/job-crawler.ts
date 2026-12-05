import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, jobCrawlerSourcesTable, jobsTable } from "@workspace/db";
import { getCrawlerDashboard, startCrawler } from "../services/job-crawler";

const router: IRouter = Router();

router.get("/admin/job-crawler", async (_req, res): Promise<void> => {
  res.json(await getCrawlerDashboard());
});

router.put("/admin/job-crawler/sources/:key", async (req, res): Promise<void> => {
  const key = Array.isArray(req.params.key) ? req.params.key[0] : req.params.key;
  if (typeof req.body?.enabled !== "boolean") {
    res.status(400).json({ error: "enabled phải là boolean" });
    return;
  }
  const [source] = await db.select().from(jobCrawlerSourcesTable).where(eq(jobCrawlerSourcesTable.key, key)).limit(1);
  if (!source) {
    res.status(404).json({ error: "Không tìm thấy nguồn crawl" });
    return;
  }
  if (req.body.enabled && source.policyStatus !== "allowed") {
    res.status(409).json({ error: source.policyNote || "Nguồn chưa cho phép crawl tự động" });
    return;
  }
  const [updated] = await db.update(jobCrawlerSourcesTable).set({ enabled: req.body.enabled, updatedAt: new Date() })
    .where(eq(jobCrawlerSourcesTable.key, key)).returning();
  res.json(updated);
});

router.put("/admin/job-crawler/sources/:key/settings", async (req, res): Promise<void> => {
  const key = Array.isArray(req.params.key) ? req.params.key[0] : req.params.key;
  const maxJobs = Number(req.body?.maxJobs);
  const approvalMode = req.body?.approvalMode;
  if (!Number.isInteger(maxJobs) || maxJobs < 0 || maxJobs > 10000) {
    res.status(400).json({ error: "Giới hạn tin phải là số nguyên từ 0 đến 10.000" });
    return;
  }
  if (approvalMode !== "automatic" && approvalMode !== "manual") {
    res.status(400).json({ error: "Chế độ duyệt phải là automatic hoặc manual" });
    return;
  }
  const [updated] = await db.update(jobCrawlerSourcesTable)
    .set({ maxJobs, approvalMode, updatedAt: new Date() })
    .where(eq(jobCrawlerSourcesTable.key, key)).returning();
  if (!updated) {
    res.status(404).json({ error: "Không tìm thấy nguồn crawl" });
    return;
  }
  res.json(updated);
});

router.patch("/admin/job-crawler/jobs/:id/review", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = Number(rawId);
  const decision = req.body?.decision;
  if (!Number.isInteger(id) || (decision !== "approve" && decision !== "reject")) {
    res.status(400).json({ error: "Yêu cầu duyệt không hợp lệ" });
    return;
  }
  const [updated] = await db.update(jobsTable)
    .set({ status: decision === "approve" ? "active" : "inactive", updatedAt: new Date() })
    .where(eq(jobsTable.id, id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Không tìm thấy tin tuyển dụng" });
    return;
  }
  res.json(updated);
});

router.post("/admin/job-crawler/run", async (req, res): Promise<void> => {
  const sourceKey = typeof req.body?.sourceKey === "string" ? req.body.sourceKey : "";
  if (!sourceKey) {
    res.status(400).json({ error: "sourceKey là bắt buộc" });
    return;
  }
  try {
    res.status(202).json(await startCrawler(sourceKey));
  } catch (error) {
    req.log.warn({ sourceKey, error: error instanceof Error ? error.message : error }, "Job crawler run failed");
    res.status(422).json({ error: error instanceof Error ? error.message : "Không thể chạy crawler" });
  }
});

export default router;