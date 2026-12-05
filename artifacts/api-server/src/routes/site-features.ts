import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, siteFeatureFlagsTable } from "@workspace/db";

const router: IRouter = Router();
const COMPANY_TOUR_KEY = "company_tour";
const CAREER_FAIR_KEY = "career_fair";
const DEVELOPMENT_KEY = "development";
const SOCIAL_MARKETING_KEY = "social_marketing";

router.get("/site-features", async (_req, res): Promise<void> => {
  const flags = await db.select()
    .from(siteFeatureFlagsTable)
    .where(eq(siteFeatureFlagsTable.key, COMPANY_TOUR_KEY));
  const [careerFair, development, socialMarketing] = await Promise.all([
    db.select().from(siteFeatureFlagsTable).where(eq(siteFeatureFlagsTable.key, CAREER_FAIR_KEY)),
    db.select().from(siteFeatureFlagsTable).where(eq(siteFeatureFlagsTable.key, DEVELOPMENT_KEY)),
    db.select().from(siteFeatureFlagsTable).where(eq(siteFeatureFlagsTable.key, SOCIAL_MARKETING_KEY)),
  ]);
  res.json({
    companyTourVisible: flags[0]?.enabled ?? false,
    careerFairVisible: careerFair[0]?.enabled ?? false,
    developmentVisible: development[0]?.enabled ?? false,
    socialMarketingVisible: socialMarketing[0]?.enabled ?? false,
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