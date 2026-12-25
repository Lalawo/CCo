import { useMemo, useState, type ReactNode } from "react";
import BrandAvatar, { brandColors } from "@/components/public/BrandAvatar";
import { Link } from "wouter";
import { BadgeCheck, Briefcase, Building2, Check, ChevronDown, ChevronRight, MapPin, Search, Sparkles, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import PublicLayout from "@/components/layout/PublicLayout";
import { useIsMobile } from "@/hooks/use-mobile";
import { toQuery } from "@/recruitment/api";
import { useCompanyFacets, useCompanySearch, useHiringCompanies, type CompanyFacets, type CompanyFilters, type CompanySummary } from "@/recruitment/company-directory";
import JobFunctionPicker, { functionSummary } from "@/recruitment/JobFunctionPicker";

const readIds = (value: string | null) => value?.split(",").map(Number).filter((id) => Number.isInteger(id) && id > 0) ?? [];

/** The filters live in the address, with the same names as on the job search page. */
type Filters = { q: string; provinceIds: number[]; functionIds: number[]; industry: string };
const NO_FILTERS: Filters = { q: "", provinceIds: [], functionIds: [], industry: "" };

function readFilters(): Filters {
  const params = new URLSearchParams(window.location.search);
  return {
    q: (params.get("q") ?? params.get("search") ?? "").trim().slice(0, 100),
    provinceIds: readIds(params.get("tinh")),
    functionIds: readIds(params.get("nganh-nghe")),
    industry: params.get("industry")?.trim() ?? "",
  };
}

const toApi = (f: Filters): CompanyFilters => ({
  q: f.q || undefined, industry: f.industry || undefined,
  provinceIds: f.provinceIds.length ? f.provinceIds : undefined, functionIds: f.functionIds.length ? f.functionIds : undefined,
});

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

function FeaturedCard({ company }: { company: CompanySummary }) {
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

function CompanyCard({ company }: { company: CompanySummary }) {
  return <Link href={`/doanh-nghiep/${company.id}`} className="group block">
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-[#f3b8c6] hover:shadow-lg">
      <CompanyCover src={company.coverImage} name={company.name} className="h-20 sm:h-32" />
      <div className="relative flex flex-1 flex-col px-4 pb-4 pt-9 sm:px-5 sm:pb-5 sm:pt-11">
        <CompanyLogo src={company.logo} name={company.name} className="absolute -top-8 left-4 h-14 w-14 sm:-top-9 sm:left-5 sm:h-[72px] sm:w-[72px]" />
        {company.verified && <span className="absolute right-4 top-3 inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><BadgeCheck className="h-4 w-4" />Đã xác minh</span>}
        <h3 className="line-clamp-2 font-bold leading-6 sm:min-h-[3rem] text-slate-900 group-hover:text-[#bd1e49]">{company.name}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-slate-500">{company.industry || "Chưa cập nhật ngành nghề"}</p>
        {company.description && <p className="mt-2 hidden text-sm leading-6 text-slate-600 sm:mt-3 sm:line-clamp-2">{company.description}</p>}
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 max-sm:mt-3 sm:pt-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" />{company.province || "Chưa cập nhật"}</span>
          <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-slate-400" />{company.size ? `${company.size} nhân sự` : "Chưa cập nhật quy mô"}</span>
        </div>
        <div className="mt-3 flex items-center justify-between sm:mt-4">
          <span className="text-sm">{company.openPostings ? <><strong className="text-[#bd1e49]">{company.openPostings.toLocaleString("vi-VN")}</strong> <span className="text-slate-600">việc làm</span>{!!company.matchedPostings && company.matchedPostings < company.openPostings && <span className="block text-xs text-slate-500">{company.matchedPostings.toLocaleString("vi-VN")} việc đúng ngành đã chọn</span>}</> : <span className="text-slate-400">Chưa có việc làm</span>}</span>
          <span className="inline-flex items-center text-sm font-semibold text-[#bd1e49] opacity-80 group-hover:opacity-100">Xem công ty<ChevronRight className="h-4 w-4" /></span>
        </div>
      </div>
    </article>
  </Link>;
}

const same = (a: number[], b: number[]) => a.length === b.length && a.every((id) => b.includes(id));

export default function Companies() {
  const initial = useMemo(readFilters, []);
  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const edit = (changes: Partial<Filters>) => setDraft((current) => ({ ...current, ...changes }));

  const facets = useCompanyFacets(toApi(filters));
  const list = useCompanySearch(toApi(filters));
  const featured = useHiringCompanies();
  const companies = list.data?.pages.flatMap((page) => page.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  const groups = facets.data?.groups ?? [];
  const provinces = facets.data?.provinces ?? [];
  const topGroups = groups.filter((group) => group.count > 0).sort((a, b) => b.count - a.count);
  const hasFilters = !!(filters.q || filters.industry || filters.provinceIds.length || filters.functionIds.length);

  function apply(next: Filters) {
    const cleaned = { ...next, q: next.q.trim() };
    setDraft(cleaned);
    setFilters(cleaned);
    window.history.replaceState(null, "", `${window.location.pathname}${toQuery({ q: cleaned.q, tinh: cleaned.provinceIds, "nganh-nghe": cleaned.functionIds, industry: cleaned.industry })}`);
  }
  const clearAll = () => apply(NO_FILTERS);
  function pickGroup(id: number) {
    apply({ ...filters, industry: "", functionIds: same(filters.functionIds, [id]) ? [] : [id] });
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
      <form onSubmit={event => { event.preventDefault(); apply(draft); }} className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_24px_60px_-30px_rgba(15,23,42,.45)] md:gap-3 lg:grid-cols-[1.6fr_1fr_1fr_auto]" role="search" aria-label="Tìm doanh nghiệp">
        <label className="relative col-span-2 block lg:col-span-1">
          <span className="sr-only">Tên doanh nghiệp, lĩnh vực hoặc vị trí tuyển</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={draft.q} maxLength={100} onChange={event => edit({ q: event.target.value })} placeholder="Tên doanh nghiệp, vị trí tuyển" className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#bd1e49] focus:ring-2 focus:ring-[#bd1e49]/15" />
          {draft.q && <button type="button" onClick={() => edit({ q: "" })} aria-label="Xóa từ khóa" className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>}
        </label>
        <FilterField icon={<MapPin />} label="Địa điểm" summary={summaryOf(provinces, draft.provinceIds)} onClear={() => edit({ provinceIds: [] })} onApply={() => apply(draft)}>
          {() => <ProvinceList provinces={provinces} selected={draft.provinceIds} onChange={(provinceIds) => edit({ provinceIds })} />}
        </FilterField>
        <FilterField wide icon={<Briefcase />} label="Ngành nghề" summary={draft.industry || functionSummary(facets.data?.groups, draft.functionIds)} onClear={() => edit({ functionIds: [], industry: "" })} onApply={() => apply(draft)}>
          {(mobile) => <JobFunctionPicker layout={mobile ? "stacked" : "columns"} groups={groups} selected={draft.functionIds} onChange={(functionIds) => edit({ functionIds, industry: "" })} />}
        </FilterField>
        <Button type="submit" className="col-span-2 h-12 rounded-xl bg-[#c51e4b] px-7 lg:col-span-1 text-base font-bold text-white hover:bg-[#a91840]"><Search className="mr-2 h-4 w-4" />Tìm kiếm</Button>
      </form>
      {hasFilters && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">Đang lọc:</span>
        {filters.q && <FilterChip label={`“${filters.q}”`} onRemove={() => apply({ ...filters, q: "" })} />}
        {filters.provinceIds.map((id) => <FilterChip key={`t${id}`} label={summaryOf(provinces, [id]) ?? "…"} onRemove={() => apply({ ...filters, provinceIds: filters.provinceIds.filter((x) => x !== id) })} />)}
        {filters.industry && <FilterChip label={filters.industry} onRemove={() => apply({ ...filters, industry: "" })} />}
        {filters.functionIds.map((id) => <FilterChip key={`n${id}`} label={functionSummary(facets.data?.groups, [id]) ?? "…"} onRemove={() => apply({ ...filters, functionIds: filters.functionIds.filter((x) => x !== id) })} />)}
        <button type="button" onClick={clearAll} className="font-semibold text-[#bd1e49] hover:underline">Xóa bộ lọc</button>
      </div>}
    </div>

    <main className="bg-slate-50 pb-12 pt-8 sm:pb-16 sm:pt-10">
      {!hasFilters && !!featured.data?.items.length && <section className="container mx-auto mb-12 px-4" aria-labelledby="doanh-nghiep-noi-bat">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 id="doanh-nghiep-noi-bat" className="flex items-center gap-2 text-xl font-extrabold text-slate-900 md:text-2xl"><Sparkles className="h-5 w-5 text-[#bd1e49]" />Doanh nghiệp đang tuyển nhiều</h2>
            <p className="mt-1 text-sm text-slate-500">Xếp theo số tin tuyển dụng còn hạn trên CareerConnect.</p>
          </div>
        </div>
        <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:gap-4">
          {featured.data.items.map(company => <FeaturedCard key={company.id} company={company} />)}
        </div>
      </section>}

      <section id="tat-ca-doanh-nghiep" className="container mx-auto scroll-mt-24 px-4" aria-labelledby="tat-ca-tieu-de">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="tat-ca-tieu-de" className="text-xl font-extrabold text-slate-900 md:text-2xl">{hasFilters ? "Kết quả tìm kiếm" : "Tất cả doanh nghiệp"} <span className="text-slate-400">({list.isLoading ? "…" : total.toLocaleString("vi-VN")})</span></h2>
            {facets.isError && <p className="mt-1 text-sm text-red-700">Chưa tải được danh mục ngành nghề, địa điểm. <button type="button" className="font-semibold underline" onClick={() => facets.refetch()}>Thử lại</button></p>}
          </div>
          {!!topGroups.length && <div className="-mx-4 flex w-screen max-w-[100vw] gap-2 overflow-x-auto px-4 sm:mx-0 sm:w-auto sm:max-w-full sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {topGroups.slice(0, 6).map(group => { const on = filters.functionIds.includes(group.id); return <button key={group.id} type="button" aria-pressed={on} onClick={() => pickGroup(group.id)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${on ? "border-[#bd1e49] bg-[#bd1e49] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-[#bd1e49] hover:text-[#bd1e49]"}`}>{group.label}</button>; })}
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

      {!!topGroups.length && <section className="container mx-auto mt-14 px-4" aria-labelledby="doanh-nghiep-theo-nganh">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 id="doanh-nghiep-theo-nganh" className="mb-4 font-bold text-slate-900">Doanh nghiệp theo ngành nghề</h2>
          <div className="flex flex-wrap gap-2">
            {topGroups.map(group => <button key={group.id} type="button" onClick={() => pickGroup(group.id)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-[#fdecef] hover:text-[#bd1e49]">{group.label} <span className="text-slate-400">({group.count.toLocaleString("vi-VN")})</span></button>)}
          </div>
          <p className="mt-4 text-xs text-slate-500">Một doanh nghiệp có thể thuộc nhiều ngành: ngành trong hồ sơ và ngành của các tin đang tuyển. Huy hiệu “Đã xác minh” chỉ hiển thị khi hồ sơ đã được CareerConnect duyệt.</p>
        </div>
      </section>}
    </main>
  </PublicLayout>;
}

type Province = CompanyFacets["provinces"][number];

function summaryOf(provinces: Province[], selected: number[]): string | undefined {
  if (!selected.length) return undefined;
  return `${provinces.find((p) => p.id === selected[0])?.name ?? "…"}${selected.length > 1 ? ` +${selected.length - 1}` : ""}`;
}

/** A search-bar field that opens its choices in a dropdown. "Áp dụng" searches at once; closing keeps the choice for the "Tìm kiếm" button. */
function FilterField({ icon, label, summary, wide, onClear, onApply, children }: { icon: ReactNode; label: string; summary?: string; wide?: boolean; onClear: () => void; onApply: () => void; children: (mobile: boolean) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const mobile = useIsMobile();
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" className="flex h-12 w-full min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-left text-sm text-slate-700 outline-none focus-visible:border-[#bd1e49] focus-visible:ring-2 focus-visible:ring-[#bd1e49]/15 data-[state=open]:border-[#bd1e49] max-[359px]:col-span-2">
        <span aria-hidden className="shrink-0 text-slate-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        <span className={`min-w-0 flex-1 truncate ${summary ? "font-semibold text-slate-900" : ""}`}>{summary && <span className="sr-only">{label}: </span>}{summary ?? label}</span>
        <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
    </PopoverTrigger>
    <PopoverContent align={mobile ? "center" : "end"} collisionPadding={12} onOpenAutoFocus={(event) => { if (mobile) event.preventDefault(); /* no keyboard over the list */ }} className={`max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-3 ${wide ? "w-[min(680px,calc(100vw-1.5rem))]" : "w-[min(320px,calc(100vw-1.5rem))]"}`}>
      {children(mobile)}
      <div className="sticky -bottom-3 -mx-3 -mb-3 mt-2 flex items-center justify-between border-t border-slate-100 bg-white px-4 py-2.5">
        <button type="button" disabled={!summary} onClick={onClear} className="text-sm font-semibold text-slate-500 enabled:hover:text-slate-800 disabled:opacity-40">Bỏ chọn</button>
        <button type="button" onClick={() => { setOpen(false); onApply(); }} className="rounded-lg bg-[#c51e4b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a91840]">Áp dụng</button>
      </div>
    </PopoverContent>
  </Popover>;
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

function ProvinceList({ provinces, selected, onChange }: { provinces: Province[]; selected: number[]; onChange: (ids: number[]) => void }) {
  const [text, setText] = useState("");
  const shown = provinces.filter((p) => fold(p.name).includes(fold(text.trim())));
  return <div>
    <div className="relative mb-2">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Tìm tỉnh, thành phố" aria-label="Tìm tỉnh, thành phố" className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#bd1e49] focus:ring-2 focus:ring-[#bd1e49]/15" />
    </div>
    <div className="max-h-72 overflow-y-auto">
      {shown.length === 0 && <p className="px-2 py-4 text-sm text-slate-500">Không có tỉnh, thành phố phù hợp</p>}
      {shown.map((p) => { const on = selected.includes(p.id); return <button key={p.id} type="button" role="checkbox" aria-checked={on} onClick={() => onChange(on ? selected.filter((id) => id !== p.id) : [...selected, p.id])} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm text-slate-800 hover:bg-slate-50">
        <span aria-hidden className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded border ${on ? "border-[#bd1e49] bg-[#bd1e49] text-white" : "border-slate-300 bg-white"}`}>{on && <Check className="h-3 w-3" strokeWidth={3} />}</span>
        <span>{p.name}<span className="ml-1 text-[#e0533d]">({p.count.toLocaleString("vi-VN")})</span></span>
      </button>; })}
    </div>
  </div>;
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white py-1 pl-3 pr-1.5 text-slate-700">{label}<button type="button" onClick={onRemove} aria-label={`Bỏ lọc ${label}`} className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-3.5 w-3.5" /></button></span>;
}
