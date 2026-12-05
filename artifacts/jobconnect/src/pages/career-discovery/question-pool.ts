export type QuestionPoolEntry<Code extends string> = { id: string; code: Code; text: string };
export type QuestionPoolRecord = {
  id: string;
  title: string;
  summary: string;
  body: string;
  metadata: Record<string, string>;
};

function configuredQuestions<Code extends string>(records: readonly QuestionPoolRecord[], categories: readonly Code[]): QuestionPoolEntry<Code>[] {
  return records.flatMap(record => {
    const type = record.metadata.contentType;
    if (type && type !== "question") return [];
    const category = record.metadata.category as Code | undefined;
    if (!category || !categories.includes(category)) return [];
    const text = record.body.trim() || record.summary.trim() || record.title.trim();
    return text ? [{ id: `content-${record.id}`, code: category, text }] : [];
  });
}

function isBalanced<Code extends string>(questions: readonly QuestionPoolEntry<Code>[], categories: readonly Code[]) {
  if (categories.length === 0) return false;
  const counts = categories.map(category => questions.filter(question => question.code === category).length);
  return counts[0] > 0 && counts.every(count => count === counts[0]);
}

export function selectBalancedQuestionPool<Code extends string>(
  records: readonly QuestionPoolRecord[],
  fallback: readonly QuestionPoolEntry<Code>[],
  categories: readonly Code[],
): readonly QuestionPoolEntry<Code>[] {
  const configured = configuredQuestions(records, categories);
  return isBalanced(configured, categories) ? configured : fallback;
}

export function hasIncompleteQuestionPool<Code extends string>(
  records: readonly QuestionPoolRecord[],
  categories: readonly Code[],
): boolean {
  const configured = configuredQuestions(records, categories);
  return configured.length > 0 && !isBalanced(configured, categories);
}