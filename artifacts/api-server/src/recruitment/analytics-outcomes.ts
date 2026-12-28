/**
 * Kết quả sau tốt nghiệp (INT-09, INT-10): trường ghi từng sinh viên, báo cáo theo năm tốt nghiệp.
 * The two rates are always returned together: a high outcome rate means little while few outcomes are known.
 */
import { and, eq, sql, type SQL } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { OUTCOME_SOURCES, OUTCOME_STATUSES, db, graduateOutcomesTable, studentsTable } from "@workspace/db";
import { requireSchoolAccess } from "./access";
import { percent, vietnamToday } from "./analytics-kpi";
import { HttpError, parse, plainText } from "./http";
import { userOf, type createAuth } from "./identity";

type Row = Record<string, unknown>;
const o = graduateOutcomesTable;
const thisYear = () => Number(vietnamToday().slice(0, 4));
/** On the school's own list, graduation year reached, and not somebody who left before finishing. Alias `s`. */
const graduated = (schoolId?: number) => sql`s.graduation_year between 1990 and ${thisYear()} and s.status not in ('withdrawn', 'dropped', 'dropped_out', 'expelled', 'transferred') ${schoolId ? sql`and s.school_id = ${schoolId}` : sql``}`;
/** Hired through C-Co and not known to have left since. A suggestion for the school, never counted on its own. */
const hiredHere = sql`exists (select 1 from candidate_profiles cp join job_applications a on a.profile_id = cp.id join job_postings jp on jp.id = a.job_posting_id
  where cp.user_id = s.activated_user_id and a.stage = 'hired' and jp.kind = 'job')`;

type Counts = Record<"graduates" | "known" | "employed" | "service" | "military" | "further_study" | "seeking" | "not_seeking" | "same_field" | "field_known", number>;
const counts = sql`count(*)::int as graduates, count(g.status)::int as known, ${sql.join(OUTCOME_STATUSES.map((x) => sql`count(*) filter (where g.status = ${x})::int as ${sql.raw(x)}`), sql`, `)},
  count(*) filter (where g.status = 'employed' and g.same_field)::int as same_field, count(*) filter (where g.status = 'employed' and g.same_field is not null)::int as field_known`;
export function outcomeRates<T extends Counts>(c: T) {
  const positive = c.employed + c.service + c.military + c.further_study;
  return { ...c, positive, knowledge_rate: percent(c.known, c.graduates), outcome_rate: percent(positive, positive + c.seeking), same_field_rate: percent(c.same_field, c.field_known) };
}
const from = (schoolId?: number, year?: number) => sql`from students s left join graduate_outcomes g on g.student_id = s.id where ${graduated(schoolId)} ${year ? sql`and s.graduation_year = ${year}` : sql``}`;
const grouped = async <T extends Row>(key: SQL, order: SQL, schoolId?: number, year?: number) =>
  (await db.execute<Counts & T>(sql`select ${key}, ${counts} ${from(schoolId, year)} group by 1 order by ${order} limit 100`)).rows.map(outcomeRates);

export const outcomeTotals = async (schoolId?: number, year?: number) => outcomeRates((await db.execute<Counts & Row>(sql`select ${counts} ${from(schoolId, year)}`)).rows[0]!);

/** One graduation year in detail, beside every year the list has. Without a year: the newest one that has graduates. */
export async function outcomeReport(schoolId: number | undefined, year?: number) {
  const byYear = await grouped<{ year: number }>(sql`s.graduation_year as year`, sql`1 desc`, schoolId);
  const shown = year ?? byYear[0]?.year ?? thisYear();
  const [totals, byMajor, bySchool] = await Promise.all([
    outcomeTotals(schoolId, shown), grouped<{ major: string | null }>(sql`nullif(trim(s.major), '') as major`, sql`graduates desc, 1`, schoolId, shown),
    schoolId ? null : db.execute<Counts & Row & { school_id: number; name: string }>(sql`select x.*, sc.name from (select s.school_id, ${counts} ${from(undefined, shown)} group by 1) x join schools sc on sc.id = x.school_id order by x.graduates desc, sc.name limit 100`),
  ]);
  return { year: shown, totals, by_year: byYear.slice(0, 10), by_major: byMajor, by_school: bySchool?.rows.map(outcomeRates) ?? null };
}

/** For the index: the two newest graduation years over all schools, so one late survey does not empty it. */
export async function recentOutcomes() {
  const { rows: [row] } = await db.execute<Counts & Row>(sql`select ${counts} ${from()} and s.graduation_year >= ${thisYear() - 1}`);
  const r = outcomeRates(row!);
  return { rate: r.outcome_rate, subjects: r.positive + r.seeking };
}

const PAGE = 50, MAX_IMPORT = 2000;
const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });
const outcome = { status: z.enum(OUTCOME_STATUSES), same_field: z.boolean().nullable().default(null), note: z.string().trim().max(300).transform(plainText).nullable().optional() };
/** Working in one's field only says something about people who work. */
const valuesOf = (v: { status: (typeof OUTCOME_STATUSES)[number]; same_field: boolean | null; note?: string | null }) => ({ status: v.status, sameField: v.status === "employed" ? v.same_field : null, note: v.note || null });

/** /v2/school/:schoolId/graduate-outcomes: the school's own list and what it knows about each graduate. */
export function graduateOutcomeRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const base = "/:schoolId/graduate-outcomes";
  router.use(base, auth.requireUser, async (req, res, next) => {
    await requireSchoolAccess(userOf(res), parse(schoolParam, req.params).schoolId);
    res.setHeader("Cache-Control", "private, no-store");
    next();
  });
  router.get(base, async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const q = parse(z.object({
      q: z.string().trim().max(100).optional(), year: z.coerce.number().int().min(1990).max(2100).optional(), page: z.coerce.number().int().min(1).max(1000).default(1),
      status: z.enum([...OUTCOME_STATUSES, "all", "unknown", "suggested"]).default("all"),
    }), req.query);
    const search = q.q ? `%${q.q.replace(/[%_\\]/g, "\\$&")}%` : null;
    const state = q.status === "all" ? sql`true` : q.status === "unknown" ? sql`g.status is null` : q.status === "suggested" ? sql`g.status is null and ${hiredHere}` : sql`g.status = ${q.status}`;
    const where = sql`${graduated(schoolId)} and ${q.year ? sql`s.graduation_year = ${q.year}` : sql`true`} and ${state}
      and ${search ? sql`(s.student_code ilike ${search} or s.email ilike ${search} or cc_unaccent(lower(s.full_name)) like cc_unaccent(lower(${search})))` : sql`true`}`;
    const [items, total, years, suggested] = await Promise.all([
      db.execute<Row>(sql`select s.id as student_id, s.student_code, s.full_name, s.major, s.graduation_year, g.status, g.same_field, g.source, g.note, g.updated_at, (g.status is null and ${hiredHere}) as suggested
        from students s left join graduate_outcomes g on g.student_id = s.id where ${where} order by s.graduation_year desc, s.student_code limit ${PAGE} offset ${(q.page - 1) * PAGE}`),
      db.execute<{ n: number } & Row>(sql`select count(*)::int as n from students s left join graduate_outcomes g on g.student_id = s.id where ${where}`),
      db.execute<{ year: number } & Row>(sql`select distinct s.graduation_year as year from students s where ${graduated(schoolId)} order by 1 desc`),
      db.execute<{ n: number } & Row>(sql`select count(*)::int as n from students s left join graduate_outcomes g on g.student_id = s.id where ${graduated(schoolId)} and g.status is null and ${hiredHere}`),
    ]);
    res.json({ items: items.rows, total: total.rows[0]!.n, page: q.page, page_size: PAGE, years: years.rows.map((y) => y.year), suggested: suggested.rows[0]!.n });
  });
  router.put(`${base}/:studentId`, async (req, res) => {
    const { schoolId, studentId } = parse(schoolParam.extend({ studentId: z.coerce.number().int().positive() }), req.params);
    const body = parse(z.object({ ...outcome, source: z.enum(OUTCOME_SOURCES).default("school") }), req.body);
    const [student] = await db.select({ id: studentsTable.id }).from(studentsTable).where(and(eq(studentsTable.id, studentId), eq(studentsTable.schoolId, schoolId)));
    if (!student) throw new HttpError(404, "Không tìm thấy sinh viên trong danh sách của trường.");
    const values = { ...valuesOf(body), source: body.source, recordedBy: userOf(res).id, updatedAt: new Date() };
    await db.insert(o).values({ studentId, schoolId, ...values }).onConflictDoUpdate({ target: o.studentId, set: { schoolId, ...values } });
    res.sendStatus(204);
  });
  router.delete(`${base}/:studentId`, async (req, res) => {
    const { schoolId, studentId } = parse(schoolParam.extend({ studentId: z.coerce.number().int().positive() }), req.params);
    await db.delete(o).where(and(eq(o.studentId, studentId), eq(o.schoolId, schoolId)));
    res.sendStatus(204);
  });
  /** Everybody hired on C-Co whose outcome is still empty. The school decides; nothing is filled in by itself. */
  router.post(`${base}/from-platform`, async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const { rows } = await db.execute(sql`insert into graduate_outcomes(student_id, school_id, status, source, recorded_by)
      select s.id, s.school_id, 'employed', 'platform', ${userOf(res).id} from students s where ${graduated(schoolId)} and ${hiredHere} on conflict (student_id) do nothing returning student_id`);
    res.json({ saved: rows.length });
  });
  /** The result of a survey, matched by student code. Codes the list does not have are returned, not guessed. */
  router.post(`${base}/import`, async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const { rows } = parse(z.object({ rows: z.array(z.object({ student_code: z.string().trim().min(1).max(60), ...outcome })).min(1).max(MAX_IMPORT, `Mỗi lần nhập tối đa ${MAX_IMPORT} dòng.`) }), req.body);
    // The last line wins when a code appears twice.
    const byCode = new Map(rows.map((r) => [r.student_code.toLowerCase(), r]));
    const found = await db.execute<{ id: number; code: string } & Row>(sql`select id, lower(student_code) as code from students where school_id = ${schoolId} and lower(student_code) in ${[...byCode.keys()]}`);
    const recordedBy = userOf(res).id, updatedAt = new Date();
    if (found.rows.length) {
      await db.insert(o).values(found.rows.map((s) => ({ studentId: s.id, schoolId, ...valuesOf(byCode.get(s.code)!), source: "survey" as const, recordedBy, updatedAt }))).onConflictDoUpdate({
        target: o.studentId, set: { status: sql`excluded.status`, sameField: sql`excluded.same_field`, note: sql`excluded.note`, source: sql`excluded.source`, recordedBy, updatedAt },
      });
    }
    const known = new Set(found.rows.map((s) => s.code));
    res.json({ saved: found.rows.length, unknown: [...byCode.values()].filter((r) => !known.has(r.student_code.toLowerCase())).map((r) => r.student_code) });
  });
  return router;
}
