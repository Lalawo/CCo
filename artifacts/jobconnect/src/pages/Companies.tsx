import { useMemo, useState } from "react";
import BrandAvatar, { brandColors } from "@/components/public/BrandAvatar";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { listCompanies } from "@workspace/api-client-react";
import type { Company } from "@workspace/api-client-react";
import { BadgeCheck, Briefcase, Building2, ChevronDown, ChevronRight, MapPin, Search, Sparkles, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import PublicLayout from "@/components/layout/PublicLayout";

type Facet = { name: string; total: number };
type FeaturedCompany = { id: number; name: string; industry: string; province: string; logo: string | null; coverImage: string | null; openPostings: number };
type CompanyMeta = { total: number; industries: Facet[]; provinces?: Facet[]; featured?: FeaturedCompany[] };

const PAGE_SIZE = 24;
const selectClass = "h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-7 text-sm text-slate-700 sm:pl-10 sm:pr-9 outline-none focus:border-[#bd1e49] focus:ring-2 focus:ring-[#bd1e49]/15";

function buildQuery(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  return params.toString();
}

function readInitialFilters() {
  const params = new URLSearchParams(window.location.search);
  return {
    search: params.get("q")?.trim() || params.get("search")?.trim() || "",
    province: params.get("province")?.trim() || "",
    industry: params.get("industry")?.trim() || "",
  };
}

function syncUrl(filters: { search: string; province: string; industry: string }) {
  const query = buildQuery({ q: filters.search, province: filters.province, industry: filters.industry });
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
}

/** Logo tile; falls back to the company initials so empty profiles still read clearly. */
export function CompanyLogo({ src, name, className = "h-16 w-16" }: { src: string | null | undefined; name: string; className?: string }) {
  return <BrandAvatar name={name} src={src} className={className} />;
}

/** Cover banner; without an uploaded image we draw a neutral brand pattern instead of a stock photo. */
export function CompanyCover({ src, name = "", className = "" }: { src: string | null | undefined; name?: string; className?: string }) {
  const [from, to] = brandColors(name || "CareerConnect");
  return <div className={`relative overflow-hidden bg-[#1f2a44] ${className}`}>
    {src ? <img src={src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      : <div aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(circle at 18% 20%, ${to}aa, transparent 45%), radial-gradient(circle at 88% 80%, ${from}cc, transparent 50%), linear-gradient(135deg, #111a2e, ${from})` }}>
        <svg className="absolute -right-6 -top-10 h-44 w-44 text-white/15" viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="46" stroke="currentColor" /><circle cx="50" cy="50" r="30" stroke="currentColor" strokeDasharray="3 5" /></svg>
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1.3px)] [background-size:18px_18px] [mask-image:linear-gradient(90deg,transparent,black)]" />
      </div>}
  </div>;
}

function FeaturedCard({ company }: { company: FeaturedCompany }) {
  return <Link href={`/doanh-nghiep/${company.id}`} className="group block w-64 shrink-0 snap-start sm:w-72">
    <article className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-lg">
      <CompanyCover src={company.coverImage} name={company.name} className="h-28" />
      <div className="relative px-4 pb-4 pt-9">
        <CompanyLogo src={company.logo} name={company.name} className="absolute -top-8 left-4 h-14 w-14" />
        <h3 className="line-clamp-1 font-bold text-slate-900 group-hover:text-[#bd1e49]">{company.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{company.industry} · {company.province}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#fdecef] px-2.5 py-1 text-xs font-semibold text-[#bd1e49]"><Briefcase className="h-3.5 w-3.5" />{company.openPostings.toLocaleString("vi-VN")} việc đang tuyển</p>
      </div>
    </article>
  </Link>;
}

function CompanyCard({ company }: { company: Company }) {
  return <Link href={`/doanh-nghiep/${company.id}`} className="group block">
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-[#f3b8c6] hover:shadow-lg">
      <CompanyCover src={company.coverImage} name={company.name} className="h-20 sm:h-32" />
      <div className="relative flex flex-1 flex-col px-4 pb-4 pt-9 sm:px-5 sm:pb-5 sm:pt-11">
        <CompanyLogo src={company.logo} name={company.name} className="absolute -top-8 left-4 h-14 w-14 sm:-top-9 sm:left-5 sm:h-[72px] sm:w-[72px]" />
        {company.status === "active" && !company.name.startsWith("[Mẫu]") && <span className="absolute right-4 top-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><BadgeCheck className="h-4 w-4" />Đã xác minh</span>}
        <h3 className="line-clamp-2 font-bold leading-6 sm:min-h-[3rem] text-slate-900 group-hover:text-[#bd1e49]">{company.name}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-slate-500">{company.industry || "Chưa cập nhật ngành nghề"}</p>
        {company.description && <p className="mt-2 hidden text-sm leading-6 text-slate-600 sm:mt-3 sm:line-clamp-2">{company.description}</p>}
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 max-sm:mt-3 sm:pt-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" />{company.province || "Chưa cập nhật"}</span>
          <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-slate-400" />{company.size ? `${company.size} nhân sự` : "Chưa cập nhật quy mô"}</span>
        </div>
        <div className="mt-3 flex items-center justify-between sm:mt-4">
          <span className="text-sm">{company.openJobCount ? <><strong className="text-[#bd1e49]">{company.openJobCount.toLocaleString("vi-VN")}</strong> <span className="text-slate-600">việc làm</span></> : <span className="text-slate-400">Chưa có việc làm</span>}</span>
          <span className="inline-flex items-center text-sm font-semibold text-[#bd1e49] opacity-80 group-hover:opacity-100">Xem công ty<ChevronRight className="h-4 w-4" /></span>
        </div>
      </div>
    </article>
  </Link>;
}

export default function Companies() {
  const initial = useMemo(readInitialFilters, []);
  const [input, setInput] = useState(initial.search);
  const [draftProvince, setDraftProvince] = useState(initial.province);
  const [draftIndustry, setDraftIndustry] = useState(initial.industry);
  const [filters, setFilters] = useState(initial);

  const apiFilters = { search: filters.search || undefined, industry: filters.industry || undefined, province: filters.province || undefined };
  const meta = useQuery<CompanyMeta>({
    queryKey: ["public-companies-meta", apiFilters],
    queryFn: async () => {
      const response = await fetch(`/api/companies/meta?${buildQuery(apiFilters)}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}: Không thể tải thống kê doanh nghiệp.`);
      return response.json();
    },
    placeholderData: keepPreviousData,
  });
  const list = useInfiniteQuery({
    queryKey: ["public-companies", apiFilters],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listCompanies({ ...apiFilters, limit: PAGE_SIZE, offset: pageParam }),
    getNextPageParam: (lastPage, pages) => lastPage.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE,
    placeholderData: keepPreviousData,
  });
  const companies = list.data?.pages.flat() ?? [];
  const total = meta.data?.total ?? 0;
  const hasFilters = !!(filters.search || filters.province || filters.industry);
  // Facet lists keep the current choice visible even when the API only returns the top entries.
  const provinces = withSelected(meta.data?.provinces ?? [], draftProvince);
  const industries = withSelected(meta.data?.industries ?? [], draftIndustry);

  function apply(next = { search: input.trim(), province: draftProvince, industry: draftIndustry }) {
    setFilters(next);
    syncUrl(next);
  }
  function clearAll() {
    setInput(""); setDraftProvince(""); setDraftIndustry("");
    apply({ search: "", province: "", industry: "" });
  }
  function pickIndustry(name: string) {
    setDraftIndustry(name);
    apply({ ...filters, industry: name });
    document.getElementById("tat-ca-doanh-nghiep")?.scrollIntoView({ behavior: "smooth" });
  }

  return <PublicLayout>
    <section className="relative overflow-hidden bg-[#0b1220] text-white">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(48rem_22rem_at_92%_-20%,rgba(197,30,75,.38),transparent),radial-gradient(34rem_20rem_at_-8%_130%,rgba(99,102,241,.22),transparent)]" />
      <div className="container relative mx-auto px-4 pb-20 pt-8 text-center md:pb-28 md:pt-16">
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white/80"><Building2 className="h-3.5 w-3.5" />Danh bạ doanh nghiệp</p>
        <h1 className="font-display text-[27px] leading-tight font-extrabold md:leading-none tracking-tight md:text-5xl">Tìm hiểu nơi bạn muốn làm việc</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/75 md:text-base">Xem giới thiệu, quy mô, địa điểm và việc đang tuyển của doanh nghiệp trên CareerConnect trước khi ứng tuyển.</p>
      </div>
    </section>

    <div className="container relative z-10 mx-auto -mt-14 px-4">
      <form onSubmit={event => { event.preventDefault(); apply(); }} className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_24px_60px_-30px_rgba(15,23,42,.45)] md:gap-3 lg:grid-cols-[1.6fr_1fr_1fr_auto]" role="search" aria-label="Tìm doanh nghiệp">
        <label className="relative col-span-2 block lg:col-span-1">
          <span className="sr-only">Tên doanh nghiệp</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={input} onChange={event => setInput(event.target.value)} placeholder="Nhập tên doanh nghiệp" className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#bd1e49] focus:ring-2 focus:ring-[#bd1e49]/15" />
          {input && <button type="button" onClick={() => setInput("")} aria-label="Xóa từ khóa" className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>}
        </label>
        <label className="relative block max-[359px]:col-span-2">
          <span className="sr-only">Địa điểm</span>
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select value={draftProvince} onChange={event => setDraftProvince(event.target.value)} className={selectClass}>
            <option value="">Địa điểm</option>
            {provinces.map(item => <option key={item.name} value={item.name}>{item.name}{item.total ? ` (${item.total})` : ""}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </label>
        <label className="relative block max-[359px]:col-span-2">
          <span className="sr-only">Ngành nghề</span>
          <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select value={draftIndustry} onChange={event => setDraftIndustry(event.target.value)} className={selectClass}>
            <option value="">Ngành nghề</option>
            {industries.map(item => <option key={item.name} value={item.name}>{item.name}{item.total ? ` (${item.total})` : ""}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </label>
        <Button type="submit" className="col-span-2 h-12 rounded-xl bg-[#c51e4b] px-7 lg:col-span-1 text-base font-bold text-white hover:bg-[#a91840]"><Search className="mr-2 h-4 w-4" />Tìm kiếm</Button>
      </form>
      {hasFilters && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">Đang lọc:</span>
        {filters.search && <FilterChip label={`“${filters.search}”`} onRemove={() => { setInput(""); apply({ ...filters, search: "" }); }} />}
        {filters.province && <FilterChip label={filters.province} onRemove={() => { setDraftProvince(""); apply({ ...filters, province: "" }); }} />}
        {filters.industry && <FilterChip label={filters.industry} onRemove={() => { setDraftIndustry(""); apply({ ...filters, industry: "" }); }} />}
        <button type="button" onClick={clearAll} className="font-semibold text-[#bd1e49] hover:underline">Xóa bộ lọc</button>
      </div>}
    </div>

    <main className="bg-slate-50 pb-12 pt-8 sm:pb-16 sm:pt-10">
      {!hasFilters && !!meta.data?.featured?.length && <section className="container mx-auto mb-12 px-4" aria-labelledby="doanh-nghiep-noi-bat">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 id="doanh-nghiep-noi-bat" className="flex items-center gap-2 text-xl font-extrabold text-slate-900 md:text-2xl"><Sparkles className="h-5 w-5 text-[#bd1e49]" />Doanh nghiệp đang tuyển nhiều</h2>
            <p className="mt-1 text-sm text-slate-500">Xếp theo số tin tuyển dụng còn hạn trên CareerConnect.</p>
          </div>
        </div>
        <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:gap-4">
          {meta.data.featured.map(company => <FeaturedCard key={company.id} company={company} />)}
        </div>
      </section>}

      <section id="tat-ca-doanh-nghiep" className="container mx-auto scroll-mt-24 px-4" aria-labelledby="tat-ca-tieu-de">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="tat-ca-tieu-de" className="text-xl font-extrabold text-slate-900 md:text-2xl">{hasFilters ? "Kết quả tìm kiếm" : "Tất cả doanh nghiệp"} <span className="text-slate-400">({meta.isLoading ? "…" : total.toLocaleString("vi-VN")})</span></h2>
            {meta.isError && <p className="mt-1 text-sm text-red-700">Chưa tải được số liệu danh mục. {meta.error instanceof Error ? meta.error.message : ""}</p>}
          </div>
          {!!meta.data?.industries.length && <div className="-mx-4 flex w-screen max-w-[100vw] gap-2 overflow-x-auto px-4 sm:mx-0 sm:w-auto sm:max-w-full sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {meta.data.industries.slice(0, 6).map(item => <button key={item.name} type="button" onClick={() => pickIndustry(filters.industry === item.name ? "" : item.name)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${filters.industry === item.name ? "border-[#bd1e49] bg-[#bd1e49] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-[#bd1e49] hover:text-[#bd1e49]"}`}>{item.name}</button>)}
          </div>}
        </div>

        {list.isLoading ? <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />)}</div>
          : list.isError ? <div role="alert" className="rounded-2xl border border-red-200 bg-white py-20 text-center text-red-700"><p className="font-semibold">Không thể tải danh sách doanh nghiệp.</p><p className="mt-2 text-sm">{list.error instanceof Error ? list.error.message : "Vui lòng thử lại sau."}</p><Button variant="outline" className="mt-4" onClick={() => list.refetch()}>Thử lại</Button></div>
          : companies.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center"><Building2 className="mx-auto mb-4 h-12 w-12 text-slate-300" /><h3 className="mb-2 font-semibold text-slate-700">Không tìm thấy doanh nghiệp phù hợp</h3><p className="text-sm text-slate-500">Thử đổi từ khóa, địa điểm hoặc ngành nghề.</p>{hasFilters && <Button variant="outline" className="mt-4" onClick={clearAll}>Xóa bộ lọc</Button>}</div>
          : <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{companies.map(company => <CompanyCard key={company.id} company={company} />)}</div>}

        {list.hasNextPage && <div className="mt-10 text-center">
          <Button variant="outline" size="lg" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()} className="min-w-48 rounded-xl border-[#bd1e49] text-[#bd1e49] hover:bg-[#fdecef] hover:text-[#bd1e49]">
            {list.isFetchingNextPage ? "Đang tải…" : <>Xem thêm<ChevronDown className="ml-1.5 h-4 w-4" /></>}
          </Button>
          <p className="mt-2 text-xs text-slate-500">Đang hiển thị {companies.length.toLocaleString("vi-VN")} / {total.toLocaleString("vi-VN")} doanh nghiệp</p>
        </div>}
      </section>

      {!!meta.data?.industries.length && <section className="container mx-auto mt-14 px-4" aria-labelledby="doanh-nghiep-theo-nganh">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 id="doanh-nghiep-theo-nganh" className="mb-4 font-bold text-slate-900">Doanh nghiệp theo ngành nghề</h2>
          <div className="flex flex-wrap gap-2">
            {meta.data.industries.map(item => <button key={item.name} type="button" onClick={() => pickIndustry(item.name)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-[#fdecef] hover:text-[#bd1e49]">{item.name} <span className="text-slate-400">({item.total.toLocaleString("vi-VN")})</span></button>)}
          </div>
          <p className="mt-4 text-xs text-slate-500">Thông tin do doanh nghiệp tự khai báo. Huy hiệu “Đã xác minh” chỉ hiển thị khi hồ sơ đã được CareerConnect duyệt.</p>
        </div>
      </section>}
    </main>
  </PublicLayout>;
}

function withSelected(items: Facet[], selected: string): Facet[] {
  return selected && !items.some(item => item.name === selected) ? [{ name: selected, total: 0 }, ...items] : items;
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white py-1 pl-3 pr-1.5 text-slate-700">{label}<button type="button" onClick={onRemove} aria-label={`Bỏ lọc ${label}`} className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-3.5 w-3.5" /></button></span>;
}
