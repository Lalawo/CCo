import { Link } from "wouter";
import { HOLLAND_PROFILES } from "@/data/tools/holland";
import { ACTIVITIES, SUBJECTS, VALUES } from "@/data/career-360";
import { COMBOS } from "@/data/admissions-2026";
import { HOLLAND_LETTERS, type Ownership, type Profile, type Region } from "@/lib/career-360";
import { bestCombo } from "@/lib/career-360-advice";
import { Radar } from "./charts";
import { Chip, fieldClass, NumberField, Panel, StepTitle } from "./parts";
import type { Career360 } from "./use-career-360";

export default function ProfileStep({ map }: { map: Career360 }) {
  const { state, update, holland, code } = map;
  const { profile } = state;
  const setProfile = (patch: Partial<Profile>) => update(current => ({ ...current, profile: { ...current.profile, ...patch } }));
  const combos = Object.keys(COMBOS).filter(id => id !== "D08").map(id => bestCombo([id], profile.grades)).filter(combo => combo !== null).sort((a, b) => b.total - a.total).slice(0, 3);
  const flip = (list: string[], id: string) => list.includes(id) ? list.filter(item => item !== id) : [...list, id];
  return (
    <>
      <StepTitle title="Hiểu mình trước, chọn ngành sau" text="Bốn phần nhỏ, khoảng ba phút. Mọi gợi ý về ngành và trường ở các bước sau đều tính từ đây." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)]">
        <div className="space-y-5">
          <Panel title="Em thấy vui khi làm gì?" hint={profile.quiz ? "Đang dùng kết quả bài trắc nghiệm Holland 36 câu của em." : "Chọn mọi hoạt động em thích, kể cả khi em chưa giỏi."}>
            {profile.quiz
              ? <button type="button" onClick={() => setProfile({ quiz: null })} className="mt-3 text-[13px] font-bold text-[#bd1e46] underline underline-offset-4">Chọn nhanh lại từ đầu</button>
              : <div className="mt-4 flex flex-wrap gap-2">{ACTIVITIES.map(item => <Chip key={item.id} on={profile.likes.includes(item.id)} onClick={() => setProfile({ likes: flip(profile.likes, item.id) })} testId={`like-${item.id}`}>{item.label}</Chip>)}</div>}
          </Panel>
          <Panel title="Điểm em dự kiến khi thi" hint="Lấy trung bình các lần thi thử gần nhất, không lấy lần cao nhất. Môn nào em không thi thì để trống.">
            <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {SUBJECTS.map(subject => {
                const value = profile.grades[subject.id];
                return (
                  <label key={subject.id} className="grid grid-cols-[84px_1fr_40px] items-center gap-3">
                    <span className="text-[13.5px] font-semibold text-[#344054]">{subject.label}</span>
                    <input type="range" min={0} max={10} step={.1} value={value ?? 5} onChange={event => setProfile({ grades: { ...profile.grades, [subject.id]: Number(event.target.value) } })} className={`c360-range h-8 w-full ${value === undefined ? "opacity-35" : ""}`} aria-valuetext={value === undefined ? "Chưa nhập" : value.toLocaleString("vi-VN")} data-testid={`grade-${subject.id}`} />
                    <span className="text-right text-[14px] font-bold tabular-nums text-[#141d2f]">{value === undefined ? "–" : value.toLocaleString("vi-VN", { minimumFractionDigits: 1 })}</span>
                  </label>
                );
              })}
            </div>
            {combos.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[#f7f9fd] p-3" data-testid="best-combos"><span className="px-1 text-[13px] font-semibold text-[#475467]">Tổ hợp mạnh nhất</span>{combos.map((combo, index) => <span key={combo.id} className={`rounded-xl px-3 py-1.5 text-[13.5px] font-bold ${index ? "bg-white text-[#344054]" : "bg-[#0b1220] text-white"}`}>{combo.id}: {combo.total.toLocaleString("vi-VN")}</span>)}</div>}
            {Object.keys(profile.grades).length > 0 && <button type="button" onClick={() => setProfile({ grades: {} })} className="mt-3 text-[13px] font-semibold text-[#667085] underline underline-offset-4">Xóa điểm đã nhập</button>}
          </Panel>
          <Panel title="Ba điều em cần nhất ở công việc" hint={`Đã chọn ${profile.values.length}/3.`}>
            <div className="mt-4 flex flex-wrap gap-2">{VALUES.map(item => { const on = profile.values.includes(item.id); return <Chip key={item.id} on={on} disabled={!on && profile.values.length >= 3} onClick={() => setProfile({ values: flip(profile.values, item.id) })} testId={`value-${item.id}`}>{item.label}</Chip>; })}</div>
          </Panel>
          <Panel title="Điều kiện của gia đình" hint="Dùng để lọc trường và cảnh báo khi vượt ngân sách. Chưa rõ thì để trống.">
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <NumberField label="Gia đình lo được mỗi năm" suffix="triệu đồng" value={state.budget} max={5000} placeholder="Ví dụ 90" onChange={value => update(current => ({ ...current, budget: value || null }))} testId="profile-budget" />
              <NumberField label="Trong đó sinh hoạt phí khoảng" suffix="triệu đồng" value={state.living} max={5000} placeholder="Ví dụ 45" onChange={living => update(current => ({ ...current, living }))} testId="profile-living" />
              <label className="block text-[12px] font-semibold text-[#475467]">Em muốn học ở<select className={fieldClass} value={state.region} data-testid="profile-region" onChange={event => update(current => ({ ...current, region: event.target.value as Region }))}><option value="">Hà Nội hoặc TP.HCM</option><option>Hà Nội</option><option>TP.HCM</option></select></label>
              <label className="block text-[12px] font-semibold text-[#475467]">Loại trường<select className={fieldClass} value={state.ownership} onChange={event => update(current => ({ ...current, ownership: event.target.value as Ownership }))}><option value="">Công lập hoặc tư thục</option><option>Công lập</option><option>Tư thục</option></select></label>
            </div>
          </Panel>
        </div>
        <div className="space-y-5 lg:sticky lg:top-36">
          <Panel>
            <Radar label="Biểu đồ sáu nhóm sở thích" axes={HOLLAND_LETTERS.map(letter => HOLLAND_PROFILES[letter].name)} series={[{ id: "me", label: "Em", color: "#bd1e46", values: HOLLAND_LETTERS.map(letter => (holland[letter] ?? 0) / 100) }]} />
            {code.length === 3 ? (
              <div className="mt-2 text-center">
                <p className="text-[13px] text-[#667085]">Mã Holland của em</p>
                <p className="font-display text-[34px] font-extrabold tracking-[.08em] text-[#bd1e46]" data-testid="holland-code">{code}</p>
                <p className="text-[13.5px] font-semibold text-[#344054]">{[...code].map(letter => HOLLAND_PROFILES[letter].name).join(", ")}</p>
              </div>
            ) : <p className="mt-2 text-center text-[13px] leading-5 text-[#667085]">Chọn hoạt động thuộc ít nhất ba nhóm để có mã Holland.</p>}
            {!profile.quiz && <p className="mt-4 border-t border-[#eef0f4] pt-4 text-[13px] leading-5 text-[#5b6577]">Muốn chính xác hơn? <Link href="/cong-cu/trac-nghiem/holland" className="font-bold text-[#bd1e46]">Làm bài 36 câu</Link>, kết quả có thể đưa về đây.</p>}
          </Panel>
          <Panel title="Để hiểu thêm về mình">
            <p className="mt-1 text-[13px] leading-5 text-[#5b6577]"><Link href="/cong-cu/trac-nghiem/mbti" className="font-bold text-[#bd1e46]">MBTI</Link> cho biết xu hướng tính cách, <Link href="/cong-cu/trac-nghiem/iq" className="font-bold text-[#bd1e46]">bài tư duy logic</Link> cho biết cách em suy luận. Hai bài này chỉ để tham khảo nên không cộng vào điểm hợp ngành.</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
