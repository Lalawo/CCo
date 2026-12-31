import express, { type Express } from "express";
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import compression from "compression";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import router from "./routes";
import { logger } from "./lib/logger";
import { clerkPublishableKey } from "./lib/clerk-config";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import { siteFiles } from "./lib/site-files";
import { precompressedAssets } from "./middlewares/precompressedAssets";
import { apiSecurityMiddleware } from "./middlewares/apiSecurity";
import { adminAudit } from "./middlewares/adminAudit";
import { measureLatency } from "./recruitment/analytics-recording";
import { reportCache } from "./recruitment/analytics-reuse";
import { withPostingMeta } from "./recruitment/share-card";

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

app.use("/api", measureLatency);
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
// JSON and HTML shrink to roughly a fifth. Not every host puts a compressing proxy in front of the app.
app.use(compression());
// Production must name the web origins allowed to call the API with cookies (comma-separated).
// Without the variable the previous behaviour stays (any origin), which is only acceptable in development.
const allowedOrigins = (process.env["CORS_ALLOWED_ORIGINS"] ?? "").split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors({ credentials: true, origin: allowedOrigins.length ? allowedOrigins : true }));
// Website documents contain several long-form pages; retain legacy limits elsewhere.
app.use("/api/admin/website", express.json({ limit: "12mb" }));
app.use("/api/education/schools", express.json({ limit: "2mb" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const clerk = clerkMiddleware((req) => ({
  publishableKey: clerkPublishableKey(getClerkProxyHost(req)),
}));
// Only API calls need a session. Running Clerk on page requests would answer every first visit with a
// handshake redirect (307) before the page shell, which the browser-side Clerk already handles itself.
app.use((req, res, next) => {
  if (req.path === "/api" || req.path.startsWith("/api/")) {
    clerk(req, res, next);
    return;
  }
  next();
});

app.use(
  ["/api/discovery-content", "/api/admin/discovery-content"],
  (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  },
);
app.use("/api", apiSecurityMiddleware, adminAudit());
// Behind the check for platform admins above.
app.use("/api/admin/analytics", reportCache());
app.use("/api", router);

// Single-container deployments set STATIC_DIR to the built web app so one process serves both the
// interface and the API. Unset (the default) keeps the API-only behaviour used behind a path router.
const staticDir = process.env["STATIC_DIR"];
if (staticDir && existsSync(path.join(staticDir, "index.html"))) {
  const root = path.resolve(staticDir);
  app.use(siteFiles(root));
  app.use(precompressedAssets(root));
  app.use(
    express.static(root, {
      index: false,
      setHeaders(res, filePath) {
        // Vite fingerprints everything under /assets, so it can be cached for good.
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          // Logos and pictures keep their name when replaced, so they are only kept for a day.
          res.setHeader("Cache-Control", "public, max-age=86400");
        }
      },
    }),
  );
  // Values the browser needs at run time. Only public values belong here.
  const runtimeEnv = JSON.stringify({
    clerkPublishableKey: process.env["CLERK_PUBLISHABLE_KEY"]?.trim() ?? "",
    clerkProxyUrl: process.env["CLERK_PROXY_URL"] ?? "",
  }).replace(/</g, "\\u003c");
  const indexHtml = readFileSync(path.join(root, "index.html"), "utf8").replace(
    "<head>",
    `<head><script>window.__CCO_ENV__=${runtimeEnv}</script>`,
  );
  app.get(/^\/(?!api(?:\/|$)).*/, async (req, res) => {
    // A missing fingerprinted file must not come back as the page shell.
    if (req.path.startsWith("/assets/")) {
      res.status(404).type("text/plain").send("Not found");
      return;
    }
    res.setHeader("Cache-Control", "no-cache");
    // Facebook and Zalo do not run scripts, so a posting's preview has to be in the page itself.
    const html = await withPostingMeta(indexHtml, req.path).catch((err) => {
      logger.error({ err }, "posting preview tags failed");
      return indexHtml;
    });
    res.type("html").send(html);
  });
}

export default app;
