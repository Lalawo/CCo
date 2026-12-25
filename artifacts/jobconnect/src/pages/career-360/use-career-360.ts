import { useCallback, useEffect, useMemo, useState } from "react";
import { getListSchoolsQueryKey, useListSchools } from "@workspace/api-client-react";
import { usePublicScores } from "@/hooks/use-admission-scores";
import { COMPASS_FIELDS } from "@/data/tools/compass";
import { FIELD_INDUSTRIES, fieldOfCode, REF_SCHOOLS } from "@/data/admissions-2026";
import { ACTIVITIES, exampleState, FIELD_TRAITS, methodOf, SUBJECTS } from "@/data/career-360";
import { emptyState, evaluate, fieldFit, hollandCode, parseState, type Career360State } from "@/lib/career-360";
import { advise, mergeOfficial, resolveChoice, suggest, type OfficialCutoff } from "@/lib/career-360-advice";
import { useJobSearch, useMeta } from "@/recruitment/api";

export const STORAGE_KEY = "careerconnect:ban-do-360";
const YEAR = 2026;

export const FIELDS = COMPASS_FIELDS.filter(field => FIELD_TRAITS[field.slug]).map(field => ({ ...field, ...FIELD_TRAITS[field.slug] }));
export type Field = (typeof FIELDS)[number];
export const fieldBySlug = (slug: string) => FIELDS.find(field => field.slug === slug);

function read(): Career360State {
  try { return parseState(localStorage.getItem(STORAGE_KEY)); } catch { return emptyState(); }
}

/** Đưa kết quả bài trắc nghiệm Holland đầy đủ vào Bản đồ 360° trên máy này. */
export function saveHollandToMap(scores: Record<string, number>) {
  const state = read();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, profile: { ...state.profile, quiz: scores } })); } catch { /* trình duyệt chặn lưu trữ */ }
}

export const useSchoolDirectory = () => {
  const { data } = useListSchools({}, { query: { queryKey: getListSchoolsQueryKey({}), staleTime: 300_000 } });
  return useMemo(() => ({ list: data ?? [], byCode: new Map((data ?? []).map(school => [school.code ?? "", school])) }), [data]);
};

/** Tin tuyển dụng đang mở của một khối ngành; lương chỉ tính trên tin thật. */
export function useFieldJobs(slug: string) {
  const meta = useMeta();
  const industryIds = (meta.data?.industries ?? []).filter(item => FIELD_INDUSTRIES[slug]?.includes(item.slug)).map(item => item.id);
  const jobs = useJobSearch(industryIds.length ? { industryIds, pageSize: 20 } : { pageSize: 1 });
  const ready = industryIds.length > 0 && !jobs.isPlaceholderData;
  const items = ready ? jobs.data?.items ?? [] : [];
  const paid = items.filter(item => !item.isSample && item.kind === "job" && item.salaryMin && item.salaryMax);
  return {
    items, total: ready ? jobs.data?.total ?? 0 : 0, hasSample: items.some(item => item.isSample),
    salary: paid.length >= 5 ? [Math.min(...paid.map(item => item.salaryMin!)), Math.max(...paid.map(item => item.salaryMax!))] as const : null,
    href: `/viec-lam${industryIds.length ? `?nganh=${industryIds.join(",")}` : ""}`,
  };
}

export function useCareer360() {
  const [own, setOwn] = useState<Career360State>(read);
  // Ví dụ mở trong bộ nhớ riêng nên không bao giờ ghi đè dữ liệu của em.
  const [example, setExample] = useState<Career360State | null>(null);
  const state = example ?? own;
  const directory = useSchoolDirectory();
  const published = usePublicScores({ type: "CUTOFF", year: YEAR, limit: 100 });

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(own)); } catch { /* trình duyệt chặn lưu trữ */ }
  }, [own]);

  const inExample = example !== null;
  const update = useCallback((change: (current: Career360State) => Career360State) => {
    if (inExample) setExample(current => current && change(current));
    else setOwn(change);
  }, [inExample]);

  const programs = useMemo(() => {
    const codes = new Map(directory.list.map(school => [school.id, school.code]));
    const official = (published.data?.data ?? []).flatMap((row): OfficialCutoff[] => {
      const field = fieldOfCode(row.programCode);
      const schoolCode = codes.get(row.schoolId);
      if (row.status !== "PUBLISHED" || row.score === null || row.scaleMaximum !== 30 || !field || !schoolCode || /học bạ/i.test(row.methodLabel ?? "")) return [];
      return [{ schoolCode, field, name: row.programName, score: row.score, scale: 30, combo: row.combinationCode ?? "", url: row.sourceUrl ?? "" }];
    });
    return mergeOfficial(REF_SCHOOLS, official);
  }, [directory, published.data]);

  const derived = useMemo(() => {
    const { profile } = state;
    const quick = Object.fromEntries(["R", "I", "A", "S", "E", "C"].map(group => {
      const items = ACTIVITIES.filter(item => item.group === group);
      return [group, Math.round(items.filter(item => profile.likes.includes(item.id)).length / items.length * 100)];
    }));
    const holland = profile.quiz ?? quick;
    const code = hollandCode(holland);
    const hasProfile = code.length === 3 || Object.keys(profile.grades).length > 0 || profile.values.length > 0;
    const fits = FIELDS.map(field => ({ field, fit: fieldFit(field, profile, code) }))
      .sort((a, b) => (b.fit.score ?? 0) - (a.fit.score ?? 0));
    const fitBySlug: Record<string, number | null> = Object.fromEntries(fits.map(({ field, fit }) => [field.slug, hasProfile ? fit.score : null]));
    const evaluations = state.choices.map(choice => evaluate(resolveChoice(choice, state), {
      fit: fitBySlug[choice.field] ?? null, budget: state.budget, weights: state.weights, scale: methodOf(choice.method).scale,
    }));
    const suggestions = suggest(programs, state, fitBySlug, { fields: state.pinned.length ? state.pinned : hasProfile ? fits.slice(0, 3).map(({ field }) => field.slug) : [], region: state.region, ownership: state.ownership });
    const advice = advise({
      state, code, evaluations, suggestions, subjectName: id => SUBJECTS.find(subject => subject.id === id)?.label ?? id,
      fits: hasProfile ? fits.map(({ field, fit }) => ({ slug: field.slug, name: field.name, score: fit.score, subjects: field.subjects })) : [],
    });
    return { holland, code, hasProfile, fits, fitBySlug, evaluations, suggestions, advice };
  }, [state, programs]);

  return {
    state, update, programs, directory, ...derived, inExample,
    openExample: () => setExample(exampleState()),
    closeExample: () => setExample(null),
    reset: () => (inExample ? setExample(exampleState()) : setOwn(emptyState())),
    /** Thêm vào dữ liệu của chính em, kể cả khi đang mở ví dụ. */
    updateOwn: setOwn,
  };
}
export type Career360 = ReturnType<typeof useCareer360>;
