import { bigint, date, integer, pgTable, serial, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const ADMISSION_INQUIRY_STAGES = ["new", "contacted", "appointment", "applied", "admitted", "enrolled", "dropped"] as const;
export type AdmissionInquiryStage = (typeof ADMISSION_INQUIRY_STAGES)[number];

export const admissionInquiriesTable = pgTable("admission_inquiries", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").notNull(),
  /** Mùa tuyển sinh cũ; null với câu hỏi gửi sau 0011. */
  seasonId: integer("season_id"),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  interest: text("interest"),
  note: text("note"),
  status: text("status").notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // 0011: hàng chờ tư vấn
  publicId: uuid("public_id").notNull().defaultRandom(),
  admissionCycleId: uuid("admission_cycle_id"),
  programIds: uuid("program_ids").array().notNull().default([]),
  methodCode: text("method_code"),
  userId: bigint("user_id", { mode: "number" }),
  askerRole: text("asker_role"),
  graduationYear: smallint("graduation_year"),
  question: text("question"),
  source: text("source"),
  consentAt: timestamp("consent_at", { withTimezone: true }),
  stage: text("stage").notNull().default("new"),
  assignedTo: text("assigned_to"),
  nextActionAt: date("next_action_at", { mode: "string" }),
  reply: text("reply"),
  repliedAt: timestamp("replied_at", { withTimezone: true }),
  repliedBy: bigint("replied_by", { mode: "number" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
