import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, siteFeatureFlagsTable } from "@workspace/db";

const router: IRouter = Router();
const COMPANY_TOUR_KEY = "company_tour";
const CAREER_FAIR_KEY = "career_fair";
const DEVELOPMENT_KEY = "development";
const SOCIAL_MARKETING_KEY = "social_marketing";

router.get("/site-features", async (_req, res): Promise<void> => {
  const flags = await db.select().from(siteFeatureFlagsTable);
  const enabled = (key: string) => flags.find((flag) => flag.key === key)?.enabled ?? false;
  res.json({
    companyTourVisible: enabled(COMPANY_TOUR_KEY),
    careerFairVisible: enabled(CAREER_FAIR_KEY),
    developmentVisible: enabled(DEVELOPMENT_KEY),
    socialMarketingVisible: enabled(SOCIAL_MARKETING_KEY),
  });
});

router.put("/admin/site-features/company-tour", async (req, res): Promise<void> => {
  if (typeof req.body?.enabled !== "boolean") {
    res.status(400).json({ error: "enabled phải là boolean" });
    return;
  }
  const [flag] = await db.insert(siteFeatureFlagsTable)
    .values({ key: COMPANY_TOUR_KEY, enabled: req.body.enabled })
    .onConflictDoUpdate({
      target: siteFeatureFlagsTable.key,
      set: { enabled: req.body.enabled, updatedAt: new Date() },
    })
    .returning();
  res.json({ companyTourVisible: flag.enabled });
});

async function updateFlag(req: any, res: any, key: string, field: string): Promise<void> {
  if (typeof req.body?.enabled !== "boolean") {
    res.status(400).json({ error: "enabled phải là boolean" });
    return;
  }
  const [flag] = await db.insert(siteFeatureFlagsTable)
    .values({ key, enabled: req.body.enabled })
    .onConflictDoUpdate({
      target: siteFeatureFlagsTable.key,
      set: { enabled: req.body.enabled, updatedAt: new Date() },
    })
    .returning();
  res.json({ [field]: flag.enabled });
}

router.put("/admin/site-features/career-fair", (req, res) => updateFlag(req, res, CAREER_FAIR_KEY, "careerFairVisible"));
router.put("/admin/site-features/development", (req, res) => updateFlag(req, res, DEVELOPMENT_KEY, "developmentVisible"));
router.put("/admin/site-features/social-marketing", (req, res) => updateFlag(req, res, SOCIAL_MARKETING_KEY, "socialMarketingVisible"));

export default router;