import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // PostgreSQL compiles larger queries before running them (JIT). Our reports read thousands of rows, not millions, so compiling took
  // several times as long as the query itself. A server that does not know the setting just keeps its own way.
  onConnect: async (client) => { await client.query("set jit = off").catch(() => {}); },
});
export const db = drizzle(pool, { schema });

export * from "./schema";
