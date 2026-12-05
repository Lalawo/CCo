import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
      <section className="bg-[#e9ede3] py-12 text-[#243d36]">
        <div className="container mx-auto px-4 text-center">
          <Badge className="mb-5 border-[#c9d5c7] bg-[#f5f6ef] text-[#486d60]">Danh mục thông tin tuyển sinh</Badge>
          <h1 className="mb-3 font-display text-4xl font-bold tracking-tight md:text-5xl">Tuyển sinh</h1>
          <p className="mx-auto mb-8 max-w-2xl text-[#617168]">Tìm thông tin tuyển sinh có trong danh mục theo trường, tỉnh hoặc phương thức.</p>
          <div className="mx-auto flex max-w-2xl gap-2 rounded-2xl border border-[#d9d6ca] bg-[#fbfaf6] p-2 shadow-[0_18px_45px_-30px_rgba(22,57,52,.42)]">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#728078]" />
              <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="h-11 border-0 bg-transparent pl-10 text-[#263e37]" placeholder="Tìm tên trường, tỉnh hoặc phương thức..." />
            </div>
            <Button className="h-11 bg-[#176b60] px-6 text-white hover:bg-[#12584f]" onClick={() => setPage(1)}>Tìm kiếm</Button>
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 py-9">
        <div className="mb-5 rounded-2xl border border-[#dedbd1] bg-[#f2f0e8] px-4 py-3 text-xs leading-5 text-[#68756d]">
          Nguồn dữ liệu không đồng nhất: thông tin HUTECH được đưa vào từ tệp đã cung cấp và chưa được xác minh độc lập; các bản ghi khác được đánh dấu mô phỏng. Không xem các số liệu này là thông tin tuyển sinh chính thức.
        </div>
        <div className="flex gap-2 overflow-x-auto pb-3 mb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {methods.map(item => <button key={item} onClick={() => applyFilter(item)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${method === item ? "border-[#176b60] bg-[#176b60] text-white" : "border-[#deddd3] bg-[#fbfaf6] text-[#617168] hover:border-[#8fb5a7]"}`}>{item}</button>)}
        </div>
        <div className="flex items-center justify-between mb-5">
           <div><h2 className="text-xl font-bold text-[#293f38]">{filtered.length} bản ghi trong danh mục</h2><p className="mt-1 text-xs text-[#788078]">Thông tin chưa được CareerConnect xác minh.</p></div>
        </div>

        {isLoading ? <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">{Array.from({ length: 9 }).map((_, i) => <div key={i} className="h-72 bg-slate-100 animate-pulse rounded-2xl" />)}</div>
           : isError ? <div role="alert" className="py-20 text-center text-red-700"><p>Không thể tải thông tin tuyển sinh.</p><p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p></div>
          : <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
             {visible.map(item => {
               const isHutech = item.schoolId === HUTECH_SCHOOL_ID;
               return <Link key={item.schoolId} href={`/tuyen-sinh/${item.schoolId}`} className="group">
               <article className="h-full rounded-2xl border border-[#e3e0d7] bg-[#fbfaf6] p-5 transition-all hover:border-[#a9c0b0] hover:shadow-lg">
                <div className="flex items-start gap-3 mb-4">
                   <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e8eee5]"><GraduationCap className="h-6 w-6 text-[#397468]" /></div>
                    <div className="min-w-0 flex-1"><Badge className="mb-1.5 border-[#d9d6ca] bg-[#f2f0e8] text-[#68756d]">{isHutech ? "Tệp cung cấp · chưa xác minh" : "Dữ liệu mô phỏng"}</Badge><h3 className="line-clamp-2 font-bold leading-snug text-[#293f38] group-hover:text-[#176b60]">{isHutech ? hutechAdmission.schoolName : item.schoolName}</h3><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" />{item.province}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="rounded-xl border border-[#e3e0d7] bg-[#f2f0e8] p-3"><p className="text-lg font-bold text-[#397468]">{(isHutech ? hutechAdmission.quota : item.quota).toLocaleString("vi-VN")}</p><p className="text-xs text-[#788078]">{isHutech ? "Chỉ tiêu theo tệp" : "Chỉ tiêu · mô phỏng"}</p></div>
                    <div className="rounded-xl border border-[#e3e0d7] bg-[#f2f0e8] p-3"><p className="text-lg font-bold text-[#293f38]">{isHutech ? hutechAdmission.methods.length : item.methods.length}</p><p className="text-xs text-[#788078]">Phương thức được liệt kê</p></div>
                </div>
                 <div className="space-y-2 mb-4">{isHutech
                   ? <><p className="text-sm text-slate-600">{hutechPrograms.length} chương trình có dữ liệu trong file</p><p className="text-xs text-slate-500">Hạn nộp hồ sơ: chưa có trong file</p></>
                   : item.methods.slice(0, 3).map(row => <div key={row.method} className="flex justify-between text-sm"><span className="text-slate-600">{row.method}</span><span className="font-semibold">{row.quota.toLocaleString("vi-VN")}</span></div>)}</div>
                  <div className="flex items-center justify-between border-t border-[#e3e0d7] pt-3 text-xs"><span className="text-[#788078]">{isHutech ? "Nguồn: tệp được cung cấp" : "Bản ghi mô phỏng"}</span><span className="flex items-center font-semibold text-[#397468]">Xem chi tiết <ChevronRight className="h-4 w-4" /></span></div>
              </article>
             </Link>;
             })}
              {visible.length === 0 && <div className="col-span-full py-20 text-center bg-white rounded-2xl border text-slate-600">Không tìm thấy thông tin tuyển sinh phù hợp.</div>}
          </div>}

        {totalPages > 1 && <div className="flex justify-center items-center gap-3 mt-8"><Button variant="outline" disabled={page === 1} onClick={() => setPage(value => value - 1)}><ChevronLeft className="w-4 h-4 mr-1" />Trước</Button><span className="text-sm text-slate-600">Trang {page}/{totalPages}</span><Button variant="outline" disabled={page === totalPages} onClick={() => setPage(value => value + 1)}>Sau<ChevronRight className="w-4 h-4 ml-1" /></Button></div>}
      </main>
    </PublicLayout>
  );
}