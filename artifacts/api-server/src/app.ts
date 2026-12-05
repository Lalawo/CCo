import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import router from "./routes";
import { logger } from "./lib/logger";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import { apiSecurityMiddleware } from "./middlewares/apiSecurity";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
// Production must name the web origins allowed to call the API with cookies (comma-separated).
// Without the variable the previous behaviour stays (any origin), which is only acceptable in development.
const allowedOrigins = (process.env["CORS_ALLOWED_ORIGINS"] ?? "").split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors({ credentials: true, origin: allowedOrigins.length ? allowedOrigins : true }));
// Website documents contain several long-form pages; retain legacy limits elsewhere.
app.use("/api/admin/website", express.json({ limit: "12mb" }));
app.use("/api/education/schools", express.json({ limit: "2mb" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

app.use(
  ["/api/discovery-content", "/api/admin/discovery-content"],
  (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  },
);
app.use("/api", apiSecurityMiddleware, router);

export default app;
