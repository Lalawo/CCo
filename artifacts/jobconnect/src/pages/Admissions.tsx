import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero from "@/components/public/PageHero";
import BrandAvatar from "@/components/public/BrandAvatar";
import { shortMethod, tuitionText, viDate } from "@/components/admissions/AdmissionCycleView";
import { usePublicAdmissionSchools } from "@/recruitment/admissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, GraduationCap, MapPin, Search } from "lucide-react";
import { HUTECH_SCHOOL_ID, hutechAdmission, hutechPrograms } from "@/data/hutech-admissions";

type AdmissionMethod = { method: string; quota: number; enrolled: number; status: string };
type PublicAdmission = {
  id: number; schoolId: number; schoolName: string; schoolCode: string | null;
  schoolLogo: string | null; province: string; seasonName: string; status: string;
  quota: number; applied: number; enrolled: number; startDate: string; endDate: string;
  methods: AdmissionMethod[];
};

const PAGE_SIZE = 24;

function getInitialSearch() {
  const params = new URLSearchParams(window.location.search);
  return params.get("q")?.trim() || params.get("search")?.trim() || "";
}

export default function Admissions() {
  const [search, setSearch] = useState(getInitialSearch);
  const [method, setMethod] = useState("Tất cả");
  const [page, setPage] = useState(1);
  const { data = [], isLoading, isError, error } = useQuery<PublicAdmission[]>({
    queryKey: ["public-admissions"],
    queryFn: async () => {
      const response = await fetch("/api/admissions");
      if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}: Không thể tải thông tin tuyển sinh.`);
      return response.json();
    },
  });

  const methods = useMemo(() => ["Tất cả", ...Array.from(new Set(data.flatMap(item => item.schoolId === HUTECH_SCHOOL_ID
    ? hutechAdmission.methods.map(row => row.name)
    : item.methods.map(row => row.method))))], [data]);
  const filtered = useMemo(() => data.filter(item => {
    const keyword = search.trim().toLowerCase();
    const matchesSearch = !keyword ||
      (item.schoolId === HUTECH_SCHOOL_ID ? `${hutechAdmission.schoolName} HUTECH` : item.schoolName).toLowerCase().includes(keyword) ||
      item.province.toLowerCase().includes(keyword) ||
      (item.schoolId === HUTECH_SCHOOL_ID
        ? hutechAdmission.methods.some(row => row.name.toLowerCase().includes(keyword))
        : item.methods.some(row => row.method.toLowerCase().includes(keyword)));
    const matchesMethod = method === "Tất cả" || (item.schoolId === HUTECH_SCHOOL_ID
      ? hutechAdmission.methods.some(row => row.name === method)
      : item.methods.some(row => row.method === method));
    return matchesSearch && matchesMethod;
  }).sort((a, b) => Number(b.schoolId === HUTECH_SCHOOL_ID) - Number(a.schoolId === HUTECH_SCHOOL_ID)), [data, search, method]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const applyFilter = (nextMethod: string) => { setMethod(nextMethod); setPage(1); };

  return (
    <PublicLayout>
      <PageHero title="Tuyển sinh" eyebrow="Thông tin tuyển sinh" crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Tuyển sinh" }]}
        description="Tìm trường theo ngành, tỉnh hoặc phương thức xét tuyển, rồi so chỉ tiêu, học phí và hạn nộp hồ sơ.">
        <div className="relative max-w-2xl">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98a2b3]" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} aria-label="Tìm trường tuyển sinh" placeholder="Tên trường, ngành, tỉnh hoặc phương thức"
            className="h-12 w-full rounded-xl bg-white pl-11 pr-4 text-sm text-[#141d2f] outline-none focus:ring-2 focus:ring-[#ff8aa2]" />
        </div>
      </PageHero>

      <main className="container mx-auto px-4 py-9">
        <PublishedSchools search={search} />
        {(data.length > 0 || isLoading || isError) && <><h2 className="mb-2 mt-10 font-display text-xl font-bold text-[#141d2f]">Danh mục tham khảo</h2>
        <div className="mb-5 rounded-2xl border border-[#e6e8ed] bg-[#f8f9fb] px-4 py-3 text-xs leading-5 text-[#667085]">
          Nguồn dữ liệu không đồng nhất: thông tin HUTECH được đưa vào từ tệp đã cung cấp và chưa được xác minh độc lập; các bản ghi khác được đánh dấu mô phỏng. Không xem các số liệu này là thông tin tuyển sinh chính thức.
        </div>
        <div className="flex gap-2 overflow-x-auto pb-3 mb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {methods.map(item => <button key={item} onClick={() => applyFilter(item)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${method === item ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#d9dde5] bg-white text-[#475467] hover:border-[#bd1e46]"}`}>{item}</button>)}
        </div>
        <div className="flex items-center justify-between mb-5">
           <div><h2 className="text-xl font-bold text-[#141d2f]">{filtered.length} bản ghi trong danh mục</h2><p className="mt-1 text-xs text-[#667085]">Thông tin chưa được CareerConnect xác minh.</p></div>
        </div>

        {isLoading ? <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">{Array.from({ length: 9 }).map((_, i) => <div key={i} className="h-72 bg-slate-100 animate-pulse rounded-2xl" />)}</div>
           : isError ? <div role="alert" className="py-20 text-center text-red-700"><p>Không thể tải thông tin tuyển sinh.</p><p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p></div>
          : <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
             {visible.map(item => {
               const isHutech = item.schoolId === HUTECH_SCHOOL_ID;
               return <Link key={item.schoolId} href={`/tuyen-sinh/${item.schoolId}`} className="group">
               <article className="h-full rounded-2xl border border-[#e6e8ed] bg-white p-5 transition-all hover:border-[#e3a3b4] hover:shadow-lg">
                <div className="flex items-start gap-3 mb-4">
                   <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#fdf0f3]"><GraduationCap className="h-6 w-6 text-[#bd1e46]" /></div>
                    <div className="min-w-0 flex-1"><Badge className="mb-1.5 border-[#d9dde5] bg-[#f8f9fb] text-[#667085]">{isHutech ? "Tệp cung cấp · chưa xác minh" : "Dữ liệu mô phỏng"}</Badge><h3 className="line-clamp-2 font-bold leading-snug text-[#141d2f] group-hover:text-[#bd1e46]">{isHutech ? hutechAdmission.schoolName : item.schoolName}</h3><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" />{item.province}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="rounded-xl border border-[#e6e8ed] bg-[#f8f9fb] p-3"><p className="text-lg font-bold text-[#bd1e46]">{(isHutech ? hutechAdmission.quota : item.quota).toLocaleString("vi-VN")}</p><p className="text-xs text-[#667085]">{isHutech ? "Chỉ tiêu theo tệp" : "Chỉ tiêu · mô phỏng"}</p></div>
                    <div className="rounded-xl border border-[#e6e8ed] bg-[#f8f9fb] p-3"><p className="text-lg font-bold text-[#141d2f]">{isHutech ? hutechAdmission.methods.length : item.methods.length}</p><p className="text-xs text-[#667085]">Phương thức được liệt kê</p></div>
                </div>
                 <div className="space-y-2 mb-4">{isHutech
                   ? <><p className="text-sm text-slate-600">{hutechPrograms.length} chương trình có dữ liệu trong file</p><p className="text-xs text-slate-500">Hạn nộp hồ sơ: chưa có trong file</p></>
                   : item.methods.slice(0, 3).map(row => <div key={row.method} className="flex justify-between text-sm"><span className="text-slate-600">{row.method}</span><span className="font-semibold">{row.quota.toLocaleString("vi-VN")}</span></div>)}</div>
                  <div className="flex items-center justify-between border-t border-[#e6e8ed] pt-3 text-xs"><span className="text-[#667085]">{isHutech ? "Nguồn: tệp được cung cấp" : "Bản ghi mô phỏng"}</span><span className="flex items-center font-semibold text-[#bd1e46]">Xem chi tiết <ChevronRight className="h-4 w-4" /></span></div>
              </article>
             </Link>;
             })}
              {visible.length === 0 && <div className="col-span-full py-20 text-center bg-white rounded-2xl border text-slate-600">Không tìm thấy thông tin tuyển sinh phù hợp.</div>}
          </div>}

        {totalPages > 1 && <div className="flex justify-center items-center gap-3 mt-8"><Button variant="outline" disabled={page === 1} onClick={() => setPage(value => value - 1)}><ChevronLeft className="w-4 h-4 mr-1" />Trước</Button><span className="text-sm text-slate-600">Trang {page}/{totalPages}</span><Button variant="outline" disabled={page === totalPages} onClick={() => setPage(value => value + 1)}>Sau<ChevronRight className="w-4 h-4 ml-1" /></Button></div>}
        </>}
      </main>
    </PublicLayout>
  );
}

/** Trường đã công bố đợt tuyển sinh trên hệ thống: số liệu lấy từ bảng chỉ tiêu của trường. */
function PublishedSchools({ search }: { search: string }) {
  const { data = [], isLoading } = usePublicAdmissionSchools();
  const [province, setProvince] = useState("");
  const [method, setMethod] = useState("");
  const word = search.trim().toLocaleLowerCase("vi");
  const shown = data.filter(s => (!province || s.province === province) && (!method || s.methods.some(m => m.code === method))
    && (!word || [s.schoolName, s.province, s.cycleName, ...(s.programNames ?? []), ...s.methods.map(m => m.name)].join(" ").toLocaleLowerCase("vi").includes(word)));
  if (isLoading) return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map(i => <div key={i} className="h-60 animate-pulse rounded-2xl bg-slate-100" />)}</div>;
  if (!data.length) return null;
  const provinces = [...new Set(data.map(s => s.province).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
  const methods = [...new Map(data.flatMap(s => s.methods).map(m => [m.code, m])).values()].sort((a, b) => a.code.localeCompare(b.code));
  const select = "h-10 rounded-xl border border-[#d9dde5] bg-white px-3 text-sm text-[#1d2939] outline-none focus:border-[#bd1e46]";
  return (
    <section aria-label="Trường đang tuyển sinh" data-testid="published-schools">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-display text-xl font-bold text-[#141d2f]">Trường đang tuyển sinh</h2><p className="text-sm text-[#667085]" role="status">{shown.length} trường đã công bố chỉ tiêu và phương thức</p></div>
        <div className="flex flex-wrap gap-2">
          {provinces.length > 1 && <select aria-label="Lọc theo tỉnh" className={select} value={province} onChange={e => setProvince(e.target.value)}><option value="">Mọi tỉnh</option>{provinces.map(p => <option key={p}>{p}</option>)}</select>}
          {methods.length > 1 && <select aria-label="Lọc theo phương thức" className={`${select} max-w-[240px]`} value={method} onChange={e => setMethod(e.target.value)}><option value="">Mọi phương thức</option>{methods.map(m => <option key={m.code} value={m.code}>{shortMethod(m.name)}</option>)}</select>}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shown.map(s => {
          const matched = word ? (s.programNames ?? []).filter(n => n.toLocaleLowerCase("vi").includes(word)) : [];
          return (
            <Link key={s.schoolId} href={`/tuyen-sinh/${s.schoolId}`} className="group flex flex-col rounded-2xl border border-[#e6e8ed] bg-white p-5 transition hover:border-[#e3a3b4] hover:shadow-lg">
              <div className="flex items-start gap-3"><BrandAvatar name={s.schoolName} src={s.schoolLogo} kind="school" className="h-12 w-12" />
                <div className="min-w-0"><h3 className="line-clamp-2 font-bold leading-snug text-[#141d2f] group-hover:text-[#bd1e46]">{s.schoolName}</h3><p className="mt-0.5 flex items-center gap-1 text-xs text-[#667085]"><MapPin className="h-3 w-3" />{s.province}</p></div></div>
              <p className="mt-3 text-sm text-[#475467]">{s.cycleName}</p>
              <dl className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#f8f9fb] p-3 text-center">
                {[[s.quota, "chỉ tiêu"], [s.programs, "ngành"], [s.methods.length, "phương thức"]].map(([n, label]) => <div key={label} className="flex flex-col-reverse"><dt className="text-xs text-[#667085]">{label}</dt><dd className="text-lg font-extrabold text-[#141d2f]">{n.toLocaleString("vi-VN")}</dd></div>)}
              </dl>
              {matched.length > 0 ? <p className="mt-3 text-sm text-[#1d2939]">Có ngành: <strong>{matched.slice(0, 3).join(", ")}</strong></p> : s.highlights?.[0] ? <p className="mt-3 line-clamp-2 text-sm text-[#475467]">{s.highlights[0]}</p> : null}
              <div className="mt-auto flex flex-wrap justify-between gap-x-3 pt-4 text-sm">
                {s.tuitionMin != null && <span className="font-semibold text-[#1d2939]">Học phí từ {tuitionText(s.tuitionMin, s.tuitionPeriod)}</span>}
                {s.endDate && <span className="text-[#667085]">Hạn {viDate(s.endDate)}</span>}
              </div>
            </Link>
          );
        })}
        {!shown.length && <p className="col-span-full rounded-2xl border border-dashed border-[#d9dde5] py-10 text-center text-sm text-[#667085]">Chưa có trường khớp điều kiện tìm.</p>}
      </div>
    </section>
  );
}
