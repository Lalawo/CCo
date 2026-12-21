import { sql } from "drizzle-orm";
import { date, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export type AdmissionMethod = {
  method: string;
  quota: number;
  enrolled: number;
  status: "completed" | "ongoing" | "upcoming";
};

export type AdmissionMilestone = {
  date: string;
  event: string;
  done: boolean;
};

export const admissionSeasonsTable = pgTable("admission_seasons", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").notNull(),
  name: text("name").notNull(),
  status: text("status").notNull().default("draft"),
  quota: integer("quota").notNull().default(0),
  applied: integer("applied").notNull().default(0),
  passed1: integer("passed_1").notNull().default(0),
  passed2: integer("passed_2").notNull().default(0),
  enrolled: integer("enrolled").notNull().default(0),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  methods: jsonb("methods").$type<AdmissionMethod[]>().notNull().default([]),
  timeline: jsonb("timeline").$type<AdmissionMilestone[]>().notNull().default([]),
  /** 0011: nối mùa cũ về đợt chuẩn trong admission_cycles. */
  admissionCycleId: uuid("admission_cycle_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, table => [
  uniqueIndex("admission_seasons_one_active_per_school")
    .on(table.schoolId)
    .where(sql`${table.status} = 'active'`),
]);

export const insertAdmissionSeasonSchema = createInsertSchema(admissionSeasonsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertAdmissionSeason = z.infer<typeof insertAdmissionSeasonSchema>;
export type AdmissionSeason = typeof admissionSeasonsTable.$inferSelect;