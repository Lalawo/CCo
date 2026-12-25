import { useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, ArrowRight, Check } from "lucide-react";
import { ANGLES, type Angle } from "@/data/career-360";
import { AngleWheel } from "./charts";
import { StepTitle } from "./parts";
import type { Career360 } from "./use-career-360";

export const angleProgress = (checks: string[]) => Object.fromEntries(ANGLES.map(angle => {
  const must = angle.items.filter(item => item.must);
  return [angle.id, must.filter(item => checks.includes(item.id)).length / must.length];
}));

export default function MapStep({ map }: { map: Career360 }) {
  const { state, update } = map;
  const [activeId, setActiveId] = useState(ANGLES[0].id);
  const index = ANGLES.findIndex(angle => angle.id === activeId);
  const angle = ANGLES[index];
  const next = ANGLES[(index + 1) % ANGLES.length];
  const toggle = (id: string) => update(current => ({ ...current, checks: current.checks.includes(id) ? current.checks.filter(item => item !== id) : [...current.checks, id] }));
  return (
    <>
      <StepTitle title="Tám góc nhìn quanh một quyết định" text="Chạm vào từng góc, đọc câu hỏi và đánh dấu điều em đã biết chắc. Góc nào còn nhạt là góc em cần tìm hiểu thêm." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)] lg:gap-8">
        <div className="cc-card cc-dots p-3 sm:p-6 lg:sticky lg:top-36"><AngleWheel progress={angleProgress(state.checks)} active={activeId} onSelect={setActiveId} /></div>
        <AnglePanel key={angle.id} angle={angle} number={index + 1} checks={state.checks} onToggle={toggle} next={next} onNext={() => setActiveId(next.id)} />
      </div>
    </>
  );
}

function AnglePanel({ angle, number, checks, onToggle, next, onNext }: { angle: Angle; number: number; checks: string[]; onToggle: (id: string) => void; next: Angle; onNext: () => void }) {
  return (
    <section className="cc-card c360-in overflow-hidden" data-testid={`angle-${angle.id}`} aria-live="polite">
      <div className="p-5 text-white sm:p-6" style={{ background: `linear-gradient(120deg, color-mix(in srgb, ${angle.color} 78%, #0b1220), color-mix(in srgb, ${angle.color} 45%, #0b1220))` }}>
        <p className="text-[13px] font-semibold text-white/85">Góc {number}: {angle.name}</p>
        <h3 className="mt-1 font-display text-[21px] font-extrabold leading-snug tracking-[-.02em] sm:text-[25px]">{angle.question}</h3>
      </div>
      <ul className="divide-y divide-[#eef0f4]">
        {angle.items.map(item => {
          const on = checks.includes(item.id);
          return (
            <li key={item.id}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => onToggle(item.id)} data-testid={`check-${item.id}`} className="flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-[#fafbfd] sm:px-6">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition" style={on ? { background: angle.color, borderColor: angle.color } : { borderColor: "#c5ccd8" }}>{on && <Check className="h-4 w-4 text-white" strokeWidth={3} />}</span>
                <span className="min-w-0">
                  <span className="block text-[14.5px] font-bold text-[#141d2f]">{item.label}{!item.must && <span className="ml-2 text-[12px] font-medium text-[#7a8495]">nên có</span>}</span>
                  <span className="mt-0.5 block text-[13px] leading-5 text-[#4a556b]">{item.how}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-5 text-[#7a8495]">Tìm ở: {item.where}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="space-y-4 border-t border-[#eef0f4] p-4 sm:px-6 sm:py-5">
        <p className="flex gap-2 rounded-xl bg-[#fff6e8] px-3 py-2.5 text-[13px] leading-5 text-[#7a4d0b]"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span><b>Nên dừng lại nếu:</b> {angle.warning}</span></p>
        <div className="flex flex-wrap items-center gap-2">
          {angle.links.map(link => <Link key={link.href} href={link.href} className="rounded-full border border-[#dfe3ea] px-3.5 py-2 text-[13px] font-semibold text-[#344054] hover:border-[#bd1e46] hover:text-[#bd1e46]">{link.label}</Link>)}
          <button type="button" onClick={onNext} className="ml-auto inline-flex items-center gap-1.5 py-2 text-[13px] font-bold text-[#bd1e46]" data-testid="button-next-angle">Góc tiếp: {next.name}<ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
