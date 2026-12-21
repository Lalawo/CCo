import { CalendarRange, GraduationCap } from "lucide-react";
import { DetailSection } from "@/components/public/Detail";
import type { PostingDetail } from "./api";
import { formatDay } from "./internships";

const TYPE_LABEL = { employment: "Thực tập trải nghiệm", course: "Thực tập học phần", graduation: "Thực tập tốt nghiệp" } as const;
const THESIS = { yes: "Có hướng dẫn đề tài", negotiable: "Trao đổi theo đề tài", no: "Không hướng dẫn đề tài" } as const;
const CONVERSION = { yes: "Có cơ hội làm chính thức nếu đạt", maybe: "Có thể giữ lại tùy nhu cầu", no: "Không tuyển chính thức sau thực tập" } as const;

/** F-DN1 trên trang tin công khai: điều sinh viên cần để biết kỳ thực tập có khớp lịch học và yêu cầu của trường. */
export function InternshipPostingDetails({ posting: p }: { posting: PostingDetail }) {
  if (p.kind !== "internship") return null;
  const when = p.startFlexible ? "Bắt đầu linh hoạt theo lịch của trường" : p.internshipStartDate ? `Bắt đầu ${formatDay(p.internshipStartDate)}` : null;
  const rows: [string, string | null][] = [
    ["Thời gian", [when, p.internshipEndDate ? `kết thúc ${formatDay(p.internshipEndDate)}` : null, p.minWeeks ? `tối thiểu ${p.minWeeks} tuần` : null].filter(Boolean).join(", ") || null],
    ["Lịch làm", p.workSchedule ? (p.workSchedule === "part_time" ? `Bán thời gian${p.daysPerWeek ? `, ${p.daysPerWeek} buổi/tuần` : ""}` : "Toàn thời gian") : null],
    ["Nhận loại thực tập", p.acceptedInternshipTypes?.length ? p.acceptedInternshipTypes.map((t) => TYPE_LABEL[t]).join(", ") : null],
    ["Ngành phù hợp", p.acceptedMajors?.length ? p.acceptedMajors.join(", ") : null],
    ["Sinh viên năm", p.acceptedStudyYears?.length ? p.acceptedStudyYears.join(", ") : null],
    ["Người hướng dẫn", p.mentorName ? [p.mentorName, p.mentorTitle].filter(Boolean).join(", ") : null],
    ["Quy trình tuyển chọn", p.selectionSteps?.length ? p.selectionSteps.join(" → ") : null],
  ];
  const school: string[] = [
    ...(p.signsSchoolForms ? ["Ký giấy tiếp nhận và xác nhận của trường"] : []),
    ...(p.usesSchoolEvaluation ? ["Chấm phiếu đánh giá theo mẫu của trường"] : []),
    ...(p.supportsThesis ? [THESIS[p.supportsThesis]] : []),
    ...(p.requiresNda ? ["Sinh viên ký cam kết bảo mật"] : []),
    ...(p.conversionPossible ? [CONVERSION[p.conversionPossible]] : []),
  ];
  const visible = rows.filter(([, v]) => v);
  if (!visible.length && !school.length && !p.perks?.length) return null;
  return (
    <DetailSection title="Thông tin thực tập" icon={CalendarRange}>
      <dl className="grid gap-x-6 gap-y-3 text-[15px] sm:grid-cols-2">
        {visible.map(([k, v]) => <div key={k}><dt className="text-xs text-[#667085]">{k}</dt><dd className="font-medium text-[#1d2939]">{v}</dd></div>)}
      </dl>
      {school.length > 0 && (
        <div className="mt-4 rounded-xl bg-[#f6f7f9] p-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1d2939]"><GraduationCap className="h-4 w-4 text-[#bd1e46]" />Phối hợp với nhà trường</p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-[#475467]">{school.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
      {!!p.perks?.length && <div className="mt-3 flex flex-wrap gap-1.5">{p.perks.map((x) => <span key={x} className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800">{x}</span>)}</div>}
    </DetailSection>
  );
}
