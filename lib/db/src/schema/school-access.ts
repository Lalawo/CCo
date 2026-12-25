import { sql } from "drizzle-orm";
import { bigint, bigserial, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./recruitment";
import { schoolsTable } from "./schools";

export const schoolMembershipsTable = pgTable("school_memberships", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  userId: text("user_id").notNull(),
  role: text("role").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [uniqueIndex("school_memberships_user_school_role").on(table.userId, table.schoolId, table.role)]);

/** A school account asks to manage a school; it gets a membership only once a platform admin approves. */
export const schoolAccessRequestsTable = pgTable("school_access_requests", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id, { onDelete: "cascade" }),
  position: text("position").notNull(),
  phone: text("phone").notNull(),
  note: text("note"),
  /** Shown to the reviewer; copied to the school only on approval. */
  logo: text("logo"),
  coverImage: text("cover_image"),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  decisionNote: text("decision_note"),
  decidedBy: bigint("decided_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("school_access_requests_one_pending").on(t.userId).where(sql`${t.status} = 'pending'`),
  index("school_access_requests_status").on(t.status, t.createdAt),
]);

export const auditLogsTable = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").references(() => schoolsTable.id),
  actorUserId: text("actor_user_id"),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  action: text("action").notNull(),
  beforeJson: jsonb("before_json"),
  afterJson: jsonb("after_json"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSchoolMembershipSchema = createInsertSchema(schoolMembershipsTable).omit({ id: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogsTable).omit({ id: true, createdAt: true });
export type InsertSchoolMembership = z.infer<typeof insertSchoolMembershipSchema>;
export type SchoolMembership = typeof schoolMembershipsTable.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogsTable.$inferSelect;