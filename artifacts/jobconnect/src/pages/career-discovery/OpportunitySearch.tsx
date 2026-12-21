import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, MapPin } from "lucide-react";
import { getListJobsQueryKey, useListJobs } from "@workspace/api-client-react";
import { useJobIndustries } from "@/hooks/use-job-industries";
import PublicLayout from "@/components/layout/PublicLayout";
import { DiscoveryFrame, EmptyState, PublishedPreviews, SearchBox, SourceHint } from "./shared";
import { CareerLibrarySection } from "../career-library/CareerLibraryPage";

const PAGE_SIZE = 20;
function money(min?: number | null, max?: number | null) {
  if (min == null && max == null) return "Mức lương chưa cập nhật";
  if (min != null && max != null) return `${min.toLocaleString("vi-VN")} – ${max.toLocaleString("vi-VN")} ₫`;
  return `Từ ${(min ?? max)?.toLocaleString("vi-VN")} ₫`;
}

export default function OpportunitySearch() {
  const [location, navigate] = useLocation();
  const searchString = useSearch();
  const urlParams = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const industrySlug = urlParams.get("industry") || "";
  const keyword = (urlParams.get("q") || "").trim();
  const parsedPage = Number(urlParams.get("page"));
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 0;
  const [keywordDraft, setKeywordDraft] = useState(keyword);
  const { data: industries = [], isLoading: loadingIndustries, isError: industryError, refetch: refetchIndustries } = useJobIndustries();
  const chosen = industries.find(item => item.active && item.slug === industrySlug);
  const industrySlugInvalid = !loadingIndustries && !!industrySlug && !chosen;
  const [searchCommitted, setSearchCommitted] = useState(false);
  const searchParams = {
    industry: chosen?.label,
    search: keyword || undefined,
    limit: PAGE_SIZE + 1,
    offset: page * PAGE_SIZE,
  };
  const queryEnabled = !loadingIndustries && !industryError && !industrySlugInvalid;
  const { data: jobs = [], isLoading, isError, error, refetch } = useListJobs(searchParams, {
    query: { queryKey: getListJobsQueryKey(searchParams), enabled: queryEnabled },
  });
  const visibleJobs = jobs.slice(0, PAGE_SIZE);
  const hasNext = jobs.length > PAGE_SIZE;
  const resultLabel = useMemo(() => {
    const first = page * PAGE_SIZE + 1;
    const last = page * PAGE_SIZE + visibleJobs.length;
    if (visibleJobs.length === 0) return "Không có tin ở trang này";
    return `Đang xem ${first}–${last}${hasNext ? "+" : ""} tin`;
  }, [page, visibleJobs.length, hasNext]);

  useEffect(() => setKeywordDraft(keyword), [keyword]);

  function navigateWith(patch: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchString);
    Object.entries(patch).forEach(([key, value]) => value ? params.set(key, value) : params.delete(key));
    if (!("page" in patch)) params.delete("page");
    const query = params.toString();
    navigate(`${location}${query ? `?${query}` : ""}`);
  }

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchCommitted(true);
    navigateWith({ q: keywordDraft.trim() || undefined });
  };
  const updateIndustry = (slug: string) => navigateWith({ industry: slug || undefined });
  const updatePage = (nextPage: number) => {
    const params = new URLSearchParams(searchString);
    if (nextPage > 0) params.set("page", String(nextPage));
    else params.delete("page");
    const query = params.toString();
    navigate(`${location}${query ? `?${query}` : ""}`);
  };

  return <PublicLayout><DiscoveryFrame eyebrow="Cơ hội đang hiển thị" title="Tìm cơ hội để hiểu nghề ngoài đời" intro="Duyệt các tin việc làm công khai theo bộ lọc ngành và tìm kiếm trên toàn bộ danh mục. Đây không phải cam kết tuyển dụng; hãy kiểm tra điều kiện và hạn ứng tuyển tại tin gốc.">
    <section className="rounded-3xl border border-[#e1e6ed] bg-white p-5 sm:p-7">
      <form onSubmit={submitSearch} className="grid gap-3 md:grid-cols-[1fr_280px_auto]">
        <SearchBox value={keywordDraft} onChange={setKeywordDraft} placeholder="Tìm theo tên vị trí..." />
        <label className="flex items-center gap-2 rounded-xl border border-[#dfe5ec] bg-white px-4"><BriefcaseBusiness className="h-4 w-4 shrink-0 text-[#8793a3]" /><select data-testid="select-opportunity-industry" value={chosen?.slug || ""} onChange={e => updateIndustry(e.target.value)} disabled={loadingIndustries || industryError} className="w-full bg-transparent py-3 text-sm outline-none disabled:opacity-60"><option value="">Tất cả ngành nghề</option>{industries.filter(item => item.active).map(item => <option key={item.slug} value={item.slug}>{item.label}</option>)}</select></label>
        <button type="submit" className="rounded-xl bg-[#172235] px-5 py-3 text-sm font-bold text-white hover:bg-[#283950]">Tìm kiếm</button>
      </form>
      <p className="mt-2 text-xs text-[#8b96a4]">Từ khóa được tìm trên tên vị trí; ngành dùng chính xác tên trong danh mục CareerConnect.</p>
      {industryError && <div role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Không tải được danh mục ngành nghề. <button onClick={() => void refetchIndustries()} className="font-bold underline">Thử lại</button></div>}
      {industrySlugInvalid && <div role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Ngành trong đường dẫn không còn trong danh mục hiện hành. Hãy chọn một ngành khác hoặc xem tất cả ngành.</div>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0f3] pb-4"><p className="text-sm text-[#667386]" data-testid="status-opportunity-results">{loadingIndustries || isLoading ? "Đang tải cơ hội…" : `${resultLabel}${chosen ? ` · ${chosen.label}` : ""}`}</p><p className="text-xs text-[#8b96a4]">{chosen ? "Ngành được lọc chính xác theo danh mục hiện hành" : "Nguồn: danh mục việc làm công khai"}</p></div>
      {loadingIndustries || isLoading ? <div className="mt-5 grid gap-3 md:grid-cols-2" aria-label="Đang tải cơ hội">{[1,2,3,4].map(i => <div key={i} className="h-44 animate-pulse rounded-2xl bg-[#f0f2f5]" />)}</div> : industrySlugInvalid ? <div className="mt-6"><EmptyState title="Không tìm thấy ngành trong danh mục" message="Bộ lọc từ liên kết cũ không được dùng để suy đoán ngành. Chọn một danh mục hiện hành để tiếp tục." action={<button onClick={() => updateIndustry("")} className="rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold hover:border-[#005aff]">Xem tất cả ngành</button>} /></div> : isError ? <div role="alert" className="py-12 text-center"><p className="font-bold">Không tải được việc làm</p><p className="mt-2 text-sm text-[#687589]">{error instanceof Error ? error.message : "Vui lòng thử lại."}</p><button onClick={() => void refetch()} className="mt-4 rounded-xl bg-[#172235] px-4 py-2 text-sm font-semibold text-white">Tải lại danh sách</button></div> : visibleJobs.length ? <div className="mt-5 grid gap-3 md:grid-cols-2">{visibleJobs.map(job => <article key={job.id} className="flex flex-col rounded-2xl border border-[#e2e7ed] p-5 transition hover:border-[#c4ccd7] hover:shadow-[0_12px_30px_-24px_rgba(23,34,53,.5)]" data-testid={`card-opportunity-${job.id}`}><div className="flex items-start justify-between gap-3"><div><span className="inline-flex rounded-full bg-[#fff3e8] px-2.5 py-1 text-[10px] font-bold text-[#a85a19]">{job.industry || "Lĩnh vực chưa cập nhật"}</span><h2 className="mt-3 text-lg font-bold">{job.title}</h2><p className="mt-1 text-sm text-[#687589]">{job.companyName || job.schoolName || "Đơn vị chưa cập nhật"}</p></div><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f2f4f7] text-[#586a80]"><BriefcaseBusiness className="h-5 w-5" /></span></div><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#778496]"><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location || "Địa điểm chưa cập nhật"}</span><span>{money(job.salaryMin, job.salaryMax)}</span><span>{job.jobType || "Hình thức chưa cập nhật"}</span></div><div className="mt-auto pt-5"><Link href={`/viec-lam/${job.id}`} className="inline-flex items-center gap-2 rounded-xl bg-[#172235] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#283950]">Chi tiết & hướng dẫn ứng tuyển <ArrowRight className="h-4 w-4" /></Link></div></article>)}</div> : <div className="mt-6"><EmptyState title={page > 0 ? "Không còn tin ở trang này" : "Chưa có cơ hội phù hợp"} message={page > 0 ? "Không có kết quả tiếp theo cho bộ lọc hiện tại." : "Hãy thử từ khóa khác, xóa bộ lọc ngành hoặc quay lại sau khi danh mục được cập nhật."} action={page > 0 ? <button onClick={() => updatePage(page - 1)} className="rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold"><ArrowLeft className="mr-1 inline h-4 w-4" />Trang trước</button> : <button onClick={() => { setKeywordDraft(""); setSearchCommitted(false); navigateWith({ q: undefined, industry: undefined }); }} className="rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold hover:border-[#005aff]">Xóa bộ lọc</button>} /></div>}
      {!loadingIndustries && !isLoading && !isError && !industrySlugInvalid && visibleJobs.length > 0 && <nav aria-label="Phân trang cơ hội" className="mt-6 flex items-center justify-between border-t border-[#edf0f3] pt-4"><button type="button" onClick={() => updatePage(page - 1)} disabled={page === 0} className="inline-flex items-center gap-2 rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"><ArrowLeft className="h-4 w-4" /> Trước</button><span className="text-xs font-medium text-[#718096]">Trang {page + 1}{hasNext ? " · còn kết quả tiếp theo" : " · hết kết quả tiếp theo"}</span><button type="button" onClick={() => updatePage(page + 1)} disabled={!hasNext} className="inline-flex items-center gap-2 rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40">Tiếp <ArrowRight className="h-4 w-4" /></button></nav>}
      {searchCommitted && <span className="sr-only" aria-live="polite">Đã áp dụng từ khóa tìm kiếm.</span>}
    </section>
      <PublishedPreviews kinds={["career-path", "explore-guide", "industry-guide"]} title={chosen ? `Hướng dẫn tìm kiếm cơ hội · ${chosen.label}` : "Hướng dẫn tìm kiếm cơ hội"} filter={record => record.metadata.careerSection === "opportunity" && (!chosen || !record.metadata.industrySlug || record.metadata.industrySlug === chosen.slug)} />
     <CareerLibrarySection section="opportunity" />
    <SourceHint />
  </DiscoveryFrame></PublicLayout>;
}