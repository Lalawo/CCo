import { db, schoolMembershipsTable, schoolsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

// Operator-only bootstrap. This command must not be exposed as a web route.
const [userId, schoolIdRaw, role] = process.argv.slice(2).filter(arg => arg !== "--");
const schoolId = Number(schoolIdRaw);
const roles = new Set([
  "SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER",
  "ACADEMIC_OFFICER", "FINANCE_OFFICER", "VIEWER",
]);
if (!userId?.startsWith("user_") || !Number.isSafeInteger(schoolId) || schoolId <= 0 || !roles.has(role)) {
  console.error("Usage: pnpm --filter @workspace/scripts grant:school -- <Clerk user_ID> <numeric school ID> <ROLE>");
  process.exit(2);
}

const [school] = await db.select({ id: schoolsTable.id, code: schoolsTable.code })
  .from(schoolsTable).where(eq(schoolsTable.id, schoolId)).limit(1);
if (!school) {
  console.error("School not found; nothing granted.");
  process.exit(1);
}

await db.insert(schoolMembershipsTable).values({ userId, schoolId, role })
  .onConflictDoNothing();
console.log(`Membership recorded for school ${school.code ?? schoolId}, role ${role}.`);