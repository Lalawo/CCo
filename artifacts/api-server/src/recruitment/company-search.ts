import { and, eq, inArray, ne, sql, type SQL } from "drizzle-orm";
import { z } from "zod/v4";
import { companiesTable, db, jobFunctionsTable, jobIndustriesTable, jobPostingsTable, provincesTable } from "@workspace/db";
import { MAX_RESULT_WINDOW, publicPostingCondition, toPrefixTsQuery } from "./job-search";

/**
 * Public company directory. A company belongs to a Ngành nghề group when its own field (Lĩnh vực) maps to
 * that group, or when it has a public posting in it; the same goes for provinces. Links come from the
 * shared catalogues (companies.industry_id / province_id, kept by the 0026 trigger), not from free text.
 */
const csvInts = z.string().regex(/^\d{1,9}(,\d{1,9})*$/).transform((v) => v.split(",").map(Number).slice(0, 200));

const filters = {
  q: z.string().trim().max(100).optional(),
  provinceIds: csvInts.optional(),
  functionIds: csvInts.optional(),
  /** Exact Lĩnh vực by name, used by links such as "Xem thêm doanh nghiệp Bảo hiểm". */
  industry: z.string().trim().max(120).optional(),
};
export const companyFacetQuery = z.object(filters);
export const companySearchQuery = z.object({
  ...filters,
  /** "hiring": most public postings first, only active companies that are hiring. */
  sort: z.enum(["hiring"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(24),
});
type CompanyFilters = z.infer<typeof companyFacetQuery>;

const c = companiesTable;
const p = jobPostingsTable;
const f = jobFunctionsTable;

/** Ngành nghề group of the company's own field; "Khác" when the field is not in the catalogue. */
const ownFunction = sql`coalesce(
  (select i.default_job_function_id from ${jobIndustriesTable} i where i.id = ${c.industryId}),
  (select k.id from ${jobFunctionsTable} k where k.slug = 'khac' and k.parent_id is null))`;
const pickedFunctions = (ids: number[]) => sql`(select pf.id from ${f} pf where ${inArray(sql`pf.id`, ids)} or ${inArray(sql`pf.parent_id`, ids)})`;
const hiringIn = (condition: SQL) => sql`${c.id} in (select ${p.companyId} from ${p} where ${publicPostingCondition} and ${p.companyId} is not null and ${condition})`;

const folded = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).slice(0, 8);

/** Every word must start a word of the text, in any order: "mb ngan hang" finds "Ngân hàng MB". */
const hasWords = (column: SQL, words: string[]) => and(...words.map((w) => sql`' ' || cc_search_text(${column}) like ${`% ${w}%`}`))!;

function keyword(q: string): { where: SQL; rank: SQL } {
  const words = folded(q);
  if (!words.length) return { where: sql`false`, rank: sql`null::int` };
  const byName = hasWords(sql`${c.name}`, words);
  const byField = sql`(${hasWords(sql`concat_ws(' ', ${c.industry}, ${c.subIndustry})`, words)})`;
  const byTitle = hiringIn(sql`${p.searchVector} @@ to_tsquery('simple', ${toPrefixTsQuery(q, "A")})`);
  return {
    where: sql`((${byName}) or ${byField} or ${byTitle})`,
    rank: sql`case when cc_search_text(${c.name}) like ${`${words.join(" ")}%`} then 0 when ${byName} then 1 when ${byField} then 2 else 3 end`,
  };
}

function conditions(query: CompanyFilters, skip?: "function" | "province"): SQL {
  const parts: SQL[] = [ne(c.status, "inactive")];
  if (query.q) parts.push(keyword(query.q).where);
  if (query.industry) parts.push(sql`(${c.industryId} = cc_industry_id(${query.industry}) or ${c.industry} = ${query.industry})`);
  if (query.functionIds && skip !== "function") {
    const picked = pickedFunctions(query.functionIds);
    parts.push(sql`(${ownFunction} in ${picked} or ${hiringIn(sql`${p.jobFunctionId} in ${picked}`)})`);
  }
  if (query.provinceIds && skip !== "province") {
    parts.push(sql`(${inArray(c.provinceId, query.provinceIds)} or ${hiringIn(inArray(p.provinceId, query.provinceIds))})`);
  }
  return and(...parts)!;
}

export async function searchCompanies(query: z.infer<typeof companySearchQuery>) {
  const offset = (query.page - 1) * query.pageSize;
  const hiring = query.sort === "hiring";
  const where = hiring ? and(conditions(query), eq(c.status, "active"), sql`o.n > 0`)! : conditions(query);
  const open = sql`(select ${p.companyId} as company_id, count(*)::int as n from ${p} where ${publicPostingCondition} group by 1) o`;
  const picked = query.functionIds ? pickedFunctions(query.functionIds) : null;
  const rank = query.q && !hiring ? [keyword(query.q).rank] : [];
  // Companies whose own field was picked come before those that only hire for it.
  const own = picked && !hiring ? [sql`(${ownFunction} in ${picked}) desc`] : [];
  const order = hiring
    ? [c.isSample, sql`o.n desc`, c.name, c.id]
    : [c.isSample, ...rank, ...own, sql`(${c.logo} is null or ${c.logo} = '')`, sql`coalesce(o.n, 0) desc`, c.id];

  const [[counted], items] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(c).leftJoin(open, sql`o.company_id = ${c.id}`).where(where),
    offset + query.pageSize > MAX_RESULT_WINDOW ? [] : db.select({
      id: c.id, name: c.name, logo: c.logo, coverImage: c.coverImage, description: c.description, size: c.size,
      industry: c.industry, subIndustry: c.subIndustry, province: sql<string>`coalesce(${provincesTable.name}, ${c.province})`,
      verified: sql<boolean>`${c.status} = 'active' and not ${c.isSample}`,
      openPostings: sql<number>`coalesce(o.n, 0)`,
      /** Public postings in the picked Ngành nghề, so a result can say why it is listed. */
      matchedPostings: picked
        ? sql<number | null>`(select count(*)::int from ${p} where ${p.companyId} = ${c.id} and ${publicPostingCondition} and ${p.jobFunctionId} in ${picked})`
        : sql<number | null>`null::int`,
    }).from(c).leftJoin(open, sql`o.company_id = ${c.id}`).leftJoin(provincesTable, eq(provincesTable.id, c.provinceId))
      .where(where).orderBy(...order).limit(query.pageSize).offset(offset),
  ]);
  return { items, total: counted?.n ?? 0, page: query.page, pageSize: query.pageSize };
}

/** Choices for the two filters with the number of companies behind each. A filter never narrows its own list. */
export async function companyFacets(query: CompanyFilters) {
  const [functions, counts, provinces] = await Promise.all([
    db.select({ id: f.id, parentId: f.parentId, label: f.label, slug: f.slug }).from(f).where(eq(f.active, true)).orderBy(f.sortOrder, f.label),
    db.execute<{ id: number; is_group: boolean; n: number }>(sql`
      with base as (select ${c.id} as id, ${ownFunction} as own from ${c} where ${conditions(query, "function")}),
      links as (
        select id, own as function_id from base where own is not null
        union select base.id, ${p.jobFunctionId} from base join ${p} on ${p.companyId} = base.id where ${publicPostingCondition} and ${p.jobFunctionId} is not null)
      select jf.id, false as is_group, count(*)::int as n from links join ${f} jf on jf.id = links.function_id where jf.parent_id is not null group by jf.id
      union all
      select coalesce(jf.parent_id, jf.id), true, count(distinct links.id)::int from links join ${f} jf on jf.id = links.function_id group by 1`).then((r) => r.rows),
    db.execute<{ id: number; name: string; n: number }>(sql`
      with base as (select ${c.id} as id, ${c.provinceId} as own from ${c} where ${conditions(query, "province")}),
      links as (
        select id, own as province_id from base where own is not null
        union select base.id, ${p.provinceId} from base join ${p} on ${p.companyId} = base.id where ${publicPostingCondition} and ${p.provinceId} is not null)
      select pr.id, pr.name, count(links.id)::int as n from ${provincesTable} pr left join links on links.province_id = pr.id
      group by pr.id, pr.name order by n desc, pr.name`).then((r) => r.rows),
  ]);
  const countOf = new Map(counts.map((r) => [r.id, Number(r.n)]));
  const node = ({ id, label, slug }: (typeof functions)[number]) => ({ id, label, slug, count: countOf.get(id) ?? 0 });
  return {
    groups: functions.filter((g) => g.parentId == null).map((g) => ({ ...node(g), children: functions.filter((x) => x.parentId === g.id).map(node) })),
    provinces: provinces.map((r) => ({ id: r.id, name: r.name, count: Number(r.n) })),
  };
}
