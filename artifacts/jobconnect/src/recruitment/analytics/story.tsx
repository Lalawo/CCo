/** The reading order every role shares: one answer first, then numbered chapters that go from the result to its cause to the detail. */
import type { ReactNode } from "react";
import { num, today } from "./data";
import { Delta } from "./parts";

export type Side = { label: string; value: string; note?: ReactNode };
type Month = { month: string; value: number };
const running = (month: string) => month === today().slice(0, 7);

/** The answer to the reader's question, in the largest type on the page. */
export function Hero({ label, value, text, before, lower, sentence, months, monthsLabel, sides, action }: {
  label: string; value: number | null; text?: string; before?: number | null; lower?: boolean; sentence: ReactNode; months?: Month[]; monthsLabel?: string; sides: Side[]; action?: ReactNode;
}) {
  return (
    <section className="flex h-full min-w-0 flex-col justify-between gap-5 rounded-2xl bg-[#141d2f] p-5 text-white sm:p-6 print:border print:border-slate-300 print:bg-white print:text-slate-900">
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-200 print:text-slate-700">{label}</h2>
          <div className="mt-1 flex flex-wrap items-end gap-x-4 gap-y-1">
            <span className="text-6xl font-extrabold leading-none tabular-nums sm:text-7xl">{value == null ? "–" : text ?? num(value)}</span>
            {value != null && before != null && <span className="rounded-lg bg-white px-2 py-1"><Delta now={value} before={before} lower={lower} /></span>}
          </div>
          <p className="mt-3 max-w-prose text-sm leading-6 text-slate-200 print:text-slate-700">{sentence}</p>
          {action && <div className="mt-4">{action}</div>}
        </div>
        {months?.some((m) => m.value) && <HeroMonths months={months} label={monthsLabel ?? label} />}
      </div>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 border-t border-white/20 pt-4 sm:grid-cols-4">{sides.map((s) => (
        <div key={s.label} className="min-w-0"><dt className="text-xs text-slate-300 print:text-slate-600">{s.label}</dt><dd><span className="text-xl font-bold tabular-nums">{s.value}</span>{s.note && <span className="block text-xs text-slate-300 print:text-slate-600">{s.note}</span>}</dd></div>))}</dl>
    </section>
  );
}
/** The month under way is drawn as an outline: it is not over, so it must not read as a drop. */
function HeroMonths({ months, label }: { months: Month[]; label: string }) {
  const max = Math.max(1, ...months.map((m) => m.value)), last = months.at(-1)!;
  return (
    <figure className="min-w-0 self-end">
      <ol className="flex items-end gap-1 sm:gap-1.5" aria-label={`${label} theo tháng`}>{months.map((m) => (
        <li key={m.month} title={`Tháng ${Number(m.month.slice(5))}/${m.month.slice(0, 4)}: ${num(m.value)}${running(m.month) ? ", chưa hết tháng" : ""}`} className="flex min-w-0 flex-1 flex-col items-center justify-end text-center text-[11px] text-slate-300 print:text-slate-600">
          <span className="font-semibold tabular-nums text-white print:text-slate-900">{num(m.value)}</span>
          <span aria-hidden className={`mt-1 w-full max-w-10 rounded-t ${running(m.month) ? "border-2 border-b-0 border-dashed border-[#7fb2ee]" : "bg-[#5b9bea]"}`} style={{ height: `${(m.value / max) * 6.5}rem`, minHeight: m.value ? 3 : 0 }} />
          <span className="w-full border-t border-white/30 pt-1">T{Number(m.month.slice(5))}</span>
        </li>))}</ol>
      <figcaption className="mt-1 text-[11px] text-slate-300 print:text-slate-600">{label}, {months.length} tháng gần nhất.{running(last.month) ? " Cột nét đứt là tháng chưa hết." : ""}</figcaption>
    </figure>
  );
}

/** One step of the story. The number is there because the order matters: each chapter answers what the one before it raises. */
export function Chapter({ n, title, lead, children }: { n: number; title: string; lead?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 pt-3">
      <header className="flex items-baseline gap-3 border-b-2 border-[#141d2f] pb-2">
        <span aria-hidden className="text-2xl font-extrabold leading-none text-[#ba1c3d]">{n}</span>
        <div className="min-w-0"><h2 className="text-lg font-extrabold leading-6 text-slate-900">{title}</h2>{lead && <p className="text-sm text-slate-600">{lead}</p>}</div>
      </header>
      {children}
    </section>
  );
}
