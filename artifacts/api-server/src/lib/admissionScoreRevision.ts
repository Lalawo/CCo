import { and, eq } from "drizzle-orm";
import { admissionScoresTable } from "@workspace/db/schema";

export async function lockAdmissionScoreRevision(
  tx: any,
  id: string,
  schoolId: number,
  expectedRevision: string,
) {
  const [row] = await tx.select().from(admissionScoresTable).where(and(
    eq(admissionScoresTable.id, id),
    eq(admissionScoresTable.schoolId, schoolId),
  )).for("update");
  if (!row) return { kind: "missing" as const };
  if (row.revision.toLowerCase() !== expectedRevision.toLowerCase()) {
    return { kind: "stale" as const };
  }
  return { kind: "matched" as const, row };
}