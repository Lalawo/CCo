import { Router, type IRouter, type Request, type Response } from "express";
import { z } from "zod/v4";
import { FREQUENCIES } from "../services/crawler-schedule";
import {
  addSource, approvePending, CrawlerError, getCrawlerDashboard, removeSource, reviewPending, saveAutoApproval, saveConfig,
  startCrawler, startSelected, stopCrawler,
} from "../services/job-crawler";

const router: IRouter = Router();

const Config = z.object({
  scheduleEnabled: z.boolean(),
  frequency: z.enum(FREQUENCIES),
  runHour: z.int().min(0).max(23),
  runMinute: z.int().min(0).max(59),
  weekday: z.int().min(1).max(7),
  monthDay: z.int().min(1).max(28),
  sources: z.array(z.object({ key: z.string().max(253), enabled: z.boolean(), maxJobs: z.int("Số tin mỗi lượt phải từ 1 đến 10.000.").min(1, "Số tin mỗi lượt phải từ 1 đến 10.000.").max(10_000, "Số tin mỗi lượt phải từ 1 đến 10.000.") })).max(100),
});
const AutoApproval = z.object({
  autoApprove: z.boolean(),
  autoMinDescription: z.int("Độ dài mô tả phải từ 0 đến 5.000 ký tự.").min(0, "Độ dài mô tả phải từ 0 đến 5.000 ký tự.").max(5000, "Độ dài mô tả phải từ 0 đến 5.000 ký tự."),
  autoRequireCompany: z.boolean(),
  autoRequireProvince: z.boolean(),
  autoRequireIndustry: z.boolean(),
  autoBlockedKeywords: z.array(z.string().trim().min(2, "Mỗi từ khóa cần ít nhất 2 ký tự.").max(100)).max(100),
  applyNow: z.boolean().default(false),
});
const NewSource = z.object({ name: z.string().trim().min(1, "Hãy nhập tên trang web.").max(100), url: z.string().trim().min(1, "Hãy nhập địa chỉ trang web.").max(2000) });

/** Known problems go back to the admin in words; anything else is a server fault and reaches the error handler. */
const handle = (work: (req: Request) => Promise<unknown>, status = 200) => async (req: Request, res: Response): Promise<void> => {
  try { res.status(status).json((await work(req)) ?? { ok: true }); }
  catch (error) {
    if (error instanceof z.ZodError) res.status(400).json({ error: error.issues[0]?.message ?? "Dữ liệu không hợp lệ." });
    else if (error instanceof CrawlerError) res.status(error.status).json({ error: error.message });
    else {
      req.log?.error({ err: error }, "Job crawler request failed");
      res.status(500).json({ error: "Hệ thống gặp lỗi. Hãy thử lại sau ít phút." });
    }
  }
};
const keyOf = (req: Request) => String(req.params["key"]);

router.get("/admin/job-crawler", handle(() => getCrawlerDashboard()));
router.put("/admin/job-crawler/config", handle((req) => saveConfig(Config.parse(req.body))));
router.put("/admin/job-crawler/auto-approval", handle(async (req) => {
  const { applyNow, ...values } = AutoApproval.parse(req.body);
  return { approved: await saveAutoApproval(values, applyNow) };
}));

router.post("/admin/job-crawler/sources", handle((req) => {
  const { name, url } = NewSource.parse(req.body);
  return addSource(name, /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`);
}, 201));
router.delete("/admin/job-crawler/sources/:key", handle((req) => removeSource(keyOf(req))));
router.post("/admin/job-crawler/sources/:key/run", handle((req) => startCrawler(keyOf(req)), 202));
router.post("/admin/job-crawler/sources/:key/stop", handle((req) => stopCrawler(keyOf(req))));
router.post("/admin/job-crawler/run", handle(() => startSelected("manual"), 202));

router.post("/admin/job-crawler/approve-all", handle(async (req) => {
  const { onlyEligible } = z.object({ onlyEligible: z.boolean() }).parse(req.body);
  return { approved: await approvePending({ onlyEligible }) };
}));
router.patch("/admin/job-crawler/jobs/:id/review", handle(async (req) => {
  const { id, decision } = z.object({ id: z.coerce.number().int().positive(), decision: z.enum(["approve", "reject"]) }).parse({ ...req.body, id: req.params["id"] });
  if (!(await reviewPending(id, decision))) throw new CrawlerError(404, "Tin này không còn trong hàng chờ duyệt.");
}));

export default router;
