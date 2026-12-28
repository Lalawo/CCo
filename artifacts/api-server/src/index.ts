import app from "./app";
import { logger } from "./lib/logger";
import { startLatencyRecorder } from "./recruitment/analytics-recording";
import { startUptimeMonitor } from "./recruitment/analytics-tracking";
import { startJobAlertWorker } from "./recruitment/alert-worker";
import { clerkConfigProblems } from "./lib/clerk-config";
import { runSuperAdminBootstrap } from "./lib/super-admin-bootstrap";
import { startCrawlerScheduler } from "./services/job-crawler";

// Hosts that start the container without PORT (some PaaS panels) fall back to 8080, the port the
// Docker image exposes.
const rawPort = process.env["PORT"] || "8080";

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  startJobAlertWorker(logger);
  startUptimeMonitor(logger, port);
  startLatencyRecorder(logger);
  startCrawlerScheduler(logger);
  for (const problem of clerkConfigProblems()) logger.error(`sign-in will not work: ${problem}`);
  void runSuperAdminBootstrap(logger);
});
