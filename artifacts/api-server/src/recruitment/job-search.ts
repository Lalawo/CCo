import { and, desc, eq, gt, gte, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod/v4";
import {
  db, jobPostingsTable, jobPostingSkillsTable, skillsTable, companiesTable, schoolsTable,
  provincesTable, jobIndustriesTable, jobFunctionsTable,
  JOB_KINDS, BENEFIT_CODES, JOB_LEVELS, WORK_MODES, EMPLOYMENT_TYPES, INTERNSHIP_TRACKS,
} from "@workspace/db";

/** Deep pages are useless to people and expensive for the DB; scrapers get stopped here. */
export const MAX_RESULT_WINDOW = 2000;
const COUNT_CAP = 10000;

const csvInts = z.string().regex(/^\d+(,\d+)*$/).transform((v) => v.split(",").map(Number).slice(0, 20));

export const jobSearchQuery = z.object({
  q: z.string().trim().max(100).optional(),
  kind: z.enum(JOB_KINDS).optional(),
  internshipTrack: z.enum(INTERNSHIP_TRACKS).optional(),
  provinceIds: csvInts.optional(),
  industryIds: csvInts.optional(),
  skillIds: csvInts.optional(),
  /** Ngành nghề: group ids match every specialisation under them. */
  functionIds: csvInts.optional(),
  /** Phúc lợi: a posting must offer every benefit picked. */
  benefits: z.string().transform((v) => v.split(",")).pipe(z.array(z.enum(BENEFIT_CODES)).max(15)).optional(),
  levels: z.string().transform((v) => v.split(",")).pipe(z.array(z.enum(JOB_LEVELS)).max(8)).optional(),
  workModes: z.string().transform((v) => v.split(",")).pipe(z.array(z.enum(WORK_MODES)).max(3)).optional(),
  employmentTypes: z.string().transform((v) => v.split(",")).pipe(z.array(z.enum(EMPLOYMENT_TYPES)).max(6)).optional(),
  salaryMin: z.coerce.number().int().min(0).max(2_000_000_000).optional(),
  maxExperience: z.coerce.number().int().min(0).max(50).optional(),
  companyId: z.coerce.number().int().positive().optional(),
  schoolId: z.coerce.number().int().positive().optional(),
  postedWithinDays: z.coerce.number().int().min(1).max(90).optional(),
  sort: z.enum(["relevance", "newest", "salary_desc"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type JobSearchQuery = z.infer<typeof jobSearchQuery>;

export const publicPostingCondition = and(
  eq(jobPostingsTable.status, "published"),
  isNull(jobPostingsTable.deletedAt),
  or(isNull(jobPostingsTable.expiresAt), gt(jobPostingsTable.expiresAt, sql`now()`)),
)!;

const p = jobPostingsTable;

/** Past its deadline, whether or not the background run has already moved it to "expired". */
export const postingExpired = sql<boolean>`(${p.status} = 'expired' or coalesce(${p.expiresAt} <= now(), false))`;

/** What a direct link may open: live postings, plus expired ones, which are shown read-only. Lists use publicPostingCondition. */
export const viewablePostingCondition = and(inArray(p.status, ["published", "expired"]), isNull(p.deletedAt))!;

/** Leaves out postings of fictional sample companies. */
export const notSamplePosting = sql`not exists (select 1 from companies sc where sc.id = ${p.companyId} and sc.is_sample)`;

export const postingListColumns = {
  publicId: p.publicId,
  slug: p.slug,
  kind: p.kind,
  internshipTrack: p.internshipTrack,
  title: p.title,
  companyId: p.companyId,
  companyName: companiesTable.name,
  companyLogo: companiesTable.logo,
  isSample: sql<boolean>`coalesce(${companiesTable.isSample}, false)`,
  schoolId: p.schoolId,
  schoolName: schoolsTable.name,
  schoolLogo: schoolsTable.logo,
  provinceId: p.provinceId,
  provinceName: provincesTable.name,
  industryId: p.industryId,
  industryName: jobIndustriesTable.label,
  level: p.level,
  employmentType: p.employmentType,
  workMode: p.workMode,
  salaryMin: p.salaryMin,
  salaryMax: p.salaryMax,
  salaryNegotiable: p.salaryNegotiable,
  minYearsExperience: p.minYearsExperience,
  durationWeeks: p.durationWeeks,
  publishedAt: p.publishedAt,
  expiresAt: p.expiresAt,
  expired: postingExpired,
  featured: sql<boolean>`coalesce(${p.featuredUntil} > now(), false) and not ${postingExpired}`,
  applyCount: p.applyCount,
  jobFunctionId: p.jobFunctionId,
  benefitCodes: p.benefitCodes,
};

export function postingListQuery() {
  return db.select(postingListColumns).from(p)
    .leftJoin(companiesTable, eq(companiesTable.id, p.companyId))
    .leftJoin(schoolsTable, eq(schoolsTable.id, p.schoolId))
    .leftJoin(provincesTable, eq(provincesTable.id, p.provinceId))
    .leftJoin(jobIndustriesTable, eq(jobIndustriesTable.id, p.industryId));
}

export async function attachSkills<T extends { publicId: string }>(rows: T[]): Promise<(T & { skills: { id: number; name: string }[] })[]> {
  if (rows.length === 0) return [];
  const skillRows = await db.select({ publicId: p.publicId, id: skillsTable.id, name: skillsTable.name })
    .from(jobPostingSkillsTable)
    .innerJoin(p, eq(p.id, jobPostingSkillsTable.jobPostingId))
    .innerJoin(skillsTable, eq(skillsTable.id, jobPostingSkillsTable.skillId))
    .where(inArray(p.publicId, rows.map((r) => r.publicId)));
  const byPosting = new Map<string, { id: number; name: string }[]>();
  for (const s of skillRows) {
    const list = byPosting.get(s.publicId) ?? [];
    list.push({ id: s.id, name: s.name });
    byPosting.set(s.publicId, list);
  }
  return rows.map((r) => ({ ...r, skills: byPosting.get(r.publicId) ?? [] }));
}

/**
 * Builds an AND tsquery from user text: accents removed, every token must match,
 * the last token is a prefix so results appear while the user is still typing.
 * Returns null when the text has no searchable token.
 */
export function toPrefixTsQuery(input: string, weight: "" | "A" = ""): string | null {
  const tokens = input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase()
    .split(/[^a-z0-9]+/).filter(Boolean).slice(0, 8);
  if (tokens.length === 0) return null;
  return tokens.map((t, i) => (i === tokens.length - 1 ? `${t}:*${weight}` : weight ? `${t}:${weight}` : t)).join(" & ");
}

export function searchConditions(query: JobSearchQuery, options: { walkFeed?: boolean } = {}): { where: SQL; rank: SQL<number> | null } {
  const conditions: SQL[] = [publicPostingCondition];
  let rank: SQL<number> | null = null;
  if (query.q) {
    const text = toPrefixTsQuery(query.q);
    if (!text) return { where: sql`false`, rank: null };
    const tsQuery = sql`to_tsquery('simple', ${text})`;
    // walkFeed: coalesce() hides the predicate from the GIN index on purpose, so PostgreSQL walks the
    // already-sorted feed index and stops after one page instead of sorting every match.
    conditions.push(options.walkFeed ? sql`coalesce(${p.searchVector} @@ ${tsQuery}, false)` : sql`${p.searchVector} @@ ${tsQuery}`);
    rank = sql<number>`ts_rank(${p.searchVector}, ${tsQuery})`;
  }
  if (query.kind) conditions.push(eq(p.kind, query.kind));
  if (query.internshipTrack) conditions.push(eq(p.internshipTrack, query.internshipTrack));
  if (query.provinceIds) conditions.push(inArray(p.provinceId, query.provinceIds));
  if (query.industryIds) conditions.push(inArray(p.industryId, query.industryIds));
  if (query.functionIds) {
    const f = jobFunctionsTable;
    conditions.push(inArray(p.jobFunctionId, db.select({ id: f.id }).from(f).where(or(inArray(f.id, query.functionIds), inArray(f.parentId, query.functionIds)))));
  }
  if (query.benefits) conditions.push(sql`${p.benefitCodes} @> ${sql.raw(`array[${query.benefits.map((b) => `'${b}'`).join(",")}]::text[]`)}`);
  if (query.levels) conditions.push(inArray(p.level, query.levels));
  if (query.workModes) conditions.push(inArray(p.workMode, query.workModes));
  if (query.employmentTypes) conditions.push(inArray(p.employmentType, query.employmentTypes));
  if (query.companyId) conditions.push(eq(p.companyId, query.companyId));
  if (query.schoolId) conditions.push(eq(p.schoolId, query.schoolId));
  if (query.salaryMin != null) conditions.push(gte(sql`coalesce(${p.salaryMax}, ${p.salaryMin})`, query.salaryMin));
  if (query.maxExperience != null) conditions.push(or(isNull(p.minYearsExperience), lte(p.minYearsExperience, query.maxExperience))!);
  if (query.postedWithinDays) conditions.push(gte(p.publishedAt, sql`now() - make_interval(days => ${query.postedWithinDays})`));
  if (query.skillIds) {
    conditions.push(sql`exists (select 1 from ${jobPostingSkillsTable} where ${jobPostingSkillsTable.jobPostingId} = ${p.id} and ${inArray(jobPostingSkillsTable.skillId, query.skillIds)})`);
  }
  return { where: and(...conditions)!, rank };
}

export async function searchJobPostings(query: JobSearchQuery) {
  const offset = (query.page - 1) * query.pageSize;
  if (offset + query.pageSize > MAX_RESULT_WINDOW) {
    return { items: [], total: 0, totalIsCapped: false, page: query.page, pageSize: query.pageSize, tooDeep: true };
  }
  const { where, rank } = searchConditions(query);
  const sort = query.sort ?? (rank ? "relevance" : "newest");
  // NULLS LAST must be spelled out: it is how the feed indexes are declared, otherwise they cannot serve the ORDER BY.
  const newest = [sql`${p.publishedAt} desc nulls last`, sql`${p.id} desc nulls last`];

  // Capped count first: it also tells us whether the keyword is broad (> COUNT_CAP matches).
  const counted = await db.execute<{ n: number }>(sql`select count(*)::int as n from (select 1 from ${p} where ${where} limit ${COUNT_CAP + 1}) t`).then((r) => r.rows[0]);
  const total = Number(counted?.n ?? 0);
  // Broad keyword ("kế toán" = 100k+ tin): matches are everywhere, so walking the sorted feed finds a page
  // after a few thousand rows. Narrow keyword: the GIN index returns the few matches directly.
  const idWhere = rank && total > COUNT_CAP ? searchConditions(query, { walkFeed: true }).where : where;

  // Ids only, on an ordering an index can serve.
  //  - newest:      job_postings_public_feed (published_at desc, id desc)
  //  - salary_desc: job_postings_salary_feed
  //  - relevance:   the freshest MAX_RESULT_WINDOW matches are re-ranked by ts_rank, so a very broad
  //                 keyword never forces ranking hundreds of thousands of rows.
  let idRows: { id: number }[] = [];
  if (total === 0) {
    // nothing to fetch
  } else if (sort === "relevance" && rank) {
    const fresh = db.select({ id: p.id, publishedAt: p.publishedAt, rank: rank.as("rank") }).from(p)
      .where(idWhere).orderBy(...newest).limit(MAX_RESULT_WINDOW).as("fresh");
    idRows = await db.select({ id: fresh.id }).from(fresh)
      .orderBy(desc(fresh.rank), sql`${fresh.publishedAt} desc nulls last`, desc(fresh.id)).limit(query.pageSize).offset(offset);
  } else {
    const orderBy = sort === "salary_desc" ? [sql`coalesce(${p.salaryMax}, ${p.salaryMin}) desc nulls last`, desc(p.id)] : newest;
    idRows = await db.select({ id: p.id }).from(p).where(idWhere).orderBy(...orderBy).limit(query.pageSize).offset(offset);
  }

  const ids = idRows.map((r) => r.id);
  // Hydrate just this page (joins touch at most pageSize rows).
  const rows = ids.length
    ? await postingListQuery().where(inArray(p.id, ids)).orderBy(sql`array_position(${sql`array[${sql.join(ids.map((i) => sql`${i}`), sql`, `)}]::bigint[]`}, ${p.id})`)
    : [];
  return {
    items: await attachSkills(rows),
    total: Math.min(total, COUNT_CAP),
    totalIsCapped: total > COUNT_CAP,
    page: query.page,
    pageSize: query.pageSize,
    tooDeep: false,
  };
}
