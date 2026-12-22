import { and, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, companiesTable, companyFollowersTable, companyReviewsTable, jobPostingsTable,
  candidateProfilesTable, type User,
} from "@workspace/db";
import { HttpError, idParam, parse, rateLimit } from "./http";
import { userOf, type createAuth } from "./identity";
import { publicPostingCondition } from "./job-search";

/** Below this many applications a response rate says more about chance than about the employer. */
const MIN_RESPONSE_SAMPLE = 5;
const REFERRAL_CLAIM_DAYS = 7;

/**
 * Counts consecutive active days on the Vietnamese calendar. One statement, idempotent within a day,
 * so calling it from every session load is safe.
 */
export async function touchStreak(user: User): Promise<{ streakDays: number; bestStreakDays: number }> {
  const today = sql`(now() at time zone 'Asia/Ho_Chi_Minh')::date`;
  const [row] = await db.update(usersTable).set({
    streakDays: sql`case when ${usersTable.lastActiveOn} = ${today} - 1 then ${usersTable.streakDays} + 1 else 1 end`,
    bestStreakDays: sql`greatest(${usersTable.bestStreakDays}, case when ${usersTable.lastActiveOn} = ${today} - 1 then ${usersTable.streakDays} + 1 else 1 end)`,
    lastActiveOn: today, updatedAt: user.updatedAt,
  }).where(and(eq(usersTable.id, user.id), sql`${usersTable.lastActiveOn} is distinct from ${today}`))
    .returning({ streakDays: usersTable.streakDays, bestStreakDays: usersTable.bestStreakDays });
  if (row) return row;
  const [current] = await db.select({ streakDays: usersTable.streakDays, bestStreakDays: usersTable.bestStreakDays }).from(usersTable).where(eq(usersTable.id, user.id));
  return current ?? { streakDays: 0, bestStreakDays: 0 };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newReferralCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

export function engagementPublicRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();

  /** Public company page: profile, live openings, community signals. Every number is computed from stored rows. */
  router.get("/companies/:id/profile", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const [company] = await db.select({
      id: companiesTable.id, name: companiesTable.name, industry: companiesTable.industry, province: companiesTable.province, address: companiesTable.address,
      website: companiesTable.website, logo: companiesTable.logo, coverImage: companiesTable.coverImage, description: companiesTable.description,
      size: companiesTable.size, establishedYear: companiesTable.establishedYear, status: companiesTable.status, isSample: companiesTable.isSample,
    }).from(companiesTable).where(eq(companiesTable.id, id));
    if (!company || company.status === "inactive") throw new HttpError(404, "Không tìm thấy doanh nghiệp.");
    const viewer = await auth.currentUser(req, res);
    const [[open], [followers], [reviews], [response], viewerState] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(jobPostingsTable).where(and(publicPostingCondition, eq(jobPostingsTable.companyId, id))),
      db.select({ n: sql<number>`count(*)::int` }).from(companyFollowersTable).where(eq(companyFollowersTable.companyId, id)),
      db.select({
        count: sql<number>`count(*)::int`, average: sql<number | null>`round(avg(${companyReviewsTable.ratingOverall})::numeric, 1)::float`,
      }).from(companyReviewsTable).where(and(eq(companyReviewsTable.companyId, id), eq(companyReviewsTable.moderationStatus, "approved"))),
      // Applications older than a week (so the employer had a fair chance) from the last 90 days.
      db.execute<{ total: number; viewed: number }>(sql`
        select count(*)::int as total, count(*) filter (where ja.employer_viewed_at is not null and ja.employer_viewed_at <= ja.applied_at + interval '7 days')::int as viewed
        from job_applications ja join job_postings jp on jp.id = ja.job_posting_id
        where jp.company_id = ${id} and ja.applied_at between now() - interval '97 days' and now() - interval '7 days'`).then((r) => r.rows),
      viewer ? Promise.all([
        db.select({ one: sql`1` }).from(companyFollowersTable).where(and(eq(companyFollowersTable.companyId, id), eq(companyFollowersTable.userId, viewer.id))),
        db.select({ status: companyReviewsTable.moderationStatus }).from(companyReviewsTable).where(and(eq(companyReviewsTable.companyId, id), eq(companyReviewsTable.userId, viewer.id))),
      ]) : null,
    ]);
    const total = Number(response?.total ?? 0);
    const { status, ...publicCompany } = company;
    res.json({
      ...publicCompany, verified: status === "active" && !company.isSample,
      openPostings: open?.n ?? 0, followers: followers?.n ?? 0,
      reviewCount: reviews?.count ?? 0, reviewAverage: reviews?.average ?? null,
      responseRate: total >= MIN_RESPONSE_SAMPLE ? { percent: Math.round((100 * Number(response!.viewed)) / total), sample: total, windowDays: 7 } : null,
      viewer: viewerState ? { following: viewerState[0].length > 0, reviewStatus: viewerState[1][0]?.status ?? null } : null,
    });
  });

  return router;
}

export function engagementMeRoutes(): Router {
  const router = Router();
  const claimLimit = rateLimit({ windowMs: 3_600_000, max: 10, key: (_req, res) => `ref:${userOf(res).id}` });

  /** Streak, badges and the next profile steps. Badges are earned from real activity only. */
  router.get("/me/achievements", async (_req, res) => {
    const user = userOf(res);
    const streak = await touchStreak(user);
    const stats = await db.execute<{
      completeness: number | null; has_phone: boolean; has_headline: boolean; has_summary: boolean; has_province: boolean; has_level: boolean;
      has_titles: boolean; has_salary: boolean; experiences: number; educations: number; verified_educations: number; skills: number;
      resumes: number; applications: number; interviews: number; offers: number; saved: number; alerts: number; follows: number;
      reviews: number; salary_reports: number; invited: number;
    }>(sql`
      select cp.completeness, u.phone is not null as has_phone, cp.headline is not null as has_headline,
        coalesce(length(cp.summary), 0) >= 50 as has_summary, cp.province_id is not null as has_province, cp.current_level is not null as has_level,
        coalesce(cardinality(cp.desired_titles), 0) > 0 as has_titles, cp.expected_salary_min_vnd is not null as has_salary,
        (select count(*)::int from candidate_experiences where profile_id = cp.id) as experiences,
        (select count(*)::int from candidate_educations where profile_id = cp.id) as educations,
        (select count(*)::int from candidate_educations where profile_id = cp.id and verified_by_school) as verified_educations,
        (select count(*)::int from candidate_skills where profile_id = cp.id) as skills,
        (select count(*)::int from resumes where profile_id = cp.id) as resumes,
        (select count(*)::int from job_applications where profile_id = cp.id) as applications,
        (select count(*)::int from interviews i join job_applications ja on ja.id = i.application_id where ja.profile_id = cp.id) as interviews,
        (select count(*)::int from job_applications where profile_id = cp.id and stage in ('offer','hired')) as offers,
        (select count(*)::int from saved_jobs where user_id = u.id) as saved,
        (select count(*)::int from job_alerts where user_id = u.id and active) as alerts,
        (select count(*)::int from company_followers where user_id = u.id) as follows,
        (select count(*)::int from company_reviews where user_id = u.id and moderation_status = 'approved') as reviews,
        (select count(*)::int from salary_reports where user_id = u.id and moderation_status = 'approved') as salary_reports,
        (select count(*)::int from users r where r.referred_by = u.id) as invited
      from users u left join candidate_profiles cp on cp.user_id = u.id where u.id = ${user.id}`).then((r) => r.rows[0]);
    const s = stats!;
    const n = (v: unknown) => Number(v ?? 0);
    const badge = (key: string, title: string, description: string, current: number, target: number) =>
      ({ key, title, description, earned: current >= target, current: Math.min(current, target), target });
    const steps = [
      { key: "phone", label: "Thêm số điện thoại", done: !!s.has_phone },
      { key: "headline", label: "Viết chức danh mong muốn", done: !!s.has_headline },
      { key: "summary", label: "Giới thiệu bản thân (từ 50 ký tự)", done: !!s.has_summary },
      { key: "province", label: "Chọn nơi ở hiện tại", done: !!s.has_province },
      { key: "level", label: "Chọn cấp bậc hiện tại", done: !!s.has_level },
      { key: "experience", label: "Thêm kinh nghiệm làm việc hoặc hoạt động", done: n(s.experiences) > 0 },
      { key: "education", label: "Thêm học vấn", done: n(s.educations) > 0 },
      { key: "skills", label: "Thêm ít nhất 3 kỹ năng", done: n(s.skills) >= 3 },
      { key: "titles", label: "Thêm vị trí mong muốn", done: !!s.has_titles },
      { key: "salary", label: "Nhập mức lương mong muốn", done: !!s.has_salary },
    ];
    res.json({
      streakDays: streak.streakDays, bestStreakDays: streak.bestStreakDays,
      completeness: n(s.completeness), steps,
      badges: [
        badge("profile", "Hồ sơ nổi bật", "Hoàn thiện hồ sơ từ 80% trở lên", n(s.completeness), 80),
        badge("resume", "CV sẵn sàng", "Tạo CV đầu tiên", n(s.resumes), 1),
        badge("first_application", "Bước đầu tiên", "Nộp đơn ứng tuyển đầu tiên", n(s.applications), 1),
        badge("ten_applications", "Bền bỉ", "Nộp 10 đơn ứng tuyển", n(s.applications), 10),
        badge("interview", "Vào vòng trong", "Được mời phỏng vấn", n(s.interviews), 1),
        badge("offer", "Có đề nghị", "Nhận đề nghị làm việc", n(s.offers), 1),
        badge("alert", "Luôn cập nhật", "Bật một thông báo việc làm", n(s.alerts), 1),
        badge("follow", "Người theo dõi", "Theo dõi 3 doanh nghiệp", n(s.follows), 3),
        badge("reviewer", "Tiếng nói cộng đồng", "Có một đánh giá công ty được duyệt", n(s.reviews), 1),
        badge("salary", "Minh bạch lương", "Chia sẻ một mức lương được duyệt", n(s.salary_reports), 1),
        badge("verified", "Hồ sơ được trường xác thực", "Có học vấn được nhà trường xác nhận", n(s.verified_educations), 1),
        badge("streak7", "Chuỗi 7 ngày", "Hoạt động 7 ngày liên tiếp", streak.bestStreakDays, 7),
        badge("streak30", "Chuỗi 30 ngày", "Hoạt động 30 ngày liên tiếp", streak.bestStreakDays, 30),
        badge("referrer", "Người kết nối", "Mời 3 người bạn tham gia", n(s.invited), 3),
      ],
    });
  });

  router.get("/me/referral", async (_req, res) => {
    const user = userOf(res);
    let code = user.referralCode;
    for (let attempt = 0; !code && attempt < 5; attempt++) {
      const [row] = await db.update(usersTable).set({ referralCode: newReferralCode(), updatedAt: user.updatedAt })
        .where(and(eq(usersTable.id, user.id), sql`${usersTable.referralCode} is null`)).returning({ code: usersTable.referralCode })
        .catch(() => [] as { code: string | null }[]); // unique collision: try another code
      code = row?.code ?? (await db.select({ code: usersTable.referralCode }).from(usersTable).where(eq(usersTable.id, user.id)))[0]?.code ?? null;
    }
    const [invited] = await db.select({ n: sql<number>`count(*)::int` }).from(usersTable).where(eq(usersTable.referredBy, user.id));
    const canClaim = !user.referredBy && Date.now() - user.createdAt.getTime() < REFERRAL_CLAIM_DAYS * 86_400_000;
    res.json({ code, invited: invited?.n ?? 0, canClaim });
  });

  /** A new account names who invited it. Once, within the first week, never yourself. */
  router.post("/me/referral/claim", claimLimit, async (req, res) => {
    const user = userOf(res);
    const { code } = parse(z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z2-9]{8}$/, "Mã giới thiệu không hợp lệ") }), req.body);
    if (user.referredBy) throw new HttpError(409, "Tài khoản đã ghi nhận người giới thiệu.");
    if (Date.now() - user.createdAt.getTime() > REFERRAL_CLAIM_DAYS * 86_400_000) throw new HttpError(409, `Chỉ nhập được mã giới thiệu trong ${REFERRAL_CLAIM_DAYS} ngày đầu.`);
    const [inviter] = await db.select({ id: usersTable.id, fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.referralCode, code));
    if (!inviter || inviter.id === user.id) throw new HttpError(404, "Không tìm thấy mã giới thiệu này.");
    const [claimed] = await db.update(usersTable).set({ referredBy: inviter.id })
      .where(and(eq(usersTable.id, user.id), sql`${usersTable.referredBy} is null`)).returning({ id: usersTable.id });
    if (!claimed) throw new HttpError(409, "Tài khoản đã ghi nhận người giới thiệu.");
    await db.execute(sql`insert into notifications (user_id, type, title, link) values (${inviter.id}, 'referral_joined', ${`${user.fullName} đã tham gia qua lời mời của bạn`}, '/candidate/achievements')`);
    res.json({ inviterName: inviter.fullName });
  });

  /** Lets the profile page show which companies a candidate can still review (applied or interviewed there). */
  router.get("/me/reviewable-companies", async (_req, res) => {
    const user = userOf(res);
    const rows = await db.execute<{ id: number; name: string }>(sql`
      select distinct c.id, c.name from job_applications ja
        join ${candidateProfilesTable} cp on cp.id = ja.profile_id join job_postings jp on jp.id = ja.job_posting_id join companies c on c.id = jp.company_id
      where cp.user_id = ${user.id} and not exists (select 1 from company_reviews r where r.company_id = c.id and r.user_id = ${user.id})
      limit 20`);
    res.json(rows.rows);
  });

  return router;
}
