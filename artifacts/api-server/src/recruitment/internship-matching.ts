/**
 * Gợi ý ghép sinh viên với chỉ tiêu thực tập (đường C).
 *
 * Bản tạm: xếp theo ngành khớp chỉ tiêu, thời gian rảnh và lịch làm. Không dùng điểm TB: theo F-TR3, điểm TB chỉ
 * được dùng khi trường bật lựa chọn đó cho đợt, và bản đầy đủ sẽ đọc cờ đó. Luồng "Gợi ý ghép ứng viên và doanh nghiệp
 * phù hợp" sẽ thay phần thân bằng bộ chấm điểm đầy đủ, giữ nguyên chữ ký đã thống nhất:
 * matchInternshipCandidates({ postingId?, offerId?, registrationIds }) → [{ registrationId, tier, rank, reasons, gaps }].
 */
import { eq, inArray } from "drizzle-orm";
import { db, companyInternshipOffersTable, internshipRegistrationsTable, studentsTable } from "@workspace/db";

export type InternshipMatch = { registrationId: number; tier: "strong" | "good" | "possible"; rank: number; reasons: string[]; gaps: string[] };

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim();

export async function matchInternshipCandidates(input: { postingId?: number; offerId?: number; registrationIds: number[] }): Promise<InternshipMatch[]> {
  if (!input.offerId || !input.registrationIds.length) return [];
  const [offer] = await db.select().from(companyInternshipOffersTable).where(eq(companyInternshipOffersTable.id, input.offerId));
  if (!offer) return [];
  const R = internshipRegistrationsTable;
  const candidates = await db.select({ id: R.id, availableFrom: R.availableFrom, availableTo: R.availableTo, workSchedule: R.workSchedule, major: studentsTable.major })
    .from(R).leftJoin(studentsTable, eq(studentsTable.id, R.studentId)).where(inArray(R.id, input.registrationIds));
  const majors = offer.majors.map(norm);
  const scored = candidates.map((c) => {
    const reasons: string[] = [];
    const gaps: string[] = [];
    const major = c.major ? norm(c.major) : null;
    const majorOk = !majors.length || (major != null && majors.some((m) => major.includes(m) || m.includes(major)));
    if (majors.length) (majorOk ? reasons : gaps).push(majorOk ? `Đúng ngành ${c.major}` : "Ngành không nằm trong danh sách doanh nghiệp nhận");
    const timeOk = c.availableFrom <= offer.startDate && c.availableTo >= offer.endDate;
    (timeOk ? reasons : gaps).push(timeOk ? "Thời gian rảnh phủ kín kỳ thực tập" : "Thời gian rảnh không phủ kín kỳ thực tập");
    const scheduleOk = c.workSchedule === offer.workSchedule || offer.workSchedule === "part_time";
    if (!scheduleOk) gaps.push("Sinh viên chỉ làm bán thời gian");
    const points = (majorOk ? 2 : 0) + (timeOk ? 1 : 0) + (scheduleOk ? 1 : 0);
    const tier: InternshipMatch["tier"] = points >= 4 ? "strong" : points >= 3 ? "good" : "possible";
    return { registrationId: c.id, tier, reasons, gaps, points };
  });
  scored.sort((a, b) => b.points - a.points);
  return scored.map(({ points: _p, ...m }, i) => ({ ...m, rank: i + 1 }));
}
