// Bundles the TypeScript integration test (workspace packages included) and runs it with node:test.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
await build({
  entryPoints: ["src/recruitment/recruitment.integration.test.ts"], bundle: true, platform: "node", format: "cjs",
  outfile: ".test-dist/recruitment.test.cjs", logLevel: "warning", external: ["pg-native"],
});
const result = spawnSync(process.execPath, ["--test", ".test-dist/recruitment.test.cjs"], { stdio: "inherit" });
process.exit(result.status ?? 1);
