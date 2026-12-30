/**
 * Runs every unit test of the web app and the API server (integration tests need a database and have their own runner).
 * Tests are bundled first, so they can import the same way the app does: "@/..." paths, JSON files, no file extensions.
 * Usage: node artifacts/run-unit-tests.mjs [part of a file name]
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { globSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const { build } = createRequire(path.join(here, "api-server/package.json"))("esbuild");
const wanted = process.argv[2] ?? "";
/**
 * Installed packages stay outside the bundle; our own workspace packages are TypeScript and go inside.
 * What a workspace package installed for itself is not visible from the test, so it is named by its full path.
 */
const installedPackages = (root) => ({
  name: "installed-packages",
  setup: (b) => b.onResolve({ filter: /^[^./]/ }, async (a) => {
    if (a.kind === "entry-point" || a.pluginData === "seen" || a.path.startsWith("@/") || a.path.startsWith("@workspace/")) return undefined;
    if (a.path.startsWith("node:") || a.importer.startsWith(root + path.sep)) return { path: a.path, external: true };
    const found = await b.resolve(a.path, { kind: a.kind, resolveDir: a.resolveDir, importer: a.importer, pluginData: "seen" });
    return { path: found.path || a.path, external: true };
  }),
});
let failed = false;
for (const name of ["jobconnect", "api-server"]) {
  const root = path.join(here, name), out = path.join(root, ".test-dist", "unit");
  const tests = globSync("src/**/*.test.{js,ts,tsx}", { cwd: root }).filter((f) => !f.includes(".integration.") && f.includes(wanted));
  if (!tests.length) continue;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  // Each test keeps its place in the tree and "import.meta.url", because some of them read source files next to them.
  await Promise.all(tests.map((file) => build({
    absWorkingDir: root, entryPoints: [file], outfile: path.join(out, `${file.replace(/[\\/]/g, "__")}.mjs`), bundle: true, platform: "node", format: "esm", logLevel: "error", jsx: "automatic",
    alias: { "@": path.join(root, "src") }, plugins: [installedPackages(root)], define: { "import.meta.url": JSON.stringify(`file://${path.join(root, file)}`), "import.meta.dirname": JSON.stringify(path.dirname(path.join(root, file))) },
  })));
  const result = spawnSync(process.execPath, ["--test", ...globSync("*.mjs", { cwd: out }).map((f) => path.join(out, f))], { cwd: root, stdio: "inherit" });
  if (result.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
