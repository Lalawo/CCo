import type { ReactNode } from "react";
import { Star } from "lucide-react";

export const CHOICE_COLORS = ["#bd1e46", "#2f6fde", "#1f9d61", "#d97706"];
export const choiceName = (choice: { major: string; schoolName: string }, index: number) => choice.major || choice.schoolName || `Lựa chọn ${String.fromCharCode(65 + index)}`;

export function StepTitle({ title, text, aside }: { title: string; text: string; aside?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-2xl">
        <h2 className="font-display text-[23px] font-extrabold leading-tight tracking-[-.03em] text-[#141d2f] sm:text-[30px]">{title}</h2>
        <p className="mt-1.5 text-[14px] leading-6 text-[#5b6577]">{text}</p>
      </div>
      {aside}
    </div>
  );
}

export function Panel({ title, hint, children, className = "" }: { title?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`cc-card p-4 sm:p-6 ${className}`}>
      {title && <h3 className="font-display text-[17px] font-bold text-[#141d2f]">{title}</h3>}
      {hint && <p className="mt-1 text-[13px] leading-5 text-[#667085]">{hint}</p>}
      {children}
    </section>
  );
}

export function Chip({ on, onClick, children, disabled, testId }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; testId?: string }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} data-testid={testId}
      className={`min-h-10 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#dfe3ea] bg-white text-[#344054] hover:border-[#bd1e46]"}`}>
      {children}
    </button>
  );
}

/** Ô nhập số cho phép dấu phẩy thập phân kiểu Việt Nam; để trống nghĩa là chưa biết. */
export function NumberField({ label, value, onChange, max, step = "any", suffix, placeholder, testId }: {
  label: string; value: number | null; onChange: (value: number | null) => void; max: number; step?: string; suffix?: string; placeholder?: string; testId?: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="block text-[12px] font-semibold text-[#475467]">{label}</span>
      <span className="mt-1 flex items-center rounded-xl border border-[#d8dde6] bg-white focus-within:border-[#bd1e46] focus-within:ring-2 focus-within:ring-[#bd1e46]/10">
        <input type="number" inputMode="decimal" min={0} max={max} step={step} value={value ?? ""} placeholder={placeholder} data-testid={testId}
          onChange={event => {
            const next = event.target.value === "" ? null : Number(event.target.value);
            onChange(next === null || !Number.isFinite(next) ? null : Math.min(max, Math.max(0, next)));
          }}
          className="h-10 w-full min-w-0 rounded-xl bg-transparent px-3 text-[14px] text-[#141d2f] outline-none placeholder:text-[#a3acba]" />
        {suffix && <span className="shrink-0 pr-3 text-[12px] text-[#7a8495]">{suffix}</span>}
      </span>
    </label>
  );
}

export function Rating({ label, value, onChange, hints, testId }: { label: string; value: number | null; onChange: (value: number | null) => void; hints: [string, string]; testId?: string }) {
  return (
    <div role="group" aria-label={label}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-[#475467]">{label}</span>
        <span className="flex">
          {[1, 2, 3, 4, 5].map(point => (
            <button key={point} type="button" aria-label={`${label}: ${point} trên 5`} aria-pressed={value === point} onClick={() => onChange(value === point ? null : point)} data-testid={testId && `${testId}-${point}`} className="p-1.5">
              <Star className={`h-5 w-5 transition ${value !== null && point <= value ? "fill-[#f5a623] text-[#f5a623]" : "text-[#c5ccd8]"}`} />
            </button>
          ))}
        </span>
      </div>
      <p className="text-[11.5px] leading-4 text-[#7a8495]">1: {hints[0]}. 5: {hints[1]}.</p>
    </div>
  );
}

export const fieldClass = "mt-1 h-10 w-full min-w-0 rounded-xl border border-[#d8dde6] bg-white px-3 text-[14px] text-[#141d2f] outline-none focus:border-[#bd1e46] focus:ring-2 focus:ring-[#bd1e46]/10";
export const primaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#bd1e46] px-5 text-[14px] font-bold text-white transition hover:bg-[#a91840] disabled:opacity-40";
export const quietButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#d0d5dd] bg-white px-5 text-[14px] font-semibold text-[#344054] transition hover:border-[#bd1e46] hover:text-[#bd1e46]";
