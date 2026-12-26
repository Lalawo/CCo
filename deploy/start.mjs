// Start command for hosts that build the repository themselves instead of using the Dockerfile
// (for example Vibe Host's automatic mode, which runs `pnpm install`, `pnpm run build`, `pnpm start`).
// It does what deploy/start.sh does inside the Docker image, without needing psql:
//   1. default PORT to 8080 and serve the built web app from the API process,
//   2. bring the database up to date (same rules and bookkeeping table as deploy/migrate.sh),
//   3. start the API server.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

process.env.PORT ||= "8080";
process.env.NODE_ENV ||= "production";
const webDir = path.join(root, "artifacts/jobconnect/dist/public");
if (!process.env.STATIC_DIR && existsSync(path.join(webDir, "index.html"))) {
  process.env.STATIC_DIR = webDir;
}

const serverEntry = path.join(root, "artifacts/api-server/dist/index.mjs");
if (!existsSync(serverEntry)) {
  console.error(
    "start: artifacts/api-server/dist/index.mjs is missing. Run `pnpm run build` before `pnpm start`.",
  );
  process.exit(1);
}
if (!process.env.STATIC_DIR) {
  console.warn("start: web app not built (artifacts/jobconnect/dist/public); serving the API only");
}
if (!process.env.DATABASE_URL) {
  console.error("start: DATABASE_URL is required (connection string of the PostgreSQL service)");
  process.exit(1);
}

if ((process.env.RUN_MIGRATIONS ?? "on") !== "off") {
  await migrate();
}
await import(pathToFileURL(serverEntry).href);

async function migrate() {
  // pg is a dependency of lib/db; pnpm does not hoist it to the repository root.
  const require = createRequire(path.join(root, "lib/db/package.json"));
  const pg = require("pg");
  const dir = process.env.MIGRATIONS_DIR || path.join(root, "lib/db/drizzle");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

  // Wait for the database (it may start a little after the app on a fresh deployment).
  for (let i = 1; ; i++) {
    try {
      await client.connect();
      break;
    } catch (err) {
      if (i >= 30) {
        console.error(`migrate: cannot reach the database (${err.message})`);
        process.exit(1);
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  const one = async (sql, params) => (await client.query(sql, params)).rows[0];
  const isDone = async (name) =>
    Number((await one("select count(*) as n from cc_schema_migrations where name = $1", [name])).n) > 0;
  const markDone = (name) =>
    client.query("insert into cc_schema_migrations (name) values ($1) on conflict do nothing", [name]);
  const runFile = (file) => client.query(readFileSync(file, "utf8"));

  try {
    const tables = Number(
      (await one("select count(*) as n from information_schema.tables where table_schema = 'public'")).n,
    );
    await client.query(
      "create table if not exists cc_schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    if (tables === 0) {
      console.log("migrate: empty database, creating base schema");
      await client.query("begin");
      try {
        await runFile(path.join(dir, "0000_base_schema.sql"));
        await client.query("commit");
      } catch (err) {
        await client.query("rollback");
        throw err;
      }
    }
    // The base schema is only ever for an empty database, so it is marked as done either way.
    await markDone("0000_base_schema.sql");

    const files = readdirSync(dir).filter((f) => /^[0-9]{4}_.*\.sql$/.test(f)).sort();
    for (const f of files) {
      if (await isDone(f)) continue;
      console.log(`migrate: applying ${f}`);
      await runFile(path.join(dir, f));
      await markDone(f);
    }

    // Sample content, clearly labelled "[Mẫu]", so a new site is not empty. Loaded once; SEED_SAMPLE_DATA=off skips it.
    if (process.env.SEED_SAMPLE_DATA !== "off" && !(await isDone("sample-postings-1"))) {
      console.log("migrate: loading sample postings");
      await runFile(path.join(root, "deploy/sample-data.sql"));
      await markDone("sample-postings-1");
    }
    if (process.env.SEED_SAMPLE_DATA !== "off" && !(await isDone("sample-internships-1"))) {
      console.log("migrate: turning on sample internship content");
      await runFile(path.join(root, "deploy/sample-internships.sql"));
      await markDone("sample-internships-1");
    }
    console.log("migrate: database is up to date");
  } catch (err) {
    console.error(`migrate: ${err.message}`);
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}
