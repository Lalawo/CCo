import { Router, type IRouter } from "express";
import { checkSignIn, onWrongDomain, type SignInStatus } from "../lib/clerk-status";
import { getClerkProxyHost } from "../middlewares/clerkProxyMiddleware";

const router: IRouter = Router();
let cached: { at: number; result: Promise<SignInStatus> } | null = null;

/** Tells visitors and the operator why sign-in is unavailable. Clerk is asked at most once a minute, whoever calls. */
router.get("/auth/status", async (req, res) => {
  if (!cached || Date.now() - cached.at > 60_000) cached = { at: Date.now(), result: checkSignIn(process.env) };
  const status = await cached.result;
  const problems = onWrongDomain(process.env, getClerkProxyHost(req)) ? ["wrong_domain", ...status.problems] : status.problems;
  res.setHeader("Cache-Control", "no-store");
  res.json({ ...status, ok: !problems.length, problems });
});

export default router;
