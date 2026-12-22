import {
  Award, Baby, BookOpen, CalendarCheck, Car, Ellipsis, Gift, GraduationCap, HandCoins, Laptop, Plane, Smartphone, Stethoscope, Users, Utensils,
  type LucideIcon,
} from "lucide-react";
import { BENEFIT_CODES, type BenefitCode } from "./api";

/** Company benefits a posting can tick. Same codes as the API (BENEFIT_CODES in @workspace/db). */
export const BENEFITS: Record<BenefitCode, { label: string; icon: LucideIcon }> = {
  award: { label: "Giải thưởng", icon: Award },
  bonus: { label: "Thưởng", icon: HandCoins },
  canteen: { label: "Căn-tin", icon: Utensils },
  health_check: { label: "Khám sức khỏe", icon: Stethoscope },
  childcare: { label: "Trông trẻ", icon: Baby },
  phone: { label: "Điện thoại", icon: Smartphone },
  leave: { label: "Nghỉ phép", icon: CalendarCheck },
  team_activity: { label: "Hoạt động nhóm", icon: Users },
  training: { label: "Đào tạo", icon: GraduationCap },
  transport: { label: "Trợ cấp đi lại", icon: Car },
  laptop: { label: "Laptop", icon: Laptop },
  library: { label: "Thư viện", icon: BookOpen },
  travel: { label: "Du lịch", icon: Plane },
  gift: { label: "Thưởng quà", icon: Gift },
  other: { label: "Khác", icon: Ellipsis },
};

export const isBenefit = (code: string): code is BenefitCode => (BENEFIT_CODES as readonly string[]).includes(code);

/** Icon tiles in a 3-column grid. Without onToggle they are read-only (posting detail page). */
export function BenefitTiles({ selected, onToggle, only, columns = 3 }: {
  selected: readonly BenefitCode[]; onToggle?: (code: BenefitCode) => void; only?: readonly BenefitCode[]; columns?: 3 | 4 | 5;
}) {
  const codes = only ?? BENEFIT_CODES;
  const grid = columns === 5 ? "grid-cols-3 sm:grid-cols-5" : columns === 4 ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-3";
  return (
    <div className={`grid gap-2 ${grid}`} role={onToggle ? "group" : "list"}>
      {codes.map((code) => {
        const { label, icon: Icon } = BENEFITS[code];
        const on = selected.includes(code);
        const look = `flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-lg border px-1.5 py-2.5 text-center text-[13px] leading-tight transition-colors`;
        if (!onToggle) {
          return <div key={code} role="listitem" className={`${look} border-slate-200 bg-white text-slate-700`}><Icon className="h-5 w-5 text-[#bd1e49]" strokeWidth={1.6} />{label}</div>;
        }
        return (
          <button key={code} type="button" aria-pressed={on} onClick={() => onToggle(code)}
            className={`${look} ${on ? "border-[#bd1e49] bg-[#fdf1f4] font-semibold text-[#bd1e49] ring-1 ring-[#bd1e49]" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`}>
            <Icon className="h-5 w-5" strokeWidth={1.6} />{label}
          </button>
        );
      })}
    </div>
  );
}
