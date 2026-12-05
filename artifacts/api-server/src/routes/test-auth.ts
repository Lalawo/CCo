import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, simulatedTestAccountsTable } from "@workspace/db";

const router: IRouter = Router();

router.post("/auth/test-login", async (req, res): Promise<void> => {
  if (process.env.NODE_ENV === "production") {
    res.status(404).json({ error: "Endpoint kiểm thử không khả dụng." });
    return;
  }
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!email) {
    res.status(400).json({ error: "Email không hợp lệ" });
    return;
  }
  const [account] = await db.select()
    .from(simulatedTestAccountsTable)
    .where(and(eq(simulatedTestAccountsTable.email, email), eq(simulatedTestAccountsTable.active, true)));
  if (!account) {
    res.status(404).json({ error: "Email không tồn tại trong tập tài khoản kiểm thử" });
    return;
  }
  const isStudent = account.role === "STUDENT";
  res.json({
    simulated: true,
    id: `test-${account.id}`,
    email: account.email,
    fullName: account.fullName,
    avatar: null,
    role: account.role,
    tenantType: isStudent ? "SCHOOL" : null,
    tenantId: isStudent && account.schoolId ? String(account.schoolId) : null,
    tenantName: null,
    profileType: account.profileType,
    profileId: account.profileId,
    permissions: ["jobs.view", "internships.view", "applications.create", "applications.view", "profile.edit"],
  });
});

export default router;