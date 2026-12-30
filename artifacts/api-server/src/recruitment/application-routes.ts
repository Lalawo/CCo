/**
 * What the two sides of one application do with each other after it is sent:
 * the uploaded CV file (CAN-04), messages (ENG-12) and changes to an interview (ATS-14).
 * The candidate's paths start with /me; the others accept whoever may handle the posting, a company or a school.
 */
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import express, { Router, type RequestHandler, type Response } from "express";
import { z } from "zod/v4";
import {
  db, applicationEventsTable, applicationMessagesTable, candidateProfilesTable, interviewsTable, jobApplicationsTable, jobPostingsTable,
  notificationsTable, resumeFilesTable, resumesTable, usersTable,
} from "@workspace/db";
import { applicationLink, notifyPostingOwners, requirePostingAccess } from "./access";
import { HttpError, idParam, parse, plainText, rateLimit, uuidParam } from "./http";
import { getOrCreateProfile, userOf, type createAuth } from "./identity";

const a = jobApplicationsTable, p = jobPostingsTable, i = interviewsTable, m = applicationMessagesTable, f = resumeFilesTable;
const text = (max: number) => z.string().trim().max(max).transform(plainText);

// ── CV files ───────────────────────────────────────────────────────────────
const MAX_MB = 5;
const MAX_RESUMES = 10;
const MAX_FILES = 5;
const MAX_FILES_PER_DAY = 20;
export const PDF = "application/pdf";
export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** What the bytes really are; the name and the header sent by the browser are not trusted. */
export function resumeFileType(data: Buffer): string | null {
  if (data.subarray(0, 1024).includes("%PDF-")) return PDF;
  if (data.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) && data.includes("word/") && !data.includes("vbaProject.bin")) return DOCX;
  return null;
}

/** Keeps the person's own file name readable, without paths, control characters or a misleading extension. */
export function resumeFileName(raw: string, contentType: string): string {
  const stem = plainText(raw).split(/[\\/]/).pop()!.replace(/[\u0000-\u001f\u007f"<>:|?*]/g, "").replace(/\.(pdf|docx?|zip)$/i, "").trim().slice(0, 100);
  return `${stem || "CV"}${contentType === PDF ? ".pdf" : ".docx"}`;
}

const readRaw = express.raw({ type: () => true, limit: MAX_MB * 1024 * 1024 });
const readFile: RequestHandler = (req, res, next) =>
  readRaw(req, res, (err?: { type?: string }) => next(err?.type === "entity.too.large" ? new HttpError(413, `Tệp lớn hơn ${MAX_MB} MB. Hãy chọn tệp nhỏ hơn.`) : err));

/** PDF opens in the browser's own viewer; Word files are always downloaded. Never cached by anything shared. */
function sendFile(res: Response, file: { data: Buffer; contentType: string; filename: string }) {
  const kind = file.contentType === PDF ? "inline" : "attachment";
  const ascii = file.filename.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "") || "CV";
  res.set({
    "Content-Type": file.contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
  }).send(file.data);
}

/** Removes a file nobody can reach any more: not in the owner's list and not sent with an application. */
export async function dropUnusedResumeFile(id: string): Promise<void> {
  await db.delete(f).where(and(eq(f.id, id),
    sql`not exists (select 1 from resumes r where r.file_id = ${id}::uuid) and not exists (select 1 from job_applications ja where ja.resume_file_id = ${id}::uuid)`));
}

// ── Messages ───────────────────────────────────────────────────────────────
/** One side cannot keep writing to someone who does not answer. */
const MAX_UNANSWERED = 5;
const messageBody = z.object({ body: text(2000).pipe(z.string().min(1, "Hãy viết nội dung tin nhắn.")) });

async function thread(applicationId: number, side: "candidate" | "employer") {
  // Opening the conversation is reading what the other side wrote.
  await db.update(m).set({ readAt: new Date() }).where(and(eq(m.applicationId, applicationId), sql`${m.side} <> ${side}`, isNull(m.readAt)));
  const rows = await db.select({ id: m.id, side: m.side, body: m.body, readAt: m.readAt, createdAt: m.createdAt, senderName: usersTable.fullName })
    .from(m).leftJoin(usersTable, eq(usersTable.id, m.senderUserId)).where(eq(m.applicationId, applicationId)).orderBy(desc(m.id)).limit(200);
  return rows.reverse();
}

async function send(app: { id: number; stage: string }, side: "candidate" | "employer", userId: number, body: string) {
  if (app.stage === "withdrawn") throw new HttpError(409, "Ứng viên đã rút đơn, không nhắn tin được nữa.");
  const last = await db.select({ side: m.side }).from(m).where(eq(m.applicationId, app.id)).orderBy(desc(m.id)).limit(MAX_UNANSWERED);
  if (last.length === MAX_UNANSWERED && last.every((x) => x.side === side)) {
    throw new HttpError(429, `Bạn đã gửi ${MAX_UNANSWERED} tin liên tiếp. Hãy chờ phía bên kia trả lời.`);
  }
  const [row] = await db.insert(m).values({ applicationId: app.id, side, senderUserId: userId, body }).returning({ id: m.id, createdAt: m.createdAt });
  return row!;
}

const vnTime = (d: Date) => d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
const excerpt = (body: string) => (body.length > 140 ? `${body.slice(0, 139)}…` : body);

/** Several messages in a row stay one unread notification instead of a pile of them. */
async function notifyCandidate(profileId: number, n: { type: string; title: string; body?: string | null; link: string }) {
  const [owner] = await db.select({ userId: candidateProfilesTable.userId }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, profileId));
  if (!owner) return;
  if (n.type === "application_message") {
    await db.delete(notificationsTable).where(and(eq(notificationsTable.userId, owner.userId), eq(notificationsTable.type, n.type), eq(notificationsTable.link, n.link), isNull(notificationsTable.readAt), isNull(notificationsTable.emailedAt)));
  }
  await db.insert(notificationsTable).values({ userId: owner.userId, ...n });
}

// ── Candidate ──────────────────────────────────────────────────────────────
export function applicationMeRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(["/me/resume-files", "/me/applications", "/me/interviews"], auth.requireUser);
  const fileLimit = rateLimit({ windowMs: 3_600_000, max: 20, key: (_req, res) => `cv:${userOf(res).id}` });
  const messageLimit = rateLimit({ windowMs: 3_600_000, max: 60, key: (_req, res) => `msg:${userOf(res).id}` });

  async function mine(res: Response, publicId: string) {
    const user = userOf(res), profile = await getOrCreateProfile(user);
    const [row] = await db.select({ id: a.id, stage: a.stage, publicId: a.publicId, jobPostingId: a.jobPostingId, schoolId: p.schoolId, title: p.title }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
      .where(and(eq(a.publicId, publicId), eq(a.profileId, profile.id)));
    if (!row) throw new HttpError(404, "Không tìm thấy đơn ứng tuyển.");
    return { user, app: row };
  }

  /** Raw bytes in the body, file name in ?name=. The first CV of an account becomes the default one. */
  router.post("/me/resume-files", fileLimit, readFile, async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const { name } = parse(z.object({ name: z.string().trim().min(1).max(300) }), req.query);
    const contentType = Buffer.isBuffer(req.body) ? resumeFileType(req.body) : null;
    if (!contentType) throw new HttpError(400, "Tệp này không phải PDF hoặc Word (.docx). Nếu CV ở định dạng .doc, hãy lưu lại thành PDF.");
    const data = req.body as Buffer, filename = resumeFileName(name, contentType);
    const created = await db.transaction(async (tx) => {
      // Same person uploading twice at once must not pass the limits.
      await tx.execute(sql`select 1 from candidate_profiles where id = ${profile.id} for update`);
      const [count] = await tx.select({ all: sql<number>`count(*)::int`, files: sql<number>`count(${resumesTable.fileId})::int` }).from(resumesTable).where(eq(resumesTable.profileId, profile.id));
      const [today] = await tx.select({ n: sql<number>`count(*)::int` }).from(f).where(and(eq(f.profileId, profile.id), sql`${f.createdAt} > now() - interval '1 day'`));
      if (count!.all >= MAX_RESUMES) throw new HttpError(409, `Mỗi tài khoản lưu tối đa ${MAX_RESUMES} CV.`);
      if (count!.files >= MAX_FILES) throw new HttpError(409, `Mỗi tài khoản lưu tối đa ${MAX_FILES} tệp CV. Hãy xóa bớt tệp cũ.`);
      if (today!.n >= MAX_FILES_PER_DAY) throw new HttpError(429, "Bạn đã tải nhiều tệp trong ngày. Vui lòng thử lại vào ngày mai.");
      const [file] = await tx.insert(f).values({ profileId: profile.id, filename, contentType, size: data.length, data }).returning({ id: f.id });
      const [row] = await tx.insert(resumesTable).values({ profileId: profile.id, title: filename.replace(/\.(pdf|docx)$/, ""), data: {}, fileId: file!.id, isDefault: count!.all === 0 }).returning();
      return row!;
    });
    res.status(201).json({ ...created, file: { name: filename, size: data.length, contentType } });
  });

  router.get("/me/resume-files/:id", async (req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const { id } = parse(z.object({ id: z.uuid() }), req.params);
    const [file] = await db.select().from(f).where(and(eq(f.id, id), eq(f.profileId, profile.id)));
    if (!file) throw new HttpError(404, "Không tìm thấy tệp CV.");
    sendFile(res, file);
  });

  router.get("/me/applications/:publicId/messages", async (req, res) => {
    const { app } = await mine(res, parse(uuidParam, req.params).publicId);
    res.json(await thread(app.id, "candidate"));
  });
  router.post("/me/applications/:publicId/messages", messageLimit, async (req, res) => {
    const { user, app } = await mine(res, parse(uuidParam, req.params).publicId);
    const { body } = parse(messageBody, req.body);
    const row = await send(app, "candidate", user.id, body);
    await notifyPostingOwners(app.jobPostingId, { type: "application_message", title: `${user.fullName} nhắn về "${app.title}"`, body: excerpt(body), link: applicationLink(app) }, { replaceUnread: true });
    res.status(201).json(row);
  });

  /** Confirm, ask for another time, or decline. The people handling the posting are told at once. */
  router.post("/me/interviews/:id/answer", messageLimit, async (req, res) => {
    const user = userOf(res), profile = await getOrCreateProfile(user);
    const { id } = parse(idParam, req.params);
    const { answer, note } = parse(z.object({ answer: z.enum(["confirmed", "reschedule", "declined"]), note: text(500).nullable().optional() })
      .refine((v) => v.answer !== "reschedule" || !!v.note, { message: "Hãy ghi thời gian bạn có thể tham gia", path: ["note"] }), req.body);
    const [row] = await db.select({ interview: i, publicId: a.publicId, applicationId: a.id, jobPostingId: a.jobPostingId, schoolId: p.schoolId, title: p.title })
      .from(i).innerJoin(a, eq(a.id, i.applicationId)).innerJoin(p, eq(p.id, a.jobPostingId)).where(and(eq(i.id, id), eq(a.profileId, profile.id)));
    if (!row) throw new HttpError(404, "Không tìm thấy lịch phỏng vấn.");
    const now = new Date();
    await db.transaction(async (tx) => {
      const [saved] = await tx.update(i).set({
        candidateResponse: answer, candidateNote: note || null, candidateRespondedAt: now, candidateConfirmedAt: answer === "confirmed" ? now : null,
        ...(answer === "declined" ? { status: "cancelled", cancelReason: "Ứng viên không tham gia" } : {}),
      }).where(and(eq(i.id, id), eq(i.status, "scheduled"), sql`${i.scheduledEnd} > now()`)).returning({ id: i.id });
      if (!saved) throw new HttpError(409, "Lịch phỏng vấn này đã qua hoặc đã hủy.");
      await tx.insert(applicationEventsTable).values({
        applicationId: row.applicationId, actorUserId: user.id, eventType: "interview_answered",
        note: `${answer === "confirmed" ? "Xác nhận tham gia" : answer === "reschedule" ? "Xin đổi giờ" : "Không tham gia"} (${vnTime(row.interview.scheduledStart)})${note ? `: ${note}` : ""}`,
      });
    });
    const said = { confirmed: "xác nhận tham gia phỏng vấn", reschedule: "xin đổi giờ phỏng vấn", declined: "không tham gia phỏng vấn" }[answer];
    await notifyPostingOwners(row.jobPostingId, {
      type: "interview_answered", title: `${user.fullName} ${said}`, body: [`${row.title} · ${vnTime(row.interview.scheduledStart)}`, note].filter(Boolean).join(" · ").slice(0, 400), link: applicationLink(row),
    });
    res.json({ answer });
  });

  return router;
}

// ── The company or school handling the posting ─────────────────────────────
export function applicationOwnerRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use("/applications", auth.requireUser);
  const messageLimit = rateLimit({ windowMs: 3_600_000, max: 300, key: (_req, res) => `emsg:${userOf(res).id}` });

  async function handled(res: Response, publicId: string, minRole: "VIEWER" | "HIRING_MANAGER" = "VIEWER") {
    const [row] = await db.select({ id: a.id, stage: a.stage, publicId: a.publicId, profileId: a.profileId, contactedAt: a.contactedAt, resumeFileId: a.resumeFileId, companyId: p.companyId, schoolId: p.schoolId, title: p.title })
      .from(a).innerJoin(p, eq(p.id, a.jobPostingId)).where(eq(a.publicId, publicId));
    if (!row) throw new HttpError(404, "Không tìm thấy đơn ứng tuyển.");
    await requirePostingAccess(userOf(res), row, minRole);
    return row;
  }

  router.get("/applications/:publicId/cv", async (req, res) => {
    const app = await handled(res, parse(uuidParam, req.params).publicId);
    const [file] = app.resumeFileId ? await db.select().from(f).where(eq(f.id, app.resumeFileId)) : [];
    if (!file) throw new HttpError(404, "Đơn này không kèm tệp CV.");
    sendFile(res, file);
  });

  router.get("/applications/:publicId/messages", async (req, res) => {
    res.json(await thread((await handled(res, parse(uuidParam, req.params).publicId)).id, "employer"));
  });
  router.post("/applications/:publicId/messages", messageLimit, async (req, res) => {
    const app = await handled(res, parse(uuidParam, req.params).publicId, "HIRING_MANAGER"), user = userOf(res);
    const { body } = parse(messageBody, req.body);
    const row = await send(app, "employer", user.id, body);
    if (!app.contactedAt) await db.update(a).set({ contactedAt: new Date() }).where(and(eq(a.id, app.id), isNull(a.contactedAt)));
    await notifyCandidate(app.profileId, { type: "application_message", title: `Tin nhắn mới về "${app.title}"`, body: excerpt(body), link: `/candidate/applied-jobs?application=${app.publicId}` });
    res.status(201).json(row);
  });

  const target = z.object({ publicId: z.uuid(), id: z.coerce.number().int().positive() });
  async function interviewOf(applicationId: number, id: number) {
    const [row] = await db.select().from(i).where(and(eq(i.id, id), eq(i.applicationId, applicationId))).orderBy(asc(i.id));
    if (!row) throw new HttpError(404, "Không tìm thấy lịch phỏng vấn.");
    return row;
  }

  /** A new time or place. The candidate is asked again, because they agreed to the old one. */
  router.put("/applications/:publicId/interviews/:id", async (req, res) => {
    const { publicId, id } = parse(target, req.params);
    const body = parse(z.object({
      mode: z.enum(["onsite", "video", "phone"]), scheduledStart: z.iso.datetime(), scheduledEnd: z.iso.datetime(),
      locationOrLink: text(500).nullable().optional(), note: text(1000).nullable().optional(),
    }), req.body);
    const start = new Date(body.scheduledStart), end = new Date(body.scheduledEnd);
    if (start.getTime() < Date.now() || end <= start) throw new HttpError(400, "Thời gian phỏng vấn không hợp lệ.");
    const app = await handled(res, publicId, "HIRING_MANAGER"), before = await interviewOf(app.id, id);
    if (["withdrawn", "rejected", "hired"].includes(app.stage)) throw new HttpError(409, "Đơn ứng tuyển đã kết thúc.");
    const [saved] = await db.update(i).set({
      mode: body.mode, scheduledStart: start, scheduledEnd: end, locationOrLink: body.locationOrLink ?? null, note: body.note ?? null,
      candidateConfirmedAt: null, candidateResponse: null, candidateNote: null, candidateRespondedAt: null,
    }).where(and(eq(i.id, id), eq(i.status, "scheduled"))).returning();
    if (!saved) throw new HttpError(409, "Lịch phỏng vấn này đã kết thúc hoặc đã hủy. Hãy đặt lịch mới.");
    const moved = before.scheduledStart.getTime() !== start.getTime();
    await db.insert(applicationEventsTable).values({ applicationId: app.id, actorUserId: userOf(res).id, eventType: "interview_changed", note: moved ? `Đổi từ ${vnTime(before.scheduledStart)} sang ${vnTime(start)}` : `Cập nhật thông tin buổi ${vnTime(start)}` });
    await notifyCandidate(app.profileId, {
      type: "interview_changed", title: `Lịch phỏng vấn thay đổi: ${app.title}`,
      body: `${vnTime(start)}${body.locationOrLink ? ` · ${body.locationOrLink}` : ""} · Hãy xác nhận lại`, link: "/candidate/interviews",
    });
    res.json(saved);
  });

  /** Cancel a coming interview, or record that a past one happened or the candidate did not come. */
  router.post("/applications/:publicId/interviews/:id/close", async (req, res) => {
    const { publicId, id } = parse(target, req.params);
    const { status, reason } = parse(z.object({ status: z.enum(["cancelled", "completed", "no_show"]), reason: text(500).nullable().optional() })
      .refine((v) => v.status !== "cancelled" || !!v.reason, { message: "Hãy ghi lý do hủy để ứng viên biết", path: ["reason"] }), req.body);
    const app = await handled(res, publicId, "HIRING_MANAGER"), before = await interviewOf(app.id, id);
    if (status !== "cancelled" && before.scheduledStart > new Date()) throw new HttpError(409, "Buổi phỏng vấn chưa diễn ra.");
    const [saved] = await db.update(i).set({ status, cancelReason: status === "cancelled" ? reason : null }).where(and(eq(i.id, id), eq(i.status, "scheduled"))).returning();
    if (!saved) throw new HttpError(409, "Lịch phỏng vấn này đã kết thúc hoặc đã hủy.");
    await db.insert(applicationEventsTable).values({
      applicationId: app.id, actorUserId: userOf(res).id, eventType: "interview_changed", isPrivate: status !== "cancelled",
      note: status === "cancelled" ? `Hủy buổi ${vnTime(before.scheduledStart)}: ${reason}` : `Buổi ${vnTime(before.scheduledStart)}: ${status === "completed" ? "đã phỏng vấn" : "ứng viên vắng mặt"}`,
    });
    if (status === "cancelled") {
      await notifyCandidate(app.profileId, { type: "interview_changed", title: `Lịch phỏng vấn đã hủy: ${app.title}`, body: `${vnTime(before.scheduledStart)} · ${reason}`, link: "/candidate/interviews" });
    }
    res.json(saved);
  });

  return router;
}
