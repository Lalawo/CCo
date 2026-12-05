import { readFile } from "node:fs/promises";
import { pool } from "@workspace/db";

// Deliberately not wired to startup or deployment: opt-in development migration only.
async function main() {
  if (process.argv.slice(2).join(" ") !== "--apply-development"
    || process.env.NODE_ENV !== "development"
    || process.env.REPLIT_DEPLOYMENT) {
    throw new Error("Requires NODE_ENV=development and --apply-development outside deployment.");
  }
  const migration = await readFile(
    new URL("../../lib/db/drizzle/0001_admission_source_host_management.sql", import.meta.url),
    "utf8",
  );
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{ productionNamed: boolean }>(
      `SELECT current_database() ~* '(^|[_-])(prod|production)([_-]|$)' AS "productionNamed"`,
    );
    if (result.rows[0]?.productionNamed) throw new Error("Refusing a production-named database.");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('admission-source-host-management:migration'))");
    await client.query(migration);
    await client.query("COMMIT");
    console.log("Development-only admission source host migration applied.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

main().catch((error: unknown) => {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "guard-or-file-error";
  console.error(`Admission source host migration refused or failed (${code}); database details withheld.`);
  process.exitCode = 1;
}).finally(() => pool.end());