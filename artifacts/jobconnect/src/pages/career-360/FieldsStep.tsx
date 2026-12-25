import { useState } from "react";
import { Link } from "wouter";
import { ChevronDown, Pin } from "lucide-react";
import { HOLLAND_PROFILES } from "@/data/tools/holland";
import { EXPERIENCE_LEVELS, SUBJECTS, VALUES } from "@/data/career-360";
import { newChoice } from "@/lib/career-360";
import { fieldClass, Panel, primaryButton, StepTitle } from "./parts";
import type { Career360 } from "./use-career-360";

const names = (ids: string[], list: { id: string; label: string }[]) => ids.map(id => list.find(item => item.id === id)?.label).join(", ");

export default function FieldsStep({ map, onProfile, onCompare }: { map: Career360; onProfile: () => void; onCompare: () => void }) {
  const { state, update, fits, hasProfile, code } = map;
  const [open, setOpen] = useState<string | null>(null);
  if (!hasProfile) {
    return <Panel className="py-12 text-center"><h2 className="font-display text-[22px] font-extrabold text-[#141d2f]">Cho bản đồ biết về em trước</h2><p className="mx-auto mt-2 max-w-md text-[14px] leading-6 text-[#5b6577]">Chọn vài hoạt động em thích, nhập điểm các môn, rồi quay lại đây để xem khối ngành nào hợp.</p><button type="button" onClick={onProfile} className={`${primaryButton} mt-5`}>Bắt đầu hiểu mình</button></Panel>;
  }
  const compare = () => {
    update(current => {
      const missing = current.pinned.filter(slug => !current.choices.some(choice => choice.field === slug)).slice(0, 4 - current.choices.length);
      return { ...current, choices: [...current.choices, ...missing.map(slug => newChoice({ field: slug }))] };
    });
    onCompare();
  };
  return (
    <>
      <StepTitle title="Khối ngành nào hợp với em?" text="Điểm hợp tính từ sở thích 40%, môn nền tảng 30%, giá trị nghề 20% và trải nghiệm 10%. Phần em chưa trả lời không bị trừ điểm. Ghim tối đa bốn khối ngành để so sánh." />
      <div className="grid items-start gap-3 md:grid-cols-2">
        {fits.map(({ field, fit }, index) => {
          const pinned = state.pinned.includes(field.slug);
          const expanded = open === field.slug;
          return (
            <article key={field.slug} className={`cc-card c360-in self-start p-4 sm:p-5 ${pinned ? "!border-[#bd1e46]" : ""}`} style={{ animationDelay: `${Math.min(index, 7) * 40}ms` }} data-testid={`field-${field.slug}`}>
              <div className="flex items-center gap-4">
                <Score value={fit.score} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-[16px] font-bold leading-snug text-[#141d2f]">{field.name}</h3>
                  <p className="mt-0.5 line-clamp-1 text-[13px] text-[#667085]">{field.majors.join(", ")}</p>
                </div>
                <button type="button" aria-pressed={pinned} aria-label={pinned ? `Bỏ ghim ${field.name}` : `Ghim ${field.name}`} disabled={!pinned && state.pinned.length >= 4} data-testid={`pin-${field.slug}`}
                  onClick={() => update(current => ({ ...current, pinned: pinned ? current.pinned.filter(slug => slug !== field.slug) : [...current.pinned, field.slug] }))}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition disabled:opacity-30 ${pinned ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#dfe3ea] text-[#667085] hover:border-[#bd1e46] hover:text-[#bd1e46]"}`}><Pin className="h-[18px] w-[18px]" /></button>
              </div>
              <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : field.slug)} className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[#475467] hover:text-[#bd1e46]" data-testid={`why-${field.slug}`}>Vì sao có điểm này <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} /></button>
              {expanded && (
                <div className="c360-in mt-3 space-y-3 border-t border-[#eef0f4] pt-3">
                  {fit.parts.map(part => (
                    <div key={part.id} className="grid grid-cols-[96px_1fr_72px] items-center gap-3 text-[13px]">
                      <span className="font-semibold text-[#344054]">{part.label}</span>
                      <span className="h-2 rounded-full bg-[#eef0f4]"><span className="block h-2 rounded-full bg-[#bd1e46]" style={{ width: `${(part.points ?? 0) * 20}%` }} /></span>
                      <span className="text-right text-[#667085]">{part.points === null ? "chưa có" : `${part.points}/5`}</span>
                    </div>
                  ))}
                  <dl className="space-y-1 text-[13px] leading-5 text-[#4a556b]">
                    <div><dt className="inline font-semibold text-[#344054]">Nhóm sở thích: </dt><dd className="inline">{[...field.holland].map(letter => HOLLAND_PROFILES[letter].name).join(", ")}{code.length === 3 ? ` (em: ${[...code].map(letter => HOLLAND_PROFILES[letter].name).join(", ")})` : ""}</dd></div>
                    <div><dt className="inline font-semibold text-[#344054]">Môn nền tảng: </dt><dd className="inline">{names(field.subjects, SUBJECTS)}</dd></div>
                    <div><dt className="inline font-semibold text-[#344054]">Giá trị thường gặp: </dt><dd className="inline">{names(field.values, VALUES)}</dd></div>
                    <div><dt className="inline font-semibold text-[#344054]">Việc làm: </dt><dd className="inline">{field.roles.slice(0, 3).join(", ")}</dd></div>
                  </dl>
                  <label className="block text-[13px] font-semibold text-[#344054]">Em đã trải nghiệm ngành này tới đâu?
                    <select className={fieldClass} value={state.profile.experience[field.slug] ?? ""} data-testid={`experience-${field.slug}`}
                      onChange={event => update(current => { const experience = { ...current.profile.experience }; if (event.target.value) experience[field.slug] = Number(event.target.value); else delete experience[field.slug]; return { ...current, profile: { ...current.profile, experience } }; })}>
                      <option value="">Chọn mức độ</option>
                      {EXPERIENCE_LEVELS.map((level, position) => <option key={level} value={position + 1}>{level}</option>)}
                    </select>
                  </label>
                  <Link href="/cong-cu/la-ban-huong-nghiep" className="inline-block text-[13px] font-bold text-[#bd1e46]">Xem lộ trình nghề trong La bàn hướng nghiệp</Link>
                </div>
              )}
            </article>
          );
        })}
      </div>
      <p className="mt-4 text-[13px] leading-5 text-[#667085]">Điểm hợp thấp không có nghĩa là cấm chọn. Đó là lời nhắc em cần tìm hiểu kỹ hơn trước khi đăng ký.</p>
      {state.pinned.length > 0 && <button type="button" onClick={compare} className={`${primaryButton} mt-5`} data-testid="button-compare-pinned">So sánh {state.pinned.length} khối ngành đã ghim</button>}
    </>
  );
}

function Score({ value }: { value: number | null }) {
  const share = (value ?? 0) / 5;
  const length = 2 * Math.PI * 24;
  return (
    <svg viewBox="0 0 60 60" className="h-[60px] w-[60px] shrink-0" role="img" aria-label={value === null ? "Chưa có điểm" : `Điểm hợp ${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} trên 5`}>
      <circle cx="30" cy="30" r="24" fill="none" stroke="#eef0f4" strokeWidth="6" />
      <circle cx="30" cy="30" r="24" fill="none" stroke={share >= .8 ? "#1f9d61" : share >= .6 ? "#e69a0c" : "#98a2b3"} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${length * share} ${length}`} transform="rotate(-90 30 30)" />
      <text x="30" y="35.5" textAnchor="middle" fontSize="16" fontWeight="800" fill="#141d2f">{value === null ? "–" : value.toLocaleString("vi-VN", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}</text>
    </svg>
  );
}
