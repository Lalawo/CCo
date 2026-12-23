import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useListSchools, getListSchoolsQueryKey } from "@workspace/api-client-react";
import { ArrowUpRight, Check, GraduationCap, MapPin, Plus, RotateCcw, Search, X } from "lucide-react";
import ExploreFrame, { MissingValue } from "./ExploreFrame";

type School = { id: number; code?: string | null; name: string; province?: string | null; type?: string | null; studentCount?: number | null; description?: string | null; website?: string | null; address?: string | null };

const display = (value: unknown) => value === null || value === undefined || value === "" ? <MissingValue /> : String(value);

export default function CompareSchools() {
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("Tất cả khu vực");
  const [selected, setSelected] = useState<School[]>([]);
  const params = {};
  const { data = [], isLoading, isError, error, refetch } = useListSchools(params, { query: { queryKey: getListSchoolsQueryKey(params) } });
  const schools = data as School[];
  const provinces = useMemo(() => [...new Set(schools.map((s) => s.province).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, "vi")), [schools]);
  const results = schools.filter((s) =>
    (!search || `${s.name} ${s.code ?? ""} ${s.province ?? ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))) &&
    (province === "Tất cả khu vực" || s.province === province) &&
    !selected.some((item) => item.id === s.id),
  );
  const add = (school: School) => setSelected((current) => current.length < 3 ? [...current, school] : current);

  return (
    <ExploreFrame tool="schools" eyebrow="So sánh có căn cứ" title="Chọn trường, nhìn rõ khác biệt"
      description="Đặt tối đa ba trường cạnh nhau dựa trên thông tin danh mục đang có. Trường chưa công khai trường dữ liệu nào sẽ được ghi rõ, không tự suy đoán.">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section className="rounded-2xl border border-[#e2e6ec] bg-white p-4 shadow-[0_8px_25px_-22px_rgba(23,34,53,.35)] sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div><h2 className="font-display text-lg font-bold text-[#172235]">Tìm trường</h2><p className="mt-1 text-xs text-[#737d8c]">Đã chọn {selected.length} / 3</p></div>
            {selected.length > 0 && <button type="button" onClick={() => setSelected([])} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#667184] hover:bg-[#f5f6f8]" data-testid="button-reset-school-compare"><RotateCcw className="h-3.5 w-3.5" /> Xóa tất cả</button>}
          </div>
          <label className="relative block">
            <Search className="absolute left-3 top-3 h-4 w-4 text-[#8a93a1]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tên, mã trường hoặc tỉnh/thành" className="h-10 w-full rounded-lg border border-[#dfe3e9] bg-[#fbfcfd] pl-9 pr-3 text-sm outline-none transition focus:border-[#ba1c36] focus:ring-2 focus:ring-[#ba1c36]/10" data-testid="input-search-compare-schools" />
          </label>
          <label className="mt-3 block">
            <span className="sr-only">Lọc theo tỉnh thành</span>
            <select value={province} onChange={(e) => setProvince(e.target.value)} className="h-10 w-full rounded-lg border border-[#dfe3e9] bg-white px-3 text-sm text-[#39445a] outline-none focus:border-[#ba1c36]" data-testid="select-school-province">
              <option>Tất cả khu vực</option>{provinces.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          {isLoading ? <div className="mt-4 space-y-2" aria-label="Đang tải trường">{[1, 2, 3, 4].map((n) => <div key={n} className="h-[62px] animate-pulse rounded-xl bg-[#f0f2f5]" />)}</div>
            : isError ? <div role="alert" className="mt-4 rounded-xl border border-[#f0c7ce] bg-[#fff6f7] p-4 text-sm text-[#9f2137]"><p className="font-semibold">Không tải được danh mục trường.</p><p className="mt-1 text-xs">{error instanceof Error ? error.message : "Vui lòng thử lại."}</p><button onClick={() => refetch()} className="mt-3 rounded-md bg-[#ba1c36] px-3 py-1.5 text-xs font-bold text-white" data-testid="button-retry-school-list">Thử lại</button></div>
            : <div className="mt-3 max-h-[390px] space-y-1 overflow-y-auto pr-1">
              {results.slice(0, 60).map((school) => <button key={school.id} type="button" disabled={selected.length >= 3} onClick={() => add(school)} className="group flex w-full items-center gap-3 rounded-xl border border-transparent p-3 text-left transition hover:border-[#e5e8ed] hover:bg-[#fafbfc] disabled:cursor-not-allowed disabled:opacity-50" data-testid={`button-add-school-${school.id}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f9edf0] text-[#ba1c36]"><GraduationCap className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="line-clamp-2 text-sm font-semibold sm:block sm:truncate text-[#273348]">{school.name}</span><span className="mt-1 flex items-center gap-1 text-xs text-[#788292]"><MapPin className="h-3 w-3" />{school.province || "Chưa có dữ liệu"}{school.code ? ` · ${school.code}` : ""}</span></span>
                {selected.length >= 3 ? <Check className="h-4 w-4 text-[#8791a0]" /> : <Plus className="h-4 w-4 text-[#ba1c36] transition group-hover:scale-110" />}
              </button>)}
              {!results.length && <div className="rounded-xl border border-dashed border-[#dce1e8] px-4 py-10 text-center"><Search className="mx-auto h-5 w-5 text-[#a0a8b3]" /><p className="mt-2 text-sm font-semibold text-[#4c586a]">{schools.length ? "Không có trường phù hợp" : "Danh mục trường đang trống"}</p><p className="mt-1 text-xs text-[#828b99]">Thử từ khóa hoặc khu vực khác.</p></div>}
            </div>}
        </section>
        <section className="min-w-0 rounded-2xl border border-[#e2e6ec] bg-white p-4 shadow-[0_8px_25px_-22px_rgba(23,34,53,.35)] sm:p-5">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="font-display text-lg font-bold text-[#172235]">Bảng đối chiếu</h2><p className="mt-1 text-xs text-[#737d8c]">Chỉ gồm dữ liệu có trong hồ sơ công khai.</p></div><span className="rounded-full bg-[#f3f4f7] px-2.5 py-1 text-xs font-bold text-[#566174]">{selected.length} trường</span></div>
          {!selected.length ? <div className="flex min-h-[180px] sm:min-h-[330px] flex-col items-center justify-center rounded-xl border border-dashed border-[#dce1e8] bg-[#fbfcfd] px-6 text-center"><GraduationCap className="h-9 w-9 text-[#aab2bd]" /><p className="mt-3 font-semibold text-[#354156]">Bắt đầu với hai hoặc ba trường</p><p className="mt-1 max-w-xs text-sm leading-5 text-[#7b8594]">Chọn trường trong danh sách để xem các điểm khác biệt theo cùng một cấu trúc.</p></div>
            : <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                <thead><tr><th className="w-[115px] border-b border-[#e8ebf0] px-2 py-3 text-[11px] uppercase tracking-wider text-[#818b99]">Thông tin</th>{selected.map((s) => <th key={s.id} className="border-b border-[#e8ebf0] px-3 py-3 align-top"><div className="flex items-start justify-between gap-2"><div><p className="max-w-[170px] text-sm font-bold leading-5 text-[#273348]">{s.name}</p><p className="mt-1 text-xs font-normal text-[#778191]">{s.code || "Chưa có mã"}</p></div><button aria-label={`Bỏ ${s.name}`} onClick={() => setSelected((current) => current.filter((item) => item.id !== s.id))} className="rounded-md p-1 text-[#8992a0] hover:bg-[#f9edf0] hover:text-[#ba1c36]" data-testid={`button-remove-school-${s.id}`}><X className="h-4 w-4" /></button></div></th>)}</tr></thead>
                <tbody>{([
                  ["Tỉnh / thành", (s: School) => s.province],
                  ["Loại trường", (s: School) => s.type],
                  ["Quy mô SV", (s: School) => s.studentCount == null ? null : s.studentCount.toLocaleString("vi-VN")],
                  ["Địa chỉ", (s: School) => s.address],
                  ["Giới thiệu", (s: School) => s.description],
                ] as [string, (s: School) => unknown][]).map(([label, get]) => <tr key={label} className="border-b border-[#edf0f3] last:border-0"><th className="px-2 py-3 align-top text-xs font-semibold text-[#737d8c]">{label}</th>{selected.map((s) => <td key={s.id} className="max-w-[220px] px-3 py-3 align-top text-sm leading-5 text-[#39445a]">{display(get(s))}</td>)}</tr>)}
                  <tr><th className="px-2 py-3 text-xs font-semibold text-[#737d8c]">Hồ sơ</th>{selected.map((s) => <td key={s.id} className="px-3 py-3">{<Link href={`/truong-hoc/${s.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#ba1c36] hover:underline" data-testid={`link-school-detail-${s.id}`}>Chi tiết <ArrowUpRight className="h-3 w-3" /></Link>}</td>)}</tr>
                </tbody>
              </table>
              <p className="mt-4 rounded-lg bg-[#f6f7f9] px-3 py-2.5 text-xs leading-5 text-[#737d8c]">Thông tin hồ sơ có thể chưa được xác minh hoặc cập nhật. “Chưa có dữ liệu” không đồng nghĩa trường không có thông tin này.</p>
            </div>}
        </section>
      </div>
    </ExploreFrame>
  );
}