/**
 * Chấm mức phù hợp giữa một hồ sơ và một tin việc làm, theo hai chiều (thiết kế "Thuật toán kết nối và đẩy tin").
 *
 *   Đáp ứng  (fit):  hồ sơ có đáp ứng yêu cầu của tin không — kỹ năng, kinh nghiệm, chức danh đã làm, cấp bậc.
 *   Mong muốn (want): tin có đúng điều ứng viên muốn không — chức danh mong muốn, nơi làm, lương, ngành.
 *
 * Hàm thuần, không đọc cơ sở dữ liệu. Mỗi tiêu chí thiếu dữ liệu ở một trong hai bên thì bỏ khỏi mẫu số, để hồ sơ
 * hoặc tin khai ít không bị phạt oan; điểm được quy về 0–100. Điểm chỉ dùng để sắp xếp: người dùng thấy nhóm mức
 * và lý do bằng lời, không thấy con số.
 */
import { JOB_LEVELS } from "@workspace/db";

export type MatchTier = "strong" | "good" | "possible";

export type Skill = { slug: string; name: string };
export type ExperienceFact = { title: string; startDate: string; endDate: string | null };

export type ProfileFacts = {
  skills: Skill[];
  experiences: ExperienceFact[];
  /** Self-declared, used only when the experience list is empty. */
  yearsExperience: number;
  headline: string | null;
  currentLevel: string | null;
  desiredTitles: string[];
  provinceId: number | null;
  desiredProvinceIds: number[];
  /** Regions of the provinces above, for "same region" credit. */
  regions: string[];
  expectedSalaryMin: number | null;
  desiredIndustryIds: number[];
};

export type PostingFacts = {
  title: string;
  requiredSkills: Skill[];
  preferredSkills: Skill[];
  minYearsExperience: number | null;
  level: string | null;
  provinceId: number | null;
  region: string | null;
  workMode: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryNegotiable: boolean;
  industryId: number | null;
  industryName?: string | null;
  provinceName?: string | null;
};

export type PairMatch = {
  fit: number;
  want: number;
  score: number;
  tier: MatchTier;
  reasons: string[];
  gaps: string[];
  matchedSkills: string[];
  missingSkills: string[];
};

const RECENT_YEARS = 3;
/** Words too common in job titles to say two titles are alike. */
const TITLE_STOPWORDS = new Set(["nhan", "vien", "chuyen", "truong", "pho", "phong", "bo", "phan", "cong", "ty", "tai", "va", "cac", "the", "of", "and", "senior", "junior", "intern", "fresher", "tts", "nv"]);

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

/** Months worked, overlapping jobs counted once. */
export function monthsOfExperience(experiences: ExperienceFact[], today = new Date()): number {
  const spans = experiences
    .map((e) => [Date.parse(e.startDate), e.endDate ? Date.parse(e.endDate) : today.getTime()] as const)
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a)
    .sort((x, y) => x[0] - y[0]);
  let total = 0;
  let curStart = -Infinity;
  let curEnd = -Infinity;
  for (const [a, b] of spans) {
    if (a > curEnd) {
      if (curEnd > curStart) total += curEnd - curStart;
      curStart = a;
      curEnd = b;
    } else curEnd = Math.max(curEnd, b);
  }
  if (curEnd > curStart) total += curEnd - curStart;
  return Math.round(total / (30.44 * 86_400_000));
}

const levelIndex = (level: string | null) => (level ? (JOB_LEVELS as readonly string[]).indexOf(level) : -1);
const millions = (vnd: number) => `${Math.round(vnd / 1_000_000)}`;

class Tally {
  earned = 0;
  possible = 0;
  add(points: number, max: number) { this.earned += points; this.possible += max; }
  /** null when no criterion could be judged. */
  get value(): number | null { return this.possible ? Math.round((100 * this.earned) / this.possible) : null; }
}

/** Neutral value for a side that told us nothing: neither pushes the pair up nor sinks it. */
const NEUTRAL_WANT = 60;

export function scorePair(profile: ProfileFacts, posting: PostingFacts, today = new Date()): PairMatch {
  const reasons: string[] = [];
  const gaps: string[] = [];
  /** A clear no on pay or place: the pair can still be listed, never pushed as strong. */
  let dealBreaker = false;
  const fit = new Tally();
  const want = new Tally();

  // ── Đáp ứng ──────────────────────────────────────────────────────────────
  const mine = new Set(profile.skills.map((s) => s.slug));
  const required = posting.requiredSkills.length ? posting.requiredSkills : posting.preferredSkills;
  const preferred = posting.requiredSkills.length ? posting.preferredSkills : [];
  const haveRequired = required.filter((s) => mine.has(s.slug));
  const missingRequired = required.filter((s) => !mine.has(s.slug));
  const havePreferred = preferred.filter((s) => mine.has(s.slug));
  if (required.length) {
    fit.add(45 * (haveRequired.length / required.length), 45);
    if (haveRequired.length) reasons.push(`Khớp ${haveRequired.length}/${required.length} kỹ năng ${posting.requiredSkills.length ? "bắt buộc" : "tin yêu cầu"}: ${haveRequired.slice(0, 4).map((s) => s.name).join(", ")}`);
    if (missingRequired.length) gaps.push(`Còn thiếu: ${missingRequired.slice(0, 4).map((s) => s.name).join(", ")}`);
  }
  if (preferred.length) {
    fit.add(10 * (havePreferred.length / preferred.length), 10);
    if (havePreferred.length) reasons.push(`Có kỹ năng ưu tiên: ${havePreferred.slice(0, 3).map((s) => s.name).join(", ")}`);
  }

  const months = profile.experiences.length ? monthsOfExperience(profile.experiences, today) : Math.round(profile.yearsExperience * 12);
  const years = months / 12;
  if (posting.minYearsExperience != null && posting.minYearsExperience > 0) {
    const short = posting.minYearsExperience - years;
    fit.add(short <= 0 ? 20 : short < 1 ? 10 : 0, 20);
    if (short <= 0) reasons.push(`Đủ ${posting.minYearsExperience} năm kinh nghiệm tin yêu cầu`);
    else gaps.push(`Tin cần ${posting.minYearsExperience} năm kinh nghiệm, hồ sơ có khoảng ${Math.floor(years * 10) / 10} năm`);
  }

  const recentCut = today.getTime() - RECENT_YEARS * 365.25 * 86_400_000;
  const pastTitles = profile.experiences.map((e) => ({ title: e.title, recent: !e.endDate || Date.parse(e.endDate) >= recentCut }));
  if (profile.headline) pastTitles.push({ title: profile.headline, recent: true });
  if (pastTitles.length) {
    const alike = pastTitles.filter((t) => titlesAlike(posting.title, t.title));
    const best = alike.find((t) => t.recent) ?? alike[0];
    fit.add(best ? (best.recent ? 15 : 7.5) : 0, 15);
    if (best) reasons.push(`Đã làm vị trí tương tự: ${best.title}`);
  } else fit.add(0, 15);

  const gap = levelIndex(posting.level) >= 0 && levelIndex(profile.currentLevel) >= 0 ? Math.abs(levelIndex(posting.level) - levelIndex(profile.currentLevel)) : null;
  if (gap != null) {
    fit.add(gap === 0 ? 10 : gap === 1 ? 5 : 0, 10);
    if (gap >= 2) gaps.push("Cấp bậc của tin khác xa cấp bậc hiện tại");
  }

  // ── Mong muốn ────────────────────────────────────────────────────────────
  if (profile.desiredTitles.length) {
    const hit = profile.desiredTitles.find((t) => titlesAlike(posting.title, t) || titlesAlike(t, posting.title));
    want.add(hit ? 30 : 0, 30);
    if (hit) reasons.push(`Đúng vị trí bạn muốn: ${hit}`);
  }

  const places = profile.desiredProvinceIds.length ? profile.desiredProvinceIds : profile.provinceId != null ? [profile.provinceId] : [];
  if (posting.workMode === "remote") {
    want.add(30, 30);
    reasons.push("Làm từ xa");
  } else if (places.length && posting.provinceId != null) {
    const here = places.includes(posting.provinceId);
    const near = !here && posting.region != null && profile.regions.includes(posting.region);
    want.add(here ? 30 : near ? 12 : 0, 30);
    if (here) reasons.push(`Làm tại ${posting.provinceName ?? "tỉnh bạn muốn"}`);
    else {
      gaps.push(`Nơi làm việc${posting.provinceName ? ` (${posting.provinceName})` : ""} không thuộc khu vực bạn chọn`);
      if (!near) dealBreaker = true;
    }
  }

  if (profile.expectedSalaryMin != null) {
    const top = posting.salaryMax ?? posting.salaryMin;
    if (top != null) {
      const ok = top >= profile.expectedSalaryMin;
      want.add(ok ? 25 : 0, 25);
      if (ok) reasons.push(posting.salaryMin != null && posting.salaryMax != null
        ? `Lương ${millions(posting.salaryMin)}–${millions(posting.salaryMax)} triệu, hợp mức bạn mong muốn`
        : "Lương hợp mức bạn mong muốn");
      else {
        gaps.push("Lương thấp hơn mức bạn mong muốn");
        dealBreaker = true;
      }
    } else want.add(12, 25);
  }

  if (profile.desiredIndustryIds.length && posting.industryId != null) {
    const ok = profile.desiredIndustryIds.includes(posting.industryId);
    want.add(ok ? 15 : 0, 15);
    if (ok) reasons.push(`Đúng ngành bạn chọn${posting.industryName ? `: ${posting.industryName}` : ""}`);
  }

  const fitValue = fit.value ?? 0;
  const wantValue = want.value ?? NEUTRAL_WANT;
  const score = fitValue + wantValue === 0 ? 0 : Math.round((2 * fitValue * wantValue) / (fitValue + wantValue));
  const tier: MatchTier = fitValue >= 70 && wantValue >= 60 && missingRequired.length <= 1 && !dealBreaker ? "strong"
    : fitValue >= 50 && wantValue >= 40 ? "good" : "possible";
  return {
    fit: fitValue, want: wantValue, score, tier, reasons, gaps,
    matchedSkills: [...haveRequired, ...havePreferred].map((s) => s.name),
    missingSkills: [...missingRequired, ...preferred.filter((s) => !mine.has(s.slug))].map((s) => s.name),
  };
}

export const TIER_RANK: Record<MatchTier, number> = { strong: 2, good: 1, possible: 0 };
const FRESH_DAYS = 3;

/**
 * Order for a list shown to one person: tier, then score with a small bonus for the first days so new items get seen,
 * then at most `perGroup` items of one group (company) among the first ten.
 */
export function rerank<T extends { match: PairMatch; publishedAt: Date | null; group: number | null }>(items: T[], perGroup = 2, today = new Date()): T[] {
  const fresh = (d: Date | null) => (d && today.getTime() - d.getTime() < FRESH_DAYS * 86_400_000 ? 5 : 0);
  const sorted = [...items].sort((a, b) => TIER_RANK[b.match.tier] - TIER_RANK[a.match.tier]
    || (b.match.score + fresh(b.publishedAt)) - (a.match.score + fresh(a.publishedAt))
    || (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));
  const head: T[] = [];
  const held: T[] = [];
  const seen = new Map<number, number>();
  for (const item of sorted) {
    const n = item.group == null ? 0 : seen.get(item.group) ?? 0;
    if (head.length < 10 && n >= perGroup) { held.push(item); continue; }
    if (item.group != null) seen.set(item.group, n + 1);
    (head.length < 10 ? head : held).push(item);
  }
  return [...head, ...held];
}
