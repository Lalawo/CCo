import { eq } from "drizzle-orm";
import { jobsTable } from "@workspace/db";

export const publicJobCondition = eq(jobsTable.status, "active");