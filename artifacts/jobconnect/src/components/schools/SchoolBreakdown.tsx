import { useState } from "react";
import { crossTab } from "@/lib/school-classification";
import type { SchoolFacts } from "@/lib/school-classification";

const VIEWS = [["province", "Tỉnh/thành"], ["region", "Vùng miền"], ["ownership", "Loại hình"], ["field", "Lĩnh vực"]] as const;
const number = (value: number) => value.toLocaleString("vi-VN");

/** Number of schools by level against one other dimension, counted from the schools being listed. */
export default function SchoolBreakdown({ schools }: { schools: readonly SchoolFacts[] }) {
  const [by, setBy] = useState<(typeof VIEWS)[number][0]>("province");
  const { columns, rows } = crossTab(schools, by);
  const sums = columns.map((_, index) => rows.reduce((sum, row) => sum + row.counts[index], 0));
  return (
    <section aria-label="Phân tích danh sách trường" className="mb-5 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4">
        <h2 className="mr-auto font-bold text-slate-800">Số trường theo bậc và {VIEWS.find(([id]) => id === by)?.[1].toLocaleLowerCase("vi")}</h2>
        {VIEWS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={by === id} onClick={() => setBy(id)} className={`min-h-9 rounded-full px-3 text-xs font-semibold ${by === id ? "bg-violet-600 text-white" : "border border-slate-200 text-slate-600 hover:border-violet-400"}`}>{label}</button>
        ))}
      </div>
      <div className="max-h-96 overflow-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="sticky top-0 bg-slate-50 text-slate-500">
            <tr><th scope="col" className="px-5 py-2.5 text-left font-medium">{VIEWS.find(([id]) => id === by)?.[1]}</th>{[...columns, "Tổng"].map((column) => <th key={column} scope="col" className="px-4 py-2.5 text-right font-medium">{column}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((row) => (
              <tr key={row.label}><th scope="row" className="px-5 py-2 text-left font-medium text-slate-700">{row.label}</th>{row.counts.map((count, index) => <td key={columns[index]} className="px-4 py-2 text-right tabular-nums text-slate-600">{number(count)}</td>)}<td className="px-4 py-2 text-right font-semibold tabular-nums text-slate-800">{number(row.total)}</td></tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 bg-slate-50 font-bold text-slate-800">
            <tr><th scope="row" className="px-5 py-2.5 text-left">Tổng</th>{[...sums, schools.length].map((sum, index) => <td key={index} className="px-4 py-2.5 text-right tabular-nums">{number(sum)}</td>)}</tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">“Chưa rõ” là trường chưa có nguồn nêu thông tin này. Lĩnh vực được suy ra từ tên trường.</p>
    </section>
  );
}
