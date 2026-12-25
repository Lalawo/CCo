import { REF_SCHOOLS, TUITION_SOURCE, cutoffSource } from "@/data/admissions-2026";
import { methodOf, SUBJECTS, VALUES } from "@/data/career-360";
import { averageCutoff, chanceOf, costOf, formatMillions, type Choice } from "@/lib/career-360";
import { resolveChoice } from "@/lib/career-360-advice";
import { fieldBySlug, useFieldJobs, type Career360 } from "./use-career-360";

export type AngleFact = { label: string; value: string; href?: string };
const vn = (value: number) => value.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const label = (list: { id: string; label: string }[], ids: string[]) => ids.map(id => list.find(item => item.id === id)?.label).filter(Boolean).join(", ");

/** Số liệu đã có trong hệ thống và hồ sơ cho từng góc, theo lựa chọn đang xem hoặc khối ngành hợp nhất. */
export function useAngleFacts(map: Career360, angle: string, choice: Choice | undefined): { subject: string; rows: AngleFact[] } {
  const { state, fits, hasProfile, code, directory } = map;
  const slug = choice?.field || state.pinned[0] || (hasProfile ? fits[0].field.slug : "");
  const field = fieldBySlug(slug);
  const jobs = useFieldJobs(slug);
  const rows: (AngleFact | false | null | undefined)[] = [];
  const school = choice && (directory.list.find(item => item.id === choice.schoolId) ?? directory.byCode.get(choice.refCode));
  const reference = choice && REF_SCHOOLS.find(item => item.code === choice.refCode);
  const resolved = choice && resolveChoice(choice, state);
  const scale = choice ? methodOf(choice.method).scale : 30;
  const average = choice ? averageCutoff(choice.cutoffs) : null;

  if (angle === "ban-than") {
    const best = Object.entries(state.profile.grades).sort((a, b) => b[1] - a[1]).slice(0, 3);
    rows.push(code.length === 3 && { label: "Mã Holland", value: code }, best.length > 0 && { label: "Môn mạnh", value: best.map(([id, score]) => `${label(SUBJECTS, [id])} ${vn(score)}`).join(", ") }, state.profile.values.length > 0 && { label: "Điều em cần", value: label(VALUES, state.profile.values) });
  } else if (angle === "nganh-hoc" && field) {
    rows.push({ label: "Khối ngành", value: field.name, href: `/cong-cu/la-ban-huong-nghiep?khoi=${field.slug}` }, { label: "Môn nền tảng", value: label(SUBJECTS, field.subjects) }, { label: "Kỹ năng sẽ học", value: field.hardSkills.slice(0, 3).join(", ") });
  } else if (angle === "viec-lam" && field) {
    rows.push({ label: "Vị trí", value: field.roles.slice(0, 3).join(", ") }, { label: "Nơi tuyển", value: field.employers.slice(0, 3).join(", ") },
      jobs.total > 0 && { label: "Tin tuyển dụng", value: jobs.hasSample ? "Xem tin mẫu trên CareerConnect" : `${vn(jobs.total)} tin đang mở`, href: jobs.href },
      jobs.salary && { label: "Lương trong tin", value: `${vn(jobs.salary[0] / 1e6)} đến ${vn(jobs.salary[1] / 1e6)} triệu mỗi tháng` });
  } else if (angle === "truong") {
    if (choice?.schoolName) rows.push({ label: "Trường", value: choice.schoolName, href: school ? `/truong-hoc/${school.id}` : undefined }, school?.ownership ? { label: "Loại hình", value: school.ownership } : null, school?.establishedYear ? { label: "Thành lập", value: String(school.establishedYear) } : null, school?.website ? { label: "Trang chính thức", value: school.website.replace(/^https?:\/\//, ""), href: school.website } : null);
    else if (field) rows.push({ label: "Có số liệu", value: `${REF_SCHOOLS.filter(item => item.programs.some(program => program.field === slug)).length} trường đào tạo khối ngành này` });
  } else if (angle === "trung-tuyen" && choice && resolved && average !== null) {
    const chance = chanceOf(resolved.myScore, choice.cutoffs, scale);
    rows.push({ label: "Điểm chuẩn", value: `${vn(average)} (${methodOf(choice.method).label}, thang ${scale})`, href: reference ? cutoffSource(reference.code) : undefined }, resolved.myScore !== null && { label: "Điểm của em", value: vn(resolved.myScore) }, chance && { label: "Mức cơ hội", value: chance.chance.label }, choice.combos.length > 0 && { label: "Tổ hợp nhận", value: choice.combos.slice(0, 6).join(", ") });
  } else if (angle === "chi-phi" && choice && resolved) {
    const cost = costOf(resolved);
    rows.push(reference?.tuition && { label: "Học phí trường", value: `${vn(reference.tuition[0])} đến ${vn(reference.tuition[1])} triệu mỗi năm`, href: TUITION_SOURCE }, cost && { label: "Cả khóa", value: `Khoảng ${formatMillions(cost.total)}, gồm sinh hoạt` }, state.budget !== null && { label: "Ngân sách", value: `${formatMillions(state.budget)} mỗi năm` });
  } else if (angle === "doi-song" && school) {
    rows.push(school.province ? { label: "Nơi học", value: school.province } : null, school.address ? { label: "Địa chỉ", value: school.address, href: "/ban-do" } : null);
  } else if (angle === "du-phong") {
    const safe = map.evaluations.filter(item => item.chance?.chance.id === "safe");
    if (state.choices.length) rows.push({ label: "Lựa chọn an toàn", value: safe.length ? safe.map(item => [item.choice.major, item.choice.schoolName].filter(Boolean).join(", ")).join("; ") : "Chưa có" });
  }
  const own = angle === "ban-than";
  const subject = own ? "em" : angle === "du-phong" ? "danh sách của em" : ["nganh-hoc", "viec-lam"].includes(angle) || !choice ? field?.name ?? "" : [choice.major, choice.schoolName].filter(Boolean).join(", ");
  return { subject, rows: rows.filter((row): row is AngleFact => !!row) };
}
