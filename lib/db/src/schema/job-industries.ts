import { pgTable, serial, text, boolean, integer, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const jobIndustriesTable = pgTable("job_industries", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  slug: text("slug").notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, table => [
  uniqueIndex("job_industries_slug_unique").on(table.slug),
  uniqueIndex("job_industries_label_unique").on(table.label),
]);

export const insertJobIndustrySchema = createInsertSchema(jobIndustriesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type JobIndustry = typeof jobIndustriesTable.$inferSelect;