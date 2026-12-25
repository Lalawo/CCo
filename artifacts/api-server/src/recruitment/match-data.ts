/**
 * Đọc dữ liệu cho bộ chấm `matching.ts`: truy xuất nhanh những hồ sơ hoặc tin có khả năng hợp (bước 1), nạp đủ
 * thông tin để chấm từng cặp (bước 2) và xếp danh sách cho một người xem (bước 3).
 * Truy xuất dùng chỉ mục kỹ năng, tỉnh và so chức danh không dấu (pg_trgm).
 */
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { rerank, scorePair, type PairMatch, type PostingFacts, type ProfileFacts, type Skill } from "./matching";

/** Most candidates looked at for one posting, or postings for one profile. */
export const RECALL_LIMIT = 2000;
/** Below this a profile is an empty shell from the first sign-in (same rule as talent search). */
export const MIN_COMPLETENESS = 30;
/** How alike two titles must be to pull a pair in without a shared skill (pg_trgm similarity, 0–1). */
const TITLE_SIMILARITY = 0.3;

const canonical = sql.raw(`coalesce((select sa.canonical_slug from skill_aliases sa where sa.alias_slug = s.slug), s.slug)`);
/** Profiles that may be shown to employers and still want offers. */
const openProfile = sql.raw(`cp.visibility <> 'hidden' and cp.job_seeking_status <> 'not_looking' and cp.completeness >= ${MIN_COMPLETENESS}`);
const livePosting = sql.raw(`jp.status = 'published' and jp.deleted_at is null and (jp.expires_at is null or jp.expires_at > now())
  and not exists (select 1 from companies sc where sc.id = jp.company_id and sc.is_sample)`);
const titlesClose = sql.raw(`similarity(cc_unaccent(lower(coalesce(cp.headline, '') || ' ' || array_to_string(cp.desired_titles, ' '))), cc_unaccent(lower(jp.title))) > ${TITLE_SIMILARITY}`);
/** The posting is somewhere the person can work: remote, a province or region they picked, or they did not say. */
const placeFits = sql.raw(`(jp.work_mode = 'remote' or jp.province_id is null
  or (cardinality(cp.desired_province_ids) = 0 and cp.province_id is null)
  or jp.province_id = any(cp.desired_province_ids || array[cp.province_id])
  or exists (select 1 from provinces pa join provinces pb on pb.region = pa.region
    where pa.id = jp.province_id and pb.id = any(cp.desired_province_ids || array[cp.province_id])))`);

// ── Bước 1: truy xuất ───────────────────────────────────────────────────────
export async function recallProfilesForPosting(postingId: number): Promise<number[]> {
  const rows = await db.execute<{ id: string | number }>(sql`
    with jp as (select * from job_postings where id = ${postingId}),
    want as (select ${canonical} as slug from job_posting_skills js join skills s on s.id = js.skill_id where js.job_posting_id = ${postingId})
    select cp.id from candidate_profiles cp join users u on u.id = cp.user_id and u.status = 'active' and u.deleted_at is null, jp
    where ${openProfile} and cp.user_id is distinct from jp.created_by
      and not exists (select 1 from job_applications ja where ja.job_posting_id = jp.id and ja.profile_id = cp.id)
      and not exists (select 1 from company_memberships m where m.company_id = jp.company_id and m.user_id = cp.user_id and m.status = 'active')
      and (exists (select 1 from candidate_skills cs join skills s on s.id = cs.skill_id where cs.profile_id = cp.id and ${canonical} in (select slug from want))
        or ${titlesClose})
      and ${placeFits}
    order by cp.updated_at desc limit ${RECALL_LIMIT}`);
  return rows.rows.map((r) => Number(r.id));
}

export async function recallPostingsForProfile(profileId: number, kinds: string[] = ["job", "internship"]): Promise<number[]> {
  const rows = await db.execute<{ id: string | number }>(sql`
    with cp as (select * from candidate_profiles where id = ${profileId}),
    mine as (select ${canonical} as slug from candidate_skills cs join skills s on s.id = cs.skill_id where cs.profile_id = ${profileId})
    select jp.id from job_postings jp, cp
    where ${livePosting} and jp.kind in (${sql.join(kinds.map((k) => sql`${k}`), sql`, `)})
      and jp.created_by is distinct from cp.user_id
      and not exists (select 1 from job_applications ja where ja.job_posting_id = jp.id and ja.profile_id = cp.id)
      and (exists (select 1 from job_posting_skills js join skills s on s.id = js.skill_id where js.job_posting_id = jp.id and ${canonical} in (select slug from mine))
        or ${titlesClose})
      and ${placeFits}
    order by jp.published_at desc nulls last limit ${RECALL_LIMIT}`);
  return rows.rows.map((r) => Number(r.id));
}

// ── Bước 2: nạp dữ liệu để chấm ─────────────────────────────────────────────
export type ProfileRow = ProfileFacts & {
  profileId: number; userId: number; isStudent: boolean; fullName: string; avatarUrl: string | null; provinceName: string | null; jobSeekingStatus: string; updatedAt: Date;
};
export type PostingRow = PostingFacts & { postingId: number; publicId: string; slug: string; kind: string; companyId: number | null; companyName: string | null; publishedAt: Date | null };

const ids = (list: number[]) => sql`array[${sql.join(list.map((i) => sql`${i}`), sql`, `)}]::bigint[]`;

export async function loadProfiles(profileIds: number[]): Promise<Map<number, ProfileRow>> {
  if (!profileIds.length) return new Map();
  const [base, skills, experiences] = await Promise.all([
    db.execute<Record<string, unknown>>(sql`
      select cp.id, cp.user_id, u.account_type, u.full_name, u.avatar_url, cp.headline, cp.current_level, cp.years_experience, cp.desired_titles, cp.province_id,
        cp.desired_province_ids, cp.expected_salary_min_vnd, cp.desired_industry_ids, cp.job_seeking_status, cp.updated_at, pv.name as province_name,
        coalesce((select array_agg(distinct pr.region) from provinces pr where pr.id = any(cp.desired_province_ids || array[cp.province_id])), '{}') as regions
      from candidate_profiles cp join users u on u.id = cp.user_id left join provinces pv on pv.id = cp.province_id
      where cp.id = any(${ids(profileIds)})`),
    db.execute<{ profile_id: string | number; slug: string; name: string }>(sql`
      select cs.profile_id, ${canonical} as slug, s.name from candidate_skills cs join skills s on s.id = cs.skill_id where cs.profile_id = any(${ids(profileIds)})`),
    db.execute<{ profile_id: string | number; title: string; start_date: string; end_date: string | null }>(sql`
      select profile_id, title, start_date::text, end_date::text from candidate_experiences where profile_id = any(${ids(profileIds)})`),
  ]);
  const out = new Map<number, ProfileRow>();
  for (const r of base.rows) {
    const id = Number(r.id);
    out.set(id, {
      profileId: id, userId: Number(r.user_id), isStudent: r.account_type === "student", fullName: String(r.full_name), avatarUrl: (r.avatar_url as string | null) ?? null,
      headline: (r.headline as string | null) ?? null, currentLevel: (r.current_level as string | null) ?? null,
      yearsExperience: Number(r.years_experience ?? 0), desiredTitles: (r.desired_titles as string[]) ?? [],
      provinceId: r.province_id == null ? null : Number(r.province_id), desiredProvinceIds: ((r.desired_province_ids as number[]) ?? []).map(Number),
      regions: ((r.regions as string[]) ?? []).filter(Boolean), expectedSalaryMin: r.expected_salary_min_vnd == null ? null : Number(r.expected_salary_min_vnd),
      desiredIndustryIds: ((r.desired_industry_ids as number[]) ?? []).map(Number), jobSeekingStatus: String(r.job_seeking_status),
      updatedAt: new Date(r.updated_at as string), provinceName: (r.province_name as string | null) ?? null, skills: [], experiences: [],
    });
  }
  for (const s of skills.rows) out.get(Number(s.profile_id))?.skills.push({ slug: s.slug, name: s.name });
  for (const e of experiences.rows) out.get(Number(e.profile_id))?.experiences.push({ title: e.title, startDate: e.start_date, endDate: e.end_date });
  return out;
}

export async function loadPostings(postingIds: number[]): Promise<Map<number, PostingRow>> {
  if (!postingIds.length) return new Map();
  const [base, skills] = await Promise.all([
    db.execute<Record<string, unknown>>(sql`
      select jp.id, jp.public_id, jp.slug, jp.kind, jp.title, jp.company_id, c.name as company_name, jp.published_at, jp.min_years_experience, jp.level,
        jp.province_id, pv.name as province_name, pv.region, jp.work_mode, jp.salary_min_vnd, jp.salary_max_vnd, jp.salary_negotiable,
        jp.industry_id, ji.label as industry_name
      from job_postings jp left join companies c on c.id = jp.company_id left join provinces pv on pv.id = jp.province_id
        left join job_industries ji on ji.id = jp.industry_id
      where jp.id = any(${ids(postingIds)})`),
    db.execute<{ job_posting_id: string | number; slug: string; name: string; required: boolean }>(sql`
      select js.job_posting_id, ${canonical} as slug, s.name, js.required from job_posting_skills js join skills s on s.id = js.skill_id
      where js.job_posting_id = any(${ids(postingIds)})`),
  ]);
  const out = new Map<number, PostingRow>();
  for (const r of base.rows) {
    const id = Number(r.id);
    out.set(id, {
      postingId: id, publicId: String(r.public_id), slug: String(r.slug), kind: String(r.kind), title: String(r.title),
      companyId: r.company_id == null ? null : Number(r.company_id), companyName: (r.company_name as string | null) ?? null,
      publishedAt: r.published_at ? new Date(r.published_at as string) : null,
      minYearsExperience: r.min_years_experience == null ? null : Number(r.min_years_experience), level: (r.level as string | null) ?? null,
      provinceId: r.province_id == null ? null : Number(r.province_id), provinceName: (r.province_name as string | null) ?? null,
      region: (r.region as string | null) ?? null, workMode: String(r.work_mode),
      salaryMin: r.salary_min_vnd == null ? null : Number(r.salary_min_vnd), salaryMax: r.salary_max_vnd == null ? null : Number(r.salary_max_vnd),
      salaryNegotiable: Boolean(r.salary_negotiable), industryId: r.industry_id == null ? null : Number(r.industry_id),
      industryName: (r.industry_name as string | null) ?? null, requiredSkills: [], preferredSkills: [],
    });
  }
  for (const s of skills.rows) {
    const posting = out.get(Number(s.job_posting_id));
    const skill: Skill = { slug: s.slug, name: s.name };
    if (posting) (s.required ? posting.requiredSkills : posting.preferredSkills).push(skill);
  }
  return out;
}

// ── Bước 3: danh sách cho một người xem ─────────────────────────────────────
export type ScoredPosting = PostingRow & { match: PairMatch };
export type ScoredProfile = ProfileRow & { match: PairMatch };

export async function recommendPostings(profileId: number, limit = 20, kinds?: string[]): Promise<ScoredPosting[]> {
  const recalled = await recallPostingsForProfile(profileId, kinds);
  const [profiles, postings] = await Promise.all([loadProfiles([profileId]), loadPostings(recalled)]);
  const profile = profiles.get(profileId);
  if (!profile) return [];
  const scored = [...postings.values()].map((posting) => ({ ...posting, match: scorePair(profile, posting), group: posting.companyId }));
  return rerank(scored).slice(0, limit).map(({ group: _g, ...rest }) => rest);
}

export async function recommendProfiles(postingId: number, limit = 20): Promise<ScoredProfile[]> {
  const recalled = await recallProfilesForPosting(postingId);
  const [postings, profiles] = await Promise.all([loadPostings([postingId]), loadProfiles(recalled)]);
  const posting = postings.get(postingId);
  if (!posting) return [];
  const scored = [...profiles.values()].map((profile) => ({ ...profile, match: scorePair(profile, posting), publishedAt: profile.updatedAt, group: null }));
  return rerank(scored).slice(0, limit).map(({ group: _g, publishedAt: _p, ...rest }) => rest);
}
