/**
 * Đơn xin thực tập (spec `specs/08-thuc-tap-ba-ben.md`, INT-19 đến INT-25): sinh viên viết một đơn kèm CV, mọi doanh nghiệp
 * đã xác minh xem được, doanh nghiệp mời, sinh viên đồng ý thì hai bên trao đổi trong `internship_requests` như trước.
 *
 *   /v2/internship-listings/preview           bản ẩn danh cho khách (chỉ đơn sinh viên cho phép)
 *   /v2/me/internship-listing                 sinh viên: xem, đăng, tạm ẩn
 *   /v2/employer/companies/:id/internship-listings...   doanh nghiệp đã xác minh: tìm, xem, lưu, mời
 *   /v2/school/:id/internship-unplaced...     trường: sinh viên đã đăng ký đợt mà chưa có nơi
 *   /admin/recruitment/internship-exchange... quản trị: số liệu thật, giới thiệu đơn, ẩn đơn vi phạm
 */
import { and, asc, desc, eq, gte, inArray, sql, type SQL } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, candidateEducationsTable, candidateProfilesTable, candidateSkillsTable, companiesTable, internshipListingCompaniesTable, internshipListingsTable, internshipRegistrationsTable,
  internshipRequestMessagesTable, internshipRequestsTable, internshipTermsTable, notificationsTable, provincesTable, resumesTable, skillsTable, studentsTable, usersTable,
  INTERNSHIP_REQUEST_PURPOSES, WORK_SCHEDULES, type InternshipListing,
} from "@workspace/db";
import { requireSchoolAccess } from "./access";
import { HttpError, parse, plainText, rateLimit, uuidParam } from "./http";
import { getOrCreateProfile, requireCompanyRole, userOf, type createAuth } from "./identity";
import { maskContact, maskResume, matchListing, norm, type CompanyDemand, type PostingDemand } from "./internship-listing-match";
import { GRACE_DAYS } from "./internship-listing-rules";
import { recommendPostings } from "./match-data";
import { postingPath } from "./match-push";
import { canReceive, companyLink, mailCompany, mailProfile, studentLink } from "./internship-request-routes";
import { allSamples, samplesFor } from "./internship-samples";
import { notifyCompany, notifyProfile, studentOf, today, weeksBetween } from "./internship-routes";

const L = internshipListingsTable;
const LC = internshipListingCompaniesTable;
const Q = internshipRequestsTable;
const C = companiesTable;
const R = internshipRegistrationsTable;
const DAY = 86_400_000;
const MAX_PENDING_INVITES = 30;
const INVITE_DAYS = 14;
const PAGE = 20;
/** Matching runs in memory over the newest listings that pass the filters. */
const MATCH_WINDOW = 500;

const text = (max: number) => z.string().trim().max(max).transform(plainText);
const isoDate = z.iso.date();
const companyParam = z.object({ companyId: z.coerce.number().int().positive() });
const listingParam = companyParam.extend({ publicId: z.uuid() });
const oldestStart = () => new Date(Date.now() - GRACE_DAYS * DAY).toISOString().slice(0, 10);
const visible = () => and(eq(L.status, "open"), gte(L.startDate, oldestStart()));

const listingBody = z.object({
  purpose: z.enum(INTERNSHIP_REQUEST_PURPOSES),
  position: text(160).pipe(z.string().min(2, "Nhập vị trí hoặc mảng việc muốn thực tập")),
  wishes: text(1500).pipe(z.string().min(40, "Nội dung muốn được làm và học tối thiểu 40 ký tự")),
  strengths: text(1500).pipe(z.string().min(40, "Phần đã làm được tối thiểu 40 ký tự")),
  thesisTopic: text(500).nullable().default(null),
  skills: z.array(text(60).pipe(z.string().min(1))).min(3, "Nhập ít nhất 3 kỹ năng").max(15),
  portfolioUrl: z.url({ protocol: /^https?$/, error: "Link sản phẩm phải bắt đầu bằng http" }).max(500).nullable().default(null),
  schoolName: text(200).nullable().default(null),
  major: text(160).nullable().default(null),
  studyYear: z.number().int().min(1).max(7).nullable().default(null),
  startDate: isoDate, endDate: isoDate,
  workSchedule: z.enum(WORK_SCHEDULES),
  daysPerWeek: z.number().int().min(1).max(7).nullable().default(null),
  provinceIds: z.array(z.number().int().positive()).max(5),
  remoteOk: z.boolean(),
  resumeId: z.number().int().positive({ error: "Chọn CV gửi kèm" }),
  shareGpa: z.boolean().default(false),
  publicPreview: z.boolean().default(false),
  consent: z.literal(true, { error: "Cần đồng ý cho doanh nghiệp đã xác minh xem đơn và CV" }),
});
const inviteBody = z.object({
  position: text(160).pipe(z.string().min(2, "Nhập vị trí thực tập")),
  stipendVnd: z.number().int().min(0).max(200_000_000).nullable().default(null),
  workAddress: text(300).nullable().default(null),
  message: text(2000).pipe(z.string().min(30, "Lời mời tối thiểu 30 ký tự để sinh viên hiểu công việc")),
});

const provinceNames = sql<string[]>`coalesce((select array_agg(p.name order by p.name) from provinces p where p.id = any(${L.provinceIds})), '{}')`;
const cardColumns = {
  id: L.id, publicId: L.publicId, purpose: L.purpose, position: L.position, wishes: L.wishes, thesisTopic: L.thesisTopic, skills: L.skills, schoolName: L.schoolName, major: L.major,
  studyYear: L.studyYear, startDate: L.startDate, endDate: L.endDate, workSchedule: L.workSchedule, daysPerWeek: L.daysPerWeek, provinceIds: L.provinceIds, provinces: provinceNames,
  remoteOk: L.remoteOk, publishedAt: L.publishedAt, fullName: usersTable.fullName, avatarUrl: usersTable.avatarUrl,
  verifiedBySchool: sql<boolean>`${candidateProfilesTable.studentId} is not null`, hasPortfolio: sql<boolean>`${L.portfolioUrl} is not null`,
};
const cards = (where: SQL | undefined, limit = MATCH_WINDOW) => db.select(cardColumns).from(L)
  .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, L.profileId)).innerJoin(usersTable, and(eq(usersTable.id, candidateProfilesTable.userId), eq(usersTable.status, "active")))
  .where(where).orderBy(desc(L.publishedAt)).limit(limit);

// ── Nhu cầu của doanh nghiệp ─────────────────────────────────────────────────
type Demand = CompanyDemand & { companyId: number; companyName: string; digestAt: Date | null };
/** What each company looks for: its intake settings plus internship postings that are open now. */
async function demandOf(where: SQL | undefined): Promise<Demand[]> {
  const companies = await db.select({ id: C.id, name: C.name, majors: C.internshipMajors, provinceId: C.provinceId, digestAt: C.internshipDigestAt }).from(C).where(where).limit(5000);
  if (!companies.length) return [];
  const postings = await db.execute<{ company_id: number } & Record<string, unknown> & { title: string; majors: string[]; types: string[]; province_id: number | null; start_date: string | null; start_flexible: boolean; remote: boolean; skills: string[] }>(sql`
    select jp.company_id, jp.title, jp.accepted_majors as majors, jp.accepted_internship_types as types, jp.province_id, jp.internship_start_date::text as start_date, jp.start_flexible, jp.work_mode = 'remote' as remote,
      coalesce((select array_agg(s.name) from job_posting_skills js join skills s on s.id = js.skill_id where js.job_posting_id = jp.id), '{}') as skills
    from job_postings jp where jp.kind = 'internship' and jp.status = 'published' and jp.deleted_at is null and (jp.expires_at is null or jp.expires_at > now())
      and ${inArray(sql`jp.company_id`, companies.map((c) => c.id))}`);
  const byCompany = new Map<number, PostingDemand[]>();
  for (const p of postings.rows) {
    const list = byCompany.get(p.company_id) ?? [];
    list.push({ title: p.title, majors: p.majors, skills: p.skills, provinceId: p.province_id, startDate: p.start_date, startFlexible: p.start_flexible, types: p.types, remote: p.remote });
    byCompany.set(p.company_id, list);
  }
  return companies.map((c) => ({ companyId: c.id, companyName: c.name, digestAt: c.digestAt, majors: c.majors, provinceId: c.provinceId, postings: byCompany.get(c.id) ?? [] }));
}

// ── Tiến trình nền ───────────────────────────────────────────────────────────
/**
 * INT-23: tells recruiters about new listings that fit their open internships, at most once a day per company.
 * The stamp is claimed before writing, so two instances cannot both send. Returns how many companies were told.
 */
export async function runListingDigests(): Promise<number> {
  const listings = await cards(and(visible(), gte(L.publishedAt, new Date(Date.now() - 30 * DAY))));
  if (!listings.length) return 0;
  const companies = (await demandOf(and(canReceive, sql`(${C.internshipDigestAt} is null or ${C.internshipDigestAt} < now() - interval '1 day')`,
    sql`(cardinality(${C.internshipMajors}) > 0 or exists (select 1 from job_postings jp where jp.company_id = ${C.id} and jp.kind = 'internship' and jp.status = 'published'))`)));
  let told = 0;
  for (const company of companies) {
    const fresh = listings.filter((l) => (!company.digestAt || l.publishedAt > company.digestAt) && matchListing(l, company).tier !== "other");
    if (!fresh.length) continue;
    const [claimed] = await db.update(C).set({ internshipDigestAt: new Date() })
      .where(and(eq(C.id, company.companyId), sql`(${C.internshipDigestAt} is null or ${C.internshipDigestAt} < now() - interval '1 day')`)).returning({ id: C.id });
    if (!claimed) continue;
    told++;
    const title = fresh.length === 1 ? "Có 1 sinh viên mới phù hợp nhu cầu thực tập của công ty" : `Có ${fresh.length} sinh viên mới phù hợp nhu cầu thực tập của công ty`;
    const body = fresh.slice(0, 3).map((l) => `${l.major}: ${l.position}`).join(" · ");
    await notifyCompany(company.companyId, { type: "internship_listing_match", title, body, link: "/employer/internship-students" });
    await mailCompany(company.companyId, title, `${body}. Mở danh sách để xem CV và gửi lời mời.`, "/employer/internship-students").catch(() => undefined);
  }
  return told;
}

/** An invitation nobody answers must not hold a slot for ever. */
export async function expireInvitations(): Promise<number> {
  const old = await db.update(Q).set({ status: "withdrawn", decisionNote: `Lời mời hết hạn sau ${INVITE_DAYS} ngày chưa được trả lời.`, resumeSnapshot: null })
    .where(and(eq(Q.status, "invited"), sql`${Q.createdAt} < now() - ${`${INVITE_DAYS} days`}::interval`)).returning({ id: Q.id });
  return old.length;
}

// ── Công khai ────────────────────────────────────────────────────────────────
export function internshipListingPublicRoutes(): Router {
  const router = Router();
  /** INT-26: fictional content that shows each party what the exchange is for. Empty once an admin removes it. */
  router.get("/internship-listings/samples", async (_req, res) => { res.json(await allSamples()); });

  /** No name, school, CV or id: enough for a company to see that fitting students are here, not enough to identify one. */
  router.get("/internship-listings/preview", async (req, res) => {
    const { q } = parse(z.object({ q: z.string().trim().max(80).optional() }), req.query);
    const [all, [companies]] = await Promise.all([
      cards(visible()),
      db.select({ n: sql<number>`count(*)::int` }).from(C).where(canReceive),
    ]);
    const shown = new Set((await db.select({ id: L.id }).from(L).where(and(visible(), eq(L.publicPreview, true)))).map((r) => r.id));
    const needle = q ? norm(q) : "";
    const items = all.filter((l) => shown.has(l.id) && (!needle || norm(`${l.major} ${l.position} ${l.skills.join(" ")}`).includes(needle))).slice(0, 24);
    const majors = new Map<string, { major: string; n: number }>();
    for (const l of all.filter((x) => shown.has(x.id))) { const k = norm(l.major); majors.set(k, { major: majors.get(k)?.major ?? l.major, n: (majors.get(k)?.n ?? 0) + 1 }); }
    res.json({
      total: all.length, companies: companies?.n ?? 0, majors: [...majors.values()].sort((a, b) => b.n - a.n).slice(0, 8),
      items: items.map((l) => ({ purpose: l.purpose, position: l.position, major: l.major, studyYear: l.studyYear, skills: l.skills.slice(0, 6), provinces: l.provinces, remoteOk: l.remoteOk, startMonth: l.startDate.slice(0, 7), weeks: weeksBetween(l.startDate, l.endDate), workSchedule: l.workSchedule, verifiedBySchool: l.verifiedBySchool })),
    });
  });
  return router;
}

// ── Sinh viên ────────────────────────────────────────────────────────────────
export function internshipListingMeRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use("/me/internship-listing", auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 20, key: (_req, res) => `ilist:${userOf(res).id}` });

  router.get("/me/internship-listing", async (_req, res) => {
    const user = userOf(res);
    const profile = await getOrCreateProfile(user);
    const student = await studentOf(user, profile);
    const [[listing], [education], skills] = await Promise.all([
      db.select().from(L).where(eq(L.profileId, profile.id)),
      db.select({ schoolName: candidateEducationsTable.schoolName, major: candidateEducationsTable.major }).from(candidateEducationsTable).where(eq(candidateEducationsTable.profileId, profile.id)).orderBy(desc(candidateEducationsTable.endYear)).limit(1),
      db.select({ name: skillsTable.name }).from(candidateSkillsTable).innerJoin(skillsTable, eq(skillsTable.id, candidateSkillsTable.skillId)).where(eq(candidateSkillsTable.profileId, profile.id)).limit(15),
    ]);
    const activity = listing ? {
      viewers: await db.select({ companyId: C.id, companyName: C.name, companyLogo: C.logo, viewedAt: LC.viewedAt, saved: sql<boolean>`${LC.savedAt} is not null` }).from(LC).innerJoin(C, eq(C.id, LC.companyId))
        .where(and(eq(LC.listingId, listing.id), sql`${LC.viewedAt} is not null`)).orderBy(desc(LC.viewedAt)).limit(20),
      invitations: (await db.select({ n: sql<number>`count(*)::int` }).from(Q).where(and(eq(Q.profileId, profile.id), eq(Q.initiatedBy, "company"), gte(Q.createdAt, listing.createdAt))))[0]!.n,
      matchingCompanies: (await demandOf(and(canReceive))).filter((d) => matchListing(listing, d).tier !== "other").length,
    } : null;
    res.json({
      listing: listing ? { ...listing, id: undefined, profileId: undefined, live: listing.status === "open" && listing.startDate >= oldestStart() } : null, activity,
      defaults: {
        schoolName: student?.schoolName ?? education?.schoolName ?? null, major: student?.major ?? education?.major ?? null, studyYear: student?.academicYearNo ?? null,
        verifiedBySchool: !!student, hasGpa: !!student?.gpa, skills: skills.map((s) => s.name), provinceId: profile.provinceId,
      },
    });
  });

  router.put("/me/internship-listing", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { consent: _consent, resumeId, ...body } = parse(listingBody, req.body);
    if (body.endDate <= body.startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
    if (body.startDate < today()) throw new HttpError(400, "Ngày bắt đầu đã qua.");
    if (weeksBetween(body.startDate, body.endDate) > 52) throw new HttpError(400, "Thời gian thực tập tối đa 52 tuần.");
    if (!body.remoteOk && !body.provinceIds.length) throw new HttpError(400, "Chọn ít nhất một tỉnh thành, hoặc chọn làm từ xa.");
    const profile = await getOrCreateProfile(user);
    const student = await studentOf(user, profile);
    const schoolName = student?.schoolName ?? body.schoolName;
    const major = student?.major ?? body.major;
    if (!schoolName || !major) throw new HttpError(400, "Nhập trường và ngành bạn đang học.");
    const provinceIds = [...new Set(body.provinceIds)];
    if (provinceIds.length) {
      const known = await db.select({ id: provincesTable.id }).from(provincesTable).where(inArray(provincesTable.id, provinceIds));
      if (known.length !== provinceIds.length) throw new HttpError(400, "Tỉnh thành không hợp lệ.");
    }
    const [cv] = await db.select({ title: resumesTable.title, data: resumesTable.data }).from(resumesTable).where(and(eq(resumesTable.id, resumeId), eq(resumesTable.profileId, profile.id)));
    if (!cv) throw new HttpError(400, "CV không thuộc tài khoản của bạn.");
    if (!["summary", "experience", "education", "skills"].some((k) => typeof cv.data[k] === "string" && (cv.data[k] as string).trim())) throw new HttpError(400, "CV này chưa có nội dung. Bổ sung CV trước khi đăng đơn.");
    const [current] = await db.select().from(L).where(eq(L.profileId, profile.id));
    if (current?.status === "hidden") throw new HttpError(409, `Đơn đang bị quản trị ẩn${current.moderationNote ? `: ${current.moderationNote}` : ""}. Liên hệ hỗ trợ để mở lại.`);
    const values = {
      ...body, provinceIds, schoolName, major, studyYear: student?.academicYearNo ?? body.studyYear, daysPerWeek: body.workSchedule === "part_time" ? body.daysPerWeek : null,
      position: maskContact(body.position), wishes: maskContact(body.wishes), strengths: maskContact(body.strengths), thesisTopic: body.thesisTopic ? maskContact(body.thesisTopic) : null,
      skills: [...new Map(body.skills.map((s) => [norm(s), maskContact(s)])).values()], resumeId, resumeSnapshot: maskResume(cv), consentAt: new Date(), status: "open" as const, moderationNote: null,
    };
    if (values.skills.length < 3) throw new HttpError(400, "Nhập ít nhất 3 kỹ năng khác nhau.");
    // Editing an open listing keeps its place in the list; only a listing that was off counts as new.
    const isNew = !current || current.status !== "open" || current.startDate < oldestStart();
    const [saved] = await db.insert(L).values({ ...values, profileId: profile.id })
      .onConflictDoUpdate({ target: L.profileId, set: { ...values, updatedAt: new Date(), ...(isNew ? { publishedAt: new Date() } : {}) }, setWhere: sql`${L.status} <> 'hidden'` }).returning({ publicId: L.publicId, status: L.status });
    if (!saved) throw new HttpError(409, "Đơn đang bị quản trị ẩn. Liên hệ hỗ trợ để mở lại.");
    if (isNew && process.env["JOB_ALERT_WORKER"] !== "off") void runListingDigests().catch((err) => req.log?.error({ err }, "internship listing digest failed"));
    res.status(current ? 200 : 201).json(saved);
  });

  router.post("/me/internship-listing/pause", writeLimit, async (_req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const [saved] = await db.update(L).set({ status: "paused" }).where(and(eq(L.profileId, profile.id), eq(L.status, "open"))).returning({ status: L.status });
    if (!saved) throw new HttpError(409, "Đơn hiện không ở trạng thái đang hiển thị.");
    res.json(saved);
  });

  /** Withdrawing consent removes the listing, its CV copy and who saw it. Conversations already agreed to are kept. */
  router.delete("/me/internship-listing", writeLimit, async (_req, res) => {
    const profile = await getOrCreateProfile(userOf(res));
    const gone = await db.delete(L).where(and(eq(L.profileId, profile.id), sql`${L.status} <> 'hidden'`)).returning({ id: L.id });
    if (!gone.length) throw new HttpError(404, "Bạn chưa có đơn, hoặc đơn đang bị quản trị ẩn.");
    // Invitations not answered yet carry a copy of the CV; the student never agreed to those, so they go too.
    await db.delete(Q).where(and(eq(Q.profileId, profile.id), eq(Q.initiatedBy, "company"), eq(Q.status, "invited")));
    res.json({ deleted: true });
  });
  return router;
}

// ── Doanh nghiệp ─────────────────────────────────────────────────────────────
export function internshipListingEmployerRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `elist:${userOf(res).id}` });

  async function member(res: Parameters<typeof userOf>[0], companyId: number, role: "HIRING_MANAGER" | "RECRUITER" = "HIRING_MANAGER") {
    const membership = await requireCompanyRole(userOf(res), companyId, role);
    if (membership.companyStatus !== "active") throw new HttpError(403, "Doanh nghiệp cần được xác minh trước khi xem đơn xin thực tập.");
    return membership;
  }
  async function openListing(publicId: string): Promise<InternshipListing> {
    const [row] = await db.select().from(L).where(and(eq(L.publicId, publicId), visible()));
    if (!row) throw new HttpError(404, "Đơn này không còn hiển thị. Sinh viên có thể đã có nơi thực tập.");
    return row;
  }
  const relation = async (companyId: number, ids: number[]) => {
    if (!ids.length) return new Map<number, { viewed: boolean; saved: boolean; introduced: boolean; request: { publicId: string; status: string } | null }>();
    const [marks, requests] = await Promise.all([
      db.select().from(LC).where(and(eq(LC.companyId, companyId), inArray(LC.listingId, ids))),
      db.select({ listingId: L.id, publicId: Q.publicId, status: Q.status }).from(Q).innerJoin(L, eq(L.profileId, Q.profileId)).where(and(eq(Q.companyId, companyId), inArray(L.id, ids))).orderBy(asc(Q.id)),
    ]);
    return new Map(ids.map((id) => {
      const mark = marks.find((m) => m.listingId === id);
      const request = requests.filter((r) => r.listingId === id).at(-1);
      return [id, { viewed: !!mark?.viewedAt, saved: !!mark?.savedAt, introduced: !!mark?.introducedAt, request: request ? { publicId: request.publicId, status: request.status } : null }];
    }));
  };

  router.get("/companies/:companyId/internship-listings", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await member(res, companyId);
    const query = parse(z.object({
      q: z.string().trim().max(80).optional(), provinceId: z.coerce.number().int().positive().optional(), purpose: z.enum(INTERNSHIP_REQUEST_PURPOSES).optional(),
      view: z.enum(["match", "all", "saved"]).default("match"), page: z.coerce.number().int().min(1).max(100).default(1),
    }), req.query);
    const [[demand], rows] = await Promise.all([
      demandOf(eq(C.id, companyId)),
      cards(and(visible(), query.purpose ? eq(L.purpose, query.purpose) : undefined,
        query.provinceId ? sql`(${query.provinceId} = any(${L.provinceIds}) or ${L.remoteOk})` : undefined,
        query.view === "saved" ? sql`exists (select 1 from internship_listing_companies lc where lc.listing_id = ${L.id} and lc.company_id = ${companyId} and lc.saved_at is not null)` : undefined)),
    ]);
    const needle = query.q ? norm(query.q) : "";
    const found = rows.filter((l) => !needle || norm(`${l.major} ${l.position} ${l.schoolName} ${l.skills.join(" ")}`).includes(needle)).map((l) => ({ ...l, match: matchListing(l, demand!) }));
    const introduced = new Set((await db.select({ id: LC.listingId }).from(LC).where(and(eq(LC.companyId, companyId), sql`${LC.introducedAt} is not null`))).map((r) => r.id));
    const fitting = found.filter((l) => l.match.tier !== "other" || introduced.has(l.id));
    const list = query.view === "match" ? fitting.sort((a, b) => Number(introduced.has(b.id)) - Number(introduced.has(a.id)) || b.match.points - a.match.points || b.publishedAt.getTime() - a.publishedAt.getTime()) : found;
    const page = list.slice((query.page - 1) * PAGE, query.page * PAGE);
    const marks = await relation(companyId, page.map((l) => l.id));
    const samples = query.view === "saved" || query.page > 1 ? [] : await samplesFor(demand!, { q: query.q, provinceId: query.provinceId, purpose: query.purpose });
    res.json({
      samples: samples.map(({ provinceIds: _p, ...l }) => l),
      page: query.page, pageSize: PAGE, total: list.length, counts: { match: fitting.length, all: found.length },
      needs: { majors: [...new Set([...demand!.majors, ...demand!.postings.flatMap((p) => p.majors)])], postings: demand!.postings.length },
      items: page.map(({ id, provinceIds: _p, ...l }) => ({ ...l, ...marks.get(id)! })),
    });
  });

  router.get("/companies/:companyId/internship-listings/:publicId", async (req, res) => {
    const { companyId, publicId } = parse(listingParam, req.params);
    await member(res, companyId);
    const listing = await openListing(publicId);
    const [[card], [demand], [student]] = await Promise.all([
      cards(eq(L.id, listing.id), 1), demandOf(eq(C.id, companyId)),
      db.select({ gpa: studentsTable.gpa }).from(candidateProfilesTable).innerJoin(studentsTable, eq(studentsTable.id, candidateProfilesTable.studentId)).where(eq(candidateProfilesTable.id, listing.profileId)),
    ]);
    if (!card) throw new HttpError(404, "Đơn này không còn hiển thị.");
    await db.insert(LC).values({ listingId: listing.id, companyId, viewedAt: new Date() }).onConflictDoUpdate({ target: [LC.listingId, LC.companyId], set: { viewedAt: new Date() } });
    const { id, provinceIds: _p, ...rest } = card;
    res.json({ ...rest, ...(await relation(companyId, [id])).get(id)!, strengths: listing.strengths, portfolioUrl: listing.portfolioUrl, resume: listing.resumeSnapshot, gpa: listing.shareGpa ? student?.gpa ?? null : null, match: matchListing(card, demand!) });
  });

  router.put("/companies/:companyId/internship-listings/:publicId/saved", writeLimit, async (req, res) => {
    const { companyId, publicId } = parse(listingParam, req.params);
    await member(res, companyId);
    const { saved } = parse(z.object({ saved: z.boolean() }), req.body);
    const listing = await openListing(publicId);
    const savedAt = saved ? new Date() : null;
    await db.insert(LC).values({ listingId: listing.id, companyId, savedAt }).onConflictDoUpdate({ target: [LC.listingId, LC.companyId], set: { savedAt } });
    res.json({ saved });
  });

  /** INT-21: the student learns who asks, for what and on which terms, before sharing any contact detail. */
  router.post("/companies/:companyId/internship-listings/:publicId/invite", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { companyId, publicId } = parse(listingParam, req.params);
    const membership = await member(res, companyId, "RECRUITER");
    const { message, ...invite } = parse(inviteBody, req.body);
    if (/(đặt cọc|nộp phí|phí giữ chỗ|phí hồ sơ)/i.test(message)) throw new HttpError(400, "Không được yêu cầu sinh viên đặt cọc hoặc nộp phí.");
    const listing = await openListing(publicId);
    const [own] = await db.select({ userId: candidateProfilesTable.userId }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, listing.profileId));
    if (own?.userId === user.id) throw new HttpError(409, "Đây là đơn của chính bạn.");
    const created = await db.transaction(async (tx) => {
      // The company row lock makes the count and the insert one step.
      await tx.execute(sql`select id from companies where id = ${companyId} for update`);
      const before = await tx.select({ status: Q.status, initiatedBy: Q.initiatedBy, updatedAt: Q.updatedAt }).from(Q).where(and(eq(Q.companyId, companyId), eq(Q.profileId, listing.profileId)));
      if (before.some((r) => ["invited", "sent", "discussing", "accepted"].includes(r.status))) throw new HttpError(409, "Công ty và sinh viên này đang có lời mời hoặc đề nghị. Mở mục Thực tập sinh để xem.");
      if (before.some((r) => r.initiatedBy === "company" && r.status === "withdrawn" && r.updatedAt.getTime() > Date.now() - 30 * DAY)) throw new HttpError(409, "Sinh viên chưa nhận lời mời gần đây của công ty. Bạn mời lại được sau 30 ngày.");
      const [pending] = await tx.select({ n: sql<number>`count(*)::int` }).from(Q).where(and(eq(Q.companyId, companyId), eq(Q.status, "invited")));
      if (pending!.n >= MAX_PENDING_INVITES) throw new HttpError(409, `Công ty đang có ${MAX_PENDING_INVITES} lời mời chờ trả lời. Chờ sinh viên trả lời trước khi mời thêm.`);
      const [row] = await tx.insert(Q).values({
        profileId: listing.profileId, companyId, initiatedBy: "company", invite, status: "invited", purpose: listing.purpose, position: listing.position, thesisTopic: listing.thesisTopic,
        introduction: `${listing.wishes}\n\n${listing.strengths}`, schoolName: listing.schoolName, major: listing.major, startDate: listing.startDate, endDate: listing.endDate,
        workSchedule: listing.workSchedule, daysPerWeek: listing.daysPerWeek, resumeSnapshot: listing.resumeSnapshot, shareGpa: listing.shareGpa,
        companyViewedAt: new Date(), companyReadAt: new Date(), studentReadAt: new Date(0),
      }).returning();
      await tx.insert(internshipRequestMessagesTable).values({ requestId: row!.id, sender: "company", authorUserId: user.id, body: message });
      return row!;
    });
    const title = `${membership.companyName} mời bạn thực tập: ${invite.position}`;
    await notifyProfile(listing.profileId, { type: "internship_invite", title, body: message.slice(0, 160), link: studentLink(created.publicId) });
    void mailProfile(listing.profileId, title, `${message.slice(0, 400)}\n\nCông ty chỉ thấy email và số điện thoại của bạn khi bạn đồng ý trao đổi. Lời mời hết hạn sau ${INVITE_DAYS} ngày.`, studentLink(created.publicId)).catch(() => undefined);
    res.status(201).json({ publicId: created.publicId, status: created.status, link: companyLink(created.publicId) });
  });
  return router;
}

// ── Nhà trường ───────────────────────────────────────────────────────────────
export function internshipListingSchoolRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });
  const reminded = sql<boolean>`exists (select 1 from notifications n where n.user_id = ${candidateProfilesTable.userId} and n.type = 'internship_unplaced_reminder' and n.created_at > now() - interval '7 days')`;

  const unplaced = (schoolId: number, extra?: SQL) => db.select({
    publicId: R.publicId, profileId: R.profileId, fullName: usersTable.fullName, studentCode: studentsTable.studentCode, major: studentsTable.major, termName: internshipTermsTable.name, termStart: internshipTermsTable.startDate,
    route: R.route, status: R.status, userId: candidateProfilesTable.userId,
    listingOpen: sql<boolean>`exists (select 1 from internship_listings l where l.profile_id = ${R.profileId} and l.status = 'open' and l.start_date >= ${oldestStart()})`,
    contacted: sql<number>`(select count(*)::int from internship_requests q where q.profile_id = ${R.profileId} and q.status in ('sent', 'discussing', 'accepted'))`,
    reminded,
  }).from(R).innerJoin(internshipTermsTable, eq(internshipTermsTable.id, R.termId)).innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, R.profileId))
    .innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId)).leftJoin(studentsTable, eq(studentsTable.id, R.studentId))
    .where(and(eq(internshipTermsTable.schoolId, schoolId), inArray(internshipTermsTable.status, ["open", "closed"]), inArray(R.status, ["submitted", "eligible"]),
      sql`not exists (select 1 from internship_placements p where p.registration_id = ${R.id} and p.status in ('pending', 'confirmed', 'grading', 'completed'))`, extra))
    .orderBy(asc(internshipTermsTable.startDate), asc(usersTable.fullName)).limit(500);

  /** INT-24: the students a school worries about most: registered, term approaching, no place yet. */
  router.get("/:schoolId/internship-unplaced", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    res.json((await unplaced(schoolId)).map(({ userId: _u, profileId: _p, ...row }) => row));
  });
  router.post("/:schoolId/internship-unplaced/remind", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const school = await requireSchoolAccess(userOf(res), schoolId);
    const { publicIds } = parse(z.object({ publicIds: z.array(z.uuid()).min(1).max(500) }), req.body);
    const rows = (await unplaced(schoolId, inArray(R.publicId, publicIds))).filter((r) => !r.reminded);
    const people = [...new Map(rows.map((r) => [r.userId, r])).values()];
    // The reminder names a few internship postings that fit the student, so it comes with something to act on.
    const suggestions = new Map(await Promise.all(people.map(async (r) => [r.userId, (await recommendPostings(r.profileId, 3, ["internship"])).filter((x) => x.match.tier !== "possible")] as const)));
    if (people.length) await db.insert(notificationsTable).values(people.map((r) => {
      const fits = suggestions.get(r.userId) ?? [];
      const hint = fits.length ? ` Tin thực tập hợp với bạn: ${fits.map((x) => x.companyName ? `${x.title} (${x.companyName})` : x.title).join("; ")}.` : "";
      return {
        userId: r.userId, type: "internship_unplaced_reminder", title: `${school.schoolName} nhắc: bạn chưa có nơi thực tập`,
        body: ((r.listingOpen ? "Đơn của bạn đang hiển thị. Gửi thêm đề nghị tới vài doanh nghiệp phù hợp." : "Đăng đơn xin thực tập để doanh nghiệp tìm thấy và mời bạn.") + hint).slice(0, 500),
        link: fits.length === 1 ? postingPath(fits[0]!) : r.listingOpen ? "/student/internship-requests?muc=tim" : "/student/internship-listing",
      };
    }));
    res.json({ reminded: people.length });
  });
  return router;
}

// ── Quản trị nền tảng (mounted under /admin, guarded by the global API policy) ─
export function internshipListingAdminRoutes(): Router {
  const router = Router();

  router.get("/summary", async (_req, res) => {
    const start = oldestStart();
    const [totals, terms, listings, demand] = await Promise.all([
      db.execute<Record<string, number>>(sql`select
        (select count(*)::int from internship_listings where status = 'open' and start_date >= ${start}) as listings,
        (select count(*)::int from internship_listings l where l.status = 'open' and l.start_date >= ${start} and not exists (select 1 from internship_listing_companies c where c.listing_id = l.id and c.viewed_at is not null)) as unseen,
        (select count(*)::int from internship_requests where initiated_by = 'company') as invitations,
        (select count(*)::int from internship_requests where initiated_by = 'company' and (status in ('discussing', 'accepted', 'declined') or decided_at is not null)) as invitations_accepted,
        (select count(*)::int from internship_requests where initiated_by = 'student') as requests,
        (select count(*)::int from internship_requests where initiated_by = 'student' and status = 'sent' and created_at < now() - interval '3 days') as requests_waiting,
        (select count(*)::int from internship_placements where status in ('confirmed', 'grading', 'completed')) as placed,
        (select count(*)::int from job_postings jp join companies c on c.id = jp.company_id where jp.kind = 'internship' and jp.status = 'published' and jp.deleted_at is null and not c.is_sample and (jp.expires_at is null or jp.expires_at > now())) as postings`),
      db.execute<Record<string, unknown>>(sql`select t.public_id as "publicId", t.name, s.name as "schoolName", t.status, t.start_date::text as "startDate", t.end_date::text as "endDate",
          count(r.id) filter (where r.status <> 'withdrawn')::int as registered, count(r.id) filter (where r.status in ('placed', 'completed'))::int as placed
        from internship_terms t join schools s on s.id = t.school_id left join internship_registrations r on r.term_id = t.id
        where t.status in ('open', 'closed', 'grading') group by t.id, s.name order by t.start_date limit 100`),
      cards(visible()), demandOf(canReceive),
    ]);
    const majors = new Map<string, { major: string; students: number; companies: number }>();
    for (const l of listings) { const k = norm(l.major); const m = majors.get(k) ?? { major: l.major, students: 0, companies: 0 }; m.students++; majors.set(k, m); }
    for (const m of majors.values()) m.companies = demand.filter((d) => matchListing({ major: m.major, position: "", skills: [], provinceIds: [], remoteOk: false, startDate: start, purpose: "other" }, d).tier !== "other").length;
    res.json({ totals: { ...totals.rows[0], companies: demand.length }, terms: terms.rows, majors: [...majors.values()].sort((a, b) => b.students - a.students).slice(0, 12) });
  });

  router.get("/listings", async (req, res) => {
    const query = parse(z.object({ q: z.string().trim().max(80).optional(), status: z.enum(["open", "unseen", "paused", "placed", "hidden"]).default("open"), page: z.coerce.number().int().min(1).max(200).default(1) }), req.query);
    const where = query.status === "open" ? visible() : query.status === "unseen" ? and(visible(), sql`not exists (select 1 from internship_listing_companies c where c.listing_id = ${L.id} and c.viewed_at is not null)`) : eq(L.status, query.status);
    const needle = query.q ? norm(query.q) : "";
    const found = (await cards(where)).filter((l) => !needle || norm(`${l.fullName} ${l.schoolName} ${l.major} ${l.position} ${l.skills.join(" ")}`).includes(needle));
    const page = found.slice((query.page - 1) * PAGE, query.page * PAGE);
    const ids = page.map((l) => l.id);
    const stats = ids.length ? await db.select({
      id: L.id, status: L.status, moderationNote: L.moderationNote,
      // Drizzle prints bare column names in a single-table select, and inside these subqueries a bare profile_id would mean q.profile_id.
      views: sql<number>`(select count(*)::int from internship_listing_companies c where c.listing_id = internship_listings.id and c.viewed_at is not null)`,
      introduced: sql<number>`(select count(*)::int from internship_listing_companies c where c.listing_id = internship_listings.id and c.introduced_at is not null)`,
      invitations: sql<number>`(select count(*)::int from internship_requests q where q.profile_id = internship_listings.profile_id and q.initiated_by = 'company')`,
      requests: sql<number>`(select count(*)::int from internship_requests q where q.profile_id = internship_listings.profile_id and q.initiated_by = 'student')`,
    }).from(L).where(inArray(L.id, ids)) : [];
    res.json({ page: query.page, pageSize: PAGE, total: found.length, items: page.map(({ id, provinceIds: _p, ...l }) => { const { id: _i, ...s } = stats.find((x) => x.id === id)!; return { ...l, ...s }; }) });
  });

  async function find(publicId: string) {
    const [row] = await db.select().from(L).where(eq(L.publicId, publicId));
    if (!row) throw new HttpError(404, "Không tìm thấy đơn.");
    return row;
  }
  /** Companies worth introducing, best fit first, with the reason and what already happened between the two. */
  router.get("/listings/:publicId/companies", async (req, res) => {
    const listing = await find(parse(uuidParam, req.params).publicId);
    const [demand, marks, requests] = await Promise.all([
      demandOf(canReceive), db.select().from(LC).where(eq(LC.listingId, listing.id)),
      db.select({ companyId: Q.companyId, status: Q.status }).from(Q).where(eq(Q.profileId, listing.profileId)),
    ]);
    const ranked = demand.map((d) => ({ companyId: d.companyId, companyName: d.companyName, postings: d.postings.length, match: matchListing(listing, d) })).filter((d) => d.match.tier !== "other").sort((a, b) => b.match.points - a.match.points).slice(0, 15);
    res.json({
      listing: { position: listing.position, wishes: listing.wishes, strengths: listing.strengths, thesisTopic: listing.thesisTopic, portfolioUrl: listing.portfolioUrl, resume: listing.resumeSnapshot },
      companies: ranked.map((r) => ({ ...r, introduced: marks.some((m) => m.companyId === r.companyId && m.introducedAt), viewed: marks.some((m) => m.companyId === r.companyId && m.viewedAt), requestStatus: requests.filter((q) => q.companyId === r.companyId).at(-1)?.status ?? null })),
    });
  });
  router.post("/listings/:publicId/introduce", async (req, res) => {
    const listing = await find(parse(uuidParam, req.params).publicId);
    if (listing.status !== "open" || listing.startDate < oldestStart()) throw new HttpError(409, "Đơn này không còn hiển thị với doanh nghiệp.");
    const { companyIds } = parse(z.object({ companyIds: z.array(z.number().int().positive()).min(1).max(5, "Giới thiệu tối đa 5 doanh nghiệp mỗi lần") }), req.body);
    const targets = await db.select({ id: C.id }).from(C).where(and(inArray(C.id, companyIds), canReceive, sql`not exists (select 1 from internship_listing_companies c where c.listing_id = ${listing.id} and c.company_id = ${C.id} and c.introduced_at is not null)`));
    const title = `CareerConnect giới thiệu một sinh viên ngành ${listing.major}`;
    const link = `/employer/internship-students?don=${listing.publicId}`;
    for (const t of targets) {
      await db.insert(LC).values({ listingId: listing.id, companyId: t.id, introducedAt: new Date() }).onConflictDoUpdate({ target: [LC.listingId, LC.companyId], set: { introducedAt: new Date() } });
      await notifyCompany(t.id, { type: "internship_listing_introduced", title, body: `${listing.position} · ${listing.schoolName}`, link });
      void mailCompany(t.id, title, `Sinh viên muốn thực tập ở mảng ${listing.position}. Mở đơn để xem CV và gửi lời mời nếu phù hợp.`, link).catch(() => undefined);
    }
    res.json({ introduced: targets.length });
  });
  router.post("/listings/:publicId/visibility", async (req, res) => {
    const listing = await find(parse(uuidParam, req.params).publicId);
    const body = parse(z.discriminatedUnion("hidden", [z.object({ hidden: z.literal(true), note: text(500).pipe(z.string().min(5, "Ghi lý do để sinh viên biết và sửa")) }), z.object({ hidden: z.literal(false) })]), req.body);
    if (!body.hidden && listing.status !== "hidden") throw new HttpError(409, "Đơn này không bị ẩn.");
    // Reopening returns the listing to its owner as paused: the student decides when it is shown again.
    const status = body.hidden ? "hidden" as const : "paused" as const;
    await db.update(L).set({ status, moderationNote: body.hidden ? body.note : null }).where(eq(L.id, listing.id));
    await notifyProfile(listing.profileId, { type: "internship_listing_moderated", title: body.hidden ? "Đơn xin thực tập của bạn đã bị ẩn" : "Bạn có thể đăng lại đơn xin thực tập", body: body.hidden ? body.note : "Kiểm tra nội dung rồi bấm đăng lại.", link: "/student/internship-listing" });
    res.json({ status });
  });
  return router;
}
