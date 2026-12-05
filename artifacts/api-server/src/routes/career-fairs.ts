import { Router, type IRouter } from "express";
import { eq, gte } from "drizzle-orm";
import { db, careerFairsTable } from "@workspace/db";
import {
  CreateCareerFairBody,
  GetCareerFairParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/career-fairs", async (_req, res): Promise<void> => {
  const fairs = await db
    .select()
    .from(careerFairsTable)
    .orderBy(careerFairsTable.startDate);
  res.json(fairs);
});

router.post("/career-fairs", async (req, res): Promise<void> => {
  const parsed = CreateCareerFairBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [fair] = await db.insert(careerFairsTable).values(parsed.data).returning();
  res.status(201).json(fair);
});

router.get("/career-fairs/:id", async (req, res): Promise<void> => {
  const params = GetCareerFairParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [fair] = await db.select().from(careerFairsTable).where(eq(careerFairsTable.id, params.data.id));
  if (!fair) {
    res.status(404).json({ error: "Career fair not found" });
    return;
  }
  res.json(fair);
});

export default router;
