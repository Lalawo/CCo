import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const websiteConfigurationTable = pgTable("website_configuration", {
  id: text("id").primaryKey(),
  revision: integer("revision").notNull().default(0),
  publishedRevision: integer("published_revision").notNull().default(0),
  draft: jsonb("draft").notNull(),
  published: jsonb("published").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});
export const insertWebsiteConfigurationSchema = createInsertSchema(websiteConfigurationTable);
export type InsertWebsiteConfiguration = z.infer<typeof insertWebsiteConfigurationSchema>;
export type WebsiteConfiguration = typeof websiteConfigurationTable.$inferSelect;