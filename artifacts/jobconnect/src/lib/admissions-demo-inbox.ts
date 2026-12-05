import type { DemoUniversity } from "@/data/admissions-demo";

export type DemoInboxItem = {
  id: string;
  schoolName: string;
  province: string;
  title: string;
  summary: string;
  date: string;
  paragraphs: readonly string[];
};

export function mapDemoInboxItems(schools: readonly DemoUniversity[]): DemoInboxItem[] {
  return schools.map(({ id, name, province, news }) => ({
    id,
    schoolName: name,
    province,
    title: news.title,
    summary: news.summary,
    date: news.date,
    paragraphs: news.paragraphs,
  }));
}

export function filterDemoInboxItems(items: readonly DemoInboxItem[], search: string): DemoInboxItem[] {
  const term = search.trim().toLocaleLowerCase("vi");
  if (!term) return [...items];
  return items.filter(({ schoolName, province, title }) =>
    [schoolName, province, title].some((value) => value.toLocaleLowerCase("vi").includes(term)),
  );
}

export function paginateDemoInboxItems<T>(items: readonly T[], page: number, pageSize = 10): T[] {
  const safePage = Math.max(1, Math.floor(page));
  const safePageSize = Math.max(1, Math.floor(pageSize));
  return items.slice((safePage - 1) * safePageSize, safePage * safePageSize);
}