import { Building2, GraduationCap, Home, LifeBuoy, Target, UserRound, Wallet, Briefcase } from "lucide-react";
import { ANGLES } from "@/data/career-360";

const ICONS = [UserRound, GraduationCap, Briefcase, Building2, Target, Wallet, Home, LifeBuoy] as const;

/** Vòng tám góc quay chậm ở đầu trang; chỉ để trang trí nên trình đọc màn hình bỏ qua. */
export function HeroOrbit() {
  return (
    <div aria-hidden className="relative mx-auto -mb-24 hidden h-[290px] w-[290px] lg:block">
      <div className="absolute inset-[34px] rounded-full border border-dashed border-white/25" />
      <div className="absolute inset-[72px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#f0476c,#8f1436_70%)] shadow-[0_0_70px_rgba(224,38,79,.55)]" />
      <p className="absolute inset-0 flex items-center justify-center font-display text-[44px] font-extrabold tracking-[-.05em]">360°</p>
      <div className="c360-orbit absolute inset-0">
        {ANGLES.map((angle, index) => { const Icon = ICONS[index]; const turn = index * Math.PI / 4 - Math.PI / 2; return (
          <span key={angle.id} className="absolute -ml-6 -mt-6 h-12 w-12" style={{ left: 145 + 111 * Math.cos(turn), top: 145 + 111 * Math.sin(turn) }}>
            <span className="c360-orbit-item flex h-full w-full items-center justify-center rounded-2xl border border-white/20 text-white shadow-lg" style={{ background: angle.color }}><Icon className="h-[22px] w-[22px]" /></span>
          </span>
        ); })}
      </div>
    </div>
  );
}
