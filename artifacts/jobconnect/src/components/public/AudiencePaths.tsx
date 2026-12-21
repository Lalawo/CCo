import { useState } from "react";
import { ArrowRight, BriefcaseBusiness, GraduationCap, School, UserRound } from "lucide-react";
import { Link } from "wouter";

const audiences = [
  { id: "student", label: "Sinh viên", heading: "Tìm cơ hội phù hợp với hành trình học tập", body: "Khám phá thực tập, Company Tour và các cơ hội nghề nghiệp dành cho sinh viên.", href: "/student", icon: GraduationCap, eyebrow: "Dành cho người học" },
  { id: "employer", label: "Nhà tuyển dụng", heading: "Gặp gỡ thế hệ nhân tài tiếp theo", body: "Đăng tuyển, giới thiệu doanh nghiệp và kết nối cùng ứng viên tiềm năng.", href: "/employer", icon: BriefcaseBusiness, eyebrow: "Dành cho doanh nghiệp" },
  { id: "school", label: "Trường học", heading: "Kết nối nhà trường với thế giới nghề nghiệp", body: "Cùng doanh nghiệp mở rộng cơ hội học tập, trải nghiệm và việc làm cho người học.", href: "/school-admin", icon: School, eyebrow: "Dành cho nhà trường" },
];

export default function AudiencePaths() {
  const [selectedId, setSelectedId] = useState(audiences[0].id);
  const selected = audiences.find((item) => item.id === selectedId) ?? audiences[0];
  const ActiveIcon = selected.icon;
  return (
    <div className="mx-auto mt-7 max-w-3xl text-left" aria-label="Chọn nhóm đối tượng">
      <div className="mx-auto flex w-fit max-w-full items-center gap-1 rounded-lg bg-[#f2f4f7] p-1" role="tablist" aria-label="Đối tượng sử dụng">
        {audiences.map((audience) => (
          <button key={audience.id} type="button" role="tab" aria-selected={selectedId === audience.id} onClick={() => setSelectedId(audience.id)} className={`whitespace-nowrap rounded-md px-3 py-2 text-[11px] font-semibold transition sm:px-5 sm:text-xs ${selectedId === audience.id ? "bg-white text-[#202b40] shadow-sm" : "text-[#697487] hover:text-[#26334a]"}`} data-testid={`tab-audience-${audience.id}`}>
            {audience.label}
          </button>
        ))}
      </div>
      <div className="mt-5 grid items-center gap-5 rounded-xl border border-[#eaecf0] bg-white p-5 sm:grid-cols-[auto_1fr_auto] sm:p-6" role="tabpanel" key={selectedId}>
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf1f9] text-[#005aff]"><ActiveIcon className="h-5 w-5" /></span>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#005aff]">{selected.eyebrow}</p>
          <h3 className="mt-1 font-display text-lg font-bold tracking-[-.025em] text-[#19243a]">{selected.heading}</h3>
          <p className="mt-1 max-w-xl text-xs leading-5 text-[#748094]">{selected.body}</p>
        </div>
        <Link href={selected.href} className="inline-flex items-center justify-center gap-2 rounded-md bg-[#005aff] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0047d1]" data-testid={`link-audience-${selected.id}`}>
          Khám phá <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="mt-3 text-center">
        <Link href="/candidate" className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#687488] hover:text-[#005aff]" data-testid="link-audience-candidate">
          <UserRound className="h-3.5 w-3.5" /> Đang tìm việc? Truy cập không gian Ứng viên
        </Link>
      </div>
    </div>
  );
}