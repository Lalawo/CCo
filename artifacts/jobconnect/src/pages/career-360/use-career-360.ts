import { useCallback, useEffect, useMemo, useState } from "react";
import { COMPASS_FIELDS } from "@/data/tools/compass";
import { ACTIVITIES, exampleState, FIELD_TRAITS, methodOf } from "@/data/career-360";
import { emptyState, evaluate, fieldFit, hollandCode, parseState, type Career360State, type FieldProfile } from "@/lib/career-360";

export const STORAGE_KEY = "careerconnect:ban-do-360";

export const FIELDS: (FieldProfile & { name: string; majors: string[]; roles: string[] })[] = COMPASS_FIELDS
  .filter(field => FIELD_TRAITS[field.slug])
  .map(field => ({ slug: field.slug, name: field.name, holland: field.holland, majors: field.majors, roles: field.roles, ...FIELD_TRAITS[field.slug] }));

function read(): Career360State {
  try { return parseState(localStorage.getItem(STORAGE_KEY)); } catch { return emptyState(); }
}

/** Đưa kết quả bài trắc nghiệm Holland đầy đủ vào Bản đồ 360° trên máy này. */
export function saveHollandToMap(scores: Record<string, number>) {
  const state = read();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, profile: { ...state.profile, quiz: scores } })); } catch { /* trình duyệt chặn lưu trữ */ }
}

export function useCareer360() {
  const [own, setOwn] = useState<Career360State>(read);
  // Ví dụ mở trong bộ nhớ riêng nên không bao giờ ghi đè dữ liệu của em.
  const [example, setExample] = useState<Career360State | null>(null);
  const state = example ?? own;

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(own)); } catch { /* trình duyệt chặn lưu trữ */ }
  }, [own]);

  const inExample = example !== null;
  const update = useCallback((change: (current: Career360State) => Career360State) => {
    if (inExample) setExample(current => current && change(current));
    else setOwn(change);
  }, [inExample]);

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
    const evaluations = state.choices.map(choice => evaluate(choice, {
      fit: hasProfile ? fits.find(item => item.field.slug === choice.field)?.fit.score ?? null : null,
      budget: state.budget, weights: state.weights, scale: methodOf(choice.method).scale,
    }));
    return { holland, code, hasProfile, fits, evaluations };
  }, [state]);

  return {
    state, update, ...derived, inExample,
    openExample: () => setExample(exampleState()),
    closeExample: () => setExample(null),
    reset: () => (inExample ? setExample(exampleState()) : setOwn(emptyState())),
    /** Thêm vào dữ liệu của chính em, kể cả khi đang mở ví dụ. */
    updateOwn: setOwn,
  };
}
export type Career360 = ReturnType<typeof useCareer360>;
