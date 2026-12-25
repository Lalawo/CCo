/**
 * Kỹ năng: tên gõ tự do được quy về một kỹ năng chuẩn ("ReactJS" và "React" là một), để ghép hồ sơ với tin không sót.
 */
import { inArray } from "drizzle-orm";
import { db, jobPostingSkillsTable, skillAliasesTable, skillsTable } from "@workspace/db";
import { slugify } from "./http";

type Tx = Pick<typeof db, "insert" | "select">;

/** Ids for the skills given as ids or typed names. A typed name that is a known alias lands on its canonical skill. */
export async function resolveSkillIds(tx: Tx, skills: (number | string)[]): Promise<number[]> {
  const ids = skills.filter((s): s is number => typeof s === "number");
  const typed = skills.filter((s): s is string => typeof s === "string").map((name) => ({ name, slug: slugify(name) })).filter((r) => r.slug);
  if (typed.length) {
    const aliases = await tx.select().from(skillAliasesTable).where(inArray(skillAliasesTable.aliasSlug, typed.map((r) => r.slug)));
    const canonical = new Map(aliases.map((a) => [a.aliasSlug, a]));
    const rows = typed.map((r) => { const alias = canonical.get(r.slug); return alias ? { name: alias.canonicalName, slug: alias.canonicalSlug } : r; });
    await tx.insert(skillsTable).values(rows).onConflictDoNothing();
    const found = await tx.select({ id: skillsTable.id, slug: skillsTable.slug }).from(skillsTable).where(inArray(skillsTable.slug, rows.map((r) => r.slug)));
    // Keep the order people typed them in.
    for (const r of rows) { const f = found.find((x) => x.slug === r.slug); if (f) ids.push(f.id); }
  }
  if (!ids.length) return [];
  const valid = new Set((await tx.select({ id: skillsTable.id }).from(skillsTable).where(inArray(skillsTable.id, [...new Set(ids)]))).map((v) => v.id));
  return [...new Set(ids)].filter((id) => valid.has(id));
}

/** Writes a posting's skills: required first; a skill listed in both stays required. */
export async function insertPostingSkills(tx: Tx, postingId: number, required: (number | string)[], preferred: (number | string)[]): Promise<void> {
  const must = await resolveSkillIds(tx, required);
  const nice = (await resolveSkillIds(tx, preferred)).filter((id) => !must.includes(id));
  const rows = [...must.map((skillId) => ({ jobPostingId: postingId, skillId, required: true })), ...nice.map((skillId) => ({ jobPostingId: postingId, skillId, required: false }))];
  if (rows.length) await tx.insert(jobPostingSkillsTable).values(rows);
}
