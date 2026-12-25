/**
 * So khớp chữ dùng chung cho mọi bộ ghép (việc làm, thực tập, đơn xin thực tập). Hàm thuần, không đọc cơ sở dữ liệu
 * và không import @workspace/db, để các bộ ghép thuần khác dùng được mà không cần kết nối.
 */

/** Words too common in job titles to say two titles are alike. */
const TITLE_STOPWORDS = new Set(["nhan", "vien", "chuyen", "truong", "pho", "phong", "bo", "phan", "cong", "ty", "tai", "va", "cac", "the", "of", "and", "senior", "junior", "intern", "fresher", "tts", "nv", "thuc", "tap"]);

export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").trim();
const tokens = (s: string) => norm(s).split(" ").filter((t) => t.length >= 2 && !TITLE_STOPWORDS.has(t));

/** Two titles are alike when at least half of the posting title's meaningful words appear in the other. */
export function titlesAlike(postingTitle: string, other: string): boolean {
  const wanted = [...new Set(tokens(postingTitle))];
  if (!wanted.length) return false;
  const have = new Set(tokens(other));
  const shared = wanted.filter((t) => have.has(t)).length;
  return shared >= Math.max(1, Math.ceil(wanted.length / 2));
}
