import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import catalog from "@/data/education-major-catalog.json";

const degreeLevels = ["Đại học", "Thạc sĩ", "Tiến sĩ"] as const;
type DegreeLevel = typeof degreeLevels[number];
type CatalogMajor = (typeof catalog.records)[number];
type Props = {
  degreeLevel: string;
  onSelect: (record: CatalogMajor) => void;
};

const leafMajors = catalog.records.filter(record => record.codeDepth === 7);
const countByLevel = Object.fromEntries(degreeLevels.map(level => [
  level,
  leafMajors.filter(record => record.degreeLevel === level).length,
])) as Record<DegreeLevel, number>;

export default function OfficialMajorPicker({ degreeLevel, onSelect }: Props) {
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(8);
  const visibleDegree = degreeLevels.includes(degreeLevel as DegreeLevel) ? degreeLevel : "";
  const matches = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase("vi");
    return leafMajors.filter(record =>
      record.degreeLevel === visibleDegree
      && (!normalized || `${record.code} ${record.name} ${record.parentName}`.toLocaleLowerCase("vi").includes(normalized)),
    );
  }, [search, visibleDegree]);

  return <section className="space-y-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3 sm:col-span-2" aria-label="Tra cứu mã ngành chuẩn">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-sm font-bold text-violet-950">Tra cứu danh mục ngành chuẩn</p><p className="mt-0.5 text-xs leading-5 text-violet-900/75">Chọn mã ngành để tự điền thông tin. Tệp có {leafMajors.length.toLocaleString("vi-VN")} ngành chi tiết ở ba bậc đào tạo.</p></div>
      <label className="block sm:min-w-64"><span className="sr-only">Tìm mã hoặc tên ngành</span><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><Input value={search} onChange={event => { setSearch(event.target.value); setLimit(8); }} placeholder="Tìm mã hoặc tên ngành..." className="bg-white pl-9" data-testid="input-official-major-search" /></div></label>
    </div>
    <p className="text-xs text-violet-900/75">Bậc {visibleDegree || degreeLevel}: {visibleDegree ? countByLevel[visibleDegree as DegreeLevel].toLocaleString("vi-VN") : 0} ngành trong tệp. Mã ngành chi tiết có 7 chữ số.</p>
    {!visibleDegree ? <p className="rounded-lg bg-white/80 px-3 py-2 text-xs text-amber-800">Tệp hiện không có mã cho bậc {degreeLevel}; bạn vẫn có thể tự nhập chương trình.</p>
      : matches.length === 0 ? <p className="rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-600">Không tìm thấy ngành phù hợp. Bạn vẫn có thể tự nhập chương trình.</p>
      : <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {matches.slice(0, limit).map(record => <div key={`${record.degreeLevel}-${record.code}`} className="flex flex-col gap-2 rounded-lg border border-white bg-white px-3 py-2 sm:flex-row sm:items-center sm:justify-between" data-testid={`official-major-${record.code}`}>
          <div className="min-w-0"><p className="text-sm font-semibold text-slate-800">{record.name}</p><p className="mt-0.5 text-xs text-slate-500"><span className="font-mono text-violet-700">{record.code}</span>{record.parentName ? ` · ${record.parentName} (${record.parentCode})` : ""}</p>{record.effective && <p className="mt-0.5 text-xs text-slate-500">{record.effective}{record.note ? ` · ${record.note}` : ""}</p>}</div>
          <button type="button" onClick={() => onSelect(record)} className="inline-flex shrink-0 items-center justify-center rounded-md border border-violet-200 px-3 py-1.5 text-xs font-bold text-violet-800 hover:bg-violet-50" data-testid={`button-select-major-${record.code}`}>Chọn mã</button>
        </div>)}
        {matches.length > limit && <button type="button" onClick={() => setLimit(value => value + 8)} className="flex w-full items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold text-violet-800 hover:bg-white/70" data-testid="button-more-official-majors">Xem thêm {Math.min(8, matches.length - limit)} mã <ChevronDown className="h-3.5 w-3.5" /></button>}
      </div>}
    <p className="text-[11px] leading-5 text-slate-500">Nguồn: tệp danh mục ngành do người dùng cung cấp. Mã giúp chuẩn hóa dữ liệu, không xác nhận trường đã mở tuyển; hãy đối chiếu đề án và nguồn ban hành trước khi công bố.</p>
  </section>;
}
