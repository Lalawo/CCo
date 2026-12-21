/**
 * Thực tập ba bên, đợt 2 (spec INT-08..10, INT-12..15): vận hành một kỳ thực tập sau khi thỏa thuận có hiệu lực.
 *
 * - Sinh viên: nhật ký tuần, nộp báo cáo, xem điểm đã công bố.
 * - Doanh nghiệp: xác nhận nhật ký, đánh giá cuối kỳ theo tiêu chí của đợt, chỉ tiêu nhận sinh viên (đường C).
 * - Người hướng dẫn không có tài khoản: đánh giá qua link (cùng cơ chế với link xác nhận tiếp nhận).
 * - Nhà trường: giảng viên hướng dẫn, chấm điểm theo trọng số, công bố điểm, phân bổ theo chỉ tiêu, giấy tờ.
 */
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, candidateProfilesTable, studentsTable, schoolsTable, companiesTable, companyMembershipsTable, notificationsTable,
  internshipTermsTable, internshipRegistrationsTable, internshipPlacementsTable, internshipConfirmationTokensTable,
  companyInternshipOffersTable, internshipLogsTable, internshipEvaluationsTable, internshipGradesTable,
  HIRE_RECOMMENDATIONS, WORK_SCHEDULES, type EvaluationCriterion, type GradingWeights, type InternshipPlacement, type InternshipTerm, type User,
} from "@workspace/db";
import { HttpError, parse, plainText, rateLimit } from "./http";
import { getOrCreateProfile, requireCompanyRole, userOf, type createAuth } from "./identity";
import { requireSchoolAccess } from "./access";
import { appUrl, escapeHtml, sendMail, type MailDelivery } from "../services/mailer";
import { DEFAULT_EVALUATION_CRITERIA, hashToken, issueConfirmationLink, notifyCompany, notifyProfile, notifySchool, placementColumns, today } from "./internship-routes";
import { matchInternshipCandidates } from "./internship-matching";

const T = internshipTermsTable;
const R = internshipRegistrationsTable;
const P = internshipPlacementsTable;
const O = companyInternshipOffersTable;
const L = internshipLogsTable;
const E = internshipEvaluationsTable;
const G = internshipGradesTable;
const K = internshipConfirmationTokensTable;
const DAY = 86_400_000;
const EVALUATION_TOKEN_DAYS = 21;
const text = (max: number) => z.string().trim().max(max).transform(plainText);
const isoDate = z.iso.date();
const publicIdParam = z.object({ publicId: z.uuid() });
const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });
const phone = z.string().trim().regex(/^(\+?84|0)[0-9 .-]{8,13}$/, "Số điện thoại không hợp lệ");
/** Placements whose internship is running or being graded. */
const RUNNING = ["confirmed", "grading"] as const;

// ── Pure rules (exported for tests) ──────────────────────────────────────────
/** Thang chữ theo quy chế tín chỉ (thang 10 → A..F). */
export function letterGrade(score: number): string {
  if (score >= 8.5) return "A";
  if (score >= 8.0) return "B+";
  if (score >= 7.0) return "B";
  if (score >= 6.5) return "C+";
  if (score >= 5.5) return "C";
  if (score >= 5.0) return "D+";
  if (score >= 4.0) return "D";
  return "F";
}

const COMPONENT_LABEL: Record<keyof GradingWeights, string> = { company: "điểm doanh nghiệp", advisor: "điểm giảng viên hướng dẫn", report: "điểm báo cáo", defense: "điểm bảo vệ" };

/** INT-10: điểm tổng là tổng có trọng số; mọi thành phần có trọng số > 0 phải có điểm. */
export function weightedFinal(weights: GradingWeights, scores: Partial<Record<keyof GradingWeights, number | null>>): { final: number | null; missing: string[] } {
  const missing: string[] = [];
  let total = 0;
  for (const key of Object.keys(COMPONENT_LABEL) as (keyof GradingWeights)[]) {
    const w = weights[key] ?? 0;
    if (w <= 0) continue;
    const s = scores[key];
    if (s == null) { missing.push(COMPONENT_LABEL[key]); continue; }
    total += (w * s) / 100;
  }
  return { final: missing.length ? null : Math.round(total * 100) / 100, missing };
}

/** Điểm đánh giá của doanh nghiệp quy về thang 10. */
export function evaluationScore(criteria: EvaluationCriterion[], scores: Record<string, number>): number {
  const max = criteria.reduce((a, c) => a + c.max, 0);
  const got = criteria.reduce((a, c) => a + (scores[c.key] ?? 0), 0);
  return max ? Math.round((got / max) * 1000) / 100 : 0;
}

/** Tuần thực tập: tổng số tuần, số tuần đã trôi qua trọn vẹn, và tuần nào chưa có nhật ký. */
export function logWeeks(pl: { startDate: string; endDate: string }, logged: number[], on = today()) {
  const total = Math.max(1, Math.ceil((Date.parse(pl.endDate) - Date.parse(pl.startDate) + DAY) / DAY / 7));
  const completed = Math.min(total, Math.max(0, Math.floor((Date.parse(on) - Date.parse(pl.startDate)) / DAY / 7)));
  const set = new Set(logged);
  const missing = Array.from({ length: completed }, (_, i) => i + 1).filter((w) => !set.has(w));
  /** INT-08: a week is late once two further weeks have passed without its log. */
  const late = missing.filter((w) => completed - w >= 2);
  return { total, completed, current: Math.min(total, completed + 1), missing, late };
}

// ── Loading with access checks ───────────────────────────────────────────────
async function termOf(termId: number): Promise<InternshipTerm> {
  const [term] = await db.select().from(T).where(eq(T.id, termId));
  if (!term) throw new HttpError(404, "Không tìm thấy đợt thực tập.");
  return term;
}
const criteriaOf = (term: InternshipTerm) => (term.evaluationCriteria?.length ? term.evaluationCriteria : DEFAULT_EVALUATION_CRITERIA);

async function placementByPublicId(publicId: string) {
  const [pl] = await db.select().from(P).where(eq(P.publicId, publicId));
  if (!pl) throw new HttpError(404, "Không tìm thấy thỏa thuận thực tập.");
  return pl;
}
async function studentPlacement(user: User, publicId: string) {
  const profile = await getOrCreateProfile(user);
  const pl = await placementByPublicId(publicId);
  if (pl.profileId !== profile.id) throw new HttpError(404, "Không tìm thấy thỏa thuận thực tập.");
  return pl;
}
async function schoolPlacement(user: User, schoolId: number, publicId: string) {
  const school = await requireSchoolAccess(user, schoolId);
  const pl = await placementByPublicId(publicId);
  if (pl.schoolId !== schoolId) throw new HttpError(404, "Không tìm thấy thỏa thuận thực tập.");
  return { pl, school };
}
async function companyPlacement(user: User, publicId: string, minRole: "VIEWER" | "HIRING_MANAGER" | "RECRUITER" = "VIEWER") {
  const pl = await placementByPublicId(publicId);
  if (!pl.companyId) throw new HttpError(404, "Không tìm thấy thỏa thuận thực tập.");
  await requireCompanyRole(user, pl.companyId, minRole);
  return pl;
}
async function gradePublished(placementId: number) {
  const [g] = await db.select({ publishedAt: G.publishedAt }).from(G).where(eq(G.placementId, placementId));
  return !!g?.publishedAt;
}
async function studentNameOf(profileId: number) {
  const [u] = await db.select({ fullName: usersTable.fullName }).from(candidateProfilesTable).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId)).where(eq(candidateProfilesTable.id, profileId));
  return u?.fullName ?? "sinh viên";
}

type Audience = "student" | "school" | "company" | "mentor";
/** What each party sees about one running internship. */
async function placementDetail(pl: InternshipPlacement, audience: Audience) {
  const term = await termOf(pl.termId);
  const [logs, [evaluation], [grade], [school]] = await Promise.all([
    db.select().from(L).where(eq(L.placementId, pl.id)).orderBy(asc(L.weekNo)),
    db.select().from(E).where(eq(E.placementId, pl.id)),
    db.select().from(G).where(eq(G.placementId, pl.id)),
    db.select({ name: schoolsTable.name }).from(schoolsTable).where(eq(schoolsTable.id, pl.schoolId)),
  ]);
  const published = !!grade?.publishedAt;
  const weeks = logWeeks(pl, logs.map((l) => l.weekNo));
  const showEvaluation = audience === "school" || audience === "company" || (audience === "student" && published);
  const showGrade = audience === "school" || published;
  return {
    publicId: pl.publicId, status: pl.status, companyName: pl.companyName, position: pl.position, startDate: pl.startDate, endDate: pl.endDate,
    schoolName: school?.name ?? "", termName: term.name, termKind: term.kind, termStatus: term.status, gradingWeights: term.gradingWeights, criteria: criteriaOf(term),
    mentorName: pl.mentorName, mentorTitle: pl.mentorTitle, advisorName: pl.advisorName, advisorEmail: audience === "mentor" ? null : pl.advisorEmail,
    weeks,
    logs: logs.map((l) => ({ weekNo: l.weekNo, tasks: l.tasks, outcomes: l.outcomes, issues: l.issues, hours: l.hours, submittedAt: l.submittedAt, mentorStatus: l.mentorStatus, mentorComment: l.mentorComment, mentorAt: l.mentorAt })),
    report: pl.reportSubmittedAt ? { url: audience === "mentor" ? null : pl.reportUrl, summary: pl.reportSummary, submittedAt: pl.reportSubmittedAt } : null,
    evaluation: evaluation && showEvaluation ? {
      criteriaScores: evaluation.criteriaScores, score: Number(evaluation.score), absentDays: evaluation.absentDays, comment: evaluation.comment,
      hireRecommendation: audience === "student" ? null : evaluation.hireRecommendation, evaluatorName: evaluation.evaluatorName, submittedAt: evaluation.submittedAt,
    } : evaluation ? { submitted: true } : null,
    grade: grade && showGrade ? {
      companyScore: grade.companyScore != null ? Number(grade.companyScore) : null, advisorScore: grade.advisorScore != null ? Number(grade.advisorScore) : null,
      reportScore: grade.reportScore != null ? Number(grade.reportScore) : null, defenseScore: grade.defenseScore != null ? Number(grade.defenseScore) : null,
      finalScore: Number(grade.finalScore), letterGrade: grade.letterGrade, gradedAt: grade.gradedAt, publishedAt: grade.publishedAt,
      ...(audience === "company" ? { companyScore: null, advisorScore: null, reportScore: null, defenseScore: null } : {}),
    } : null,
  };
}

// ── Evaluation ───────────────────────────────────────────────────────────────
const evaluationBody = z.object({
  criteriaScores: z.record(z.string(), z.number().min(0).max(100)),
  absentDays: z.number().int().min(0).max(200).default(0),
  comment: text(2000).nullable().optional(),
  hireRecommendation: z.enum(HIRE_RECOMMENDATIONS),
});

async function saveEvaluation(pl: InternshipPlacement, body: z.infer<typeof evaluationBody>, evaluator: { name: string; email: string | null }) {
  if (!RUNNING.includes(pl.status as (typeof RUNNING)[number])) throw new HttpError(409, "Chỉ đánh giá được kỳ thực tập đang diễn ra hoặc đang chấm điểm.");
  if (await gradePublished(pl.id)) throw new HttpError(409, "Nhà trường đã công bố điểm, không sửa đánh giá được nữa.");
  const term = await termOf(pl.termId);
  const criteria = criteriaOf(term);
  for (const c of criteria) {
    const v = body.criteriaScores[c.key];
    if (v == null) throw new HttpError(400, `Chấm tiêu chí "${c.label}".`);
    if (v > c.max) throw new HttpError(400, `Tiêu chí "${c.label}" tối đa ${c.max} điểm.`);
  }
  const scores = Object.fromEntries(criteria.map((c) => [c.key, body.criteriaScores[c.key]!]));
  const score = evaluationScore(criteria, scores);
  const values = { criteriaScores: scores, score: String(score), absentDays: body.absentDays, comment: body.comment ?? null, hireRecommendation: body.hireRecommendation, evaluatorName: evaluator.name, evaluatorEmail: evaluator.email, submittedAt: new Date() };
  await db.insert(E).values({ placementId: pl.id, ...values }).onConflictDoUpdate({ target: E.placementId, set: values });
  await db.update(K).set({ usedAt: new Date() }).where(and(eq(K.placementId, pl.id), eq(K.purpose, "evaluate"), isNull(K.usedAt)));
  await notifySchool(pl.schoolId, { type: "internship_evaluated", title: `${pl.companyName} đã gửi đánh giá thực tập`, body: `${await studentNameOf(pl.profileId)}: ${score}/10`, link: "/school-admin/internship-grades" });
  return score;
}

/** Link đánh giá cho người hướng dẫn (dùng một lần, 21 ngày). Link cũ cùng mục đích hết hiệu lực. */
export async function issueEvaluationLink(pl: InternshipPlacement): Promise<{ url: string; emailDelivery: MailDelivery }> {
  const token = randomBytes(24).toString("base64url");
  await db.update(K).set({ usedAt: new Date() }).where(and(eq(K.placementId, pl.id), eq(K.purpose, "evaluate"), isNull(K.usedAt)));
  await db.insert(K).values({ placementId: pl.id, tokenHash: hashToken(token), email: pl.mentorEmail, purpose: "evaluate", expiresAt: new Date(Date.now() + EVALUATION_TOKEN_DAYS * DAY) });
  const url = appUrl(`/danh-gia-thuc-tap/${token}`);
  const student = await studentNameOf(pl.profileId);
  const line = `Kỳ thực tập của sinh viên ${student} tại ${pl.companyName} kết thúc ngày ${pl.endDate.split("-").reverse().join("/")}. Nhà trường đề nghị anh/chị đánh giá theo phiếu của đợt.`;
  const emailDelivery = await sendMail({
    to: pl.mentorEmail, subject: `[CareerConnect] Đánh giá thực tập: ${student}`,
    text: [`Kính gửi ${pl.mentorName},`, "", line, `Phiếu đánh giá (hiệu lực ${EVALUATION_TOKEN_DAYS} ngày, không cần tài khoản):`, url, "", "CareerConnect.vn"].join("\n"),
    html: `<p>Kính gửi ${escapeHtml(pl.mentorName)},</p><p>${escapeHtml(line)}</p><p><a href="${escapeHtml(url)}">Mở phiếu đánh giá</a> (hiệu lực ${EVALUATION_TOKEN_DAYS} ngày, không cần tài khoản).</p><p>CareerConnect.vn</p>`,
  });
  return { url, emailDelivery };
}

// ── Reminders (run by the background worker) ────────────────────────────────
async function recentlyNotified(userId: number, type: string, link: string, days: number) {
  const [row] = await db.select({ id: notificationsTable.id }).from(notificationsTable)
    .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.type, type), eq(notificationsTable.link, link), gte(notificationsTable.createdAt, new Date(Date.now() - days * DAY)))).limit(1);
  return !!row;
}

/**
 * INT-08 và F-DN2: nhắc nhật ký trễ (sinh viên và giảng viên hướng dẫn), và gửi phiếu đánh giá cho người hướng dẫn
 * từ 3 ngày trước khi kỳ thực tập kết thúc. Mỗi người nhận tối đa một lời nhắc mỗi tuần.
 */
export async function runInternshipReminders(onDate = today(), termId?: number): Promise<{ lateLogs: number; evaluationLinks: number }> {
  const scope = termId ? eq(P.termId, termId) : undefined;
  const running = await db.select().from(P)
    .where(and(eq(P.status, "confirmed"), lte(P.startDate, new Date(Date.parse(onDate) - 14 * DAY).toISOString().slice(0, 10)), gte(P.endDate, new Date(Date.parse(onDate) - 7 * DAY).toISOString().slice(0, 10)), scope)).limit(1000);
  let lateLogs = 0;
  for (const pl of running) {
    const logged = await db.select({ weekNo: L.weekNo }).from(L).where(eq(L.placementId, pl.id));
    const { late } = logWeeks(pl, logged.map((l) => l.weekNo), onDate);
    if (!late.length) continue;
    const [owner] = await db.select({ userId: candidateProfilesTable.userId }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, pl.profileId));
    if (!owner || (await recentlyNotified(owner.userId, "internship_log_late", "/student/internships", 7))) continue;
    lateLogs++;
    await notifyProfile(pl.profileId, { type: "internship_log_late", title: `Bạn còn thiếu nhật ký thực tập tuần ${late.join(", ")}`, body: `${pl.companyName}. Nộp nhật ký để người hướng dẫn xác nhận.`, link: "/student/internships" });
    if (pl.advisorEmail) {
      const student = await studentNameOf(pl.profileId);
      await sendMail({ to: pl.advisorEmail, subject: `[CareerConnect] ${student} chưa nộp nhật ký thực tập`, text: `Sinh viên ${student} (thực tập tại ${pl.companyName}) chưa nộp nhật ký tuần ${late.join(", ")}.\n\nCareerConnect.vn`, html: `<p>Sinh viên ${escapeHtml(student)} (thực tập tại ${escapeHtml(pl.companyName)}) chưa nộp nhật ký tuần ${late.join(", ")}.</p><p>CareerConnect.vn</p>` });
    }
  }
  const ending = await db.select().from(P).where(and(inArray(P.status, [...RUNNING]), lte(P.endDate, new Date(Date.parse(onDate) + 3 * DAY).toISOString().slice(0, 10)), scope,
    sql`not exists (select 1 from internship_evaluations e where e.placement_id = ${P.id})`,
    sql`not exists (select 1 from internship_confirmation_tokens k where k.placement_id = ${P.id} and k.purpose = 'evaluate')`)).limit(500);
  for (const pl of ending) {
    await issueEvaluationLink(pl);
    if (pl.companyId) await notifyCompany(pl.companyId, { type: "internship_evaluation_due", title: `Đến hạn đánh giá thực tập sinh tại ${pl.companyName}`, body: pl.position, link: "/employer/interns" });
  }
  return { lateLogs, evaluationLinks: ending.length };
}

// ═════════════════════════════════════════════════════════════════════════════
// Sinh viên
// ═════════════════════════════════════════════════════════════════════════════
const logBody = z.object({
  tasks: text(3000).pipe(z.string().min(20, "Mô tả công việc trong tuần tối thiểu 20 ký tự")),
  outcomes: text(3000).nullable().optional(),
  issues: text(3000).nullable().optional(),
  hours: z.number().int().min(0).max(80).nullable().optional(),
});

export function internshipOpsMeRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use("/me/internship-placements", auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 30, key: (_req, res) => `iops:${userOf(res).id}` });

  router.get("/me/internship-placements/:publicId", async (req, res) => {
    const { publicId } = parse(publicIdParam, req.params);
    res.json(await placementDetail(await studentPlacement(userOf(res), publicId), "student"));
  });

  router.put("/me/internship-placements/:publicId/logs/:weekNo", writeLimit, async (req, res) => {
    const { publicId, weekNo } = parse(publicIdParam.extend({ weekNo: z.coerce.number().int().min(1).max(60) }), req.params);
    const pl = await studentPlacement(userOf(res), publicId);
    if (!RUNNING.includes(pl.status as (typeof RUNNING)[number])) throw new HttpError(409, "Chỉ ghi nhật ký khi kỳ thực tập đã được xác nhận.");
    if (await gradePublished(pl.id)) throw new HttpError(409, "Nhà trường đã công bố điểm, nhật ký đã khóa.");
    const weeks = logWeeks(pl, []);
    if (weekNo > weeks.current) throw new HttpError(400, `Tuần ${weekNo} chưa bắt đầu.`);
    if (weekNo > weeks.total) throw new HttpError(400, `Kỳ thực tập chỉ có ${weeks.total} tuần.`);
    const body = parse(logBody, req.body);
    const [existing] = await db.select().from(L).where(and(eq(L.placementId, pl.id), eq(L.weekNo, weekNo)));
    if (existing && existing.mentorStatus !== "pending") throw new HttpError(409, "Người hướng dẫn đã xác nhận nhật ký tuần này nên không sửa được.");
    const values = { tasks: body.tasks, outcomes: body.outcomes ?? null, issues: body.issues ?? null, hours: body.hours ?? null, submittedAt: new Date() };
    await db.insert(L).values({ placementId: pl.id, weekNo, ...values }).onConflictDoUpdate({ target: [L.placementId, L.weekNo], set: values });
    if (!existing && pl.companyId) await notifyCompany(pl.companyId, { type: "internship_log_submitted", title: `Nhật ký tuần ${weekNo} mới`, body: `${await studentNameOf(pl.profileId)} · ${pl.position}`, link: "/employer/interns" });
    res.json({ weekNo, saved: true });
  });

  router.post("/me/internship-placements/:publicId/report", writeLimit, async (req, res) => {
    const { publicId } = parse(publicIdParam, req.params);
    const pl = await studentPlacement(userOf(res), publicId);
    if (!RUNNING.includes(pl.status as (typeof RUNNING)[number])) throw new HttpError(409, "Chỉ nộp báo cáo khi kỳ thực tập đã được xác nhận.");
    if (await gradePublished(pl.id)) throw new HttpError(409, "Nhà trường đã công bố điểm, không nộp lại được.");
    const body = parse(z.object({
      reportUrl: z.url("Đường link báo cáo không hợp lệ").max(1000).refine((u) => /^https:\/\//.test(u), "Dùng link https (Google Drive, OneDrive...)"),
      summary: text(3000).pipe(z.string().min(50, "Tóm tắt tối thiểu 50 ký tự")),
    }), req.body);
    await db.update(P).set({ reportUrl: body.reportUrl, reportSummary: body.summary, reportSubmittedAt: new Date() }).where(eq(P.id, pl.id));
    await notifySchool(pl.schoolId, { type: "internship_report_submitted", title: "Sinh viên đã nộp báo cáo thực tập", body: `${await studentNameOf(pl.profileId)} · ${pl.companyName}`, link: "/school-admin/internship-grades" });
    res.json({ submitted: true });
  });

  return router;
}

// ═════════════════════════════════════════════════════════════════════════════
// Nhà trường
// ═════════════════════════════════════════════════════════════════════════════
const scoreField = z.number().min(0).max(10).nullable().optional();

export function internshipOpsSchoolRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);

  router.get("/:schoolId/internship-placements/:publicId/detail", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    const { pl } = await schoolPlacement(userOf(res), schoolId, publicId);
    res.json(await placementDetail(pl, "school"));
  });

  router.post("/:schoolId/internship-placements/:publicId/advisor", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    const { pl } = await schoolPlacement(userOf(res), schoolId, publicId);
    const body = parse(z.object({ advisorName: text(120).pipe(z.string().min(2, "Nhập tên giảng viên")), advisorEmail: z.email("Email giảng viên không hợp lệ").max(200).nullable().optional() }), req.body);
    if (["cancelled", "rejected", "transferred"].includes(pl.status)) throw new HttpError(409, "Thỏa thuận này đã đóng.");
    await db.update(P).set({ advisorName: body.advisorName, advisorEmail: body.advisorEmail ?? null }).where(eq(P.id, pl.id));
    await notifyProfile(pl.profileId, { type: "internship_advisor", title: `Giảng viên hướng dẫn thực tập: ${body.advisorName}`, body: body.advisorEmail ?? null, link: "/student/internships" });
    res.json({ advisorName: body.advisorName, advisorEmail: body.advisorEmail ?? null });
  });

  router.post("/:schoolId/internship-placements/:publicId/evaluation-link", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    const { pl } = await schoolPlacement(userOf(res), schoolId, publicId);
    if (!RUNNING.includes(pl.status as (typeof RUNNING)[number])) throw new HttpError(409, "Chỉ gửi phiếu đánh giá cho kỳ thực tập đang diễn ra.");
    if (await gradePublished(pl.id)) throw new HttpError(409, "Điểm đã công bố.");
    const link = await issueEvaluationLink(pl);
    res.json({ evaluationUrl: link.url, emailDelivery: link.emailDelivery });
  });

  /** Bảng điểm của một đợt: mỗi sinh viên có thỏa thuận đã xác nhận, kèm tình trạng nhật ký, báo cáo, đánh giá, điểm. */
  router.get("/:schoolId/internship-grades", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const { term: termPublicId } = parse(z.object({ term: z.uuid() }), req.query);
    const [term] = await db.select().from(T).where(and(eq(T.publicId, termPublicId), eq(T.schoolId, schoolId)));
    if (!term) throw new HttpError(404, "Không tìm thấy đợt thực tập.");
    const rows = await db.select({
      ...placementColumns, id: P.id, advisorName: P.advisorName, advisorEmail: P.advisorEmail, reportUrl: P.reportUrl, reportSubmittedAt: P.reportSubmittedAt,
      fullName: usersTable.fullName, studentCode: studentsTable.studentCode, major: studentsTable.major,
      evaluationScore: E.score, hireRecommendation: E.hireRecommendation,
      companyScore: G.companyScore, advisorScore: G.advisorScore, reportScore: G.reportScore, defenseScore: G.defenseScore, finalScore: G.finalScore, letterGrade: G.letterGrade, publishedAt: G.publishedAt,
      logWeeks: sql<number[]>`coalesce((select array_agg(week_no order by week_no) from internship_logs l where l.placement_id = ${P.id}), '{}')`,
      evaluationLinkSentAt: sql<string | null>`(select max(created_at) from internship_confirmation_tokens k where k.placement_id = ${P.id} and k.purpose = 'evaluate')`,
    }).from(P).innerJoin(R, eq(R.id, P.registrationId)).innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, P.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
      .leftJoin(studentsTable, eq(studentsTable.id, R.studentId)).leftJoin(E, eq(E.placementId, P.id)).leftJoin(G, eq(G.placementId, P.id))
      .where(and(eq(P.termId, term.id), inArray(P.status, ["confirmed", "grading", "completed"]))).orderBy(asc(usersTable.fullName));
    const num = (v: string | null) => (v == null ? null : Number(v));
    res.json({
      term: { publicId: term.publicId, name: term.name, status: term.status, gradingWeights: term.gradingWeights },
      items: rows.map(({ id: _id, logWeeks: weeksLogged, evaluationScore: es, companyScore, advisorScore, reportScore, defenseScore, finalScore, ...r }) => ({
        ...r, weeks: logWeeks(r, weeksLogged), evaluationScore: num(es),
        grade: finalScore == null ? null : { companyScore: num(companyScore), advisorScore: num(advisorScore), reportScore: num(reportScore), defenseScore: num(defenseScore), finalScore: Number(finalScore), letterGrade: r.letterGrade, publishedAt: r.publishedAt },
      })),
    });
  });

  router.put("/:schoolId/internship-placements/:publicId/grade", async (req, res) => {
    const user = userOf(res);
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    const { pl } = await schoolPlacement(user, schoolId, publicId);
    const body = parse(z.object({ advisorScore: scoreField, reportScore: scoreField, defenseScore: scoreField }), req.body);
    if (!RUNNING.includes(pl.status as (typeof RUNNING)[number])) throw new HttpError(409, "Chỉ chấm điểm kỳ thực tập đã được xác nhận.");
    if (await gradePublished(pl.id)) throw new HttpError(409, "Điểm đã công bố, không sửa được.");
    const term = await termOf(pl.termId);
    const [evaluation] = await db.select({ score: E.score }).from(E).where(eq(E.placementId, pl.id));
    const companyScore = evaluation ? Number(evaluation.score) : null;
    const { final, missing } = weightedFinal(term.gradingWeights, { company: companyScore, advisor: body.advisorScore ?? null, report: body.reportScore ?? null, defense: body.defenseScore ?? null });
    if (final == null) throw new HttpError(400, `Chưa đủ điểm để tính điểm tổng: thiếu ${missing.join(", ")}.`);
    const values = {
      companyScore: companyScore != null ? String(companyScore) : null, advisorScore: body.advisorScore != null ? String(body.advisorScore) : null,
      reportScore: body.reportScore != null ? String(body.reportScore) : null, defenseScore: body.defenseScore != null ? String(body.defenseScore) : null,
      finalScore: String(final), letterGrade: letterGrade(final), gradedBy: user.id, gradedAt: new Date(),
    };
    await db.insert(G).values({ placementId: pl.id, ...values }).onConflictDoUpdate({ target: G.placementId, set: values });
    if (pl.status === "confirmed") await db.update(P).set({ status: "grading" }).where(eq(P.id, pl.id));
    res.json({ finalScore: final, letterGrade: letterGrade(final) });
  });

  /** INT-10: công bố điểm cả đợt. Kỳ thực tập chuyển Hoàn thành; nhật ký và đánh giá bị khóa. */
  router.post("/:schoolId/internship-terms/:publicId/publish-grades", async (req, res) => {
    const user = userOf(res);
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    await requireSchoolAccess(user, schoolId);
    const [term] = await db.select().from(T).where(and(eq(T.publicId, publicId), eq(T.schoolId, schoolId)));
    if (!term) throw new HttpError(404, "Không tìm thấy đợt thực tập.");
    if (term.status !== "grading") throw new HttpError(409, "Chuyển đợt sang trạng thái Đang chấm điểm trước khi công bố.");
    const due = await db.select({ placement: P, gradeId: G.id, finalScore: G.finalScore, letterGrade: G.letterGrade }).from(G).innerJoin(P, eq(P.id, G.placementId))
      .where(and(eq(P.termId, term.id), eq(P.status, "grading"), isNull(G.publishedAt)));
    if (!due.length) throw new HttpError(409, "Chưa có điểm nào chờ công bố.");
    await db.transaction(async (tx) => {
      await tx.update(G).set({ publishedAt: new Date(), publishedBy: user.id }).where(inArray(G.id, due.map((d) => d.gradeId)));
      await tx.update(P).set({ status: "completed" }).where(inArray(P.id, due.map((d) => d.placement.id)));
      await tx.update(R).set({ status: "completed" }).where(inArray(R.id, due.map((d) => d.placement.registrationId)));
    });
    for (const d of due) {
      await notifyProfile(d.placement.profileId, { type: "internship_grade_published", title: `Điểm thực tập: ${Number(d.finalScore)} (${d.letterGrade})`, body: `${term.name} · ${d.placement.companyName}`, link: "/student/internships" });
    }
    const companies = [...new Set(due.map((d) => d.placement.companyId).filter((id): id is number => id != null))];
    for (const companyId of companies) await notifyCompany(companyId, { type: "internship_grade_published", title: `Nhà trường đã công bố kết quả thực tập đợt ${term.name}`, body: null, link: "/employer/interns" });
    const [remaining] = await db.select({ n: sql<number>`count(*)::int` }).from(P).where(and(eq(P.termId, term.id), inArray(P.status, [...RUNNING])));
    res.json({ published: due.length, stillOpen: remaining?.n ?? 0 });
  });

  router.post("/:schoolId/internship-terms/:publicId/remind", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const [term] = await db.select({ id: T.id }).from(T).where(and(eq(T.publicId, publicId), eq(T.schoolId, schoolId)));
    if (!term) throw new HttpError(404, "Không tìm thấy đợt thực tập.");
    res.json(await runInternshipReminders(today(), term.id));
  });

  // ── Chỉ tiêu và phân bổ (đường C) ──────────────────────────────────────────
  router.get("/:schoolId/internship-allocation", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const { term: termPublicId } = parse(z.object({ term: z.uuid() }), req.query);
    const [term] = await db.select().from(T).where(and(eq(T.publicId, termPublicId), eq(T.schoolId, schoolId)));
    if (!term) throw new HttpError(404, "Không tìm thấy đợt thực tập.");
    const [offers, candidates] = await Promise.all([
      db.select({
        id: O.id, publicId: O.publicId, companyId: O.companyId, companyName: companiesTable.name, companyVerified: sql<boolean>`${companiesTable.status} = 'active'`,
        position: O.position, description: O.description, majors: O.majors, slots: O.slots, workAddress: O.workAddress, startDate: O.startDate, endDate: O.endDate,
        workSchedule: O.workSchedule, daysPerWeek: O.daysPerWeek, stipendVnd: O.stipendVnd, mentorName: O.mentorName, mentorTitle: O.mentorTitle, status: O.status,
        filled: sql<number>`(select count(*)::int from internship_placements p where p.offer_id = ${O.id} and p.status in ('pending', 'confirmed', 'grading', 'completed'))`,
      }).from(O).innerJoin(companiesTable, eq(companiesTable.id, O.companyId)).where(and(eq(O.termId, term.id), ne(O.status, "withdrawn"))).orderBy(asc(companiesTable.name)),
      db.select({
        id: R.id, publicId: R.publicId, fullName: usersTable.fullName, studentCode: studentsTable.studentCode, major: studentsTable.major,
        gpa: sql<string | null>`case when ${R.shareGpa} then ${studentsTable.gpa} end`, availableFrom: R.availableFrom, availableTo: R.availableTo,
        workSchedule: R.workSchedule, daysPerWeek: R.daysPerWeek, remoteOk: R.remoteOk, note: R.note,
      }).from(R).innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, R.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(studentsTable, eq(studentsTable.id, R.studentId))
        .where(and(eq(R.termId, term.id), eq(R.route, "school_assigned"), eq(R.status, "eligible"),
          sql`not exists (select 1 from internship_placements p where p.registration_id = ${R.id} and p.status in ('pending', 'confirmed', 'grading'))`))
        .orderBy(asc(usersTable.fullName)),
    ]);
    const ids = candidates.map((c) => c.id);
    const suggestions = await Promise.all(offers.filter((o) => o.status === "open" && o.filled < o.slots).map(async (o) => ({
      offerPublicId: o.publicId,
      matches: (await matchInternshipCandidates({ offerId: o.id, registrationIds: ids })).slice(0, 10).map((m) => ({ ...m, registrationPublicId: candidates.find((c) => c.id === m.registrationId)?.publicId })),
    })));
    res.json({
      term: { publicId: term.publicId, name: term.name, status: term.status },
      offers: offers.map(({ id: _id, ...o }) => o),
      candidates: candidates.map(({ id: _id, ...c }) => c),
      suggestions: suggestions.map((s) => ({ offerPublicId: s.offerPublicId, matches: s.matches.map(({ registrationId: _r, ...m }) => m) })),
    });
  });

  router.post("/:schoolId/internship-allocation", async (req, res) => {
    const user = userOf(res);
    const { schoolId } = parse(schoolParam, req.params);
    const school = await requireSchoolAccess(user, schoolId);
    const body = parse(z.object({ registrationPublicId: z.uuid(), offerPublicId: z.uuid() }), req.body);
    const [[reg], [offer]] = await Promise.all([
      db.select().from(R).where(eq(R.publicId, body.registrationPublicId)),
      db.select().from(O).where(eq(O.publicId, body.offerPublicId)),
    ]);
    if (!reg || !offer) throw new HttpError(404, "Không tìm thấy đăng ký hoặc chỉ tiêu.");
    const term = await termOf(reg.termId);
    if (term.schoolId !== schoolId || offer.termId !== term.id) throw new HttpError(404, "Đăng ký và chỉ tiêu không cùng đợt của trường.");
    if (reg.status !== "eligible") throw new HttpError(409, "Sinh viên chưa ở trạng thái đủ điều kiện.");
    if (offer.status !== "open") throw new HttpError(409, "Chỉ tiêu này đã đóng.");
    const [{ filled } = { filled: 0 }] = await db.select({ filled: sql<number>`count(*)::int` }).from(P).where(and(eq(P.offerId, offer.id), inArray(P.status, ["pending", "confirmed", "grading", "completed"])));
    if (filled >= offer.slots) throw new HttpError(409, "Chỉ tiêu đã đủ người.");
    const [company] = await db.select({ name: companiesTable.name, taxCode: companiesTable.taxCode }).from(companiesTable).where(eq(companiesTable.id, offer.companyId));
    let created: InternshipPlacement | undefined;
    try {
      [created] = await db.insert(P).values({
        registrationId: reg.id, termId: term.id, schoolId, profileId: reg.profileId, route: "school_assigned", offerId: offer.id,
        companyId: offer.companyId, companyName: company?.name ?? "", companyTaxCode: company?.taxCode ?? null,
        position: offer.position, workAddress: offer.workAddress, jobDescription: offer.description, startDate: offer.startDate, endDate: offer.endDate,
        workSchedule: offer.workSchedule, daysPerWeek: offer.daysPerWeek, stipendVnd: offer.stipendVnd,
        mentorName: offer.mentorName, mentorTitle: offer.mentorTitle, mentorEmail: offer.mentorEmail, mentorPhone: offer.mentorPhone,
        schoolDecision: "approved", schoolDecidedBy: user.id, schoolDecidedAt: new Date(), schoolNote: "Nhà trường phân bổ theo chỉ tiêu.",
      }).returning();
    } catch (err) {
      if ((err as { code?: string }).code === "23505") throw new HttpError(409, "Sinh viên đã có nơi thực tập đang hiệu lực.");
      throw err;
    }
    const link = await issueConfirmationLink(created!, school.schoolName, await studentNameOf(reg.profileId));
    await notifyCompany(offer.companyId, { type: "internship_confirmation_requested", title: `${school.schoolName} phân bổ sinh viên vào chỉ tiêu ${offer.position}`, body: "Xác nhận để thỏa thuận có hiệu lực.", link: "/employer/interns" });
    await notifyProfile(reg.profileId, { type: "internship_assigned", title: `Nhà trường đã phân bổ bạn thực tập tại ${company?.name ?? "doanh nghiệp"}`, body: "Đang chờ doanh nghiệp xác nhận.", link: "/student/internships" });
    res.status(201).json({ placementPublicId: created!.publicId, confirmationUrl: link.url, emailDelivery: link.emailDelivery });
  });

  return router;
}

// ═════════════════════════════════════════════════════════════════════════════
// Doanh nghiệp
// ═════════════════════════════════════════════════════════════════════════════
const offerBody = z.object({
  termPublicId: z.uuid(),
  position: text(160).pipe(z.string().min(2, "Nhập vị trí")),
  description: text(3000).nullable().optional(),
  majors: z.array(text(80).pipe(z.string().min(2))).max(20).default([]),
  slots: z.number().int().min(1).max(500),
  workAddress: text(300).pipe(z.string().min(5, "Nhập địa chỉ nơi thực tập")),
  startDate: isoDate, endDate: isoDate,
  workSchedule: z.enum(WORK_SCHEDULES).default("full_time"),
  daysPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  stipendVnd: z.number().int().min(0).max(200_000_000).nullable().optional(),
  mentorName: text(120).pipe(z.string().min(2, "Nhập tên người hướng dẫn")),
  mentorTitle: text(120).nullable().optional(),
  mentorEmail: z.email("Email người hướng dẫn không hợp lệ").max(200),
  mentorPhone: phone.nullable().optional(),
});

export function internshipOpsEmployerRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `eops:${userOf(res).id}` });

  /** Đợt của các trường đang nhận chỉ tiêu (cho phép đường C, chưa lưu trữ). */
  router.get("/internship-terms", async (req, res) => {
    const { q } = parse(z.object({ q: z.string().trim().max(100).optional() }), req.query);
    const rows = await db.select({
      publicId: T.publicId, name: T.name, kind: T.kind, academicYear: T.academicYear, startDate: T.startDate, endDate: T.endDate, minWeeks: T.minWeeks,
      registrationDeadline: T.registrationDeadline, status: T.status, schoolName: schoolsTable.name, contactName: T.contactName, contactEmail: T.contactEmail,
    }).from(T).innerJoin(schoolsTable, eq(schoolsTable.id, T.schoolId))
      .where(and(inArray(T.status, ["open", "closed"]), sql`'school_assigned' = any(${T.allowedRoutes})`, gte(T.endDate, today()),
        q ? sql`(${schoolsTable.name} ilike ${`%${q}%`} or ${T.name} ilike ${`%${q}%`})` : undefined))
      .orderBy(asc(T.startDate)).limit(100);
    res.json(rows);
  });

  router.get("/companies/:companyId/internship-offers", async (req, res) => {
    const { companyId } = parse(z.object({ companyId: z.coerce.number().int().positive() }), req.params);
    await requireCompanyRole(userOf(res), companyId);
    const rows = await db.select({
      publicId: O.publicId, position: O.position, description: O.description, majors: O.majors, slots: O.slots, workAddress: O.workAddress, startDate: O.startDate, endDate: O.endDate,
      workSchedule: O.workSchedule, daysPerWeek: O.daysPerWeek, stipendVnd: O.stipendVnd, mentorName: O.mentorName, mentorTitle: O.mentorTitle, mentorEmail: O.mentorEmail, mentorPhone: O.mentorPhone,
      status: O.status, createdAt: O.createdAt, termPublicId: T.publicId, termName: T.name, termKind: T.kind, schoolName: schoolsTable.name,
      filled: sql<number>`(select count(*)::int from internship_placements p where p.offer_id = ${O.id} and p.status in ('pending', 'confirmed', 'grading', 'completed'))`,
    }).from(O).innerJoin(T, eq(T.id, O.termId)).innerJoin(schoolsTable, eq(schoolsTable.id, T.schoolId))
      .where(eq(O.companyId, companyId)).orderBy(desc(O.createdAt));
    res.json(rows);
  });

  router.post("/companies/:companyId/internship-offers", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { companyId } = parse(z.object({ companyId: z.coerce.number().int().positive() }), req.params);
    const company = await requireCompanyRole(user, companyId, "RECRUITER");
    if (company.companyStatus === "inactive" || company.companyStatus === "rejected") throw new HttpError(403, "Hồ sơ doanh nghiệp chưa được chấp nhận.");
    const body = parse(offerBody, req.body);
    if (body.endDate <= body.startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
    const [term] = await db.select().from(T).where(eq(T.publicId, body.termPublicId));
    if (!term || !["open", "closed"].includes(term.status) || !term.allowedRoutes.includes("school_assigned")) throw new HttpError(404, "Đợt này không nhận chỉ tiêu từ doanh nghiệp.");
    const [created] = await db.insert(O).values({
      companyId, termId: term.id, position: body.position, description: body.description ?? null, majors: body.majors, slots: body.slots, workAddress: body.workAddress,
      startDate: body.startDate, endDate: body.endDate, workSchedule: body.workSchedule, daysPerWeek: body.workSchedule === "part_time" ? body.daysPerWeek ?? null : null,
      stipendVnd: body.stipendVnd ?? null, mentorName: body.mentorName, mentorTitle: body.mentorTitle ?? null, mentorEmail: body.mentorEmail, mentorPhone: body.mentorPhone ?? null, createdBy: user.id,
    }).returning({ publicId: O.publicId });
    await notifySchool(term.schoolId, { type: "internship_offer_created", title: `${company.companyName} nhận ${body.slots} sinh viên thực tập: ${body.position}`, body: term.name, link: "/school-admin/internship-allocation" });
    res.status(201).json(created);
  });

  router.post("/internship-offers/:publicId/status", writeLimit, async (req, res) => {
    const { publicId } = parse(publicIdParam, req.params);
    const { status } = parse(z.object({ status: z.enum(["open", "closed", "withdrawn"]) }), req.body);
    const [offer] = await db.select().from(O).where(eq(O.publicId, publicId));
    if (!offer) throw new HttpError(404, "Không tìm thấy chỉ tiêu.");
    await requireCompanyRole(userOf(res), offer.companyId, "RECRUITER");
    if (offer.status === "withdrawn") throw new HttpError(409, "Chỉ tiêu đã rút.");
    await db.update(O).set({ status }).where(eq(O.id, offer.id));
    res.json({ publicId, status });
  });

  router.get("/internship-placements/:publicId/detail", async (req, res) => {
    const { publicId } = parse(publicIdParam, req.params);
    const pl = await companyPlacement(userOf(res), publicId);
    if (!["confirmed", "grading", "completed"].includes(pl.status)) throw new HttpError(409, "Thỏa thuận chưa có hiệu lực.");
    res.json(await placementDetail(pl, "company"));
  });

  router.post("/internship-placements/:publicId/logs/:weekNo/review", writeLimit, async (req, res) => {
    const { publicId, weekNo } = parse(publicIdParam.extend({ weekNo: z.coerce.number().int().min(1).max(60) }), req.params);
    const pl = await companyPlacement(userOf(res), publicId, "HIRING_MANAGER");
    const body = parse(z.object({ comment: text(1000).nullable().optional() }), req.body);
    if (await gradePublished(pl.id)) throw new HttpError(409, "Điểm đã công bố, nhật ký đã khóa.");
    const [log] = await db.update(L).set({ mentorStatus: body.comment ? "commented" : "acknowledged", mentorComment: body.comment ?? null, mentorAt: new Date() })
      .where(and(eq(L.placementId, pl.id), eq(L.weekNo, weekNo))).returning({ id: L.id });
    if (!log) throw new HttpError(404, "Chưa có nhật ký tuần này.");
    await notifyProfile(pl.profileId, { type: "internship_log_reviewed", title: `Người hướng dẫn đã ${body.comment ? "nhận xét" : "xác nhận"} nhật ký tuần ${weekNo}`, body: body.comment ?? null, link: "/student/internships" });
    res.json({ weekNo, mentorStatus: body.comment ? "commented" : "acknowledged" });
  });

  router.post("/internship-placements/:publicId/evaluation", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(publicIdParam, req.params);
    const pl = await companyPlacement(user, publicId, "HIRING_MANAGER");
    const score = await saveEvaluation(pl, parse(evaluationBody, req.body), { name: user.fullName, email: user.email });
    res.json({ score });
  });

  return router;
}

// ═════════════════════════════════════════════════════════════════════════════
// Người hướng dẫn qua link và giấy tờ
// ═════════════════════════════════════════════════════════════════════════════
export function internshipOpsPublicRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const limit = rateLimit({ windowMs: 10 * 60_000, max: 30, key: (req) => `ieval:${req.ip}` });
  router.use("/internship-evaluations", limit);

  async function byToken(token: string) {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw new HttpError(404, "Đường link không hợp lệ.");
    const [row] = await db.select({ token: K, placement: P }).from(K).innerJoin(P, eq(P.id, K.placementId))
      .where(and(eq(K.tokenHash, hashToken(token)), eq(K.purpose, "evaluate")));
    if (!row) throw new HttpError(404, "Đường link không hợp lệ hoặc đã được thay bằng link mới.");
    if (row.token.usedAt) throw new HttpError(410, "Phiếu đánh giá đã được gửi hoặc link đã được thay bằng link mới.");
    if (row.token.expiresAt.getTime() < Date.now()) throw new HttpError(410, "Đường link đã hết hạn. Liên hệ nhà trường để nhận link mới.");
    return row;
  }

  router.get("/internship-evaluations/:token", async (req, res) => {
    const { placement, token } = await byToken(String(req.params.token));
    const detail = await placementDetail(placement, "mentor");
    res.json({ ...detail, studentName: await studentNameOf(placement.profileId), evaluation: null, grade: null, expiresAt: token.expiresAt });
  });

  router.post("/internship-evaluations/:token", async (req, res) => {
    const { placement, token } = await byToken(String(req.params.token));
    const body = parse(evaluationBody.extend({ evaluatorName: text(120).pipe(z.string().min(2, "Nhập họ tên người đánh giá")) }), req.body);
    const score = await saveEvaluation(placement, body, { name: body.evaluatorName, email: token.email });
    res.json({ score });
  });

  /**
   * Dữ liệu cho giấy giới thiệu, phiếu tiếp nhận và phiếu đánh giá (in từ trình duyệt).
   * Ai thuộc một trong ba bên của thỏa thuận mới xem được.
   */
  router.get("/internship-documents/:publicId", auth.requireUser, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(publicIdParam, req.params);
    const pl = await placementByPublicId(publicId);
    if (!["pending", "confirmed", "grading", "completed"].includes(pl.status) || pl.schoolDecision !== "approved") throw new HttpError(409, "Giấy tờ có sau khi nhà trường duyệt nơi thực tập.");
    const profile = await getOrCreateProfile(user);
    let allowed = profile.id === pl.profileId;
    if (!allowed && pl.companyId) {
      const [m] = await db.select({ id: companyMembershipsTable.id }).from(companyMembershipsTable)
        .where(and(eq(companyMembershipsTable.userId, user.id), eq(companyMembershipsTable.companyId, pl.companyId), eq(companyMembershipsTable.status, "active")));
      allowed = !!m;
    }
    if (!allowed) allowed = await requireSchoolAccess(user, pl.schoolId).then(() => true, () => false);
    if (!allowed) throw new HttpError(404, "Không tìm thấy thỏa thuận thực tập.");
    const term = await termOf(pl.termId);
    const [info] = await db.select({
      studentName: usersTable.fullName, studentCode: studentsTable.studentCode, major: studentsTable.major, className: sql<string | null>`(select c.class_name from student_placements sp join classes c on c.id = sp.class_id where sp.student_id = ${studentsTable.id} limit 1)`,
      dateOfBirth: studentsTable.dateOfBirth, schoolName: schoolsTable.name, schoolAddress: schoolsTable.address, schoolLogo: schoolsTable.logo,
    }).from(R).innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, R.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
      .innerJoin(schoolsTable, eq(schoolsTable.id, pl.schoolId)).leftJoin(studentsTable, eq(studentsTable.id, R.studentId)).where(eq(R.id, pl.registrationId));
    const [evaluation] = await db.select().from(E).where(eq(E.placementId, pl.id));
    res.json({
      ...info, termName: term.name, termKind: term.kind, academicYear: term.academicYear, contactName: term.contactName, contactEmail: term.contactEmail, contactPhone: term.contactPhone,
      criteria: criteriaOf(term), companyName: pl.companyName, companyTaxCode: pl.companyTaxCode, position: pl.position, department: pl.department, workAddress: pl.workAddress,
      startDate: pl.startDate, endDate: pl.endDate, workSchedule: pl.workSchedule, daysPerWeek: pl.daysPerWeek, mentorName: pl.mentorName, mentorTitle: pl.mentorTitle,
      advisorName: pl.advisorName, status: pl.status, companyDecision: pl.companyDecision, companySignerName: pl.companySignerName, companySignerTitle: pl.companySignerTitle, companyDecidedAt: pl.companyDecidedAt,
      schoolDecidedAt: pl.schoolDecidedAt,
      evaluation: evaluation && profile.id !== pl.profileId ? { criteriaScores: evaluation.criteriaScores, score: Number(evaluation.score), absentDays: evaluation.absentDays, comment: evaluation.comment, evaluatorName: evaluation.evaluatorName, submittedAt: evaluation.submittedAt } : null,
    });
  });

  return router;
}

