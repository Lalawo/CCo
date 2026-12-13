// Kiểu dữ liệu chung cho các bài trắc nghiệm trong menu Công cụ.
// Toàn bộ câu hỏi và phần diễn giải là nội dung nguyên bản do CareerConnect biên soạn,
// dựa trên các khung lý thuyết công khai (MBTI/Jung, Enneagram, DISC, Holland/RIASEC, trí tuệ cảm xúc).

export type LikertItem = { id: string; text: string; dim: string; reverse?: boolean };
export type PairItem = { id: string; a: { text: string; dim: string }; b: { text: string; dim: string } };
export type ChoiceItem = { id: string; text: string; options: string[]; answer: number; explanation: string; topic: string };

export type QuizInfoSection = { heading: string; paragraphs: string[]; bullets?: string[] };

type QuizBase = {
  slug: string;
  name: string;
  menuLabel: string;
  framework: string;
  summary: string;
  minutes: number;
  intro: QuizInfoSection[];
  disclaimer: string;
};

export type LikertQuiz = QuizBase & { kind: "likert"; scaleLabels: string[]; items: LikertItem[] };
export type PairQuiz = QuizBase & { kind: "pair"; items: PairItem[] };
export type ChoiceQuiz = QuizBase & { kind: "choice"; items: ChoiceItem[] };
export type Quiz = LikertQuiz | PairQuiz | ChoiceQuiz;

export type Answers = Record<string, number>;

export const AGREE_SCALE = ["Hoàn toàn không đúng", "Ít đúng", "Phân vân", "Khá đúng", "Rất đúng với tôi"];
export const INTEREST_SCALE = ["Rất không thích", "Không thích", "Bình thường", "Thích", "Rất thích"];

/** Tổng điểm Likert (1–5) theo từng chiều, đã đảo câu ngược; trả về % trên thang 0–100. */
export function likertScores(items: LikertItem[], answers: Answers): Record<string, number> {
  const sum: Record<string, number> = {};
  const count: Record<string, number> = {};
  for (const item of items) {
    const raw = answers[item.id];
    sum[item.dim] ??= 0;
    count[item.dim] ??= 0;
    if (raw === undefined) continue;
    const value = item.reverse ? 6 - raw : raw;
    sum[item.dim] += value - 1;
    count[item.dim] += 1;
  }
  return Object.fromEntries(Object.keys(sum).map(dim => [dim, count[dim] ? Math.round((sum[dim] / (count[dim] * 4)) * 100) : 0]));
}

export function rankDims(scores: Record<string, number>, order: string[]): string[] {
  return [...order].sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0) || order.indexOf(a) - order.indexOf(b));
}
