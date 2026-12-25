import { bigint, customType, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./recruitment";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** Logos and cover pictures sent by companies and schools, served by GET /v2/images/:id. The id is the SHA-256 of the bytes. */
export const uploadedImagesTable = pgTable("uploaded_images", {
  id: text("id").primaryKey(),
  contentType: text("content_type").notNull(),
  data: bytea("data").notNull(),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("uploaded_images_owner").on(t.createdBy, t.createdAt)]);
