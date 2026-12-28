/** Finds a company or school by name while typing. What choosing one does is up to the screen. */
import { useEffect, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { inputClass } from "../shared";
import { useReport } from "./data";

export type Partner = { type: "company" | "school"; id: number; name: string; province: string | null };

export function UnitSearch({ label, placeholder, className, only, entry }: { label: string; placeholder: string; className: string; only?: Partner["type"]; entry: (p: Partner, body: ReactNode, className: string, done: () => void) => ReactNode }) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => { const wait = window.setTimeout(() => setQ(text.trim()), 300); return () => window.clearTimeout(wait); }, [text]);
  const found = useReport<{ items: Partner[] }>({ root: "/admin/analytics" }, "partners", { q }, q.length >= 2);
  const items = found.data?.items.filter((p) => !only || p.type === only);
  const open = text.trim().length >= 2 && q.length >= 2;
  return (
    <div className={`relative ${className}`} onKeyDown={(e) => e.key === "Escape" && setText("")}>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <input type="search" aria-label={label} placeholder={placeholder} className={`${inputClass} !pl-9`} value={text} onChange={(e) => setText(e.target.value)} />
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-lg">
          {found.isError ? <p className="p-3 text-red-700" role="alert">{found.error.message}</p> : !items ? <p className="p-3 text-slate-500">Đang tìm…</p> : !items.length ? <p className="p-3 text-slate-500">Không tìm thấy đơn vị nào.</p> : <ul>
            {items.map((p) => <li key={`${p.type}:${p.id}`}>{entry(p, <>
              <span className="block font-semibold text-slate-900">{p.name}</span><span className="block text-xs text-slate-500">{[p.type === "company" ? "Doanh nghiệp" : "Trường", p.province].filter(Boolean).join(" · ")}</span></>, "block rounded-lg px-3 py-2 hover:bg-slate-50 focus:bg-slate-50", () => setText(""))}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}
