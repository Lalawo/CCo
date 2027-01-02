import type { School } from "@workspace/api-client-react";

/** What a school can be grouped by. A school without the value is counted as "Chưa rõ", never guessed. */
export const UNKNOWN = "Chưa rõ";
export const LEVELS = ["Đại học, học viện", "Cao đẳng", "Trung cấp"] as const;
const OTHER_LEVEL = "Khác";

export type SchoolFacts = Pick<School, "name" | "type" | "province" | "region" | "ownership" | "trainingField">;
export type SchoolFilter = { level: string; province: string; ownership: string; field: string };
export type Dimension = keyof SchoolFilter;
export const NO_FILTER: SchoolFilter = { level: "", province: "", ownership: "", field: "" };

/** Admins type the level by hand ("Đại học công lập"), so it is read from how the text starts. */
export function levelOf(type: string) {
  const text = type.trim().toLocaleLowerCase("vi");
  if (text.startsWith("cao đẳng")) return "Cao đẳng";
  if (text.startsWith("trung cấp")) return "Trung cấp";
  if (/^(trường )?(đại học|học viện|nhạc viện)/.test(text)) return "Đại học, học viện";
  return OTHER_LEVEL;
}

const READ: Record<Dimension, (school: SchoolFacts) => string> = {
  level: (school) => levelOf(school.type),
  province: (school) => school.province,
  ownership: (school) => school.ownership?.trim() || UNKNOWN,
  field: (school) => school.trainingField?.trim() || UNKNOWN,
};
export const valueOf = (school: SchoolFacts, dimension: Dimension) => READ[dimension](school);

export function filterSchools<T extends SchoolFacts>(schools: readonly T[], filter: SchoolFilter, except?: Dimension): T[] {
  const active = (Object.keys(READ) as Dimension[]).filter((key) => key !== except && filter[key]);
  return schools.filter((school) => active.every((key) => READ[key](school) === filter[key]));
}

/** Choices of one filter with how many schools each would show, given the other filters. Most schools first, "Chưa rõ" last. */
export function options(schools: readonly SchoolFacts[], filter: SchoolFilter, dimension: Dimension) {
  const counts = new Map<string, number>();
  for (const school of filterSchools(schools, filter, dimension)) counts.set(READ[dimension](school), (counts.get(READ[dimension](school)) ?? 0) + 1);
  if (filter[dimension] && !counts.has(filter[dimension])) counts.set(filter[dimension], 0);
  return [...counts].map(([value, count]) => ({ value, count }))
    .sort((a, b) => Number(a.value === UNKNOWN) - Number(b.value === UNKNOWN) || b.count - a.count || a.value.localeCompare(b.value, "vi"));
}

/** Rows of one dimension against the level of school, for the admin's analysis table. */
export function crossTab(schools: readonly SchoolFacts[], dimension: Exclude<Dimension, "level"> | "region") {
  const columns = [...LEVELS, ...(schools.some((school) => levelOf(school.type) === OTHER_LEVEL) ? [OTHER_LEVEL] : [])];
  const rows = new Map<string, number[]>();
  for (const school of schools) {
    const key = dimension === "region" ? school.region?.trim() || UNKNOWN : valueOf(school, dimension);
    const row = rows.get(key) ?? columns.map(() => 0);
    row[columns.indexOf(levelOf(school.type))] += 1;
    rows.set(key, row);
  }
  const total = (row: number[]) => row.reduce((sum, value) => sum + value, 0);
  return {
    columns,
    rows: [...rows].map(([label, counts]) => ({ label, counts, total: total(counts) }))
      .sort((a, b) => Number(a.label === UNKNOWN) - Number(b.label === UNKNOWN) || b.total - a.total || a.label.localeCompare(b.label, "vi")),
  };
}
