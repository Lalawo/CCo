import { Link } from "wouter";
import { HOLLAND_PROFILES } from "@/data/tools/holland";
import { ACTIVITIES, SUBJECTS, VALUES } from "@/data/career-360";
import { HOLLAND_LETTERS, type Profile } from "@/lib/career-360";
import { Radar } from "./charts";
import { Chip, Panel, StepTitle } from "./parts";
import type { Career360 } from "./use-career-360";

export default function ProfileStep({ map }: { map: Career360 }) {
  const { state, update, holland, code } = map;
  const { profile } = state;
  const setProfile = (patch: Partial<Profile>) => update(current => ({ ...current, profile: { ...current.profile, ...patch } }));
  const flip = (list: string[], id: string) => list.includes(id) ? list.filter(item => item !== id) : [...list, id];
  return (
    <>
      <StepTitle title="Hiểu mình trước, chọn ngành sau" text="Ba phần nhỏ, khoảng ba phút. Biểu đồ thay đổi ngay khi em chọn." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)]">
        <div className="space-y-5">
          <Panel title="Em thấy vui khi làm gì?" hint={profile.quiz ? "Đang dùng kết quả bài trắc nghiệm Holland 36 câu của em." : "Chọn mọi hoạt động em thích, kể cả khi em chưa giỏi."}>
            {profile.quiz
              ? <button type="button" onClick={() => setProfile({ quiz: null })} className="mt-3 text-[13px] font-bold text-[#bd1e46] underline underline-offset-4">Chọn nhanh lại từ đầu</button>
              : <div className="mt-4 flex flex-wrap gap-2">{ACTIVITIES.map(item => <Chip key={item.id} on={profile.likes.includes(item.id)} onClick={() => setProfile({ likes: flip(profile.likes, item.id) })} testId={`like-${item.id}`}>{item.label}</Chip>)}</div>}
          </Panel>
          <Panel title="Điểm trung bình các môn" hint="Kéo tới mức gần đúng. Môn nào em không học thì để trống.">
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
            {Object.keys(profile.grades).length > 0 && <button type="button" onClick={() => setProfile({ grades: {} })} className="mt-3 text-[13px] font-semibold text-[#667085] underline underline-offset-4">Xóa điểm đã nhập</button>}
          </Panel>
          <Panel title="Ba điều em cần nhất ở công việc" hint={`Đã chọn ${profile.values.length}/3.`}>
            <div className="mt-4 flex flex-wrap gap-2">{VALUES.map(item => { const on = profile.values.includes(item.id); return <Chip key={item.id} on={on} disabled={!on && profile.values.length >= 3} onClick={() => setProfile({ values: flip(profile.values, item.id) })} testId={`value-${item.id}`}>{item.label}</Chip>; })}</div>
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
