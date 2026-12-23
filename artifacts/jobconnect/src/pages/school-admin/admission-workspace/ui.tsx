import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const card = "rounded-2xl border border-[#e6e8ed] bg-white p-5";
export const smallInput = "h-9 w-full rounded-lg border border-[#d9dde5] bg-white px-2.5 text-sm text-[#1d2939] outline-none placeholder:text-[#98a2b3] focus:border-[#bd1e46] focus:ring-2 focus:ring-[#bd1e46]/15";
export const primary = "bg-[#bd1e46] text-white hover:bg-[#a3193c]";

export function Section({ title, hint, children, action }: { title: string; hint?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={card}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-bold text-[#141d2f]">{title}</h2>{hint && <p className="mt-0.5 text-sm text-[#667085]">{hint}</p>}</div>{action}</div>
      {children}
    </section>
  );
}

/** Thanh lưu dính đáy: chỉ hiện nút lưu khi có thay đổi, luôn có lối sang bước sau. */
export function SaveBar({ dirty, saving, error, onSave, onNext, note }: { dirty: boolean; saving: boolean; error?: string | null; onSave: () => void; onNext?: () => void; note?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-1 mt-4 flex flex-wrap items-center gap-3 rounded-t-2xl border border-[#e6e8ed] bg-white/95 px-4 py-3 shadow-[0_-8px_24px_-16px_rgba(20,29,47,.35)] backdrop-blur">
      <p className={`min-w-0 flex-1 text-sm ${error ? "text-red-700" : "text-[#667085]"}`} role={error ? "alert" : "status"}>{error ?? (dirty ? "Có thay đổi chưa lưu." : note ?? "Đã lưu mọi thay đổi.")}</p>
      {dirty ? <>
        <Button type="button" variant="outline" disabled={saving} onClick={onSave}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Lưu</Button>
      </> : null}
      {onNext && <Button type="button" className={primary} disabled={saving} onClick={onNext}>{dirty ? "Lưu và sang bước sau" : "Bước sau"}</Button>}
    </div>
  );
}

export const digits = (v: string) => (v.replace(/\D/g, "") ? Number(v.replace(/\D/g, "").slice(0, 12)) : null);
/** "25,5" hoặc "25.5" đều đọc được; sai định dạng trả NaN để ô báo đỏ. */
export const decimal = (v: string) => { const t = v.trim().replace(",", "."); return t === "" ? null : /^\d+(\.\d{1,3})?$/.test(t) ? Number(t) : NaN; };
