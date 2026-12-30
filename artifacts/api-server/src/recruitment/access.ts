import { and, eq, inArray, sql } from "drizzle-orm";
import { db, jobApplicationsTable, jobPostingsTable, notificationsTable, orgEventsTable, schoolMembershipsTable, schoolsTable, type User } from "@workspace/db";
import { HttpError } from "./http";
import { requireCompanyRole } from "./identity";
import { enqueueMatch } from "./match-push";

const PLATFORM_ADMIN_ROLES = ["SYSTEM_ADMIN", "SUPER_ADMIN"];
type MinRole = "VIEWER" | "HIRING_MANAGER" | "RECRUITER" | "ADMIN" | "OWNER";

/** Platform admins (the same persisted memberships the /admin API guard checks). */
export async function isPlatformAdmin(user: User): Promise<boolean> {
  if (!user.authProviderId) return false;
  const rows = await db.select({ id: schoolMembershipsTable.id }).from(schoolMembershipsTable)
    .where(and(eq(schoolMembershipsTable.userId, user.authProviderId), inArray(schoolMembershipsTable.role, PLATFORM_ADMIN_ROLES))).limit(1);
  return rows.length > 0;
}

/**
 * Tenant check for schools: SCHOOL_ADMIN of this school, or a platform admin.
 * `alsoAllow` opens one area to a narrower role of the same school, e.g. ADMISSION_OFFICER for admissions work.
 */
export async function requireSchoolAccess(user: User, schoolId: number, alsoAllow: string[] = []) {
  const denied = new HttpError(403, "Bạn không có quyền quản trị trường này.");
  const ownRoles = ["SCHOOL_ADMIN", ...alsoAllow];
  if (!user.authProviderId) throw denied;
  const [memberships, [school]] = await Promise.all([
    db.select({ role: schoolMembershipsTable.role, schoolId: schoolMembershipsTable.schoolId }).from(schoolMembershipsTable)
      .where(and(eq(schoolMembershipsTable.userId, user.authProviderId), inArray(schoolMembershipsTable.role, [...ownRoles, ...PLATFORM_ADMIN_ROLES]))),
    db.select({ id: schoolsTable.id, name: schoolsTable.name, verification: schoolsTable.profileVerificationStatus }).from(schoolsTable).where(eq(schoolsTable.id, schoolId)),
  ]);
  const allowed = memberships.some((m) => PLATFORM_ADMIN_ROLES.includes(m.role) || (ownRoles.includes(m.role) && m.schoolId === schoolId));
  if (!allowed || !school) throw denied;
  return { schoolId, schoolName: school.name, verified: school.verification === "verified" };
}

/**
 * A posting belongs to exactly one company or one school. Returns whether the owner is verified,
 * which decides if "publish" goes live or into the moderation queue.
 */
export async function requirePostingAccess(user: User, posting: { companyId: number | null; schoolId: number | null }, minRole: MinRole = "VIEWER") {
  if (posting.companyId) {
    const membership = await requireCompanyRole(user, posting.companyId, minRole);
    return { owner: "company" as const, ownerStatus: membership.companyStatus, verified: membership.companyStatus === "active" };
  }
  if (posting.schoolId) {
    const school = await requireSchoolAccess(user, posting.schoolId);
    return { owner: "school" as const, ownerStatus: school.verified ? "active" : "pending", verified: school.verified };
  }
  throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
}

/** One in-app notification per follower when a company posting goes live. Single statement, so it scales with followers. */
export async function notifyFollowers(postingId: number): Promise<void> {
  const p = jobPostingsTable;
  await db.execute(sql`
    insert into ${notificationsTable} (user_id, type, title, body, link)
    select f.user_id, 'followed_company_posting', c.name || ' vừa đăng tin mới', jp.title,
           (case when jp.kind = 'internship' then '/thuc-tap/' else '/viec-lam/' end) || jp.slug
    from ${p} jp join companies c on c.id = jp.company_id join company_followers f on f.company_id = jp.company_id
    where jp.id = ${postingId} and jp.status = 'published'`);
}

/** Where the owner of a posting opens one application: companies and schools have their own screens. */
export const applicationLink = (app: { publicId: string; schoolId: number | null }) =>
  `${app.schoolId ? "/school-admin/job-applications" : "/employer/applications"}?application=${app.publicId}`;

/**
 * Tells everyone who can recruit for the owning company, or the admins of the owning school, plus whoever posted it.
 * `replaceUnread` keeps one unread notification per person for repeated events with the same link, such as messages.
 */
export async function notifyPostingOwners(postingId: number, n: { type: string; title: string; body?: string | null; link: string }, options?: { replaceUnread?: boolean }): Promise<void> {
  if (options?.replaceUnread) await db.execute(sql`delete from ${notificationsTable} where type = ${n.type} and link = ${n.link} and read_at is null and emailed_at is null`);
  await db.execute(sql`
    insert into ${notificationsTable} (user_id, type, title, body, link)
    select distinct u.user_id, ${n.type}, ${n.title}, ${n.body ?? null}, ${n.link} from (
      select m.user_id from job_postings jp join company_memberships m on m.company_id = jp.company_id
        where jp.id = ${postingId} and m.status = 'active' and m.role in ('OWNER','ADMIN','RECRUITER')
      union select su.id from job_postings jp join school_memberships sm on sm.school_id = jp.school_id and sm.role = 'SCHOOL_ADMIN' join users su on su.auth_provider_id = sm.user_id
        where jp.id = ${postingId} and su.status = 'active'
      union select jp.created_by from job_postings jp where jp.id = ${postingId} and jp.created_by is not null
    ) u`);
}

/**
 * Called after a platform admin reviews a company registration.
 * Approval releases the postings that were only waiting for the company to be verified.
 */
export async function onCompanyReviewed(companyId: number, decision: string, note: string | null): Promise<void> {
  const title = decision === "approved" ? "Doanh nghiệp đã được xác minh" : decision === "rejected" ? "Hồ sơ doanh nghiệp chưa được chấp nhận" : "Hồ sơ doanh nghiệp cần bổ sung thông tin";
  await db.execute(sql`
    insert into ${notificationsTable} (user_id, type, title, body, link)
    select m.user_id, 'company_reviewed', ${title}, ${decision === "approved" ? "Tin và sự kiện đang chờ duyệt của bạn đã được hiển thị công khai." : note}, ${decision === "approved" ? "/employer/jobs" : "/employer/settings"}
    from company_memberships m where m.company_id = ${companyId} and m.status = 'active' and m.role in ('OWNER','ADMIN')`);
  if (decision !== "approved") return;
  const released = await db.update(jobPostingsTable)
    .set({ status: "published", publishedAt: sql`coalesce(${jobPostingsTable.publishedAt}, now())`, moderatedAt: new Date() })
    .where(and(eq(jobPostingsTable.companyId, companyId), eq(jobPostingsTable.status, "pending_review"), sql`${jobPostingsTable.moderationNote} is null`, sql`${jobPostingsTable.deletedAt} is null`))
    .returning({ id: jobPostingsTable.id });
  // Events that waited only for the company to be verified are released too, unless they are already over.
  await db.update(orgEventsTable).set({ status: "published", publishedAt: sql`coalesce(${orgEventsTable.publishedAt}, now())`, moderatedAt: new Date() })
    .where(and(eq(orgEventsTable.companyId, companyId), eq(orgEventsTable.status, "pending_review"), sql`${orgEventsTable.moderationNote} is null and ${orgEventsTable.deletedAt} is null and ${orgEventsTable.endsAt} > now()`));
  for (const row of released) { await notifyFollowers(row.id); await enqueueMatch("posting", row.id); }
}

/** Finds applicants by name, e-mail or headline, with or without Vietnamese accents. */
export function applicantMatches(q: string | undefined) {
  if (!q) return undefined;
  const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  return sql`${jobApplicationsTable.profileId} in (select cp.id from candidate_profiles cp join users cu on cu.id = cp.user_id
    where cc_unaccent(lower(cu.full_name || ' ' || cu.email || ' ' || coalesce(cp.headline, ''))) like cc_unaccent(lower(${like})))`;
}
