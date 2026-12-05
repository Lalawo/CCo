import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { getListCompaniesQueryKey, useListCompanies } from "@workspace/api-client-react";
import type { Company } from "@workspace/api-client-react";
import { Building2, MapPin, Search, Users, Briefcase, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PublicLayout from "@/components/layout/PublicLayout";

type CompanyMeta = { total: number; industries: Array<{ name: string; total: number }> };

const PAGE_SIZE = 30;
const SIZE_COLOR: Record<string, string> = {
  "500-1000": "bg-[#edf2eb] text-[#486d60]",
  "1000-5000": "bg-[#edf2eb] text-[#486d60]",
  "5000-10000": "bg-[#edf2eb] text-[#486d60]",
  "10000+": "bg-[#edf2eb] text-[#486d60]",
};

function buildQuery(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  return params.toString();
}

function getInitialSearch() {
  const params = new URLSearchParams(window.location.search);
  return params.get("q")?.trim() || params.get("search")?.trim() || "";
}

export default function Companies() {
  const initialSearch = getInitialSearch();
  const [input, setInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [industry, setIndustry] = useState("");
  const [page, setPage] = useState(1);

  const filters = { search: search || undefined, industry: industry || undefined };
  const { data: meta, isLoading: isLoadingMeta, isError: isErrorMeta, error: metaError } = useQuery<CompanyMeta>({
    queryKey: ["public-companies-meta", filters],
    queryFn: async () => {
      const response = await fetch(`/api/companies/meta?${buildQuery(filters)}`);
        if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}: Không thể tải thống kê doanh nghiệp.`);
      return response.json();
    },
  });
  const listParams = { ...filters, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
  const { data: companies = [], isLoading, isError, error } = useListCompanies(listParams, {
    query: {
      queryKey: getListCompaniesQueryKey(listParams),
      placeholderData: keepPreviousData,
    },
  });

  const totalPages = Math.max(1, Math.ceil((meta?.total ?? 0) / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const applySearch = () => { setSearch(input.trim()); setPage(1); };
  const applyIndustry = (value: string) => { setIndustry(value); setPage(1); };

  return <PublicLayout>
    <section className="bg-[#e9ede3] py-12 text-[#243d36]">
      <div className="container mx-auto px-4 text-center">
        <Badge className="mb-4 border-[#c9d5c7] bg-[#f5f6ef] text-[#486d60]">Danh mục công khai</Badge>
        <h1 className="mb-2 font-display text-4xl font-bold tracking-tight">Doanh nghiệp</h1>
        <p className="mx-auto mb-8 max-w-2xl text-[#617168]">
          {isLoadingMeta ? "Đang tải danh mục doanh nghiệp..." : isErrorMeta ? `Chưa tải được số liệu danh mục. ${metaError instanceof Error ? metaError.message : "Vui lòng thử lại sau."}` : `Có ${(meta?.total ?? 0).toLocaleString("vi-VN")} hồ sơ trong danh mục theo dữ liệu hiện có.`}
        </p>
        <form onSubmit={event => { event.preventDefault(); applySearch(); }} className="mx-auto flex max-w-2xl items-center rounded-2xl border border-[#d9d6ca] bg-[#fbfaf6] p-2 shadow-[0_18px_45px_-30px_rgba(22,57,52,.42)]">
          <Search className="w-4 h-4 text-slate-400 ml-4 shrink-0" />
          <input value={input} onChange={event => setInput(event.target.value)} placeholder="Tìm tên doanh nghiệp..." className="w-full bg-transparent px-4 py-2.5 text-sm text-[#263e37] outline-none placeholder:text-[#92958c]" />
          <Button type="submit" className="shrink-0 rounded-xl bg-[#176b60] text-white hover:bg-[#12584f]">Tìm kiếm</Button>
        </form>
        <p className="mx-auto mt-4 max-w-2xl text-xs leading-5 text-[#758178]">Hồ sơ trong danh mục có thể chưa được CareerConnect xác minh.</p>
      </div>
    </section>

    <main className="container mx-auto px-4 py-10">
      <div className="flex gap-2 overflow-x-auto pb-3 mb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button onClick={() => applyIndustry("")} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${!industry ? "border-[#176b60] bg-[#176b60] text-white" : "border-[#deddd3] bg-[#fbfaf6] text-[#617168] hover:border-[#8fb5a7]"}`}>Tất cả</button>
        {meta?.industries.map(item => <button key={item.name} onClick={() => applyIndustry(item.name)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${industry === item.name ? "border-[#176b60] bg-[#176b60] text-white" : "border-[#deddd3] bg-[#fbfaf6] text-[#617168] hover:border-[#8fb5a7]"}`}>{item.name} <span className="opacity-70">({item.total.toLocaleString("vi-VN")})</span></button>)}
      </div>

        <div className="mb-5 flex items-end justify-between">
          <div><h2 className="text-xl font-bold text-[#293f38]">{isLoadingMeta ? "Đang tải danh mục..." : isErrorMeta ? "Không thể tải số liệu" : `${(meta?.total ?? 0).toLocaleString("vi-VN")} hồ sơ doanh nghiệp`}</h2><p className="mt-1 text-sm text-[#788078]">Trang {page} trên {totalPages} · số liệu theo API</p></div>
        {(search || industry) && <Button variant="ghost" onClick={() => { setInput(""); setSearch(""); setIndustry(""); setPage(1); }}>Xóa bộ lọc</Button>}
      </div>

      {isLoading ? <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{Array.from({ length: 9 }).map((_, index) => <div key={index} className="h-72 bg-slate-100 animate-pulse rounded-2xl" />)}</div>
        : isError ? <div role="alert" className="py-24 text-center text-red-700"><p>Không thể tải danh sách doanh nghiệp.</p><p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p></div>
        : companies.length === 0 ? <div className="text-center py-24 bg-white rounded-2xl border"><Building2 className="w-12 h-12 text-slate-300 mx-auto mb-4" /><h3 className="font-semibold text-slate-700 mb-2">Không tìm thấy doanh nghiệp phù hợp</h3><p className="text-slate-400 text-sm">Thử thay đổi từ khóa hoặc ngành nghề.</p></div>
        : <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {companies.map(company => <Link key={company.id} href={`/doanh-nghiep/${company.id}`} className="group block">
            <article className="border rounded-2xl overflow-hidden hover:shadow-xl transition-all bg-white flex flex-col h-full">
              <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#638775] to-[#294e43]">
                {company.coverImage && <img src={company.coverImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />}
                <div className="absolute -bottom-0 translate-y-1/2 left-5 w-14 h-14 rounded-xl bg-white border-2 border-white shadow-md flex items-center justify-center overflow-hidden">
                  {company.logo ? <img src={company.logo} alt={`Logo ${company.name}`} className="w-full h-full object-contain" /> : <Building2 className="w-7 h-7 text-slate-400" />}
                </div>
                {company.status === "active" && <Badge className="absolute right-3 top-3 border-0 bg-[#edf2eb] text-[#486d60]">Hồ sơ: đang hoạt động</Badge>}
              </div>
              <div className="p-5 pt-10 flex-1 flex flex-col">
                <h3 className="mb-1 line-clamp-1 font-bold text-[#293f38] group-hover:text-[#176b60]">{company.name}</h3>
                <p className="text-sm text-slate-500 mb-3 line-clamp-1">{company.industry || "Chưa cập nhật ngành nghề"}</p>
                {company.description && <p className="text-sm text-slate-600 line-clamp-2 mb-4">{company.description}</p>}
                <div className="mt-auto space-y-2 mb-4">
                  <p className="flex items-center text-sm text-slate-600 gap-2"><MapPin className="w-4 h-4 text-slate-400" />{company.province || "Chưa cập nhật địa điểm"}</p>
                  <p className="flex items-center text-sm text-slate-600 gap-2"><Users className="w-4 h-4 text-slate-400" /><span className={`text-xs px-2 py-0.5 rounded-full ${SIZE_COLOR[company.size ?? ""] ?? "bg-slate-100"}`}>{company.size || "Chưa cập nhật quy mô"}</span></p>
                  {company.openJobCount != null && <p className="flex items-center gap-2 text-sm"><Briefcase className="h-4 w-4 text-slate-400" /><strong className="text-[#397468]">{company.openJobCount}</strong><span className="text-slate-500">việc làm theo hồ sơ</span></p>}
                </div>
                <Button variant="outline" className="w-full border-[#d8ddd3] text-[#3b7568] group-hover:border-[#176b60] group-hover:bg-[#edf2eb]">Xem hồ sơ <ChevronRight className="w-4 h-4 ml-1" /></Button>
              </div>
            </article>
          </Link>)}
        </div>}

      {totalPages > 1 && <nav className="flex justify-center items-center gap-3 mt-10">
        <Button variant="outline" disabled={page === 1} onClick={() => { setPage(value => value - 1); window.scrollTo({ top: 430, behavior: "smooth" }); }}><ChevronLeft className="w-4 h-4 mr-1" />Trang trước</Button>
        <span className="text-sm text-slate-600 min-w-28 text-center">{page.toLocaleString("vi-VN")} / {totalPages.toLocaleString("vi-VN")}</span>
        <Button variant="outline" disabled={page === totalPages} onClick={() => { setPage(value => value + 1); window.scrollTo({ top: 430, behavior: "smooth" }); }}>Trang sau<ChevronRight className="w-4 h-4 ml-1" /></Button>
      </nav>}
    </main>
  </PublicLayout>;
}