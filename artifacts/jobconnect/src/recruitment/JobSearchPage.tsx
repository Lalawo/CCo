import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import {
  BellPlus, Briefcase, Calculator, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronRight as Arrow, Clock, FileText, Heart,
  MapPin, Search, SlidersHorizontal, Users, X,
} from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import BrandAvatar from "@/components/public/BrandAvatar";
import PromoBanner from "@/components/public/PromoBanner";
import { PROMO_BANNERS } from "@/data/promo-banners";
import ScrollRow from "@/components/public/ScrollRow";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import {
  useCandidateActions, useJobFunctions, useJobSearch, useMeta, useSavedIds, useSession, useSuggest,
  type BenefitCode, type EmploymentType, type Kind, type Level, type PostingSummary, type SearchParams, type WorkMode,
} from "./api";
import { BENEFITS, BenefitTiles, isBenefit } from "./benefits";
import JobFunctionPicker, { functionSummary, toggleGroup } from "./JobFunctionPicker";
import { EMPLOYMENT_LABEL, Empty, ErrorNote, LEVEL_LABEL, Spinner, WORK_MODE_LABEL, formatSalary, postingHref, timeAgo } from "./shared";

/**
 * Job search laid out like the big Vietnamese job boards: a search band (keyword + location),
 * a sticky row of filter dropdowns with an "all filters" drawer, a sort switch, a dense result
 * list and a right-hand column with alerts and tools. The URL stays the single source of truth.
 */

const BRAND = "#bd1e49";
const PAGE_SIZE = 20;
const SALARY_OPTIONS: [number, string][] = [[5, "Từ 5 triệu"], [10, "Từ 10 triệu"], [15, "Từ 15 triệu"], [20, "Từ 20 triệu"], [30, "Từ 30 triệu"], [50, "Từ 50 triệu"]];
const EXPERIENCE_OPTIONS: [number, string][] = [[0, "Chưa có kinh nghiệm"], [1, "Đến 1 năm"], [2, "Đến 2 năm"], [3, "Đến 3 năm"], [5, "Đến 5 năm"], [10, "Đến 10 năm"]];
const POSTED_OPTIONS: [number, string][] = [[1, "24 giờ qua"], [3, "3 ngày qua"], [7, "7 ngày qua"], [14, "14 ngày qua"], [30, "30 ngày qua"]];
const SORTS: [NonNullable<SearchParams["sort"]>, string][] = [["relevance", "Phù hợp nhất"], ["newest", "Mới đăng"], ["salary_desc", "Lương cao nhất"]];
const ints = (value: string | null) => (value ? value.split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0) : []);

/** The URL is the single source of truth, so every search is shareable, bookmarkable and indexable. */
function readParams(search: string, kind: Kind): SearchParams {
  const s = new URLSearchParams(search);
  return {
    kind,
    q: s.get("q")?.trim() || undefined,
    provinceIds: ints(s.get("tinh")),
    industryIds: ints(s.get("nganh")),
    functionIds: ints(s.get("nganh-nghe")),
    benefits: (s.get("phuc-loi")?.split(",").filter(isBenefit) ?? []) as BenefitCode[],
    levels: (s.get("cap-bac")?.split(",").filter((l) => l in LEVEL_LABEL) ?? []) as Level[],
    workModes: (s.get("hinh-thuc")?.split(",").filter((m) => m in WORK_MODE_LABEL) ?? []) as WorkMode[],
    employmentTypes: (s.get("loai-hinh")?.split(",").filter((t) => t in EMPLOYMENT_LABEL) ?? []) as EmploymentType[],
    salaryMin: Number(s.get("luong")) > 0 ? Number(s.get("luong")) * 1_000_000 : undefined,
    maxExperience: s.get("kinh-nghiem") != null && s.get("kinh-nghiem") !== "" ? Number(s.get("kinh-nghiem")) : undefined,
    postedWithinDays: Number(s.get("dang-trong")) || undefined,
    internshipTrack: s.get("loai") || undefined,
    companyId: Number(s.get("cong-ty")) || undefined,
    sort: (["newest", "salary_desc", "relevance"].includes(s.get("sap-xep") ?? "") ? s.get("sap-xep") : undefined) as SearchParams["sort"],
    page: Math.max(1, Number(s.get("trang")) || 1),
    pageSize: PAGE_SIZE,
  };
}

type Option<T> = { value: T; label: string };

/** One option row inside a dropdown or the drawer: a tick box for lists, a dot for single choices. */
function OptionRow({ selected, single, label, onClick }: { selected: boolean; single?: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" role={single ? "menuitemradio" : "menuitemcheckbox"} aria-checked={selected} onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-slate-50 max-lg:min-h-11 ${selected ? "font-semibold text-slate-900" : "text-slate-700"}`}>
      <span aria-hidden className={`grid h-4 w-4 shrink-0 place-items-center border ${single ? "rounded-full" : "rounded"} ${selected ? "border-[#bd1e49] bg-[#bd1e49] text-white" : "border-slate-300 bg-white"}`}>
        {selected && (single ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : <Check className="h-3 w-3" strokeWidth={3} />)}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  );
}

/** A list of options with an optional search box (provinces and industries are long). */
function OptionList<T extends string | number>({ options, selected, single, onPick, searchable, placeholder }: {
  options: Option<T>[]; selected: T[]; single?: boolean; onPick: (value: T) => void; searchable?: boolean; placeholder?: string;
}) {
  const [text, setText] = useState("");
  const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  const shown = text ? options.filter((o) => fold(o.label).includes(fold(text))) : options;
  return (
    <div>
      {searchable && (
        <div className="relative mb-1.5">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder}
            className="h-9 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2 text-sm outline-none focus:border-[#bd1e49] focus:ring-2 focus:ring-[#bd1e49]/15" />
        </div>
      )}
      <div role="menu" className="max-h-72 overflow-y-auto">
        {shown.length === 0 && <p className="px-2.5 py-3 text-sm text-slate-500">Không có lựa chọn phù hợp</p>}
        {shown.map((o) => <OptionRow key={String(o.value)} single={single} selected={selected.includes(o.value)} label={o.label} onClick={() => onPick(o.value)} />)}
      </div>
    </div>
  );
}

/** A filter shown as a pill on the filter bar; its options open in a dropdown and apply at once. */
function FilterPill({ label, summary, active, children, onClear, wide }: { label: string; summary?: string; active: boolean; children: ReactNode; onClear: () => void; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors ${active ? "border-[#bd1e49] bg-[#fdf1f4] font-semibold text-[#bd1e49]" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
          <span className="max-w-[180px] truncate">{active && summary ? summary : label}</span>
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={wide ? "w-[min(680px,calc(100vw-2rem))] p-4" : "w-72 p-2"}>
        <div className={`mb-1 flex items-center justify-between ${wide ? "pb-1" : "px-2.5 pt-1"}`}>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
          {active && <button type="button" className="text-xs font-semibold text-[#bd1e49] hover:underline" onClick={() => { onClear(); setOpen(false); }}>Bỏ chọn</button>}
        </div>
        {children}
      </PopoverContent>
    </Popover>
  );
}

const isNew = (iso: string | null) => !!iso && Date.now() - new Date(iso).getTime() < 2 * 86_400_000;

/** A result row: logo, title, company, salary and place on top; tags and posting time below. */
function JobRow({ posting, saved, onToggleSave, onSkill }: { posting: PostingSummary; saved: boolean; onToggleSave: () => void; onSkill: (name: string) => void }) {
  const owner = posting.companyName ?? posting.schoolName ?? "Đơn vị tuyển dụng";
  const href = postingHref(posting);
  const tags = [
    posting.level ? LEVEL_LABEL[posting.level] : null,
    posting.workMode !== "onsite" ? WORK_MODE_LABEL[posting.workMode] : null,
    posting.employmentType !== "full_time" ? EMPLOYMENT_LABEL[posting.employmentType] : null,
    posting.kind === "internship" ? (posting.internshipTrack === "graduation_project" ? "Thực tập tốt nghiệp" : "Thực tập") : null,
  ].filter(Boolean) as string[];
  return (
    <article className={`group relative rounded-2xl border bg-white p-3.5 transition-all active:border-[#bd1e46]/40 sm:rounded-xl sm:p-4 hover:border-[#bd1e46]/40 hover:shadow-[0_6px_24px_rgba(20,31,52,.08)] lg:p-5 ${posting.featured ? "border-amber-300 bg-gradient-to-r from-amber-50/70 to-white" : "border-slate-200"}`}
      data-testid="job-row" data-job-id={posting.publicId}>
      <div className="flex gap-3 sm:gap-4">
        <Link href={href} className="shrink-0" tabIndex={-1} aria-hidden>
          <span className="grid h-14 w-14 place-items-center rounded-lg border border-slate-100 bg-white p-1 sm:h-20 sm:w-20 sm:p-1.5">
            <BrandAvatar name={owner} src={posting.companyLogo ?? posting.schoolLogo} kind={posting.companyName ? "company" : "school"} className="h-full w-full" rounded="rounded-md" />
          </span>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {posting.featured && <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Nổi bật</span>}
                {isNew(posting.publishedAt) && <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Mới</span>}
                <Link href={href} title={posting.title} className="line-clamp-2 text-[15px] font-bold sm:line-clamp-1 text-slate-900 group-hover:text-[#bd1e49] sm:text-base">{posting.title}</Link>
              </div>
              {posting.companyId
                ? <Link href={`/doanh-nghiep/${posting.companyId}`} className="mt-0.5 line-clamp-1 text-sm text-slate-500 hover:text-slate-800 hover:underline">{owner}</Link>
                : <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{owner}</p>}
            </div>
            <button type="button" onClick={onToggleSave} aria-pressed={saved} aria-label={saved ? "Bỏ lưu việc làm" : "Lưu việc làm"} title={saved ? "Bỏ lưu" : "Lưu việc làm"}
              className={`-mr-1.5 -mt-1.5 grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors sm:m-0 ${saved ? "text-[#bd1e49]" : "text-slate-400 hover:bg-[#fdf1f4] hover:text-[#bd1e49]"}`}>
              <Heart className="h-[18px] w-[18px]" fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:gap-x-4">
            <span className="font-semibold text-[#bd1e49]">{formatSalary(posting) === "Thỏa thuận" ? "Thương lượng" : `${formatSalary(posting)}/tháng`}</span>
            {posting.provinceName && <span className="inline-flex items-center gap-1 text-slate-600"><MapPin className="h-3.5 w-3.5 text-slate-400" />{posting.provinceName}</span>}
            {posting.minYearsExperience != null && posting.minYearsExperience > 0 && <span className="inline-flex items-center gap-1 text-slate-600"><Briefcase className="h-3.5 w-3.5 text-slate-400" />Từ {posting.minYearsExperience} năm</span>}
          </div>
          {posting.benefitCodes?.length > 0 && (
            <div className="mt-1.5 hidden flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 sm:flex">
              {posting.benefitCodes.slice(0, 3).map((code) => { const { label, icon: Icon } = BENEFITS[code]; return <span key={code} className="inline-flex items-center gap-1"><Icon className="h-3.5 w-3.5 text-slate-400" />{label}</span>; })}
              {posting.benefitCodes.length > 3 && <span className="text-slate-400">+{posting.benefitCodes.length - 3} phúc lợi</span>}
            </div>
          )}
          <div className="mt-2.5 flex items-end justify-between gap-2 sm:mt-3 sm:flex-wrap">
            <div className="flex min-w-0 flex-wrap gap-1.5">
              {tags.map((t, index) => <span key={t} className={`${index > 1 ? "hidden sm:inline" : ""} rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600`}>{t}</span>)}
              {posting.skills.slice(0, 4).map((s, index) => (
                <button key={s.id} type="button" onClick={() => onSkill(s.name)} title={`Tìm việc “${s.name}”`}
                  className={`${index > 0 || tags.length > 1 ? "hidden sm:block" : ""} rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-600 hover:border-[#bd1e49]/50 hover:text-[#bd1e46]`}>{s.name}</button>
              ))}
            </div>
            <div className={`${isNew(posting.publishedAt) ? "hidden sm:flex" : "flex"} shrink-0 items-center gap-3 text-xs text-slate-500`}>
              {posting.applyCount > 0 && <span className="hidden items-center gap-1 sm:inline-flex"><Users className="h-3.5 w-3.5" />{posting.applyCount} ứng viên</span>}
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /><span className="hidden sm:inline">Đăng</span> <span className="first-letter:uppercase sm:first-letter:lowercase">{timeAgo(posting.publishedAt)}</span></span>
            </div>
          </div>
        </div>
      </div>
      <Link href={href} className="absolute bottom-4 right-4 hidden rounded-lg px-3.5 py-1.5 text-sm font-semibold text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 lg:block" style={{ background: BRAND }} tabIndex={-1}>
        Ứng tuyển
      </Link>
    </article>
  );
}

/** Numbered pages with ellipses: 1 … 4 5 [6] 7 8 … 20 */
function Pager({ page, pageCount, onGo }: { page: number; pageCount: number; onGo: (page: number) => void }) {
  const pages: (number | "…")[] = [];
  for (let n = 1; n <= pageCount; n++) {
    if (n === 1 || n === pageCount || Math.abs(n - page) <= 2) pages.push(n);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  const cell = "grid h-10 min-w-10 sm:h-9 sm:min-w-9 place-items-center rounded-lg px-2 text-sm";
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-1.5" aria-label="Phân trang">
      <button type="button" className={`${cell} border border-slate-200 bg-white text-slate-600 enabled:hover:border-slate-400 disabled:opacity-40`} disabled={page <= 1} onClick={() => onGo(page - 1)} aria-label="Trang trước"><ChevronLeft className="h-4 w-4" /></button>
      {pages.map((n, i) => n === "…"
        ? <span key={`gap-${i}`} className="px-1 text-slate-400">…</span>
        : <button key={n} type="button" onClick={() => onGo(n)} aria-current={n === page ? "page" : undefined}
            className={`${cell} border ${n === page ? "border-[#bd1e49] bg-[#bd1e49] font-semibold text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`}>{n}</button>)}
      <button type="button" className={`${cell} border border-slate-200 bg-white text-slate-600 enabled:hover:border-slate-400 disabled:opacity-40`} disabled={page >= pageCount} onClick={() => onGo(page + 1)} aria-label="Trang sau"><ChevronRight className="h-4 w-4" /></button>
    </nav>
  );
}

export default function JobSearchPage({ kind = "job" }: { kind?: Kind }) {
  const basePath = kind === "internship" ? "/thuc-tap" : "/viec-lam";
  const noun = kind === "internship" ? "vị trí thực tập" : "việc làm";
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => readParams(search, kind), [search, kind]);
  const { data: meta } = useMeta();
  const functions = useJobFunctions(kind).data?.groups;
  const result = useJobSearch(params, true);
  const { isSignedIn } = useSession();
  const savedIds = useSavedIds();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [keyword, setKeyword] = useState(params.q ?? "");
  const [showSuggest, setShowSuggest] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [debounced, setDebounced] = useState(keyword);
  const boxRef = useRef<HTMLDivElement>(null);
  const suggest = useSuggest(showSuggest ? debounced : "");

  useEffect(() => setKeyword(params.q ?? ""), [params.q]);
  useEffect(() => { const t = setTimeout(() => setDebounced(keyword), 250); return () => clearTimeout(t); }, [keyword]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setShowSuggest(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function update(changes: Record<string, string | number | (string | number)[] | undefined>, keepPage = false) {
    const s = new URLSearchParams(search);
    for (const [key, value] of Object.entries(changes)) {
      const text = Array.isArray(value) ? value.join(",") : value == null ? "" : String(value);
      if (text) s.set(key, text); else s.delete(key);
    }
    if (!keepPage) s.delete("trang");
    const query = s.toString();
    navigate(`${basePath}${query ? `?${query}` : ""}`);
    window.scrollTo({ top: 0 });
  }
  const toggle = <T extends string | number>(key: string, list: T[], value: T) =>
    update({ [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] });
  const searchFor = (q: string) => { setShowSuggest(false); update({ q: q.trim() || undefined, "sap-xep": undefined }); };

  // ── Option lists ──
  const provinces: Option<number>[] = (meta?.provinces ?? []).map((p) => ({ value: p.id, label: p.name }));
  const industries: Option<number>[] = (meta?.industries ?? []).map((i) => ({ value: i.id, label: i.label }));
  const levels: Option<Level>[] = (Object.keys(LEVEL_LABEL) as Level[]).filter((l) => kind === "internship" || l !== "intern").map((l) => ({ value: l, label: LEVEL_LABEL[l] }));
  const workModes: Option<WorkMode>[] = (Object.keys(WORK_MODE_LABEL) as WorkMode[]).map((m) => ({ value: m, label: WORK_MODE_LABEL[m] }));
  const employmentTypes: Option<EmploymentType>[] = (Object.keys(EMPLOYMENT_LABEL) as EmploymentType[]).filter((t) => kind === "internship" ? t === "internship" || t === "part_time" : t !== "internship").map((t) => ({ value: t, label: EMPLOYMENT_LABEL[t] }));
  const nameOf = <T,>(options: Option<T>[], selected: T[] | undefined) =>
    selected?.length ? `${options.find((o) => o.value === selected[0])?.label ?? "…"}${selected.length > 1 ? ` +${selected.length - 1}` : ""}` : undefined;

  const salaryM = params.salaryMin ? params.salaryMin / 1_000_000 : undefined;
  const filterCount = (params.functionIds?.length ?? 0) + (params.benefits?.length ?? 0) + (params.industryIds?.length ?? 0) + (params.levels?.length ?? 0) + (params.workModes?.length ?? 0) + (params.employmentTypes?.length ?? 0)
    + (params.salaryMin ? 1 : 0) + (params.maxExperience != null ? 1 : 0) + (params.postedWithinDays ? 1 : 0) + (params.internshipTrack ? 1 : 0);
  const anyFilter = filterCount + (params.provinceIds?.length ?? 0) > 0;
  const clearAll = () => navigate(`${basePath}${params.q ? `?q=${encodeURIComponent(params.q)}` : ""}`);

  const saved = new Set(savedIds.data ?? []);
  const total = result.data?.total ?? 0;
  const pageCount = Math.min(Math.ceil(total / PAGE_SIZE), 100);
  const page = params.page ?? 1;
  const sort = params.sort ?? (params.q ? "relevance" : "newest");

  // Skills that appear most often in this page of results, offered as related searches.
  const related = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of result.data?.items ?? []) for (const s of item.skills) counts.set(s.name, (counts.get(s.name) ?? 0) + 1);
    return [...counts.entries()].filter(([name]) => name.toLowerCase() !== params.q?.toLowerCase()).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name]) => name);
  }, [result.data, params.q]);

  function toggleSave(publicId: string) {
    if (!isSignedIn) { navigate(`/sign-in?redirect_url=${encodeURIComponent(basePath + (search ? `?${search}` : ""))}`); return; }
    actions.toggleSaved.mutate({ publicId, saved: !saved.has(publicId) }, { onError: (e) => toast({ title: "Không lưu được", description: e.message, variant: "destructive" }) });
  }

  function createAlert() {
    if (!isSignedIn) { navigate(`/sign-in?redirect_url=${encodeURIComponent(basePath + (search ? `?${search}` : ""))}`); return; }
    const provinceName = meta?.provinces.find((p) => p.id === params.provinceIds?.[0])?.name;
    actions.createAlert.mutate({
      name: [params.q, provinceName].filter(Boolean).join(" · ") || (kind === "internship" ? "Thực tập mới" : "Việc làm mới"),
      frequency: "daily", active: true,
      criteria: { q: params.q, kind, provinceId: params.provinceIds?.[0], industryId: params.industryIds?.[0], level: params.levels?.[0], workMode: params.workModes?.[0], salaryMin: params.salaryMin },
    }, {
      onSuccess: () => toast({ title: "Đã tạo thông báo việc làm", description: "Quản lý tại Tài khoản → Thông báo việc làm." }),
      onError: (e) => toast({ title: "Không tạo được thông báo", description: e.message, variant: "destructive" }),
    });
  }

  // ── Filter groups: the same definitions feed the pills and the drawer ──
  const groups: { key: string; label: string; summary?: string; active: boolean; clear: () => void; body: ReactNode; drawerBody?: ReactNode; inBar: boolean; wide?: boolean }[] = [
    { key: "nganh-nghe", label: "Ngành nghề", summary: functionSummary(functions, params.functionIds ?? []), active: !!params.functionIds?.length, clear: () => update({ "nganh-nghe": undefined }), inBar: true, wide: true,
      body: functions ? <JobFunctionPicker layout={isMobile ? "stacked" : undefined} groups={functions} selected={params.functionIds ?? []} onChange={(ids) => update({ "nganh-nghe": ids })} /> : <Spinner />,
      drawerBody: functions ? <JobFunctionPicker layout="stacked" groups={functions} selected={params.functionIds ?? []} onChange={(ids) => update({ "nganh-nghe": ids })} /> : <Spinner /> },
    { key: "nganh", label: "Lĩnh vực", summary: nameOf(industries, params.industryIds), active: !!params.industryIds?.length, clear: () => update({ nganh: undefined }), inBar: true,
      body: <OptionList searchable placeholder="Tìm lĩnh vực" options={industries} selected={params.industryIds ?? []} onPick={(v) => toggle("nganh", params.industryIds ?? [], v)} /> },
    { key: "cap-bac", label: "Cấp bậc", summary: nameOf(levels, params.levels), active: !!params.levels?.length, clear: () => update({ "cap-bac": undefined }), inBar: kind === "job",
      body: <OptionList options={levels} selected={params.levels ?? []} onPick={(v) => toggle("cap-bac", params.levels ?? [], v)} /> },
    { key: "luong", label: "Mức lương", summary: SALARY_OPTIONS.find(([m]) => m === salaryM)?.[1], active: !!salaryM, clear: () => update({ luong: undefined }), inBar: true,
      body: <OptionList single options={SALARY_OPTIONS.map(([value, label]) => ({ value, label }))} selected={salaryM ? [salaryM] : []} onPick={(v) => update({ luong: salaryM === v ? undefined : v })} /> },
    ...(kind === "job"
      ? [{ key: "kinh-nghiem", label: "Kinh nghiệm", summary: EXPERIENCE_OPTIONS.find(([y]) => y === params.maxExperience)?.[1], active: params.maxExperience != null, clear: () => update({ "kinh-nghiem": undefined }), inBar: true,
          body: <OptionList single options={EXPERIENCE_OPTIONS.map(([value, label]) => ({ value, label }))} selected={params.maxExperience != null ? [params.maxExperience] : []} onPick={(v) => update({ "kinh-nghiem": params.maxExperience === v ? undefined : String(v) })} /> }]
      : [{ key: "loai", label: "Loại thực tập", summary: params.internshipTrack === "graduation_project" ? "Thực tập tốt nghiệp" : params.internshipTrack ? "Thực tập trải nghiệm" : undefined, active: !!params.internshipTrack, clear: () => update({ loai: undefined }), inBar: true,
          body: <OptionList single options={[{ value: "employment", label: "Thực tập trải nghiệm" }, { value: "graduation_project", label: "Thực tập tốt nghiệp" }]} selected={params.internshipTrack ? [params.internshipTrack] : []} onPick={(v) => update({ loai: params.internshipTrack === v ? undefined : v })} /> }]),
    { key: "hinh-thuc", label: "Nơi làm việc", summary: nameOf(workModes, params.workModes), active: !!params.workModes?.length, clear: () => update({ "hinh-thuc": undefined }), inBar: true,
      body: <OptionList options={workModes} selected={params.workModes ?? []} onPick={(v) => toggle("hinh-thuc", params.workModes ?? [], v)} /> },
    { key: "loai-hinh", label: "Loại hình", summary: nameOf(employmentTypes, params.employmentTypes), active: !!params.employmentTypes?.length, clear: () => update({ "loai-hinh": undefined }), inBar: false,
      body: <OptionList options={employmentTypes} selected={params.employmentTypes ?? []} onPick={(v) => toggle("loai-hinh", params.employmentTypes ?? [], v)} /> },
    { key: "dang-trong", label: "Ngày đăng", summary: POSTED_OPTIONS.find(([d]) => d === params.postedWithinDays)?.[1], active: !!params.postedWithinDays, clear: () => update({ "dang-trong": undefined }), inBar: false,
      body: <OptionList single options={POSTED_OPTIONS.map(([value, label]) => ({ value, label }))} selected={params.postedWithinDays ? [params.postedWithinDays] : []} onPick={(v) => update({ "dang-trong": params.postedWithinDays === v ? undefined : v })} /> },
    { key: "phuc-loi", label: "Phúc lợi công ty", summary: params.benefits?.length ? `${BENEFITS[params.benefits[0]!].label}${params.benefits.length > 1 ? ` +${params.benefits.length - 1}` : ""}` : undefined, active: !!params.benefits?.length, clear: () => update({ "phuc-loi": undefined }), inBar: false,
      body: <BenefitTiles selected={params.benefits ?? []} onToggle={(code) => toggle("phuc-loi", params.benefits ?? [], code)} /> },
  ];

  const placeLabel = nameOf(provinces, params.provinceIds) ?? "Tất cả địa điểm";

  return (
    <PublicLayout>
      {/* ── Search band ── */}
      <section className="relative isolate bg-[#0b1220] text-white" data-testid="job-search-band">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(46rem_18rem_at_95%_-30%,rgba(197,30,75,.5),transparent),radial-gradient(30rem_16rem_at_-5%_150%,rgba(255,106,94,.22),transparent)]" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#e0264f]/60 to-[#ffa93e]/60" />
        </div>
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          <nav aria-label="Đường dẫn" className="mb-3 flex items-center gap-1 text-xs text-white/55">
            <Link href="/" className="hover:text-white">Trang chủ</Link><Arrow className="h-3 w-3 opacity-60" />
            <Link href={basePath} className="hover:text-white">{kind === "internship" ? "Thực tập" : "Việc làm"}</Link><Arrow className="h-3 w-3 opacity-60" />
            <span className="text-white/80">{params.q ? `“${params.q}”` : kind === "internship" ? "Tất cả vị trí thực tập" : "Tất cả việc làm"}</span>
          </nav>
          <form role="search" className="flex flex-col gap-2 rounded-xl bg-white p-1.5 shadow-[0_10px_40px_rgba(0,0,0,.25)] md:flex-row md:items-center md:gap-0"
            onSubmit={(e) => { e.preventDefault(); searchFor(keyword); }}>
            <div className="relative flex-1" ref={boxRef}>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
              <input value={keyword} onChange={(e) => { setKeyword(e.target.value); setShowSuggest(true); }} onFocus={() => setShowSuggest(true)}
                placeholder={kind === "internship" ? "Vị trí thực tập, kỹ năng, công ty…" : "Việc làm, công ty, kỹ năng…"} aria-label="Từ khóa tìm kiếm" autoComplete="off"
                className="h-12 w-full rounded-lg bg-transparent pl-11 pr-9 text-[15px] text-slate-900 outline-none placeholder:text-slate-400" />
              {keyword && <button type="button" aria-label="Xóa từ khóa" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => { setKeyword(""); if (params.q) searchFor(""); }}><X className="h-4 w-4" /></button>}
              {showSuggest && suggest.data && (suggest.data.titles.length > 0 || suggest.data.companies.length > 0) && (
                <div className="absolute left-0 right-0 top-[54px] z-40 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm text-slate-800 shadow-xl">
                  {suggest.data.titles.map((title) => (
                    <button key={title} type="button" className="flex w-full items-center gap-2 px-3.5 py-2 text-left hover:bg-slate-50" onClick={() => searchFor(title)}>
                      <Search className="h-3.5 w-3.5 text-slate-400" />{title}
                    </button>
                  ))}
                  {suggest.data.companies.map((c) => (
                    <Link key={c.id} href={`/doanh-nghiep/${c.id}`} className="flex items-center gap-2 border-t border-slate-100 px-3.5 py-2 hover:bg-slate-50">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">Công ty</span>{c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <span aria-hidden className="hidden h-7 w-px bg-slate-200 md:block" />
            <Popover open={placeOpen} onOpenChange={setPlaceOpen}>
              <PopoverTrigger asChild>
                <button type="button" className="flex h-12 items-center gap-2 rounded-lg px-3.5 text-left text-[15px] text-slate-800 hover:bg-slate-50 md:w-60" aria-label="Chọn địa điểm">
                  <MapPin className="h-[18px] w-[18px] shrink-0 text-slate-400" />
                  <span className={`min-w-0 flex-1 truncate ${params.provinceIds?.length ? "font-semibold" : "text-slate-600"}`}>{placeLabel}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 p-2">
                <button type="button" onClick={() => { update({ tinh: undefined }); setPlaceOpen(false); }} className={`mb-1 w-full rounded-md px-2.5 py-2 text-left text-sm hover:bg-slate-50 ${params.provinceIds?.length ? "text-slate-700" : "font-semibold text-[#bd1e49]"}`}>Tất cả địa điểm</button>
                <OptionList searchable placeholder="Tìm tỉnh, thành phố" options={provinces} selected={params.provinceIds ?? []} onPick={(v) => toggle("tinh", params.provinceIds ?? [], v)} />
              </PopoverContent>
            </Popover>
            <button type="submit" className="flex h-12 items-center justify-center gap-2 rounded-lg px-7 text-[15px] font-semibold text-white transition hover:brightness-110" style={{ background: BRAND }}>
              <Search className="h-4 w-4" />Tìm kiếm
            </button>
          </form>
        </div>
      </section>

      {/* ── Filter bar ── */}
      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur" data-testid="job-filter-bar">
        <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:px-6">
          <button type="button" onClick={() => setDrawerOpen(true)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${filterCount ? "border-[#bd1e49] bg-[#bd1e49] text-white" : "border-slate-300 bg-white text-slate-800 hover:border-slate-400"}`}>
            <SlidersHorizontal className="h-4 w-4" />Tất cả bộ lọc{filterCount ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-xs text-[#bd1e49]">{filterCount}</span> : null}
          </button>
          <span aria-hidden className="h-6 w-px shrink-0 bg-slate-200" />
          {groups.filter((g) => g.inBar || g.active).map((g) => (
            <FilterPill key={g.key} label={g.label} summary={g.summary} active={g.active} onClear={g.clear} wide={g.wide}>{g.body}</FilterPill>
          ))}
          {anyFilter && <button type="button" onClick={clearAll} className="shrink-0 px-2 text-sm font-semibold text-slate-500 hover:text-[#bd1e49]">Xóa lọc</button>}
        </div>
      </div>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b border-slate-200 px-5 py-4 text-left">
            <SheetTitle>Tất cả bộ lọc</SheetTitle>
            <SheetDescription>Kết quả cập nhật ngay khi bạn chọn.</SheetDescription>
          </SheetHeader>
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
            <section>
              <h3 className="mb-1.5 text-sm font-bold text-slate-900">Địa điểm</h3>
              <OptionList searchable placeholder="Tìm tỉnh, thành phố" options={provinces} selected={params.provinceIds ?? []} onPick={(v) => toggle("tinh", params.provinceIds ?? [], v)} />
            </section>
            {groups.map((g) => (
              <section key={g.key} className="border-t border-slate-100 pt-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">{g.label}</h3>
                  {g.active && <button type="button" className="text-xs font-semibold text-[#bd1e49] hover:underline" onClick={g.clear}>Bỏ chọn</button>}
                </div>
                {g.drawerBody ?? g.body}
                {g.key === "phuc-loi" && <p className="mt-2 text-xs text-slate-500">Chỉ hiện tin có đủ mọi phúc lợi bạn chọn.</p>}
              </section>
            ))}
          </div>
          <div className="flex gap-2 border-t border-slate-200 px-5 pb-[calc(.75rem+env(safe-area-inset-bottom))] pt-3">
            <button type="button" onClick={clearAll} className="h-11 flex-1 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50">Xóa tất cả</button>
            <button type="button" onClick={() => setDrawerOpen(false)} className="h-11 flex-1 rounded-lg text-sm font-semibold text-white" style={{ background: BRAND }}>
              Xem {result.isLoading ? "" : total.toLocaleString("vi-VN")} kết quả
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Results ── */}
      <div className="bg-[#f4f5f8]">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-5 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <main className="min-w-0">
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl" aria-live="polite">
              {result.isLoading && !result.data ? "Đang tìm…" : <>
                <span style={{ color: BRAND }}>{result.data?.totalIsCapped ? "Hơn 10.000" : total.toLocaleString("vi-VN")}</span> {noun}{params.q ? <> cho “{params.q}”</> : " phù hợp"}
              </>}
            </h1>

            {related.length > 0 && (
              <ScrollRow className="-mx-4 mt-3 items-center gap-1.5 px-4 sm:mx-0 sm:px-0">
                <span className="mr-1 text-sm text-slate-500">Gợi ý:</span>
                {related.map((name) => (
                  <button key={name} type="button" onClick={() => searchFor(name)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 hover:border-[#bd1e49]/50 hover:text-[#bd1e46] sm:py-1">{name}</button>
                ))}
              </ScrollRow>
            )}

            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-2 py-1.5 sm:mt-4 sm:flex-wrap sm:px-4 sm:py-2.5">
              <div className="flex min-w-0 items-center gap-1 text-[13px] sm:flex-wrap sm:gap-x-4 sm:gap-y-1 sm:text-sm" role="radiogroup" aria-label="Sắp xếp">
                <span className="hidden text-slate-500 sm:inline">Sắp xếp theo:</span>
                {SORTS.filter(([value]) => value !== "relevance" || params.q).map(([value, label]) => (
                  <label key={value} className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#bd1e46] sm:min-h-0 sm:bg-transparent sm:px-0 ${sort === value ? "bg-[#fdf0f3]" : ""}`}>
                    <input type="radio" name="sort" className="h-4 w-4 accent-[#bd1e46] max-sm:sr-only" checked={sort === value} onChange={() => update({ "sap-xep": value })} />
                    <span className={sort === value ? "font-semibold text-slate-900" : "text-slate-600"}>{label}</span>
                  </label>
                ))}
              </div>
              <button type="button" onClick={createAlert} disabled={actions.createAlert.isPending} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 pr-2 text-[13px] font-semibold hover:underline disabled:opacity-50 sm:min-h-0 sm:pr-0 sm:text-sm" style={{ color: BRAND }}>
                <BellPlus className="h-4 w-4" /><span className="sr-only sm:not-sr-only">Nhận thông báo việc mới</span><span aria-hidden className="max-[359px]:hidden sm:hidden">Báo việc mới</span>
              </button>
            </div>

            <div className="mt-3">
              {result.isLoading ? <Spinner label="Đang tìm việc phù hợp…" />
                : result.isError ? <ErrorNote error={result.error} onRetry={() => result.refetch()} />
                : result.data!.items.length === 0 ? (
                  <Empty title="Chưa có tin phù hợp với tìm kiếm này" hint="Thử bỏ bớt bộ lọc, dùng từ khóa ngắn hơn, hoặc bật thông báo để nhận tin ngay khi có việc mới."
                    action={<button type="button" onClick={() => navigate(basePath)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50">Xem tất cả tin</button>} />
                ) : (
                  <div className={`space-y-3 transition-opacity ${result.isPlaceholderData ? "opacity-60" : ""}`}>
                    {result.data!.items.map((posting) => (
                      <JobRow key={posting.publicId} posting={posting} saved={saved.has(posting.publicId)} onToggleSave={() => toggleSave(posting.publicId)} onSkill={searchFor} />
                    ))}
                  </div>
                )}
            </div>

            {pageCount > 1 && <Pager page={page} pageCount={pageCount} onGo={(n) => update({ trang: n > 1 ? n : undefined }, true)} />}
          </main>

          {/* ── Right column ── */}
          <aside className="space-y-4 lg:sticky lg:top-[132px] lg:max-h-[calc(100vh-148px)] lg:self-start lg:overflow-y-auto lg:pb-2 lg:[scrollbar-width:thin]">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="bg-gradient-to-br from-[#0b1220] to-[#3a0d1d] px-5 py-4 text-white">
                <BellPlus className="h-6 w-6 text-[#ff8aa2]" />
                <p className="mt-2 font-bold">Nhận việc làm mới qua thông báo</p>
                <p className="mt-1 text-sm text-white/70">Lưu tìm kiếm này, chúng tôi báo ngay khi có tin phù hợp.</p>
              </div>
              <div className="p-4">
                <button type="button" onClick={createAlert} disabled={actions.createAlert.isPending} className="h-10 w-full rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ background: BRAND }}>Tạo thông báo việc làm</button>
              </div>
            </div>
            <PromoBanner banner={PROMO_BANNERS.salary} layout="tall" />
            <div className="rounded-xl border border-slate-200 bg-white p-2">
              {[
                { href: "/candidate/cv", icon: FileText, title: "Tạo CV online", hint: "Mẫu CV chuẩn, in ra PDF" },
                { href: "/luong", icon: Calculator, title: "Tra cứu lương", hint: "So sánh lương theo vị trí" },
                { href: "/doanh-nghiep", icon: Briefcase, title: "Khám phá doanh nghiệp", hint: "Đánh giá, phúc lợi, tin đang tuyển" },
              ].map(({ href, icon: Icon, title, hint }) => (
                <Link key={href} href={href} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-slate-50">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#fdf1f4] text-[#bd1e49]"><Icon className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-900">{title}</span><span className="block truncate text-xs text-slate-500">{hint}</span></span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
            {functions && functions.some((g) => g.count > 0) && (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="mb-2 text-sm font-bold text-slate-900">Ngành nghề nổi bật</p>
                <div className="flex flex-wrap gap-1.5">
                  {[...functions].filter((g) => g.count > 0).sort((a, b) => b.count - a.count).slice(0, 10).map((g) => (
                    <button key={g.id} type="button" onClick={() => update({ "nganh-nghe": toggleGroup(g, params.functionIds ?? []) })}
                      className={`rounded-full border px-2.5 py-1 text-xs ${params.functionIds?.includes(g.id) ? "border-[#bd1e49] bg-[#fdf1f4] text-[#bd1e49]" : "border-slate-200 text-slate-600 hover:border-slate-400"}`}>{g.label} <span className="text-slate-400">{g.count}</span></button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
