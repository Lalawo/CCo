import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode, type TouchEvent as ReactTouchEvent } from "react";
import BrandAvatar from "@/components/public/BrandAvatar";
import {
  ArrowRight, Award, BadgeCheck, BarChart3, BookOpen, BriefcaseBusiness, Building2, Calculator, Camera,
  ChevronLeft, ChevronRight, Clock, Compass, Factory, FileText, Flame, GraduationCap, Hammer, Headphones, Landmark, Laptop, MapPin,
  Megaphone, Palette, Pause, Plane, Play, RefreshCw, Route, Scale, School, Search, ShieldCheck, Sparkles, Target, Truck, UserRound,
  Users, Wallet,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQueries } from "@tanstack/react-query";
import PublicLayout from "@/components/layout/PublicLayout";
import PromoBanner from "@/components/public/PromoBanner";
import { PROMO_BANNERS, type PromoBanner as PromoBannerData } from "@/data/promo-banners";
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
  getHomeHeroSlides,
  getHomepageHeroContent,
  HOME_HERO_SLIDE_MS,
  HOME_CAREER_JOURNEY,
  HOME_FEATURED_PROVINCES,
  HOME_ROLE_PATHS,
  HOME_TOOLS,
} from "./home-content";

const BRAND = "#bd1e46";
const CONTAINER = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";
const sampleless = (name: string | null | undefined) => (name ?? "").replace(/^\[Mẫu\]\s*/, "");

type StatKey = "totalJobs" | "totalInternships" | "totalCompanies" | "totalSchools" | "totalCandidates";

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
        <HeroSection heroContent={getHomepageHeroContent(website.data?.document.home)} heroImages={website.data?.document.home.heroImages} statValue={statValue} />
        <RolePathsSection />
        <FeaturedPostingsSection />
        <PromoBannerSection banner={PROMO_BANNERS.employer} />
        <IndustriesSection />
        <CareerJourneySection />
        <ToolsSection />
        <AdmissionsSection schoolCount={statValue("totalSchools")} />
        <CompanyTourSection enabled={features?.companyTourVisible === true} />
        <CompaniesSection companies={companies.data ?? []} loading={companies.isLoading} error={companies.isError} retry={() => void companies.refetch()} />
        <PromoBannerSection banner={PROMO_BANNERS.quiz} />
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

/** Renders `*words*` as an italic serif accent, so headings read with a little rhythm. */
export function Accent({ text, tone = "text-[#bd1e46]" }: { text: string; tone?: string }) {
  return <>{text.split(/(\*[^*]+\*)/).map((part, index) => part.startsWith("*") && part.endsWith("*")
    ? <span key={index} className={`cc-accent cc-brush ${tone}`}>{part.slice(1, -1)}</span>
    : <span key={index}>{part}</span>)}</>;
}

function Eyebrow({ children, tone = "text-[#bd1e46]", center }: { children: ReactNode; tone?: string; center?: boolean }) {
  return (
    <p className={`inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.2em] ${tone}`}>
      <span aria-hidden className="h-px w-7 bg-current opacity-60" />{children}{center && <span aria-hidden className="h-px w-7 bg-current opacity-60" />}
    </p>
  );
}

function SectionHeading({ eyebrow, title, description, action, id, center }: {
  eyebrow?: string; title: string; description?: string; action?: { label: string; href: string; testId: string }; id: string; center?: boolean;
}) {
  return (
    <div className={`mb-6 flex flex-col gap-3 sm:mb-10 sm:gap-4 ${center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}>
      <div className="max-w-2xl">
        {eyebrow && <Eyebrow center={center}>{eyebrow}</Eyebrow>}
        <h2 id={id} aria-label={title.replace(/\*/g, "")} className="mt-2.5 font-display text-[25px] font-bold leading-[1.2] sm:mt-3 sm:leading-[1.15] tracking-[-.035em] text-[#0f1a33] sm:text-[38px]"><Accent text={title} /></h2>
        {description && <p className="mt-2 text-sm leading-6 text-[#5f6b80] sm:mt-3 sm:text-[15px] sm:leading-7">{description}</p>}
      </div>
      {action && (
        <Link href={action.href} className="group inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[#f3d3dc] bg-white/80 px-4 py-2 text-[13px] sm:self-auto sm:text-sm font-semibold text-[#8e1a3b] shadow-sm transition hover:border-[#bd1e46] hover:bg-[#bd1e46] hover:text-white" data-testid={action.testId}>
          {action.label} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Soft floating shapes that give a section depth without competing with content. */
function Decor({ variant = "light" }: { variant?: "light" | "warm" }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className={`cc-float absolute -left-24 top-10 h-72 w-72 rounded-full blur-3xl ${variant === "warm" ? "bg-[#ff8aa2]/30" : "bg-[#e0264f]/15"}`} />
      <div className="cc-float absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-[#ff8aa2]/15 blur-3xl [animation-delay:-4s]" />
      <svg className="absolute right-[6%] top-12 hidden h-40 w-40 text-[#bd1e46]/10 lg:block" viewBox="0 0 160 160" fill="none"><circle cx="80" cy="80" r="78" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 8" /><circle cx="80" cy="80" r="52" stroke="currentColor" strokeWidth="1.5" /></svg>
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
  return <BrandAvatar name={sampleless(name)} src={logo} className={className.replace(/text-\S+/g, "")} />;
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function HeroSection({ heroContent, heroImages, statValue }: {
  heroContent: ReturnType<typeof getHomepageHeroContent>;
  heroImages: string[] | undefined;
  statValue: (key: HeroStatKey) => string;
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
  const slides = useMemo(() => getHomeHeroSlides(heroContent, heroImages), [heroContent.title, heroContent.accent, heroContent.subtitle, heroImages]);
  const slider = useHeroSlider(slides.length);

  return (
    <section
      className="relative isolate flex flex-col overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-5 text-white"
      aria-labelledby="home-hero-title"
      data-testid="section-home-hero"
      onMouseEnter={() => slider.setHovered(true)}
      onMouseLeave={() => slider.setHovered(false)}
      onFocusCapture={() => slider.setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) slider.setFocused(false); }}
    >
      {/* One picture per slide, cross-fading; the active one drifts slowly so the hero never feels static. */}
      {slides.map((slide, index) => (
        <div key={slide.id} aria-hidden className={`cc-hero-image pointer-events-none absolute inset-0 -z-20 hidden transition-opacity lg:block duration-1000 ${index === slider.index ? "is-active opacity-100" : "opacity-0"}`} data-testid={`home-hero-image-${slide.id}`}>
          <img src={slide.image} alt="" loading={index === 0 ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover object-right" />
        </div>
      ))}
      {/* Keeps the words readable on any picture: dark on the text side, lighter where the picture shows. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden lg:block lg:bg-[linear-gradient(90deg,rgba(2,6,23,.92)_0%,rgba(2,6,23,.78)_34%,rgba(2,6,23,.25)_60%,rgba(2,6,23,0)_80%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-slate-950/85 to-transparent" />

      <div className="relative z-10 mx-auto w-full max-w-6xl pb-16 pt-6 sm:pb-24 sm:pt-10 lg:pb-28 lg:pt-16">
        <div className="grid text-center md:grid-cols-[1.08fr_.92fr] md:items-center md:gap-x-6 md:text-left lg:block lg:text-center">
          <div
            className="relative min-w-0 lg:max-w-[540px] lg:text-left"
            role="region"
            aria-roledescription="carousel"
            aria-label="Giới thiệu CareerConnect"
            onTouchStart={slider.onTouchStart}
            onTouchEnd={slider.onTouchEnd}
            data-testid="home-hero-slider"
          >
            {/* Every slide sits in the same grid cell, so the hero keeps the height of the tallest one and never jumps. */}
            <div className="grid">
              {slides.map((slide, index) => {
                const active = index === slider.index;
                const Heading = index === 0 ? "h1" : "h2";
                return (
                  <div
                    key={slide.id}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${index + 1} / ${slides.length}`}
                    aria-hidden={!active}
                    inert={!active}
                    className={`cc-hero-slide [grid-area:1/1] ${active ? "is-active" : "pointer-events-none"}`}
                    data-testid={`home-hero-slide-${slide.id}`}
                  >
                    <span className="cc-hero-item inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.07] px-4 py-1.5 text-xs font-semibold text-white/85 sm:text-sm">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> {slide.badge}
                    </span>
                    <Heading id={index === 0 ? "home-hero-title" : undefined} className="cc-hero-item mt-3.5 text-balance font-display text-[30px] font-extrabold leading-[1.1] tracking-[-.045em] [transition-delay:80ms] max-[359px]:text-[27px] sm:mt-5 sm:text-[44px] md:text-[36px] lg:text-[54px] lg:leading-[1.06] lg:tracking-[-.05em]">
                      {slide.title}
                      <span className={`block bg-gradient-to-r ${slide.accentClass} bg-clip-text text-transparent`}>{slide.accent}</span>
                    </Heading>
                    {slide.subtitle && <p className="cc-hero-item mx-auto mt-3 max-w-2xl text-sm leading-6 text-[#b8c0d2] [transition-delay:160ms] sm:mt-5 sm:whitespace-pre-line sm:text-base sm:leading-7 md:mx-0 lg:mt-6 lg:text-lg lg:leading-8">{slide.subtitle}</p>}
                    <div className="cc-hero-item mt-4 flex flex-wrap items-center justify-center gap-2 [transition-delay:240ms] sm:mt-6 sm:gap-3 md:justify-start lg:mt-7">
                      <Link href={slide.primary.href} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-[#0f1a33] sm:px-5 sm:text-sm shadow-[0_12px_30px_-12px_rgba(255,255,255,.5)] transition hover:-translate-y-0.5 hover:bg-white/90" data-testid={`link-home-hero-${slide.id}-primary`}>
                        {slide.primary.label} <ArrowRight className="h-4 w-4" />
                      </Link>
                      {slide.secondary && (
                        <Link href={slide.secondary.href} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2.5 text-[13px] font-semibold text-white/90 sm:px-5 sm:text-sm transition hover:border-white/60 hover:bg-white/10" data-testid={`link-home-hero-${slide.id}-secondary`}>
                          {slide.secondary.label}
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-center gap-3 sm:mt-6 md:justify-start lg:mt-7">
              <button type="button" onClick={slider.prev} className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 sm:flex text-white/70 transition hover:border-white/50 hover:text-white" aria-label="Slide trước" data-testid="button-home-hero-prev">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2">
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => slider.goTo(index)}
                    aria-label={`Xem slide ${index + 1}: ${slide.badge}`}
                    aria-current={index === slider.index}
                    className={`relative h-2 overflow-hidden rounded-full transition-all duration-500 ${index === slider.index ? "w-10 bg-white/20" : "w-2 bg-white/30 hover:bg-white/60"}`}
                    data-testid={`button-home-hero-dot-${index}`}
                  >
                    {index === slider.index && (
                      <span
                        key={slider.cycle}
                        aria-hidden
                        className="cc-hero-progress absolute inset-y-0 left-0 rounded-full bg-white"
                        style={{ animationDuration: `${HOME_HERO_SLIDE_MS}ms`, animationPlayState: slider.paused ? "paused" : "running" }}
                        onAnimationEnd={slider.next}
                      />
                    )}
                  </button>
                ))}
              </div>
              <button type="button" onClick={slider.next} className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 sm:flex text-white/70 transition hover:border-white/50 hover:text-white" aria-label="Slide tiếp theo" data-testid="button-home-hero-next">
                <ChevronRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={slider.togglePlay} className="flex h-9 w-9 items-center justify-center rounded-full text-white/50 transition hover:text-white" aria-label={slider.stopped ? "Tiếp tục tự chạy slide" : "Dừng tự chạy slide"} data-testid="button-home-hero-toggle">
                {slider.stopped ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <HeroArt slides={slides} current={slider.index} />

          <form
            className="order-2 mx-auto mt-3 w-full max-w-3xl rounded-2xl bg-white p-2 text-left sm:mt-6 sm:p-2.5 md:order-none md:col-span-2 md:mt-7 lg:mt-8 shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)]"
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
              <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#f5f7fa] px-4 py-3 text-[#354055]">
                <Search className="h-5 w-5 shrink-0 text-[#7c8799]" />
                <span className="sr-only">Từ khóa</span>
                <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Tên công việc, kỹ năng, công ty…" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#98a2b3]" aria-label="Tên công việc, kỹ năng, công ty" data-testid="input-home-search" />
              </label>
              <label className="flex items-center gap-3 rounded-xl bg-[#f5f7fa] px-4 py-3 text-[#354055] md:w-72">
                <MapPin className="h-5 w-5 shrink-0 text-[#7c8799]" />
                <span className="sr-only">Tỉnh thành</span>
                <select value={provinceId} onChange={(event) => setProvinceId(event.target.value)} className={`w-full min-w-0 bg-transparent text-[15px] outline-none ${provinceId ? "text-[#26334a]" : "text-[#98a2b3]"}`} aria-label="Tỉnh thành" data-testid="select-home-province">
                  <option value="">Hà Nội, TP.HCM, Đà Nẵng…</option>
                  {provinces.featured.length > 0 && <optgroup label="Phổ biến">{provinces.featured.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
                  {provinces.rest.length > 0 && <optgroup label="Tỉnh thành khác">{provinces.rest.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
                </select>
              </label>
              <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-8 text-[15px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(197,30,75,.9)] transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ backgroundColor: BRAND }} data-testid="button-home-search">
                Tìm kiếm
              </button>
            </div>
            {heroContent.searchSuggestions.length > 0 && (
              <div className="mt-2 flex items-center gap-2 overflow-x-auto px-2 pb-1 pt-1 text-xs [scrollbar-width:none] [&>*]:shrink-0 sm:flex-wrap text-[#778195] sm:text-[13px]">
                <span className="font-medium">Phổ biến:</span>
                {heroContent.searchSuggestions.map((term, index) => (
                  <Link key={`${term}-${index}`} href={`/viec-lam?q=${encodeURIComponent(term)}`} className="rounded-full bg-[#f1f4f8] px-3 py-1.5 sm:py-1 text-[#4a5568] transition hover:bg-[#fdf0f3] hover:text-[#bd1e46]" data-testid={`link-home-search-suggestion-${index}`}>
                    {term}
                  </Link>
                ))}
              </div>
            )}
          </form>

          <div className="order-4 mx-auto mt-2 grid w-full max-w-3xl grid-cols-4 gap-1 max-sm:rounded-2xl max-sm:border max-sm:border-white/10 max-sm:bg-white/[.07] max-sm:py-3 sm:mt-8 sm:gap-4 md:order-none md:col-span-2 lg:mt-9">
            {HERO_STATS.map(({ key, label, icon: Icon }) => (
              <div key={key} className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3" data-testid={`home-hero-stat-${key}`}>
                <span className="flex shrink-0 items-center justify-center text-[#ff8aa2] sm:h-11 sm:w-11 sm:rounded-xl sm:bg-white/[.07] sm:text-white/80"><Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" /></span>
                <span className="text-center sm:text-left">
                  <span className="block font-display text-lg font-bold leading-6 text-white sm:text-2xl">{statValue(key)}</span>
                  <span className="block text-[11px] text-[#9ca8bf] sm:mt-0.5 sm:text-sm">{label}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16">
        <svg viewBox="0 0 1440 64" className="absolute inset-x-0 bottom-0 h-full w-full" preserveAspectRatio="none">
          <path d="M0,40 C360,26 1080,14 1440,20 L1440,64 L0,64 Z" fill="white" />
        </svg>
      </div>
    </section>
  );
}

/**
 * The slide picture on phones and tablets (from `lg` up it fills the whole hero instead). The built-in pictures keep
 * their cards on the right half, so that part is enlarged until its text can be read; uploaded pictures show in full.
 */
function HeroArt({ slides, current }: { slides: ReturnType<typeof getHomeHeroSlides>; current: number }) {
  return (
    <div aria-hidden className="relative order-3 mx-auto mt-3 aspect-[4/3] w-full max-w-md md:order-none md:mt-0 lg:hidden" data-testid="home-hero-art">
      {slides.map((slide, index) => {
        const builtIn = slide.image.includes("/hero/");
        return (
          <div key={slide.id} className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${index === current ? "opacity-100" : "opacity-0"} ${builtIn ? "cc-hero-art" : "rounded-2xl ring-1 ring-white/15"}`}>
            <img src={slide.image} alt="" loading={index === current || index === (current + 1) % slides.length ? "eager" : "lazy"} decoding="async" className={builtIn ? "absolute -top-[12%] right-0 aspect-video w-[212%] max-w-none" : "h-full w-full object-cover"} />
          </div>
        );
      })}
    </div>
  );
}

/**
 * Slide state for the hero. The progress bar's CSS animation is the timer: when it ends the next slide shows,
 * and pausing it (hover, keyboard focus, hidden tab, or the pause button) holds the slide where it is.
 * People who ask their system for reduced motion start paused and can press play.
 */
function useHeroSlider(count: number) {
  const [index, setIndex] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocusedState] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [stopped, setStopped] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true);
  const touchX = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const goTo = useCallback((next: number) => {
    setIndex(((next % count) + count) % count);
    setCycle((value) => value + 1);
  }, [count]);

  return {
    index,
    cycle,
    stopped,
    paused: stopped || hovered || focused || hidden,
    setHovered,
    // Only keyboard focus pauses; a mouse click on a dot should not freeze the slider.
    setFocused: (value: boolean) => setFocusedState(value && Boolean(document.activeElement?.matches(":focus-visible"))),
    goTo,
    next: () => goTo(index + 1),
    prev: () => goTo(index - 1),
    togglePlay: () => setStopped((value) => !value),
    onTouchStart: (event: ReactTouchEvent) => {
      const touch = event.touches[0];
      touchX.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
    },
    onTouchEnd: (event: ReactTouchEvent) => {
      const start = touchX.current;
      const touch = event.changedTouches[0];
      touchX.current = null;
      if (!start || !touch) return;
      const dx = touch.clientX - start.x;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(touch.clientY - start.y)) goTo(index + (dx < 0 ? 1 : -1));
    },
  };
}

type HeroStatKey = "totalJobs" | "totalCompanies" | "totalSchools" | "totalCandidates";
const HERO_STATS: Array<{ key: HeroStatKey; label: string; icon: ComponentType<{ className?: string }> }> = [
  { key: "totalJobs", label: "Tin tuyển dụng", icon: BriefcaseBusiness },
  { key: "totalCompanies", label: "Doanh nghiệp", icon: Building2 },
  { key: "totalSchools", label: "Trường học", icon: GraduationCap },
  { key: "totalCandidates", label: "Ứng viên", icon: Users },
];

/* ------------------------------------------------------------------ */
/* Who are you?                                                        */
/* ------------------------------------------------------------------ */

const ROLE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  pupil: BookOpen, student: GraduationCap, professional: UserRound, employer: Building2, school: School,
};

function RolePathsSection() {
  return (
    <section className="relative isolate overflow-hidden bg-white py-10 sm:py-20" aria-labelledby="home-roles-title" data-testid="section-home-roles">
      <Decor />
      <div className={CONTAINER}>
        <SectionHeading id="home-roles-title" center eyebrow="Dành cho mọi chặng đường" title="Bạn đang ở *giai đoạn nào*?" description="Mỗi nhóm người dùng có một lối vào riêng, cùng dùng chung dữ liệu trường học, doanh nghiệp và việc làm." />
        <div className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:gap-4 sm:px-8 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 lg:pb-0 lg:grid-cols-5">
          {HOME_ROLE_PATHS.map((role, index) => {
            const Icon = ROLE_ICONS[role.id] ?? UserRound;
            return (
              <article key={role.id} className={`cc-card cc-card-hover cc-reveal group relative flex w-[80%] shrink-0 snap-start flex-col overflow-hidden sm:w-[42%] lg:w-auto ${role.tone.bg} p-5 sm:p-6`} style={{ animationDelay: `${index * 70}ms` }} data-testid={`card-home-role-${role.id}`}>
                <span aria-hidden className="cc-accent pointer-events-none absolute -right-1 -top-4 text-[88px] leading-none text-black/[.04]">0{index + 1}</span>
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${role.tone.icon} text-white shadow-lg shadow-black/10 transition group-hover:-rotate-6 group-hover:scale-105`}><Icon className="h-5 w-5" /></span>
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
    <section className="cc-mesh relative isolate overflow-hidden py-10 sm:py-20" aria-labelledby="home-jobs-title" data-testid="section-home-jobs">
      <div className={CONTAINER}>
        <SectionHeading id="home-jobs-title" eyebrow="Cơ hội đang mở" title="Việc làm *nổi bật*" description="Tin đã được kiểm duyệt, cập nhật trực tiếp từ doanh nghiệp và nhà trường." action={{ label: "Xem tất cả việc làm", href: tab.more, testId: "link-home-all-jobs" }} />
        <div className="-mx-5 mb-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:mb-6 sm:px-0" role="tablist" aria-label="Lọc việc làm nổi bật">
          <div className="flex w-max gap-2">
            {POSTING_TABS.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={item.id === tabId} onClick={() => setTabId(item.id)} className={`whitespace-nowrap rounded-full border px-4 py-2.5 text-[13px] font-semibold transition sm:py-2 ${item.id === tabId ? "border-[#bd1e46] bg-[#bd1e46] text-white shadow-[0_8px_20px_-8px_rgba(197,30,75,.7)]" : "border-[#ecdfe4] bg-white/80 text-[#475467] hover:border-[#bd1e46] hover:text-[#bd1e46]"}`} data-testid={`tab-home-jobs-${item.id}`}>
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
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((posting, index) => <div key={posting.publicId} className={index >= 8 ? "hidden lg:contents" : index >= 5 ? "hidden md:contents" : "contents"}><PostingTile posting={posting} /></div>)}
          </div>
        )}
      </div>
    </section>
  );
}

function PostingTile({ posting }: { posting: PostingSummary }) {
  const owner = posting.companyName || posting.schoolName || "Đơn vị đăng tuyển";
  return (
    <Link href={postingHref(posting)} className="cc-card cc-card-hover group relative flex min-w-0 flex-col overflow-hidden p-4 sm:p-5" data-testid={`card-home-job-${posting.publicId}`} data-job-id={posting.publicId}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[#bd1e46] via-[#ff7a59] to-[#ffa93e] transition-transform duration-500 group-hover:scale-x-100" />
      <div className="flex items-start gap-3">
        <Monogram name={owner} logo={posting.companyLogo ?? posting.schoolLogo} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[15px] font-bold leading-5 text-[#141d2f] group-hover:text-[#bd1e46]">{posting.title}</p>
          <p className="mt-1 truncate text-[13px] text-[#667085]">{owner}</p>
        </div>
        {posting.featured && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-600"><Flame className="h-3 w-3" />Nổi bật</span>}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-1.5 gap-y-2 pt-3 text-xs sm:gap-2 sm:pt-4">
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
    <section className="relative isolate overflow-hidden bg-white py-10 sm:py-20" aria-labelledby="home-industries-title" data-testid="section-home-industries">
      <div className={CONTAINER}>
        <SectionHeading id="home-industries-title" eyebrow="Khám phá theo lĩnh vực" title="Ngành nghề *được tìm nhiều*" description="Chọn lĩnh vực bạn quan tâm để xem các vị trí đang tuyển." action={{ label: "Tất cả ngành nghề", href: "/viec-lam", testId: "link-home-all-industries" }} />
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
                <Link key={industry.id} href={`/viec-lam?nganh=${industry.id}`} className="cc-card cc-card-hover group flex items-center gap-3 p-3 sm:p-4" data-testid={`link-home-industry-${industry.slug}`}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fdf0f3] to-[#fbdbe3] text-[#bd1e46] transition duration-300 sm:h-12 sm:w-12 group-hover:rotate-[-8deg] group-hover:from-[#bd1e46] group-hover:to-[#ff7a59] group-hover:text-white"><Icon className="h-5 w-5" /></span>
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
          <div className="cc-dots relative mt-8 overflow-hidden rounded-[24px] border border-[#efe4e8] sm:mt-12 bg-[#f7f9fd] p-5 sm:p-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="lg:w-64 lg:shrink-0">
                <p className="flex items-center gap-2 whitespace-nowrap font-display text-lg font-bold text-[#141d2f]"><MapPin className="h-5 w-5 text-[#bd1e46]" />Việc làm theo tỉnh thành</p>
                <p className="mt-1 text-xs text-[#667085]">Theo danh mục 34 tỉnh, thành phố mới.</p>
              </div>
              <div className="-mx-5 flex min-w-0 flex-1 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                {provinces.map((province) => (
                  <Link key={province.id} href={`/viec-lam?tinh=${province.id}`} className="shrink-0 rounded-full border border-[#dfe3ea] bg-white px-4 py-2 text-[13px] font-medium text-[#344054] shadow-sm transition hover:-translate-y-0.5 hover:border-[#bd1e46] hover:bg-[#bd1e46] hover:text-white" data-testid={`link-home-province-${province.slug}`}>
                    <span className="sr-only sm:not-sr-only">Việc làm </span>{province.name}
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
    <section className="cc-grain relative isolate overflow-hidden bg-[#0b1220] py-10 text-white sm:py-24" aria-labelledby="home-journey-title" data-testid="section-home-journey">
      <div aria-hidden className="cc-float absolute -right-24 -top-10 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#bd1e46]/35 blur-3xl" />
      <div aria-hidden className="cc-float absolute -left-24 bottom-0 -z-10 h-80 w-80 rounded-full bg-[#ff7a59]/20 blur-3xl [animation-delay:-3s]" />
      <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-[#ff8aa2]/10 blur-3xl" />
      <div aria-hidden className="absolute inset-0 -z-10 opacity-[.07] [background-image:radial-gradient(white_1px,transparent_1.4px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      <div className={CONTAINER}>
        <div className="max-w-2xl">
          <Eyebrow tone="text-[#ff8aa2]">Điểm khác biệt của CareerConnect</Eyebrow>
          <h2 id="home-journey-title" className="mt-3 font-display text-[26px] font-bold leading-[1.2] sm:leading-[1.15] tracking-[-.035em] sm:text-[44px]">Đồng hành từ lúc chọn ngành đến khi <span className="cc-accent cc-brush text-[#ff8aa2]">thăng tiến</span></h2>
          <p className="mt-3 text-[15px] leading-7 text-[#b9c2d3]">Không chỉ là trang tuyển dụng. Học sinh, sinh viên và người đi làm dùng chung một hồ sơ, đi qua năm chặng của hành trình nghề nghiệp.</p>
        </div>
        <ol className="relative mt-7 sm:mt-12 -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:gap-4 sm:px-8 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 lg:pb-0 lg:grid-cols-5">
          {HOME_CAREER_JOURNEY.map((item, index) => (
            <li key={item.step} className="relative w-[72%] shrink-0 snap-start sm:w-[34%] lg:w-auto">
              {index < HOME_CAREER_JOURNEY.length - 1 && <span aria-hidden className="absolute left-[calc(50%+32px)] top-[44px] hidden h-px w-[calc(100%-64px+16px)] border-t border-dashed border-white/25 lg:block" />}
              <Link href={item.href} className="group relative flex h-full flex-col rounded-[22px] border border-white/10 bg-white/[.04] p-5 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-[#ff8aa2]/50 hover:bg-white/[.08] md:items-center md:text-center" data-testid={`link-home-journey-${item.step}`}>
                <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#e0264f] via-[#bd1e46] to-[#8e1a3b] font-display text-base font-bold shadow-[0_10px_30px_-6px_rgba(197,30,75,.8)] ring-4 ring-white/5 transition group-hover:ring-[#ff8aa2]/30">{item.step}</span>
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
    <section className="relative isolate overflow-hidden bg-white py-10 sm:py-20" aria-labelledby="home-tools-title" data-testid="section-home-tools">
      <Decor />
      <div className={CONTAINER}>
        <SectionHeading id="home-tools-title" eyebrow="Miễn phí, không cần đăng nhập" title="Công cụ cho người *đi làm* và *đi học*" description="Tính lương, bảo hiểm theo quy định mới và khám phá bản thân qua các bài trắc nghiệm." action={{ label: "Tất cả công cụ", href: "/cong-cu", testId: "link-home-all-tools" }} />
        <div className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 sm:gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.id] ?? Sparkles;
            return (
              <Link key={tool.id} href={tool.href} className="cc-card cc-card-hover group flex w-[82%] shrink-0 snap-start gap-4 p-5 sm:w-auto" data-testid={`link-home-tool-${tool.id}`}>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#bd1e46] to-[#ff7a59] text-white shadow-[0_10px_24px_-10px_rgba(197,30,75,.8)] transition duration-300 group-hover:-rotate-6 group-hover:scale-105"><Icon className="h-6 w-6" /></span>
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
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#fff8e6] via-[#fffdf7] to-[#fdf0f3] py-10 sm:py-20" aria-labelledby="home-admissions-title" data-testid="section-home-admissions">
      <Decor variant="warm" />
      <div className={`${CONTAINER} grid gap-7 sm:gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center`}>
        <div>
          <Eyebrow tone="text-amber-700">Dành cho học sinh THPT và phụ huynh</Eyebrow>
          <h2 id="home-admissions-title" className="mt-3 font-display text-[26px] font-bold leading-[1.2] sm:leading-[1.15] tracking-[-.035em] text-[#0f1a33] sm:text-[42px]">Tuyển sinh đại học, xem trước cả <span className="cc-accent cc-brush text-[#b45309]">cơ hội việc làm</span></h2>
          <p className="mt-3 text-[15px] leading-7 text-[#667085]">Thông tin tuyển sinh lấy từ trường và nguồn công bố chính thức. Bên cạnh điểm chuẩn, bạn còn thấy ngành đó đang được doanh nghiệp tuyển ra sao.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/truong-hoc" className="inline-flex items-center gap-2 rounded-full bg-[#0f1a33] px-5 py-3 text-sm font-bold text-white shadow-[0_12px_24px_-12px_rgba(15,26,51,.8)] transition hover:-translate-y-0.5 hover:bg-black" data-testid="link-home-schools">
              <School className="h-4 w-4" /> Xem {schoolCount !== "—" && schoolCount !== "…" ? `${schoolCount} ` : ""}trường
            </Link>
            <Link href="/so-sanh/truong-hoc" className="inline-flex items-center gap-2 rounded-full border border-[#d0d5dd] bg-white px-5 py-3 text-sm font-semibold text-[#344054] transition hover:border-[#141d2f]" data-testid="link-home-compare-schools">
              So sánh trường <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {ADMISSION_LINKS.map(({ label, hint, href, icon: Icon }) => (
            <Link key={href} href={href} className="cc-card group flex flex-col items-start gap-2.5 p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-4 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-[0_20px_40px_-26px_rgba(160,100,10,.55)]" data-testid={`link-home-admission-${href.replace(/\W+/g, "-")}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fff3cf] to-[#ffe08a] text-amber-700 transition duration-300 group-hover:rotate-[-8deg] group-hover:from-amber-400 group-hover:to-amber-500 group-hover:text-white"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-[#1d2939]">{label}</span>
                <span className="mt-0.5 block text-xs text-[#98a2b3]">{hint}</span>
              </span>
              <ChevronRight className="ml-auto hidden h-4 w-4 text-[#c0c6d0] sm:block transition group-hover:translate-x-0.5 group-hover:text-amber-600" />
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
    <section className="cc-mesh relative isolate overflow-hidden py-10 sm:py-20" aria-labelledby="home-companies-title" data-testid="section-home-companies">
      <div className={CONTAINER}>
        <SectionHeading id="home-companies-title" eyebrow="Nơi làm việc" title="Doanh nghiệp *đang tuyển*" description="Xem hồ sơ, đánh giá từ người lao động và các vị trí đang mở của từng doanh nghiệp." action={{ label: "Danh bạ doanh nghiệp", href: "/doanh-nghiep", testId: "link-home-all-companies" }} />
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
              <Link key={company.id} href={`/doanh-nghiep/${company.id}`} className={`group ${index >= 6 ? "hidden lg:flex" : "flex"} flex-col cc-card cc-card-hover items-center p-3.5 text-center sm:p-5`} data-testid={`card-home-company-${company.id}`}>
                <Monogram name={company.name} logo={company.logo} className="h-14 w-14 text-lg" />
                <span className="mt-3 mb-3 line-clamp-2 text-[14px] font-bold leading-5 text-[#141d2f] group-hover:text-[#bd1e46]">{company.name}</span>
                <span className="-mt-2 mb-3 line-clamp-2 max-w-full text-xs leading-[1.45] text-[#7b8597]">{[company.industry, company.province].filter(Boolean).join(" · ") || "Hồ sơ doanh nghiệp"}</span>
                <span className="mt-auto inline-flex items-center gap-1 rounded-full bg-[#fdf0f3] px-3 py-1 text-xs font-semibold text-[#bd1e46] transition group-hover:bg-[#bd1e46] group-hover:text-white">Xem việc làm <ArrowRight className="h-3 w-3" /></span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Promo banners                                                       */
/* ------------------------------------------------------------------ */

function PromoBannerSection({ banner }: { banner: PromoBannerData }) {
  return (
    <section className="bg-white py-3 sm:py-8" aria-label={banner.tag} data-testid={`section-home-promo-${banner.id}`}>
      <div className={CONTAINER}><PromoBanner banner={banner} /></div>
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
    <section className="relative isolate overflow-hidden bg-white py-10 sm:py-20" aria-labelledby="home-blog-title" data-testid="section-home-blog">
      <div className={CONTAINER}>
        <SectionHeading id="home-blog-title" eyebrow="Cẩm nang nghề nghiệp" title="Bí quyết tìm việc và *phát triển bản thân*" action={{ label: "Đọc thêm trên Blog", href: "/blog", testId: "link-home-blog" }} />
        <div className="grid gap-3 sm:gap-5 lg:grid-cols-[1.2fr_1fr]">
          <BlogCard post={lead} large />
          <div className="grid gap-3 sm:gap-5">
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
    <Link href={`/blog/${post.slug}`} className={`cc-card cc-card-hover group flex overflow-hidden ${large ? "flex-col" : "flex-row"}`} data-testid={`link-home-blog-${post.slug}`}>
      <BlogCover title={post.title} accent={category?.accent} label={category?.name ?? "Cẩm nang"} large={large} />
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <h3 className={`font-display font-bold leading-snug text-[#141d2f] group-hover:text-[#bd1e46] ${large ? "text-lg sm:text-xl" : "line-clamp-3 text-[15px] sm:line-clamp-2"}`}>{post.title}</h3>
        {large && <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#667085]">{post.excerpt}</p>}
        <p className="mt-auto pt-3 text-xs text-[#98a2b3]">{formatBlogDate(post.publishedAt)} · {post.readMinutes} phút đọc</p>
      </div>
    </Link>
  );
}

/** Generative cover art: no stock photos needed, each category keeps its own hue. */
function BlogCover({ title, accent = "#bd1e46", label, large }: { title: string; accent?: string; label: string; large?: boolean }) {
  const seed = [...title].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const x = 20 + (seed % 60);
  const y = 10 + ((seed >> 3) % 50);
  return (
    <div className={`relative flex items-end overflow-hidden p-5 text-white ${large ? "min-h-[150px] sm:min-h-[240px]" : "min-h-[112px] w-28 shrink-0 sm:min-h-[130px] sm:w-48"}`}
      style={{ background: `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,.35), transparent 42%), radial-gradient(circle at 100% 100%, #ff6a5e44, transparent 45%), linear-gradient(135deg, ${accent} 0%, #0f1a33 100%)` }}>
      <svg aria-hidden className="absolute -right-6 -top-6 h-40 w-40 text-white/15 transition duration-700 group-hover:rotate-45" viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1" /><circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" /><path d="M50 4v92M4 50h92" stroke="currentColor" strokeWidth=".6" /></svg>
      {large && <span aria-hidden className="cc-accent absolute left-5 top-3 text-[96px] leading-none text-white/20">“</span>}
      <span className={`relative ${large ? "" : "hidden sm:inline"} rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold backdrop-blur`}>{label}</span>
    </div>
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
        <SectionHeading id="home-stories-title" center title="Chia sẻ từ *cộng đồng*" description="Chỉ đăng tải chia sẻ đã được xác minh và đồng ý công khai." />
        <div className="grid gap-4 md:grid-cols-3">
          {stories.map((story) => (
            <figure key={story.id} className="cc-card flex flex-col p-7">
              <span aria-hidden className="cc-accent text-6xl leading-8 text-[#bd1e46]">“</span>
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
    <section className="bg-white pb-10 pt-2 sm:pb-16 sm:pt-4" aria-label="Dành cho đối tác" data-testid="section-home-cta">
      <div className={`${CONTAINER} grid gap-4 md:grid-cols-2 lg:gap-5`}>
        <PartnerCard
          tone="from-[#bd1e46] via-[#d22a55] to-[#ff7a59]"
          eyebrow="Nhà tuyển dụng"
          title="Đăng tin và nhận hồ sơ *ngay hôm nay*"
          points={["Đăng tin miễn phí, duyệt nhanh", "Quản lý ứng viên theo từng vòng", "Tiếp cận sinh viên từ trường đối tác"]}
          primary={{ label: "Đăng tin tuyển dụng", href: "/dang-tin", testId: "link-home-cta-employer" }}
          secondary={{ label: "Tra cứu mặt bằng lương", href: "/luong" }}
          icon={<BriefcaseBusiness className="h-6 w-6" />}
        />
        <PartnerCard
          tone="from-[#0f1a33] via-[#3b1328] to-[#8e1a3b]"
          eyebrow="Nhà trường"
          title="Đưa chương trình đào tạo đến *đúng người học*"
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
    <div className={`cc-grain relative isolate overflow-hidden rounded-[26px] bg-gradient-to-br ${tone} p-6 text-white shadow-[0_30px_60px_-30px_rgba(120,20,50,.6)] sm:rounded-[32px] sm:p-7 lg:p-10`}>
      <div aria-hidden className="absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      <svg aria-hidden className="absolute -bottom-16 -right-10 -z-10 h-72 w-72 text-white/10" viewBox="0 0 200 200" fill="none">{[90, 70, 50, 30].map(r => <circle key={r} cx="100" cy="100" r={r} stroke="currentColor" strokeWidth="1" />)}</svg>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 backdrop-blur">{icon}</span>
      <p className="mt-5 text-[11px] font-bold uppercase tracking-[.18em] text-white/75">{eyebrow}</p>
      <h2 className="mt-1 font-display text-2xl font-bold leading-tight tracking-[-.03em] sm:text-[30px]"><Accent text={title} tone="text-[#ff8aa2]" /></h2>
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
