// Bundles the TypeScript integration tests (workspace packages included) and runs them with node:test, one after the other
// (they share one disposable database).
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
const tests = ["recruitment/social", "recruitment/recruitment", "recruitment/internship", "recruitment/internship-requests", "recruitment/internship-listings", "recruitment/internship-samples", "recruitment/match", "recruitment/role-workflows", "recruitment/org-events", "recruitment/admissions", "recruitment/admissions-editor", "recruitment/analytics", "recruitment/analytics-dimensions", "recruitment/analytics-model", "recruitment/school-analytics", "recruitment/growth-analytics", "recruitment/market-analytics", "recruitment/customer-analytics", "services/job-crawler"];
for (const name of tests) {
  await build({
    entryPoints: [`src/${name}.integration.test.ts`], bundle: true, platform: "node", format: "cjs",
    outfile: `.test-dist/${name}.test.cjs`, logLevel: "warning", external: ["pg-native"], loader: { ".ttf": "base64", ".wasm": "base64" },
  });
}
for (const name of tests) {
  const result = spawnSync(process.execPath, ["--test", `.test-dist/${name}.test.cjs`], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
