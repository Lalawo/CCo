import { sql } from "drizzle-orm";
import { schoolMembershipsTable } from "@workspace/db";

/** A locked account keeps its roles in the table but may not use them: every membership check must include this. */
export const membershipAccountActive = sql`not exists (select 1 from users locked where locked.auth_provider_id = ${schoolMembershipsTable.userId} and locked.status <> 'active')`;
