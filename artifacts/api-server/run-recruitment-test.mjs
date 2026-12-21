// Bundles the TypeScript integration tests (workspace packages included) and runs them with node:test, one after the other
// (they share one disposable database).
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
const tests = ["recruitment", "internship", "admissions"];
for (const name of tests) {
  await build({
    entryPoints: [`src/recruitment/${name}.integration.test.ts`], bundle: true, platform: "node", format: "cjs",
    outfile: `.test-dist/${name}.test.cjs`, logLevel: "warning", external: ["pg-native"],
  });
}
for (const name of tests) {
  const result = spawnSync(process.execPath, ["--test", `.test-dist/${name}.test.cjs`], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
