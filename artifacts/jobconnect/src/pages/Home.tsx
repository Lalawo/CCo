import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  ArrowRight, ArrowUpRight, Award, BadgeCheck, BarChart3, BookOpen, BriefcaseBusiness, Building2, Calculator, Camera,
  ChevronRight, Clock, Compass, Factory, FileText, Flame, GraduationCap, Hammer, Headphones, Landmark, Laptop, MapPin,
  Megaphone, Palette, Plane, RefreshCw, Route, Scale, School, Search, ShieldCheck, Sparkles, Target, Truck, UserRound,
  Users, Wallet,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQueries } from "@tanstack/react-query";
import PublicLayout from "@/components/layout/PublicLayout";
import {
  useGetPublishedWebsite,
  useGetDashboardStats,
  getGetDashboardStatsQueryKey,
  useListCompanies,
  getListCompaniesQueryKey,
  type WebsiteTestimonial,
} from "@workspace/api-client-react";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { api, toQuery, type PostingSummary, type SearchParams, type SearchResult } from "@/recruitment/api";
import { useJobSearch, useMeta } from "@/recruitment/api";
import { formatSalary, postingHref, timeAgo, WORK_MODE_LABEL } from "@/recruitment/shared";
import { sortedPosts, findCategory, formatBlogDate } from "@/data/blog";
import {
  getApprovedHomeTestimonials,
  getHomepageHeroContent,
  HOME_CAREER_JOURNEY,
  HOME_FEATURED_PROVINCES,
  HOME_QUICK_ENTRIES,
  HOME_ROLE_PATHS,
  HOME_TOOLS,
} from "./home-content";

const BRAND = "#c51e4b";
const CONTAINER = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";
const sampleless = (name: string | null | undefined) => (name ?? "").replace(/^\[Mẫu\]\s*/, "");

type StatKey = "totalJobs" | "totalInternships" | "totalCompanies" | "totalSchools";

export default function Home() {
  const { data: features } = useSiteFeatures();
  const website = useGetPublishedWebsite();
  const stats = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey() } });
  const companyParams = { limit: 12 };
  const companies = useListCompanies(companyParams, { query: { queryKey: getListCompaniesQueryKey(companyParams) } });
  const statValue = (key: StatKey) =>
    stats.isLoading ? "…" : stats.isError ? "—" : stats.data?.[key]?.toLocaleString("vi-VN") ?? "—";

  return (
    <PublicLayout>
      <div className="overflow-hidden bg-white text-[#172235]">
        <HeroSection heroContent={getHomepageHeroContent(website.data?.document.home)} statValue={statValue} />
        <RolePathsSection />
        <FeaturedPostingsSection />
        <IndustriesSection />
        <CareerJourneySection />
        <ToolsSection />
        <AdmissionsSection schoolCount={statValue("totalSchools")} />
        <CompanyTourSection enabled={features?.companyTourVisible === true} />
        <CompaniesSection companies={companies.data ?? []} loading={companies.isLoading} error={companies.isError} retry={() => void companies.refetch()} />
        <BlogSection />
        <SuccessStoriesSection testimonials={website.data?.document.testimonials} />
        <PartnerCtaSection />
      </div>
    </PublicLayout>
  );
}

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

function SectionHeading({ eyebrow, title, description, action, id, center }: {
  eyebrow?: string; title: string; description?: string; action?: { label: string; href: string; testId: string }; id: string; center?: boolean;
}) {
  return (
    <div className={`mb-8 flex flex-col gap-3 ${center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}>
      <div className={center ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#bd1e49]">{eyebrow}</p>}
        <h2 id={id} className="mt-2 font-display text-[26px] font-bold leading-tight tracking-[-.03em] text-[#141d2f] sm:text-[32px]">{title}</h2>
        {description && <p className="mt-2 text-[15px] leading-6 text-[#667085]">{description}</p>}
      </div>
      {action && (
        <Link href={action.href} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#bd1e49] hover:underline" data-testid={action.testId}>
          {action.label} <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function CatalogNotice({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#d9dde5] bg-white p-6 text-center text-sm text-[#596477]" role="status">
      <p>{message}</p>
      {retry && (
        <button type="button" onClick={retry} className="mt-3 inline-flex items-center gap-2 font-semibold text-[#bd1e46] hover:underline" data-testid="button-home-retry-catalog">
          <RefreshCw className="h-3.5 w-3.5" /> Thử tải lại
        </button>
      )}
    </div>
  );
}

function Monogram({ name, logo, className = "h-12 w-12 text-base" }: { name: string; logo?: string | null; className?: string }) {
  if (logo) return <img src={logo} alt="" loading="lazy" className={`${className} shrink-0 rounded-xl border border-[#edf0f4] bg-white object-contain p-1`} />;
  const letter = sampleless(name).trim().split(/\s+/).filter((word) => !/^(công|ty|tnhh|cổ|phần|cp|jsc)$/i.test(word))[0]?.[0]?.toLocaleUpperCase("vi") ?? "C";
  const palette = ["bg-rose-50 text-rose-700", "bg-sky-50 text-sky-700", "bg-amber-50 text-amber-700", "bg-violet-50 text-violet-700", "bg-emerald-50 text-emerald-700", "bg-slate-100 text-slate-700"];
  const tone = palette[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % palette.length];
  return <span aria-hidden className={`${className} flex shrink-0 items-center justify-center rounded-xl font-display font-bold ${tone}`}>{letter}</span>;
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

const QUICK_ENTRY_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  jobs: BriefcaseBusiness, internships: GraduationCap, scores: BarChart3, quiz: Sparkles,
};

function HeroSection({ heroContent, statValue }: {
  heroContent: ReturnType<typeof getHomepageHeroContent>;
  statValue: (key: StatKey) => string;
}) {
  const [, navigate] = useLocation();
  const meta = useMeta();
  const [searchQuery, setSearchQuery] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const provinces = useMemo(() => {
    const all = meta.data?.provinces ?? [];
    const featured = HOME_FEATURED_PROVINCES.map((name) => all.find((p) => p.name === name)).filter((p): p is NonNullable<typeof p> => Boolean(p));
    const rest = all.filter((p) => !featured.includes(p)).sort((a, b) => a.name.localeCompare(b.name, "vi"));
    return { featured, rest };
  }, [meta.data]);

  return (
    <section className="relative isolate overflow-hidden bg-[#0b1220] text-white" aria-labelledby="home-hero-title" data-testid="section-home-hero">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_85%_-10%,rgba(197,30,75,.35),transparent),radial-gradient(40rem_26rem_at_-10%_110%,rgba(99,102,241,.25),transparent)]" />
      <div aria-hidden className="absolute inset-0 -z-10 opacity-[.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

      <div className={`${CONTAINER} grid items-center gap-10 py-14 sm:py-16 lg:grid-cols-[1.25fr_1fr] lg:gap-14 lg:py-20`}>
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.06] px-3 py-1.5 text-xs font-semibold text-white/85">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Tuyển sinh · Thực tập · Việc làm trên một nền tảng
          </span>
          <h1 id="home-hero-title" className="mt-6 font-display text-[40px] font-extrabold leading-[1.05] tracking-[-.045em] sm:text-6xl">
            {heroContent.title}
            <br />
            <span className="bg-gradient-to-r from-[#ff5a7e] via-[#ff7a68] to-[#ffb44a] bg-clip-text text-transparent">{heroContent.accent}</span>
          </h1>
          {heroContent.subtitle && <p className="mt-5 max-w-xl whitespace-pre-line text-[15px] leading-7 text-[#b9c2d3] sm:text-base">{heroContent.subtitle}</p>}

          <form
            className="mt-8 rounded-2xl bg-white p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)]"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              const params = new URLSearchParams();
              if (searchQuery.trim()) params.set("q", searchQuery.trim());
              if (provinceId) params.set("tinh", provinceId);
              navigate(`/viec-lam${params.size ? `?${params.toString()}` : ""}`);
            }}
          >
            <div className="flex flex-col gap-2 md:flex-row">
              <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-3 text-[#354055]">
                <Search className="h-5 w-5 shrink-0" style={{ color: BRAND }} />
                <span className="sr-only">Từ khóa</span>
                <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Vị trí, kỹ năng, tên công ty…" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#98a2b3]" aria-label="Vị trí, kỹ năng, tên công ty" data-testid="input-home-search" />
              </label>
              <label className="flex items-center gap-2 rounded-xl border-t border-[#eef0f4] px-3 py-3 text-[#354055] md:w-56 md:border-l md:border-t-0">
                <MapPin className="h-4 w-4 shrink-0 text-[#7c8799]" />
                <span className="sr-only">Tỉnh thành</span>
                <select value={provinceId} onChange={(event) => setProvinceId(event.target.value)} className={`w-full min-w-0 bg-transparent text-sm outline-none ${provinceId ? "text-[#26334a]" : "text-[#98a2b3]"}`} aria-label="Tỉnh thành" data-testid="select-home-province">
                  <option value="">Tất cả tỉnh thành</option>
                  {provinces.featured.length > 0 && <optgroup label="Phổ biến">{provinces.featured.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
                  {provinces.rest.length > 0 && <optgroup label="Tỉnh thành khác">{provinces.rest.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
                </select>
              </label>
              <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-7 text-sm font-bold text-white transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ backgroundColor: BRAND }} data-testid="button-home-search">
                Tìm việc <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          {heroContent.searchSuggestions.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/60">
              <span className="font-semibold text-white/75">Tìm nhiều:</span>
              {heroContent.searchSuggestions.map((term, index) => (
                <Link key={`${term}-${index}`} href={`/viec-lam?q=${encodeURIComponent(term)}`} className="rounded-full border border-white/15 bg-white/[.04] px-3 py-1 text-white/80 transition hover:border-white/40 hover:text-white" data-testid={`link-home-search-suggestion-${index}`}>
                  {term}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[.04] p-4 backdrop-blur-sm sm:p-5">
          <p className="px-1 text-xs font-semibold uppercase tracking-[.16em] text-white/55">Bắt đầu nhanh</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {HOME_QUICK_ENTRIES.map((entry) => {
              const Icon = QUICK_ENTRY_ICONS[entry.id] ?? ArrowUpRight;
              return (
                <Link key={entry.id} href={entry.href} className="group rounded-2xl border border-white/10 bg-white/[.05] p-4 transition hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[.09]" data-testid={`link-home-quick-${entry.id}`}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff5a7e] to-[#c51e4b] text-white shadow-lg shadow-rose-900/40"><Icon className="h-5 w-5" /></span>
                  <span className="mt-3 flex items-center gap-1 text-[15px] font-bold text-white">{entry.label}<ArrowUpRight className="h-4 w-4 opacity-0 transition group-hover:opacity-100" /></span>
                  <span className="mt-1 block text-xs leading-5 text-white/60">{entry.hint}</span>
                </Link>
              );
            })}
          </div>
          <dl className="mt-4 grid grid-cols-4 divide-x divide-white/10 rounded-2xl border border-white/10 bg-black/20 py-3 text-center">
            {([
              ["totalJobs", "Việc làm"],
              ["totalInternships", "Thực tập"],
              ["totalCompanies", "Doanh nghiệp"],
              ["totalSchools", "Trường"],
            ] as Array<[StatKey, string]>).map(([key, label]) => (
              <div key={key} className="px-1" data-testid={`home-hero-stat-${key}`}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-lg font-bold leading-6 text-white sm:text-xl">{statValue(key)}</dd>
                <dd className="mt-0.5 text-[11px] text-white/55">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Who are you?                                                        */
/* ------------------------------------------------------------------ */

const ROLE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  pupil: BookOpen, student: GraduationCap, professional: UserRound, employer: Building2, school: School,
};

function RolePathsSection() {
  return (
    <section className="bg-white py-14 sm:py-16" aria-labelledby="home-roles-title" data-testid="section-home-roles">
      <div className={CONTAINER}>
        <SectionHeading id="home-roles-title" center eyebrow="Dành cho mọi chặng đường" title="Bạn đang ở giai đoạn nào?" description="Mỗi nhóm người dùng có một lối vào riêng, cùng dùng chung dữ liệu trường học, doanh nghiệp và việc làm." />
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 sm:grid-cols-2 lg:grid-cols-5">
          {HOME_ROLE_PATHS.map((role) => {
            const Icon = ROLE_ICONS[role.id] ?? UserRound;
            return (
              <article key={role.id} className={`group flex w-[80%] shrink-0 snap-start flex-col rounded-2xl border border-[#e8ebf0] sm:w-auto ${role.tone.bg} p-5 transition ${role.tone.ring} hover:shadow-[0_16px_40px_-26px_rgba(20,31,52,.45)]`} data-testid={`card-home-role-${role.id}`}>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${role.tone.icon} text-white`}><Icon className="h-5 w-5" /></span>
                <p className={`mt-4 text-[11px] font-bold uppercase tracking-[.14em] ${role.tone.text}`}>{role.label}</p>
                <h3 className="mt-1 font-display text-lg font-bold leading-snug text-[#141d2f]">{role.title}</h3>
                <p className="mt-2 flex-1 text-[13px] leading-5 text-[#5d6779]">{role.description}</p>
                <ul className="mt-4 space-y-1.5 border-t border-black/5 pt-3">
                  {role.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#2b364b] hover:text-[#bd1e46]">
                        {link.label} <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={role.cta.href} className="inline-flex items-center gap-1.5 pt-4 text-[13px] font-bold text-[#141d2f] hover:text-[#bd1e46]" data-testid={`link-home-role-cta-${role.id}`}>
                  {role.cta.label} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Featured postings (recruitment v2 catalogue)                        */
/* ------------------------------------------------------------------ */

const POSTING_TABS: Array<{ id: string; label: string; params: SearchParams; more: string }> = [
  { id: "newest", label: "Mới nhất", params: { sort: "newest", kind: "job" }, more: "/viec-lam?sap-xep=newest" },
  { id: "salary", label: "Lương cao", params: { sort: "salary_desc", kind: "job" }, more: "/viec-lam?sap-xep=salary_desc" },
  { id: "internship", label: "Thực tập", params: { sort: "newest", kind: "internship" }, more: "/thuc-tap" },
  { id: "fresher", label: "Cho người mới", params: { sort: "newest", levels: ["fresher", "intern"] }, more: "/viec-lam?cap-bac=fresher" },
  { id: "remote", label: "Từ xa / Hybrid", params: { sort: "newest", workModes: ["remote", "hybrid"] }, more: "/viec-lam?hinh-thuc=remote,hybrid" },
];

function FeaturedPostingsSection() {
  const [tabId, setTabId] = useState(POSTING_TABS[0].id);
  const tab = POSTING_TABS.find((item) => item.id === tabId) ?? POSTING_TABS[0];
  const result = useJobSearch({ ...tab.params, pageSize: 9 });
  const rows = result.data?.items ?? [];

  return (
    <section className="bg-[#f6f7f9] py-14 sm:py-16" aria-labelledby="home-jobs-title" data-testid="section-home-jobs">
      <div className={CONTAINER}>
        <SectionHeading id="home-jobs-title" eyebrow="Cơ hội đang mở" title="Việc làm nổi bật" description="Tin đã được kiểm duyệt, cập nhật trực tiếp từ doanh nghiệp và nhà trường." action={{ label: "Xem tất cả việc làm", href: tab.more, testId: "link-home-all-jobs" }} />
        <div className="-mx-5 mb-6 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Lọc việc làm nổi bật">
          <div className="flex w-max gap-2">
            {POSTING_TABS.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={item.id === tabId} onClick={() => setTabId(item.id)} className={`whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-semibold transition ${item.id === tabId ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-[#dfe3ea] bg-white text-[#475467] hover:border-[#c51e4b] hover:text-[#bd1e46]"}`} data-testid={`tab-home-jobs-${item.id}`}>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {result.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Đang tải việc làm">
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-[148px] animate-pulse rounded-2xl border border-[#e6e8ed] bg-white" />)}
          </div>
        ) : result.isError ? (
          <CatalogNotice message="Chưa tải được danh sách việc làm." retry={() => void result.refetch()} />
        ) : rows.length === 0 ? (
          <CatalogNotice message="Chưa có tin phù hợp với bộ lọc này. Hãy thử nhóm khác hoặc xem toàn bộ việc làm." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((posting, index) => <div key={posting.publicId} className={index >= 5 ? "hidden md:contents" : "contents"}><PostingTile posting={posting} /></div>)}
          </div>
        )}
      </div>
    </section>
  );
}

function PostingTile({ posting }: { posting: PostingSummary }) {
  const owner = posting.companyName || posting.schoolName || "Đơn vị đăng tuyển";
  return (
    <Link href={postingHref(posting)} className="group relative flex min-w-0 flex-col rounded-2xl border border-[#e6e8ed] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#e3a3b4] hover:shadow-[0_18px_40px_-28px_rgba(32,42,62,.45)]" data-testid={`card-home-job-${posting.publicId}`}>
      <div className="flex items-start gap-3">
        <Monogram name={owner} logo={posting.companyLogo ?? posting.schoolLogo} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[15px] font-bold leading-5 text-[#141d2f] group-hover:text-[#bd1e46]">{posting.title}</p>
          <p className="mt-1 truncate text-[13px] text-[#667085]">{owner}</p>
        </div>
        {posting.featured && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-600"><Flame className="h-3 w-3" />Nổi bật</span>}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf0f3] px-2.5 py-1 font-semibold text-[#bd1e46]"><Wallet className="h-3.5 w-3.5" />{formatSalary(posting)}</span>
        {posting.provinceName && <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f4f7] px-2.5 py-1 text-[#475467]"><MapPin className="h-3.5 w-3.5" />{posting.provinceName}</span>}
        {posting.workMode !== "onsite" && <span className="rounded-full bg-sky-50 px-2.5 py-1 text-sky-700">{WORK_MODE_LABEL[posting.workMode]}</span>}
        {posting.kind === "internship" && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-violet-700">Thực tập</span>}
        <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-[#98a2b3]"><Clock className="h-3 w-3" />{timeAgo(posting.publishedAt)}</span>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Industries and provinces                                            */
/* ------------------------------------------------------------------ */

const INDUSTRY_ICONS: Array<[RegExp, ComponentType<{ className?: string }>]> = [
  [/công nghệ|phần mềm|it/i, Laptop], [/kế toán|kiểm toán/i, Calculator], [/marketing|truyền thông/i, Megaphone],
  [/kinh doanh|bán hàng/i, BarChart3], [/nhân sự/i, Users], [/tài chính|ngân hàng/i, Landmark], [/sản xuất|kỹ thuật/i, Factory],
  [/logistics|chuỗi cung ứng|vận tải/i, Truck], [/du lịch|nhà hàng|khách sạn/i, Plane], [/giáo dục|đào tạo/i, GraduationCap],
  [/thiết kế|sáng tạo/i, Palette], [/khách hàng/i, Headphones], [/luật|pháp lý/i, Scale], [/xây dựng/i, Hammer],
];
const industryIcon = (label: string) => INDUSTRY_ICONS.find(([pattern]) => pattern.test(label))?.[1] ?? BriefcaseBusiness;

function IndustriesSection() {
  const meta = useMeta();
  const industries = (meta.data?.industries ?? []).slice(0, 12);
  const counts = useQueries({
    queries: industries.map((industry) => ({
      queryKey: ["v2", "home-industry-count", industry.id],
      queryFn: () => api<SearchResult>(`/job-postings${toQuery({ industryIds: [industry.id], pageSize: 1 })}`),
      staleTime: 300_000,
    })),
  });
  // Industries with open postings first, once every count has arrived (keeps the grid from jumping).
  const allCounted = counts.length > 0 && counts.every((entry) => entry.data);
  const ranked = industries
    .map((industry, index) => ({ industry, count: counts[index]?.data, order: index }))
    .sort((a, b) => (allCounted ? (b.count?.total ?? 0) - (a.count?.total ?? 0) : 0) || a.order - b.order);
  const provinces = HOME_FEATURED_PROVINCES
    .map((name) => meta.data?.provinces.find((p) => p.name === name))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <section className="bg-white py-14 sm:py-16" aria-labelledby="home-industries-title" data-testid="section-home-industries">
      <div className={CONTAINER}>
        <SectionHeading id="home-industries-title" eyebrow="Khám phá theo lĩnh vực" title="Ngành nghề nổi bật" description="Chọn lĩnh vực bạn quan tâm để xem các vị trí đang tuyển." action={{ label: "Tất cả ngành nghề", href: "/viec-lam", testId: "link-home-all-industries" }} />
        {meta.isLoading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-[88px] animate-pulse rounded-2xl bg-[#f2f4f7]" />)}
          </div>
        ) : meta.isError ? (
          <CatalogNotice message="Chưa tải được danh mục ngành nghề." retry={() => void meta.refetch()} />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {ranked.map(({ industry, count }) => {
              const Icon = industryIcon(industry.label);
              return (
                <Link key={industry.id} href={`/viec-lam?nganh=${industry.id}`} className="group flex items-center gap-3 rounded-2xl border border-[#e8ebf0] bg-white p-3 transition sm:p-4 hover:border-[#e3a3b4] hover:bg-[#fff7f9]" data-testid={`link-home-industry-${industry.slug}`}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46] transition sm:h-11 sm:w-11 group-hover:bg-[#c51e4b] group-hover:text-white"><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold leading-5 text-[#1d2939] group-hover:text-[#bd1e46]">{industry.label}</span>
                    <span className="mt-0.5 block text-xs text-[#98a2b3]">{!count ? "Xem việc làm" : count.total > 0 ? `${count.total.toLocaleString("vi-VN")}${count.totalIsCapped ? "+" : ""} việc làm` : "Đang cập nhật tin"}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {provinces.length > 0 && (
          <div className="mt-10 rounded-2xl border border-[#e8ebf0] bg-[#fafbfc] p-5 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="lg:w-64 lg:shrink-0">
                <p className="flex items-center gap-2 whitespace-nowrap font-display text-lg font-bold text-[#141d2f]"><MapPin className="h-5 w-5 text-[#bd1e46]" />Việc làm theo tỉnh thành</p>
                <p className="mt-1 text-xs text-[#667085]">Theo danh mục 34 tỉnh, thành phố mới.</p>
              </div>
              <div className="flex flex-1 flex-wrap gap-2">
                {provinces.map((province) => (
                  <Link key={province.id} href={`/viec-lam?tinh=${province.id}`} className="rounded-full border border-[#dfe3ea] bg-white px-4 py-2 text-[13px] font-medium text-[#344054] transition hover:border-[#c51e4b] hover:text-[#bd1e46]" data-testid={`link-home-province-${province.slug}`}>
                    Việc làm {province.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Lifecycle                                                           */
/* ------------------------------------------------------------------ */

function CareerJourneySection() {
  return (
    <section className="relative isolate overflow-hidden bg-[#0b1220] py-14 text-white sm:py-20" aria-labelledby="home-journey-title" data-testid="section-home-journey">
      <div aria-hidden className="absolute -right-24 top-0 -z-10 h-96 w-96 rounded-full bg-[#c51e4b]/25 blur-3xl" />
      <div aria-hidden className="absolute -left-24 bottom-0 -z-10 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
      <div className={CONTAINER}>
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#ff8aa2]">Điểm khác biệt của CareerConnect</p>
          <h2 id="home-journey-title" className="mt-2 font-display text-[28px] font-bold leading-tight tracking-[-.03em] sm:text-4xl">Đồng hành từ lúc chọn ngành đến khi thăng tiến</h2>
          <p className="mt-3 text-[15px] leading-7 text-[#b9c2d3]">Không chỉ là trang tuyển dụng. Học sinh, sinh viên và người đi làm dùng chung một hồ sơ, đi qua năm chặng của hành trình nghề nghiệp.</p>
        </div>
        <ol className="mt-10 -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 sm:grid-cols-3 lg:grid-cols-5">
          {HOME_CAREER_JOURNEY.map((item, index) => (
            <li key={item.step} className="relative w-[78%] shrink-0 snap-start sm:w-auto">
              <Link href={item.href} className="group flex h-full flex-col rounded-2xl border border-white/10 bg-white/[.04] p-5 transition hover:border-white/30 hover:bg-white/[.08] md:items-center md:text-center" data-testid={`link-home-journey-${item.step}`}>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#ff5a7e] to-[#c51e4b] font-display text-base font-bold shadow-lg shadow-rose-900/40">{item.step}</span>
                <h3 className="mt-4 font-display text-base font-bold">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-5 text-white/65">{item.description}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[13px] font-semibold text-[#ff8aa2] group-hover:text-white">{item.cta}<ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Tools                                                               */
/* ------------------------------------------------------------------ */

const TOOL_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  "gross-net": Calculator, salary: Wallet, bhxh: ShieldCheck, compass: Compass, mbti: Sparkles, holland: Target,
};

function ToolsSection() {
  return (
    <section className="bg-white py-14 sm:py-16" aria-labelledby="home-tools-title" data-testid="section-home-tools">
      <div className={CONTAINER}>
        <SectionHeading id="home-tools-title" eyebrow="Miễn phí, không cần đăng nhập" title="Công cụ cho người đi làm và người đi học" description="Tính lương, bảo hiểm theo quy định mới và khám phá bản thân qua các bài trắc nghiệm." action={{ label: "Tất cả công cụ", href: "/cong-cu", testId: "link-home-all-tools" }} />
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.id] ?? Sparkles;
            return (
              <Link key={tool.id} href={tool.href} className="group flex w-[82%] shrink-0 snap-start gap-4 rounded-2xl sm:w-auto border border-[#e8ebf0] p-5 transition hover:-translate-y-0.5 hover:border-[#e3a3b4] hover:shadow-[0_18px_40px_-30px_rgba(32,42,62,.5)]" data-testid={`link-home-tool-${tool.id}`}>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fff1f4] to-[#ffe3ea] text-[#bd1e46]"><Icon className="h-6 w-6" /></span>
                <span className="min-w-0">
                  <span className="inline-flex rounded-full bg-[#f2f4f7] px-2 py-0.5 text-[11px] font-semibold text-[#667085]">{tool.badge}</span>
                  <span className="mt-1.5 block text-[15px] font-bold text-[#141d2f] group-hover:text-[#bd1e46]">{tool.title}</span>
                  <span className="mt-1 block text-[13px] leading-5 text-[#667085]">{tool.description}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Admissions                                                          */
/* ------------------------------------------------------------------ */

const ADMISSION_LINKS: Array<{ label: string; hint: string; href: string; icon: ComponentType<{ className?: string }> }> = [
  { label: "Điểm chuẩn", hint: "Tra cứu theo trường, ngành, năm", href: "/diem-chuan", icon: BarChart3 },
  { label: "Điểm sàn", hint: "Ngưỡng nhận hồ sơ xét tuyển", href: "/diem-san", icon: Award },
  { label: "So sánh điểm chuẩn", hint: "Đặt nhiều trường cạnh nhau", href: "/so-sanh/diem-chuan", icon: Scale },
  { label: "Phương thức xét tuyển", hint: "Học bạ, thi THPT, ĐGNL…", href: "/tuyen-sinh/phuong-thuc", icon: FileText },
  { label: "Tổ hợp môn", hint: "Khối thi và ngành tương ứng", href: "/tuyen-sinh/to-hop", icon: BookOpen },
  { label: "Học bổng", hint: "Cơ hội hỗ trợ học phí", href: "/hoc-bong", icon: BadgeCheck },
];

function AdmissionsSection({ schoolCount }: { schoolCount: string }) {
  return (
    <section className="bg-gradient-to-b from-[#fffaf2] to-white py-14 sm:py-16" aria-labelledby="home-admissions-title" data-testid="section-home-admissions">
      <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center`}>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-amber-700">Dành cho học sinh THPT và phụ huynh</p>
          <h2 id="home-admissions-title" className="mt-2 font-display text-[28px] font-bold leading-tight tracking-[-.03em] text-[#141d2f] sm:text-4xl">Tuyển sinh đại học, xem trước cả cơ hội việc làm</h2>
          <p className="mt-3 text-[15px] leading-7 text-[#667085]">Thông tin tuyển sinh lấy từ trường và nguồn công bố chính thức. Bên cạnh điểm chuẩn, bạn còn thấy ngành đó đang được doanh nghiệp tuyển ra sao.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/truong-hoc" className="inline-flex items-center gap-2 rounded-full bg-[#141d2f] px-5 py-3 text-sm font-bold text-white transition hover:bg-black" data-testid="link-home-schools">
              <School className="h-4 w-4" /> Xem {schoolCount !== "—" && schoolCount !== "…" ? `${schoolCount} ` : ""}trường
            </Link>
            <Link href="/so-sanh/truong-hoc" className="inline-flex items-center gap-2 rounded-full border border-[#d0d5dd] bg-white px-5 py-3 text-sm font-semibold text-[#344054] transition hover:border-[#141d2f]" data-testid="link-home-compare-schools">
              So sánh trường <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {ADMISSION_LINKS.map(({ label, hint, href, icon: Icon }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 rounded-2xl border border-[#f0e6d6] bg-white p-4 transition hover:border-amber-300 hover:shadow-[0_14px_30px_-24px_rgba(120,80,20,.6)]" data-testid={`link-home-admission-${href.replace(/\W+/g, "-")}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition group-hover:bg-amber-500 group-hover:text-white"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-[#1d2939]">{label}</span>
                <span className="mt-0.5 block text-xs text-[#98a2b3]">{hint}</span>
              </span>
              <ChevronRight className="ml-auto h-4 w-4 text-[#c0c6d0] transition group-hover:translate-x-0.5 group-hover:text-amber-600" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Company Tour (feature flag)                                         */
/* ------------------------------------------------------------------ */

function CompanyTourSection({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  const steps = [
    { role: "Doanh nghiệp", action: "Tạo Company Tour" },
    { role: "CareerConnect", action: "Kiểm duyệt & phân phối" },
    { role: "Trường học", action: "Mở đăng ký cho sinh viên" },
    { role: "Sinh viên", action: "Đăng ký & tham quan" },
    { role: "Kết quả", action: "Tour → Thực tập → Tuyển dụng" },
  ];
  return (
    <section className="bg-[#f0fdfa] py-14" aria-labelledby="tour-heading" data-testid="section-home-company-tour">
      <div className={`${CONTAINER} grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-center`}>
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[.12em] text-teal-800"><Camera className="h-3.5 w-3.5" /> Company Tour</span>
          <h2 id="tour-heading" className="mt-3 font-display text-[28px] font-bold leading-tight tracking-[-.03em] text-[#0f2f2b]">Tham quan doanh nghiệp trước khi ứng tuyển</h2>
          <p className="mt-3 text-[15px] leading-7 text-[#47615d]">Cầu nối ba bên: doanh nghiệp giới thiệu môi trường làm việc, trường học tổ chức đoàn, sinh viên trải nghiệm thực tế.</p>
          <Link href="/tham-quan" className="mt-5 inline-flex items-center gap-2 rounded-full bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800" data-testid="link-home-all-company-tours">Xem lịch Company Tour <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <ol className="grid gap-3 sm:grid-cols-5">
          {steps.map((step, index) => (
            <li key={step.role} className="rounded-2xl border border-teal-100 bg-white p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">{index + 1}</span>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-teal-700">{step.role}</p>
              <p className="mt-1 text-[13px] font-semibold leading-5 text-[#0f2f2b]">{step.action}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Companies                                                           */
/* ------------------------------------------------------------------ */

type CompanyPreview = { id: number; name: string; industry?: string | null; province?: string | null; logo?: string | null };

function CompaniesSection({ companies, loading, error, retry }: { companies: CompanyPreview[]; loading: boolean; error: boolean; retry: () => void }) {
  return (
    <section className="bg-[#f6f7f9] py-14 sm:py-16" aria-labelledby="home-companies-title" data-testid="section-home-companies">
      <div className={CONTAINER}>
        <SectionHeading id="home-companies-title" eyebrow="Nơi làm việc" title="Doanh nghiệp đang tuyển dụng" description="Xem hồ sơ, đánh giá từ người lao động và các vị trí đang mở của từng doanh nghiệp." action={{ label: "Danh bạ doanh nghiệp", href: "/doanh-nghiep", testId: "link-home-all-companies" }} />
        {loading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-[132px] animate-pulse rounded-2xl bg-white" />)}
          </div>
        ) : error ? (
          <CatalogNotice message="Chưa tải được danh bạ doanh nghiệp." retry={retry} />
        ) : companies.length === 0 ? (
          <CatalogNotice message="Danh bạ doanh nghiệp chưa có hồ sơ để hiển thị." />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {companies.slice(0, 8).map((company, index) => (
              <Link key={company.id} href={`/doanh-nghiep/${company.id}`} className={`group ${index >= 6 ? "hidden md:flex" : "flex"} flex-col rounded-2xl border border-[#e6e8ed] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#e3a3b4] hover:shadow-[0_18px_40px_-30px_rgba(32,42,62,.5)]`} data-testid={`card-home-company-${company.id}`}>
                <Monogram name={company.name} logo={company.logo} className="h-14 w-14 text-lg" />
                <span className="mt-3 line-clamp-2 text-[14px] font-bold leading-5 text-[#141d2f] group-hover:text-[#bd1e46]">{company.name}</span>
                <span className="mt-1 truncate text-xs text-[#98a2b3]">{[company.industry, company.province].filter(Boolean).join(" · ") || "Hồ sơ doanh nghiệp"}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-[#bd1e46]">Xem việc làm <ArrowRight className="h-3 w-3" /></span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Blog                                                                */
/* ------------------------------------------------------------------ */

function BlogSection() {
  const posts = sortedPosts().slice(0, 3);
  if (!posts.length) return null;
  const [lead, ...rest] = posts;
  return (
    <section className="bg-white py-14 sm:py-16" aria-labelledby="home-blog-title" data-testid="section-home-blog">
      <div className={CONTAINER}>
        <SectionHeading id="home-blog-title" eyebrow="Cẩm nang nghề nghiệp" title="Bí quyết tìm việc, viết CV và phát triển bản thân" action={{ label: "Đọc thêm trên Blog", href: "/blog", testId: "link-home-blog" }} />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <BlogCard post={lead} large />
          <div className="grid gap-5">
            {rest.map((post) => <BlogCard key={post.slug} post={post} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function BlogCard({ post, large }: { post: ReturnType<typeof sortedPosts>[number]; large?: boolean }) {
  const category = findCategory(post.category);
  return (
    <Link href={`/blog/${post.slug}`} className={`group flex flex-col overflow-hidden rounded-2xl border border-[#e8ebf0] bg-white transition hover:border-[#e3a3b4] hover:shadow-[0_18px_40px_-30px_rgba(32,42,62,.5)] ${large ? "" : "sm:flex-row"}`} data-testid={`link-home-blog-${post.slug}`}>
      <div className={`relative flex items-end overflow-hidden bg-gradient-to-br from-[#1b2436] via-[#3b1328] to-[#c51e4b] p-5 text-white ${large ? "min-h-[220px]" : "min-h-[120px] sm:w-44 sm:shrink-0"}`}>
        <FileText aria-hidden className="absolute -right-4 -top-4 h-28 w-28 text-white/10" />
        <span className="relative rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">{category?.name ?? "Cẩm nang"}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className={`font-display font-bold leading-snug text-[#141d2f] group-hover:text-[#bd1e46] ${large ? "text-xl" : "line-clamp-2 text-[15px]"}`}>{post.title}</h3>
        {large && <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#667085]">{post.excerpt}</p>}
        <p className="mt-auto pt-3 text-xs text-[#98a2b3]">{formatBlogDate(post.publishedAt)} · {post.readMinutes} phút đọc</p>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Testimonials: shown only when approved stories exist                */
/* ------------------------------------------------------------------ */

function SuccessStoriesSection({ testimonials }: { testimonials: WebsiteTestimonial[] | undefined }) {
  const stories = getApprovedHomeTestimonials(testimonials);
  if (!stories.length) return null;
  return (
    <section className="bg-[#f6f7f9] py-14" aria-labelledby="home-stories-title" data-testid="section-home-stories">
      <div className={CONTAINER}>
        <SectionHeading id="home-stories-title" center title="Chia sẻ từ cộng đồng" description="Chỉ đăng tải chia sẻ đã được xác minh và đồng ý công khai." />
        <div className="grid gap-4 md:grid-cols-3">
          {stories.map((story) => (
            <figure key={story.id} className="flex flex-col rounded-2xl border border-[#e7e9ee] bg-white p-6">
              <span aria-hidden className="font-display text-4xl leading-6 text-[#bd1e49]">“</span>
              <blockquote className="mt-3 flex-1 text-sm leading-6 text-[#4e596d]">{story.quote}</blockquote>
              <figcaption className="mt-5 border-t border-[#edf0f4] pt-4">
                <span className="block text-sm font-bold text-[#141d2f]">{story.name}</span>
                {story.role && <span className="mt-0.5 block text-xs text-[#7b8494]">{story.role}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Partner CTA                                                         */
/* ------------------------------------------------------------------ */

function PartnerCtaSection() {
  return (
    <section className="bg-white pb-16 pt-4" aria-label="Dành cho đối tác" data-testid="section-home-cta">
      <div className={`${CONTAINER} grid gap-5 lg:grid-cols-2`}>
        <PartnerCard
          tone="from-[#c51e4b] via-[#df2450] to-[#fa741d]"
          eyebrow="Nhà tuyển dụng"
          title="Đăng tin và nhận hồ sơ ngay hôm nay"
          points={["Đăng tin miễn phí, duyệt nhanh", "Quản lý ứng viên theo từng vòng", "Tiếp cận sinh viên từ trường đối tác"]}
          primary={{ label: "Đăng tin tuyển dụng", href: "/dang-tin", testId: "link-home-cta-employer" }}
          secondary={{ label: "Tra cứu mặt bằng lương", href: "/luong" }}
          icon={<BriefcaseBusiness className="h-6 w-6" />}
        />
        <PartnerCard
          tone="from-[#111a2e] via-[#1e2a4a] to-[#3b3f9b]"
          eyebrow="Nhà trường"
          title="Đưa chương trình đào tạo đến đúng người học"
          points={["Hồ sơ trường, ngành và điểm chuẩn chính thức", "Đăng tin tuyển sinh và cơ hội thực tập", "Kết nối doanh nghiệp tuyển sinh viên"]}
          primary={{ label: "Đăng ký tài khoản trường", href: "/sign-up", testId: "link-home-cta-school" }}
          secondary={{ label: "Xem danh sách trường", href: "/truong-hoc" }}
          icon={<Route className="h-6 w-6" />}
        />
      </div>
    </section>
  );
}

function PartnerCard({ tone, eyebrow, title, points, primary, secondary, icon }: {
  tone: string; eyebrow: string; title: string; points: string[];
  primary: { label: string; href: string; testId: string }; secondary: { label: string; href: string }; icon: ReactNode;
}) {
  return (
    <div className={`relative isolate overflow-hidden rounded-3xl bg-gradient-to-br ${tone} p-7 text-white sm:p-9`}>
      <div aria-hidden className="absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">{icon}</span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[.18em] text-white/75">{eyebrow}</p>
      <h2 className="mt-1 font-display text-2xl font-bold leading-tight sm:text-[28px]">{title}</h2>
      <ul className="mt-4 space-y-2 text-sm text-white/85">
        {points.map((point) => <li key={point} className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 shrink-0" />{point}</li>)}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={primary.href} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#141d2f] transition hover:bg-white/90" data-testid={primary.testId}>{primary.label}<ArrowRight className="h-4 w-4" /></Link>
        <Link href={secondary.href} className="inline-flex items-center gap-2 rounded-full border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">{secondary.label}</Link>
      </div>
    </div>
  );
}
