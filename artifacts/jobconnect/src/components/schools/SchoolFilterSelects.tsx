import { options } from "@/lib/school-classification";
import type { SchoolFacts, SchoolFilter } from "@/lib/school-classification";

const SELECTS = [["province", "Tỉnh/thành"], ["ownership", "Loại hình"], ["field", "Lĩnh vực"]] as const;

export default function SchoolFilterSelects({ schools, filter, onChange, withLevel = false }: { schools: readonly SchoolFacts[]; filter: SchoolFilter; onChange: (filter: SchoolFilter) => void; withLevel?: boolean }) {
  return (
    <>
      {[...(withLevel ? [["level", "Bậc đào tạo"] as const] : []), ...SELECTS].map(([key, label]) => (
        <label key={key} className="min-w-0 flex-1 basis-40">
          <span className="mb-1 block text-xs font-medium text-slate-500">{label}</span>
          <select value={filter[key]} onChange={(event) => onChange({ ...filter, [key]: event.target.value })} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700" data-testid={`select-school-${key}`}>
            <option value="">Tất cả</option>
            {options(schools, filter, key).map(({ value, count }) => <option key={value} value={value}>{value} ({count.toLocaleString("vi-VN")})</option>)}
          </select>
        </label>
      ))}
    </>
  );
}
