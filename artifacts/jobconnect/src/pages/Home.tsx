import { useState } from "react";
import {
  ArrowUpRight, ArrowRight, Building2, Camera, Search, MapPin, BriefcaseBusiness,
  GraduationCap, ChevronRight, RefreshCw, School, UserRound,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import {
  useGetPublishedWebsite,
  useGetDashboardStats,
  getGetDashboardStatsQueryKey,
  useListJobs,
  getListJobsQueryKey,
  useListInternships,
  getListInternshipsQueryKey,
  useListCompanies,
  getListCompaniesQueryKey,
  type Job,
  type Internship,
  type WebsiteTestimonial,
} from "@workspace/api-client-react";
import { useSiteFeatures } from "@/hooks/use-site-features";
import {
  getApprovedHomeTestimonials,
  getHomepageHeroContent,
  getHomeAudienceFeatures,
  HOME_AUDIENCES,
  type HomeAudienceId,
} from "./home-content";

export default function Home() {
  const [, navigate] = useLocation();
  const [activeAudienceId, setActiveAudienceId] = useState<HomeAudienceId>("student");
  const [searchQuery, setSearchQuery] = useState("");
  const [province, setProvince] = useState("");
  const { data: features } = useSiteFeatures();
  const website = useGetPublishedWebsite();
  const heroContent = getHomepageHeroContent(website.data?.document.home);
  const stats = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey() } });
  const companyParams = { limit: 12 };
  const companies = useListCompanies(companyParams, {
    query: { queryKey: getListCompaniesQueryKey(companyParams) },
  });
  const audience = HOME_AUDIENCES[activeAudienceId];
  const audienceFeatures = getHomeAudienceFeatures(activeAudienceId, {
    companyTourVisible: features?.companyTourVisible === true,
    developmentVisible: features?.developmentVisible === true,
  });

  return (
    <PublicLayout>
    <div className="overflow-hidden bg-white text-[#172235]">
      <section className="relative isolate flex flex-col overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-5 text-white lg:h-[707px]" aria-labelledby="home-hero-title" data-testid="section-home-hero">
        <div aria-hidden="true" className="absolute -left-20 bottom-[-9rem] -z-10 h-80 w-80 rounded-full bg-violet-700/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -right-20 top-[-9rem] -z-10 h-96 w-96 rounded-full bg-rose-600/20 blur-3xl" />
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-10 sm:py-12 lg:-translate-y-4 lg:py-0">
          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/25 bg-rose-500/[.08] px-3 py-1.5 text-xs font-semibold text-rose-400"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Nền tảng hướng nghiệp toàn diện tại Việt Nam</span>
            <h1 id="home-hero-title" className="mx-auto mt-7 max-w-4xl font-display text-4xl font-extrabold leading-[1.05] tracking-[-.055em] sm:text-6xl lg:text-7xl">
              {heroContent.title}<br /><span className="bg-gradient-to-r from-[#ff5478] via-[#ff7865] to-[#ffb347] bg-clip-text text-transparent">{heroContent.accent}</span>
            </h1>
            {heroContent.subtitle && <p className="mx-auto mt-8 max-w-2xl whitespace-pre-line text-sm leading-6 text-[#b8c0d2] sm:text-base sm:leading-7 lg:text-lg">{heroContent.subtitle}</p>}
            <form className="mx-auto mt-11 max-w-3xl rounded-2xl border border-white/10 bg-white p-2 shadow-[0_24px_70px_-32px_rgba(0,0,0,.8)]" onSubmit={(event) => { event.preventDefault(); const params = new URLSearchParams(); if (searchQuery.trim()) params.set("q", searchQuery.trim()); if (province) params.set("province", province); navigate(`/viec-lam${params.size ? `?${params.toString()}` : ""}`); }} role="search">
              <div className="flex flex-col gap-2 md:flex-row">
                <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#f5f7fa] px-3 py-2.5 text-[#354055]"><Search className="h-5 w-5 shrink-0 text-[#bd1e46]" /><span className="sr-only">Từ khóa nghề nghiệp</span><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Tên công việc, kỹ năng, công ty..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#9aa2b1]" aria-label="Tên công việc, kỹ năng, công ty" data-testid="input-home-search" /></label>
                <label className="flex items-center gap-2 rounded-xl border-t border-[#edf0f4] bg-[#f5f7fa] px-3 py-2.5 text-[#354055] sm:w-72 sm:border-l sm:border-t-0"><MapPin className="h-4 w-4 shrink-0 text-[#7c8799]" /><span className="sr-only">Tỉnh thành</span><select value={province} onChange={(event) => setProvince(event.target.value)} className={`w-full min-w-0 bg-transparent text-sm outline-none ${province ? "text-[#586276]" : "text-[#97a2b3]"}`} aria-label="Tỉnh thành" data-testid="select-home-province"><option value="">Hà Nội, TP.HCM, Đà Nẵng...</option><option value="Hà Nội">Hà Nội</option><option value="Hồ Chí Minh">TP.HCM</option><option value="Đà Nẵng">Đà Nẵng</option></select></label>
                <button type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#c51e4b] px-6 text-sm font-bold text-white transition hover:bg-[#a91840] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c51e4b]" data-testid="button-home-search">Tìm kiếm <ArrowRight className="h-4 w-4" /></button>
              </div>
              {heroContent.searchSuggestions.length > 0 && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#edf0f4] px-3 pt-2 text-[10px] text-[#778195]">
                  <span className="mr-1 font-semibold text-[#596477]">Phổ biến:</span>
                  {heroContent.searchSuggestions.map((term, index) => <Link key={`${term}-${index}`} data-testid={`link-home-search-suggestion-${index}`} href={`/viec-lam?q=${encodeURIComponent(term)}`} className="rounded-full bg-[#f1f4f8] px-3 py-1 text-[#526078] transition hover:bg-[#f7edf0] hover:text-[#bd1e49]">{term}</Link>)}
                </div>
              )}
            </form>
          </div>
          <div className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-3 border-t border-white/10 pt-5 lg:mt-2.5 lg:grid-cols-4 lg:gap-0 lg:pt-3">
            {[
              { label: "Tin tuyển dụng", key: "totalJobs", icon: BriefcaseBusiness },
              { label: "Doanh nghiệp", key: "totalCompanies", icon: Building2 },
              { label: "Trường học", key: "totalSchools", icon: School },
              { label: "Ứng viên", key: "totalCandidates", icon: UserRound },
            ].map(({ label, key, icon: Icon }, index) => (
              <div key={key} className={`flex items-center gap-3 px-3 py-2 sm:px-5 ${index > 0 ? "sm:border-l sm:border-white/10" : ""}`} data-testid={`home-hero-stat-${key}`}>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[.07] text-[#ff7388]"><Icon className="h-4 w-4" /></span>
                <span><strong className="block font-display text-lg font-bold leading-5 text-white">{key === "totalCandidates" ? "194+" : stats.isLoading ? "…" : stats.isError ? "—" : stats.data?.[key as keyof typeof stats.data]?.toLocaleString("vi-VN") ?? "—"}</strong><span className="mt-1 block text-[10px] text-[#9ca8bf]">{label}</span></span>
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16">
          <svg viewBox="0 0 1440 64" className="absolute inset-x-0 bottom-0 h-full w-full" preserveAspectRatio="none">
            <path d="M0,21 C360,31 1080,11 1440,21 L1440,64 L0,64 Z" fill="white" />
          </svg>
        </div>
      </section>
      <section className="bg-white py-12 sm:py-14 lg:min-h-[767px] lg:py-20" aria-labelledby="home-career-heading">
        <div className="mx-auto max-w-[1184px] px-5 text-center sm:px-8">
          <div className="mx-auto flex w-fit max-w-full items-center gap-1 rounded-xl bg-[#f2f4f7] p-1" role="tablist" aria-label="Chọn nhóm người dùng">
            {(Object.keys(HOME_AUDIENCES) as HomeAudienceId[]).map((id) => {
              const item = HOME_AUDIENCES[id];
              return (
                <button
                  key={id}
                  type="button"
                  id={`home-audience-tab-${id}`}
                  role="tab"
                  aria-selected={activeAudienceId === id}
                  aria-controls="home-audience-panel"
                  onClick={() => setActiveAudienceId(id)}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-5 ${activeAudienceId === id ? "bg-white text-[#202b40] shadow-sm" : "text-[#697487] hover:text-[#26334a]"}`}
                  data-testid={`tab-home-audience-${id}`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <h2 id="home-career-heading" className="mt-5 font-display text-3xl font-bold tracking-[-.04em] text-[#172235] sm:text-4xl">
            {audience.heading}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#788295]">{audience.description}</p>

          <div id="home-audience-panel" role="tabpanel" aria-labelledby={`home-audience-tab-${activeAudienceId}`} className="mx-auto mt-7 grid max-w-[1120px] items-center gap-3 text-left md:grid-cols-5 md:gap-4">
            <div className="grid gap-3 md:grid-cols-2 md:col-span-3">
              {audienceFeatures.map(({ icon: Icon, title, description, href }) => (
                <Link
                  key={title}
                  href={href}
                  className={`group min-h-[112px] rounded-xl border ${audience.cardBorder} ${audience.cardBackground} p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600`}
                  data-testid={`link-home-feature-${activeAudienceId}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${audience.gradient} text-white shadow-sm`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="mt-3 text-sm font-bold text-[#26334a] transition group-hover:text-[#293e7a]">{title}</h2>
                  <p className="mt-1 text-xs leading-5 text-[#6f7889]">{description}</p>
                </Link>
              ))}
            </div>

            <aside className={`flex h-full min-h-[240px] flex-col justify-between rounded-2xl bg-gradient-to-br ${audience.gradient} p-5 text-white shadow-[0_18px_40px_-22px_rgba(50,54,150,.65)] sm:p-6 md:col-span-2`}>
              <div className="space-y-3">
                {audience.metrics.map(({ key, label }) => {
                  const value = stats.isLoading ? "…" : stats.isError ? "—" : stats.data?.[key]?.toLocaleString("vi-VN") ?? "—";
                  return (
                    <div key={label} className="flex items-baseline gap-3" data-testid={`home-stat-${activeAudienceId}-${key}`}>
                      <strong className="min-w-[82px] text-2xl font-extrabold tracking-tight sm:text-3xl">{value}</strong>
                      <span className="text-xs leading-5 text-white/80">{label}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5">
                <Link href={audience.href} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-[#303356] shadow-sm transition hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" data-testid={`link-home-audience-cta-${activeAudienceId}`}>
                  {audience.cta} <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="mt-2 text-center text-[10px] leading-4 text-white/65">
                  {stats.isError ? "Chưa tải được số liệu hệ thống." : "Số liệu danh mục từ hệ thống"}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <CompanyTourSection
        enabled={features?.companyTourVisible === true}
        companies={companies.data ?? []}
        loading={companies.isLoading}
        error={companies.isError}
      />
      <FeaturedJobsSection />
      <FeaturedInternshipsSection />
      <SuccessStoriesSection testimonials={website.data?.document.testimonials} loading={website.isLoading} />
      <FeaturedCompaniesSection
        companies={companies.data ?? []}
        loading={companies.isLoading}
        error={companies.isError}
        retry={() => void companies.refetch()}
      />

      <TrustedCompaniesStrip companies={companies.data ?? []} />
      <section className="relative isolate flex items-center overflow-hidden bg-gradient-to-br from-[#c51e4b] via-[#df2450] to-[#fa741d] py-14 text-white sm:py-16 lg:min-h-[352px]" aria-labelledby="home-cta-title" data-testid="section-home-cta">
        <div aria-hidden="true" className="absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
          <h2 id="home-cta-title" className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Bắt đầu ngay hôm nay</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
            Tham gia cùng 194+ ứng viên đang xây dựng sự nghiệp trên CareerConnect.vn.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 md:flex-row">
            <Link href="/thuc-tap" className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#bd1e46] shadow-md transition hover:bg-white/90" data-testid="link-home-cta-internships">
              Tìm thực tập ngay <GraduationCap className="h-4 w-4" />
            </Link>
            {features?.companyTourVisible === true && (
              <Link href="/tham-quan" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/50 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10" data-testid="link-home-cta-company-tour">
                Đăng ký Company Tour <Camera className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
    </PublicLayout>
  );
}

type CompanyPreview = { id: number; name: string; industry?: string | null; province?: string | null; logo?: string | null };

function FeaturedJobsSection() {
  const params = { limit: 6 };
  const jobs = useListJobs(params, { query: { queryKey: getListJobsQueryKey(params) } });
  const rows = jobs.data ?? [];

  return (
    <section className="flex items-center bg-[#f7f8fa] py-12 sm:py-14 lg:min-h-[685px]" aria-labelledby="home-jobs-title" data-testid="section-home-jobs">
          <div className="mx-auto max-w-7xl px-4">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#bd1e49]">Cơ hội mới nhất</p>
            <h2 id="home-jobs-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-[#182338] sm:text-3xl">Việc làm nổi bật</h2>
            <p className="mt-1 text-sm text-[#778195]">Các tin tuyển dụng đang hiển thị trên hệ thống.</p>
          </div>
          <Link href="/viec-lam" className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-[#bd1e49] hover:underline sm:inline-flex" data-testid="link-home-all-jobs">
            Xem tất cả <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {jobs.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2" aria-label="Đang tải việc làm">
            {[0, 1, 2, 3, 4, 5].map(index => <div key={index} className="h-28 animate-pulse rounded-xl border border-[#e6e8ed] bg-white" />)}
          </div>
        ) : jobs.isError ? (
          <CatalogNotice message="Chưa tải được danh sách việc làm." retry={() => void jobs.refetch()} />
        ) : rows.length === 0 ? (
          <CatalogNotice message="Hiện chưa có tin tuyển dụng để hiển thị." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.slice(0, 6).map((job: Job) => (
              <Link key={job.id} href={`/viec-lam/${job.id}`} className="group flex min-w-0 items-start gap-3 rounded-xl border border-[#e6e8ed] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#d796a7] hover:shadow-[0_12px_30px_-22px_rgba(32,42,62,.25)]" data-testid={`card-home-job-${job.id}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f9edf0] text-sm font-bold text-[#bd1e49]">{job.companyName?.[0] ?? job.schoolName?.[0] ?? "C"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-[#202b40] group-hover:text-[#bd1e49]">{job.title}</span>
                  <span className="mt-1 block truncate text-xs text-[#687387]">{job.companyName || job.schoolName || "Đơn vị đăng tuyển chưa cập nhật"}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-[#858d9a]">
                    <span>{job.province || job.location || "Địa điểm chưa cập nhật"}</span>
                    {job.jobType && <span className="rounded-full bg-[#f2f4f7] px-2 py-1">{job.jobType}</span>}
                    {job.status === "active" && <span className="rounded-full bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">Đang tuyển</span>}
                  </span>
                </span>
                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#9ba2ae] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#bd1e49]" />
              </Link>
            ))}
          </div>
        )}
        <Link href="/viec-lam" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#bd1e49] hover:underline sm:hidden" data-testid="link-home-all-jobs-mobile">
          Xem tất cả việc làm <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function FeaturedInternshipsSection() {
  const params = { limit: 7 };
  const internships = useListInternships(params, { query: { queryKey: getListInternshipsQueryKey(params) } });
  const rows = internships.data ?? [];

  return (
    <section className="flex items-center bg-white py-12 sm:py-14 lg:min-h-[715px]" aria-labelledby="home-internships-title" data-testid="section-home-internships">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#3959a8]">Dành cho sinh viên</p>
            <h2 id="home-internships-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-[#182338] sm:text-3xl">Thực tập hấp dẫn</h2>
            <p className="mt-1 text-sm text-[#778195]">Khám phá vị trí và thông tin thực tập được đăng trên hệ thống.</p>
          </div>
          <Link href="/thuc-tap" className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-[#bd1e49] hover:underline sm:inline-flex" data-testid="link-home-all-internships">
            Xem tất cả <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {internships.isLoading ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4" aria-label="Đang tải thực tập">
            {[0, 1, 2, 3, 4, 5, 6].map(index => <div key={index} className="h-36 animate-pulse rounded-xl border border-[#e6e8ed] bg-white" />)}
          </div>
        ) : internships.isError ? (
          <CatalogNotice message="Chưa tải được danh sách thực tập." retry={() => void internships.refetch()} />
        ) : rows.length === 0 ? (
          <CatalogNotice message="Hiện chưa có vị trí thực tập để hiển thị." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {rows.slice(0, 7).map((item: Internship) => (
              <Link key={item.id} href={`/thuc-tap/${item.id}`} className="group flex min-h-36 flex-col rounded-xl border border-[#e6e8ed] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#b9c8ed] hover:shadow-md" data-testid={`card-home-internship-${item.id}`}>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf2ff] text-sm font-bold text-[#3959a8]">{item.companyName?.[0] ?? "T"}</span>
                <span className="mt-3 line-clamp-2 text-sm font-bold text-[#202b40] group-hover:text-[#3959a8]">{item.title}</span>
                <span className="mt-1 truncate text-xs text-[#778195]">{item.companyName || "Đơn vị đăng tuyển chưa cập nhật"}</span>
                <span className="mt-auto flex flex-wrap gap-2 pt-3 text-[10px]">
                  {item.duration && <span className="rounded-full bg-[#f2f4f7] px-2 py-1 text-[#697487]">{item.duration}</span>}
                  {item.status === "active" && <span className="rounded-full bg-blue-50 px-2 py-1 font-semibold text-blue-700">Đang tuyển</span>}
                </span>
              </Link>
            ))}
          </div>
        )}
        <Link href="/thuc-tap" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#bd1e49] hover:underline sm:hidden" data-testid="link-home-all-internships-mobile">
          Xem tất cả vị trí thực tập <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function SuccessStoriesSection({ testimonials, loading }: {
  testimonials: WebsiteTestimonial[] | undefined;
  loading: boolean;
}) {
  const stories = getApprovedHomeTestimonials(testimonials);
  return (
    <section className="flex items-center bg-[#f7f8fa] py-12 sm:py-14 lg:min-h-[519px]" aria-labelledby="home-stories-title" data-testid="section-home-stories">
      <div className="mx-auto w-full max-w-7xl px-4">
        <div className="mb-8 text-center">
          <h2 id="home-stories-title" className="font-display text-2xl font-bold tracking-tight text-[#182338] sm:text-3xl">Chia sẻ từ cộng đồng</h2>
          <p className="mt-2 text-sm text-[#778195]">
            {stories.length > 0 ? "Chỉ đăng tải chia sẻ đã được xác minh và đồng ý công khai." : "CareerConnect kết nối người học, doanh nghiệp và trường học."}
          </p>
        </div>
        {loading ? (
          <p className="rounded-xl border border-[#e7e9ee] bg-white px-5 py-8 text-center text-sm text-[#778195]" role="status">Đang tải nội dung đã duyệt…</p>
        ) : stories.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {stories.map((story, index) => (
              <figure key={story.id} className="flex min-h-[220px] flex-col rounded-xl border border-[#e7e9ee] bg-white p-5 shadow-[0_6px_20px_-18px_rgba(22,32,51,.4)]">
                <span aria-hidden="true" className="font-display text-3xl leading-6 text-[#bd1e49]">“</span>
                <blockquote className="mt-3 flex-1 text-sm leading-6 text-[#4e596d]">{story.quote}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-[#edf0f4] pt-4">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${index % 2 === 0 ? "bg-[#fff0e7] text-[#c2582d]" : "bg-[#eaf2ff] text-[#4165ad]"}`}>
                    {story.name.trim().slice(0, 1).toLocaleUpperCase("vi")}
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#202b40]">{story.name}</span>
                    {story.role && <span className="mt-1 block text-[10px] text-[#7b8494]">{story.role}</span>}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[#e7e9ee] bg-white px-5 py-8 text-center shadow-[0_6px_20px_-18px_rgba(22,32,51,.4)]" data-testid="home-stories-empty">
            <p className="text-sm font-semibold text-[#34425a]">CareerConnect kết nối cơ hội học tập và nghề nghiệp.</p>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-[#778195]">Khi có chia sẻ với nguồn xác minh và sự đồng ý công khai, nội dung sẽ được đăng tại đây.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function TrustedCompaniesStrip({ companies }: { companies: CompanyPreview[] }) {
  const displayCompanies = companies.slice(0, 8);
  return (
    <section className="flex items-center border-y border-[#eceef2] bg-[#fbfbfc] py-10 lg:min-h-[208px]" aria-labelledby="home-trusted-title" data-testid="section-home-trusted">
      <div className="mx-auto w-full max-w-7xl px-4 text-center">
        <h2 id="home-trusted-title" className="text-xs font-semibold tracking-wide text-[#7b8494] sm:text-sm">Tin tưởng bởi các doanh nghiệp hàng đầu</h2>
        {displayCompanies.length > 0 ? (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 sm:gap-x-12">
            {displayCompanies.map((company) => (
              <span key={company.id} className="flex max-w-[190px] items-center gap-2 text-sm font-bold tracking-tight text-[#596477]">
                {company.logo && <img src={company.logo} alt="" loading="lazy" className="h-7 w-8 shrink-0 object-contain" />}
                <span className="line-clamp-1">{company.name}</span>
              </span>
            ))}
          </div>
        ) : <p className="mt-6 text-xs text-[#929aaa]">Các doanh nghiệp đồng hành cùng CareerConnect.vn</p>}
      </div>
    </section>
  );
}

function FeaturedCompaniesSection({ companies, loading, error, retry }: {
  companies: CompanyPreview[];
  loading: boolean;
  error: boolean;
  retry: () => void;
}) {
  return (
    <section className="flex items-center bg-white py-12 sm:py-14 lg:min-h-[591px]" aria-labelledby="home-companies-title" data-testid="section-home-companies">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#778195]">Danh bạ nền tảng</p>
            <h2 id="home-companies-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-[#182338] sm:text-3xl">Doanh nghiệp trong danh bạ</h2>
            <p className="mt-1 text-sm text-[#778195]">Hồ sơ doanh nghiệp hiện có trong danh bạ CareerConnect.vn.</p>
          </div>
          <Link href="/doanh-nghiep" className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-[#bd1e49] hover:underline sm:inline-flex" data-testid="link-home-all-companies">
            Mở danh bạ <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" aria-label="Đang tải doanh nghiệp">
            {[0, 1, 2, 3, 4, 5].map(index => <div key={index} className="h-20 animate-pulse rounded-xl border border-[#e6e8ed] bg-[#f7f8fa]" />)}
          </div>
        ) : error ? (
          <CatalogNotice message="Chưa tải được danh bạ doanh nghiệp." retry={retry} />
        ) : companies.length === 0 ? (
          <CatalogNotice message="Danh bạ doanh nghiệp chưa có hồ sơ để hiển thị." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {companies.slice(0, 6).map((company) => (
              <Link key={company.id} href={`/doanh-nghiep/${company.id}`} className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#e6e8ed] bg-white p-4 transition hover:border-[#d796a7] hover:shadow-sm" data-testid={`card-home-company-${company.id}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f9edf0] text-[#bd1e49]"><Building2 className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[#202b40] group-hover:text-[#bd1e49]">{company.name}</span>
                  <span className="mt-1 block truncate text-[10px] text-[#7b8494]">{[company.industry, company.province].filter(Boolean).join(" · ") || "Hồ sơ doanh nghiệp"}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
        <Link href="/doanh-nghiep" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#bd1e49] hover:underline sm:hidden" data-testid="link-home-all-companies-mobile">
          Mở danh bạ doanh nghiệp <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function CatalogNotice({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="rounded-xl border border-[#e6e8ed] bg-white p-5 text-sm text-[#596477]" role="status">
      <p>{message}</p>
      {retry && (
        <button type="button" onClick={retry} className="mt-3 inline-flex items-center gap-2 font-semibold text-[#bd1e49] hover:underline" data-testid="button-home-retry-catalog">
          <RefreshCw className="h-3.5 w-3.5" /> Thử tải lại
        </button>
      )}
    </div>
  );
}

function CompanyTourSection({ enabled, companies, loading, error }: {
  enabled: boolean;
  companies: CompanyPreview[];
  loading: boolean;
  error: boolean;
}) {
  if (!enabled) return null;

  const steps = [
    { number: "1", role: "Doanh nghiệp", action: "Tạo Company Tour", color: "bg-rose-500" },
    { number: "2", role: "CareerConnect", action: "Kiểm duyệt & Phân phối", color: "bg-amber-500" },
    { number: "3", role: "Trường học", action: "Mở đăng ký sinh viên", color: "bg-violet-500" },
    { number: "4", role: "Sinh viên", action: "Đăng ký & Được duyệt", color: "bg-blue-500" },
    { number: "5", role: "Kết quả", action: "Tour → Thực tập → Tuyển dụng", color: "bg-emerald-500" },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-[#030817] py-12 text-white sm:py-14 lg:min-h-[923px] lg:pb-14 lg:pt-20" aria-labelledby="tour-heading" data-testid="section-home-company-tour">
      <div aria-hidden="true" className="absolute right-[-8rem] top-[-5rem] -z-10 h-[24rem] w-[24rem] rounded-full bg-cyan-500/[.06] blur-3xl" />
      <div aria-hidden="true" className="absolute bottom-[-7rem] left-[-5rem] -z-10 h-[20rem] w-[20rem] rounded-full bg-violet-500/[.08] blur-3xl" />
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-500/20 bg-teal-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-teal-300">
            <Camera className="h-3 w-3" /> Campus Engagement Marketplace
          </span>
          <h2 id="tour-heading" className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Company Tour — <span className="bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">Cầu nối 3 bên</span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-400">
            Doanh nghiệp tiếp cận sinh viên chất lượng cao. Trường học nâng cao tỷ lệ việc làm. Sinh viên trải nghiệm thực tế trước khi quyết định.
          </p>
        </div>

        <ol className="mx-auto mt-8 grid max-w-4xl gap-4 md:grid-cols-5 md:gap-1" aria-label="Các bước Company Tour">
          {steps.map((step, index) => (
            <li key={step.number} className="relative flex flex-col items-center text-center">
              {index > 0 && <span aria-hidden="true" className="absolute right-1/2 top-4 hidden h-px w-full bg-gradient-to-r from-slate-700 to-slate-600 md:block" />}
              <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full ${step.color} text-xs font-extrabold text-white shadow-lg`}>{step.number}</span>
              <span className="mt-2 text-[10px] text-slate-400">{step.role}</span>
              <span className="mt-0.5 max-w-[150px] text-xs font-semibold leading-4 text-white">{step.action}</span>
            </li>
          ))}
        </ol>

        <div className="mt-8">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-teal-300">Khám phá</p>
              <h3 className="mt-1 text-sm font-semibold text-white">Doanh nghiệp trên nền tảng</h3>
            </div>
            <Link href="/doanh-nghiep" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-300 hover:text-teal-200" data-testid="link-home-company-directory">
              Mở danh bạ <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <div className="grid gap-3 md:grid-cols-3" aria-label="Đang tải doanh nghiệp">
              {[0, 1, 2].map(index => <div key={index} className="h-32 animate-pulse rounded-xl border border-slate-700 bg-slate-800/60" />)}
            </div>
          ) : error ? (
            <p className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-sm text-slate-300" role="status">Chưa tải được danh bạ doanh nghiệp lúc này.</p>
          ) : companies.length === 0 ? (
            <p className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-sm text-slate-300" role="status">Danh bạ doanh nghiệp chưa có nội dung để hiển thị.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {companies.slice(0, 3).map((company, index) => {
                const accents = ["from-cyan-500 to-blue-500", "from-slate-400 to-slate-600", "from-blue-700 to-indigo-500"];
                return (
                  <Link key={company.id} href={`/doanh-nghiep/${company.id}`} className="group overflow-hidden rounded-xl border border-slate-700/70 bg-slate-900/80 transition hover:-translate-y-0.5 hover:border-teal-500/50 hover:shadow-xl" data-testid={`link-home-company-${company.id}`}>
                    <div className={`h-1 bg-gradient-to-r ${accents[index % accents.length]}`} />
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-white group-hover:text-teal-200">{company.name}</h4>
                          <p className="mt-1 truncate text-xs text-slate-400">{company.industry || "Doanh nghiệp"}{company.province ? ` · ${company.province}` : ""}</p>
                        </div>
                        <Building2 className="h-5 w-5 shrink-0 text-teal-300" />
                      </div>
                      <span className="mt-5 inline-flex items-center gap-1 text-[10px] font-medium text-slate-300">Xem hồ sơ doanh nghiệp <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" /></span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link href="/tham-quan" className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-600 px-5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-teal-400 hover:bg-slate-800" data-testid="link-home-all-company-tours">
            Xem Company Tour <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}