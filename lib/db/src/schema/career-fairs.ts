import { pgTable, text, serial, integer, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const careerFairsTable = pgTable("career_fairs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  location: text("location").notNull(),
  coverImage: text("cover_image"),
  companyCount: integer("company_count").notNull().default(0),
  attendeeCount: integer("attendee_count").notNull().default(0),
  status: text("status").notNull().default("upcoming"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCareerFairSchema = createInsertSchema(careerFairsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCareerFair = z.infer<typeof insertCareerFairSchema>;
export type CareerFair = typeof careerFairsTable.$inferSelect;
