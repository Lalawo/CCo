import { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "wouter";
import { useListJobs, getListJobsQueryKey } from "@workspace/api-client-react";
import { useSiteFeatures } from "@/hooks/use-site-features";
import {
  Search, MapPin, Building2, DollarSign, Bookmark, SlidersHorizontal,
  X, ChevronDown, ChevronUp, Camera, CalendarDays,
  Clock, Filter, RotateCcw, Check, TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PublicLayout from "@/components/layout/PublicLayout";
import { useJobIndustries } from "@/hooks/use-job-industries";
import { useSavedItems } from "@/hooks/use-saved-items";

// ─── Master Data ────────────────────────────────────────────────────────────
const MAJORS: Record<string,string[]> = {
  "Công nghệ thông tin": ["AI / Machine Learning","Software Engineering","Data Science","Cyber Security","Web Development","Mobile Development"],
  "Tài chính - Ngân hàng": ["Ngân hàng","Chứng khoán","Bảo hiểm","Kế toán - Kiểm toán","Tài chính doanh nghiệp"],
  "Marketing": ["Digital Marketing","Trade Marketing","Brand Marketing","Content Marketing","Performance Marketing"],
  "Kế toán - Kiểm toán": ["Kế toán tổng hợp","Kiểm toán nội bộ","Thuế","Kế toán tài chính"],
};
const LOCATIONS_REGIONS = {
  "Miền Bắc": ["Hà Nội","Hải Phòng","Quảng Ninh","Bắc Ninh","Hải Dương","Thái Nguyên","Vĩnh Phúc"],
  "Miền Trung": ["Đà Nẵng","Huế","Quảng Nam","Bình Định","Khánh Hòa"],
  "Miền Nam": ["TP. Hồ Chí Minh","Bình Dương","Đồng Nai","Long An","Bà Rịa - Vũng Tàu","Cần Thơ"],
};
const JOB_TYPES    = ["Full Time","Part Time","Freelance","Contract","Seasonal"];
const WORK_MODES   = ["Onsite","Hybrid","Remote"];
const LEVELS       = ["Intern","Fresher","Junior","Senior","Leader","Manager","Director","C-Level"];
const EXPERIENCE   = ["Không yêu cầu","Dưới 1 năm","1–3 năm","3–5 năm","5–10 năm","Trên 10 năm"];
const SALARY_VND   = ["0–5 triệu","5–10 triệu","10–15 triệu","15–20 triệu","20–30 triệu","30–50 triệu","50+ triệu"];
const COMPANY_TYPES= ["FDI","Startup","SME","Tập đoàn","Nhà nước","NGO"];
const COMPANY_SIZES= ["1–10","11–50","51–200","201–500","500–1.000","1.000+"];
const EDUCATION    = ["THPT","Trung cấp","Cao đẳng","Đại học","Thạc sĩ","Tiến sĩ"];
const SKILLS_LIST  = ["React","TypeScript","Python","Java","Node.js","SQL","AutoCAD","PLC","Excel","Power BI","Figma","AWS","Docker","Kubernetes","Sales","CRM"];
const CERTS        = ["TOEIC","IELTS","MOS","AWS Certified","CCNA","PMP","CFA","ACCA","Google Analytics"];
const LANGUAGES    = ["Tiếng Anh","Tiếng Nhật","Tiếng Hàn","Tiếng Trung","Tiếng Đức","Tiếng Pháp"];
const POSTED       = ["24 giờ qua","3 ngày qua","7 ngày qua","30 ngày qua"];
const BENEFITS     = ["Laptop","BHXH đầy đủ","Du lịch hàng năm","Xe đưa đón","Khám sức khỏe","Thưởng KPI","Stock Options","Học phí 100%"];
const INTERN_TYPES = ["Academic Internship","Graduation Internship","Recruitment Internship","Paid Internship","Unpaid Internship"];
const TOUR_TAGS    = ["Có Company Tour","Sắp diễn ra","Còn chỗ đăng ký","Có chứng nhận"];
const FAIR_TAGS    = ["Có gian hàng Career Fair","Đang tuyển tại Career Fair","Có lịch phỏng vấn nhanh"];
const SORT_OPTIONS = ["Mới nhất","Lương cao nhất","Lương thấp nhất"];

// ─── Types ──────────────────────────────────────────────────────────────────
type Filters = {
  keyword: string;
  industries: string[];
  majors: string[];
  locations: string[];
  jobTypes: string[];
  workModes: string[];
  levels: string[];
  experience: string[];
  salary: string[];
  companyTypes: string[];
  companySizes: string[];
  education: string[];
  skills: string[];
  certs: string[];
  languages: string[];
  postedWithin: string;
  benefits: string[];
  internshipTypes: string[];
  tourTags: string[];
  fairTags: string[];
};

const EMPTY: Filters = {
  keyword:"",industries:[],majors:[],locations:[],jobTypes:[],workModes:[],
  levels:[],experience:[],salary:[],companyTypes:[],companySizes:[],
  education:[],skills:[],certs:[],languages:[],postedWithin:"",benefits:[],
  internshipTypes:[],tourTags:[],fairTags:[],
};

type DisplayJob = {
  id: number;
  title?: string | null;
  companyName?: string | null;
  location?: string | null;
  jobType?: string | null;
  industry?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  createdAt?: string;
  status?: string;
  level?: string;
  workMode?: string;
};

const SALARY_RANGES: Record<string, [number, number]> = {
  "0–5 triệu": [0, 5],
  "5–10 triệu": [5, 10],
  "10–15 triệu": [10, 15],
  "15–20 triệu": [15, 20],
  "20–30 triệu": [20, 30],
  "30–50 triệu": [30, 50],
  "50+ triệu": [50, 9999],
};

function normalizeJobType(jt: string | null | undefined): string {
  if (!jt) return "";
  if (jt === "full-time") return "Full Time";
  if (jt === "part-time") return "Part Time";
  if (jt === "contract") return "Contract";
  if (jt === "freelance") return "Freelance";
  if (jt === "seasonal") return "Seasonal";
  return jt;
}

function getInitialFilters(): Filters {
  const params = new URLSearchParams(window.location.search);
  const keyword = params.get("q")?.trim() || params.get("search")?.trim() || "";
  const province = params.get("province")?.trim();
  return { ...EMPTY, keyword, locations: province ? [province] : [] };
}

function postedDateLabel(value?: string) {
  if (!value) return "Ngày đăng chưa cập nhật";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Ngày đăng chưa cập nhật" : date.toLocaleDateString("vi-VN");
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function toggle(arr: string[], val: string): string[] {
  return arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val];
}
function countActive(f: Filters): number {
  return [
    f.keyword?1:0,
    f.industries.length,f.majors.length,f.locations.length,
    f.jobTypes.length,f.workModes.length,f.levels.length,f.experience.length,
    f.salary.length,f.companyTypes.length,f.companySizes.length,
    f.education.length,f.skills.length,f.certs.length,f.languages.length,
    f.postedWithin?1:0,f.benefits.length,f.internshipTypes.length,
    f.tourTags.length,f.fairTags.length,
  ].reduce((a,b)=>a+b,0);
}
function allChips(f: Filters): {label:string; key:keyof Filters; val:string}[] {
  const out: {label:string; key:keyof Filters; val:string}[] = [];
  if (f.keyword) out.push({label:`"${f.keyword}"`,key:"keyword",val:f.keyword});
  if (f.postedWithin) out.push({label:f.postedWithin,key:"postedWithin",val:f.postedWithin});
  const arrFields: (keyof Filters)[] = ["industries","majors","locations","jobTypes","workModes","levels","experience","salary","companyTypes","companySizes","education","skills","certs","languages","benefits","internshipTypes","tourTags","fairTags"];
  arrFields.forEach(k => (f[k] as string[]).forEach(v => out.push({label:v,key:k,val:v})));
  return out;
}

// ─── Sub-components ──────────────────────────────────────────────────────────
function CheckGroup({ title, items, selected, onChange, max = 99 }: {
  title: string; items: string[]; selected: string[];
  onChange: (arr: string[]) => void; max?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, max);
  return (
    <div className="border-t pt-4">
      <h4 className="font-semibold text-sm text-slate-700 mb-3">{title}</h4>
      <div className="space-y-2">
        {visible.map(item => (
          <label key={item} className="flex items-center gap-2.5 cursor-pointer group">
            <div onClick={() => onChange(toggle(selected, item))}
              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all cursor-pointer ${selected.includes(item) ? "bg-primary border-primary" : "border-slate-300 group-hover:border-primary/60"}`}>
              {selected.includes(item) && <Check className="w-3 h-3 text-white" />}
            </div>
            <span className={`text-sm transition-colors ${selected.includes(item) ? "text-primary font-semibold" : "text-slate-600 group-hover:text-slate-900"}`}>
              {item}
            </span>
          </label>
        ))}
      </div>
      {items.length > max && (
        <button onClick={() => setExpanded(e => !e)} className="mt-2 text-xs text-primary hover:underline flex items-center gap-1">
          {expanded ? <><ChevronUp className="w-3 h-3" />Thu gọn</> : <><ChevronDown className="w-3 h-3" />+{items.length - max} thêm</>}
        </button>
      )}
    </div>
  );
}

function SectionTitle({ icon, title, badge }: { icon: React.ReactNode; title: string; badge?: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      {icon}
      <h3 className="font-bold text-sm text-slate-800">{title}</h3>
      {badge && <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-semibold">{badge}</span>}
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function Jobs() {
  const { data: siteFeatures } = useSiteFeatures();
  const [filters, setFilters] = useState<Filters>(getInitialFilters);
  const [draft, setDraft] = useState<Filters>(getInitialFilters);   // advanced panel draft
  const [panelOpen, setPanelOpen] = useState(false);
  const [sortBy, setSortBy] = useState("Mới nhất");
  const [skillInput, setSkillInput] = useState("");
  const [locSearch, setLocSearch] = useState("");
  const { items: savedItems, toggle: toggleSavedItem } = useSavedItems();
  const { data: industryCatalog = [] } = useJobIndustries();
  const industries = industryCatalog.map(item => item.label);
  const panelRef = useRef<HTMLDivElement>(null);

  const activeCount = useMemo(() => countActive(filters), [filters]);
  const chips = useMemo(() => allChips(filters), [filters]);

  const listParams = { search: filters.keyword.trim() || undefined, limit: 100 };
  const { data: jobs, isLoading, isError, error } = useListJobs(listParams, {
    query: { queryKey: getListJobsQueryKey(listParams) },
  });

  const allJobs = useMemo<DisplayJob[]>(() => {
    return (jobs || []).map(job => ({
      ...job,
      companyName: job.companyName || job.schoolName || "Thông tin doanh nghiệp chưa cập nhật",
      companyLogo: job.companyLogo || job.schoolLogo,
    })) as DisplayJob[];
  }, [jobs]);

  const displayJobs = useMemo<DisplayJob[]>(() => {
    let list = allJobs;
    const kw = filters.keyword.toLowerCase().trim();
    if (kw) {
      list = list.filter(j =>
        (j.title || "").toLowerCase().includes(kw) ||
        (j.companyName || "").toLowerCase().includes(kw) ||
        (j.industry || "").toLowerCase().includes(kw)
      );
    }
    if (filters.industries.length > 0) {
      list = list.filter(j => filters.industries.includes(j.industry || ""));
    }
    if (filters.locations.length > 0) {
      list = list.filter(j => filters.locations.some(loc => (j.location || "").includes(loc)));
    }
    if (filters.jobTypes.length > 0) {
      list = list.filter(j => filters.jobTypes.includes(normalizeJobType(j.jobType)));
    }
    if (filters.workModes.length > 0) {
      list = list.filter(j => !j.workMode || filters.workModes.includes(j.workMode));
    }
    if (filters.levels.length > 0) {
      list = list.filter(j => !j.level || filters.levels.includes(j.level));
    }
    if (filters.salary.length > 0) {
      list = list.filter(j => {
        const mn = j.salaryMin; const mx = j.salaryMax;
        if (!mn || !mx) return true;
        return filters.salary.some(s => {
          const r = SALARY_RANGES[s];
          return r && mx >= r[0] && mn <= r[1];
        });
      });
    }
    if (sortBy === "Lương cao nhất") list = [...list].sort((a, b) => (b.salaryMax || 0) - (a.salaryMax || 0));
    else if (sortBy === "Lương thấp nhất") list = [...list].sort((a, b) => (a.salaryMin || 0) - (b.salaryMin || 0));
    else list = [...list].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return list;
  }, [allJobs, filters, sortBy]);

  // Close panel on outside click
  useEffect(() => {
    function h(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setPanelOpen(false);
    }
    if (panelOpen) document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [panelOpen]);

  function set<K extends keyof Filters>(k: K, v: Filters[K]) {
    setFilters(p => ({...p, [k]: v}));
  }
  function setD<K extends keyof Filters>(k: K, v: Filters[K]) {
    setDraft(p => ({...p, [k]: v}));
  }
  function removeChip(c: {key:keyof Filters; val:string}) {
    if (c.key === "keyword" || c.key === "postedWithin") {
      set(c.key, "" as any);
    } else {
      set(c.key, toggle(filters[c.key] as string[], c.val) as any);
    }
  }
  function applyPanel() {
    setFilters(draft);
    setPanelOpen(false);
  }
  function openPanel() {
    setDraft(filters);
    setPanelOpen(true);
  }

  const locFiltered = Object.entries(LOCATIONS_REGIONS).flatMap(([region, cities]) =>
    cities.filter(c => c.toLowerCase().includes(locSearch.toLowerCase())).map(c => ({region, city:c}))
  );

  const skillSuggestions = SKILLS_LIST.filter(s =>
    skillInput.length > 0 && s.toLowerCase().includes(skillInput.toLowerCase()) && !draft.skills.includes(s)
  );

  return (
    <PublicLayout>
      {/* ── Hero / Primary search ─────────────────────────────────────────── */}
      <div className="bg-[#e9ede3] py-12 text-[#243d36]">
        <div className="container mx-auto px-4">
          <Badge className="mb-3 border-[#c9d5c7] bg-[#f5f6ef] text-[#486d60]">Danh mục công khai</Badge>
          <h1 className="mb-1 font-display text-4xl font-bold tracking-tight">Việc làm</h1>
          <p className="mb-7 max-w-2xl text-sm text-[#617168]">Tin tuyển dụng hiển thị theo dữ liệu hiện có trong danh mục. Số lượng và thông tin có thể thay đổi.</p>

          {/* Primary search bar */}
          <div className="flex max-w-5xl flex-wrap gap-1.5 rounded-2xl border border-[#d9d6ca] bg-[#fbfaf6] p-2 shadow-[0_18px_45px_-30px_rgba(22,57,52,.42)]">
            {/* Keyword */}
            <div className="flex min-w-48 flex-1 items-center gap-2 rounded-xl bg-[#f2f0e8] px-3 py-2.5">
              <Search className="w-4 h-4 shrink-0 text-[#728078]" />
              <input value={filters.keyword} onChange={e => set("keyword", e.target.value)}
                placeholder="Vị trí, kỹ năng, mã tuyển dụng, công ty..."
                className="w-full bg-transparent text-sm text-[#263e37] outline-none placeholder:text-[#92958c]" />
              {filters.keyword && <button onClick={() => set("keyword","")}><X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" /></button>}
            </div>

            {/* Location mini-dropdown */}
            <LocationPicker selected={filters.locations} onChange={v => set("locations", v)} />

            {/* Ngành nghề mini */}
            <MiniSelect label="Ngành nghề" options={industries} selected={filters.industries} onChange={v => set("industries", v)} />

            {/* Kinh nghiệm mini */}
            <MiniSelect label="Kinh nghiệm" options={EXPERIENCE} selected={filters.experience} onChange={v => set("experience", v)} />

            {/* Mức lương mini */}
            <MiniSelect label="Mức lương" options={SALARY_VND} selected={filters.salary} onChange={v => set("salary", v)} />

            {/* Advanced filter button */}
            <button onClick={openPanel}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${activeCount > 0 ? "border-[#176b60] bg-[#176b60] text-white" : "border-[#deddd3] bg-[#fbfaf6] text-[#52675d] hover:border-[#8fb5a7] hover:text-[#176b60]"}`}>
              <Filter className="w-4 h-4" />
              Bộ lọc nâng cao
              {activeCount > 0 && <span className="bg-white text-primary rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">{activeCount}</span>}
            </button>

            <Button className="shrink-0 rounded-xl bg-[#176b60] px-6 text-white hover:bg-[#12584f]" onClick={() => set("keyword", filters.keyword.trim())}>
              <Search className="w-4 h-4 mr-1.5" />Tìm kiếm
            </Button>
          </div>

          {/* Suggestions */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-[#758178]">
            <span>Thử tìm kiếm:</span>
            {["Frontend Developer","Data Analyst","Product Manager","Java Developer","Marketing Manager"].map(t => (
              <button key={t} onClick={() => set("keyword", t)} className="text-[#54786b] underline underline-offset-2 transition-colors hover:text-[#176b60]">{t}</button>
            ))}
          </div>
          <p className="mt-3 max-w-3xl text-xs leading-5 text-[#758178]">Danh sách từ API; hồ sơ hiển thị không đồng nghĩa tin đăng hoặc đơn vị đã được CareerConnect xác minh.</p>
        </div>
      </div>

      {/* ── Active filter chips ───────────────────────────────────────────── */}
      {chips.length > 0 && (
        <div className="bg-white border-b border-slate-100 py-2.5 px-4">
          <div className="container mx-auto flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-500 shrink-0">Đang lọc:</span>
            {chips.map((c, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-[#c9d9cf] bg-[#edf2eb] px-2.5 py-1 text-xs font-semibold text-[#397468]">
                {c.label}
                <button onClick={() => removeChip(c)} className="hover:opacity-70"><X className="w-3 h-3" /></button>
              </span>
            ))}
            <button onClick={() => setFilters(EMPTY)} className="text-xs text-slate-500 hover:text-red-600 underline underline-offset-2 transition-colors flex items-center gap-1">
              <RotateCcw className="w-3 h-3" />Xóa tất cả
            </button>
          </div>
        </div>
      )}

      {/* ── Main layout ───────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 py-8 flex gap-7">

        {/* ── Sidebar (desktop) ─────────────────────────────────────────── */}
        <aside className="w-64 shrink-0 hidden lg:block">
          <div className="sticky top-20 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-y-auto max-h-[calc(100vh-100px)]">
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#548174]" />
                  <span className="font-extrabold text-sm text-slate-800">Bộ lọc</span>
                  {activeCount > 0 && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#176b60] text-xs font-bold text-white">{activeCount}</span>}
                </div>
                {activeCount > 0 && (
                  <button onClick={() => setFilters(EMPTY)} className="text-xs text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1">
                    <RotateCcw className="w-3 h-3" />Xóa
                  </button>
                )}
              </div>

              <CheckGroup title="Cấp bậc" items={LEVELS} selected={filters.levels} onChange={v => set("levels", v)} max={6} />
              <CheckGroup title="Kinh nghiệm" items={EXPERIENCE} selected={filters.experience} onChange={v => set("experience", v)} />
              <CheckGroup title="Mức lương" items={SALARY_VND} selected={filters.salary} onChange={v => set("salary", v)} max={5} />
              <CheckGroup title="Hình thức làm việc" items={WORK_MODES} selected={filters.workModes} onChange={v => set("workModes", v)} />
              <CheckGroup title="Loại hình công việc" items={JOB_TYPES} selected={filters.jobTypes} onChange={v => set("jobTypes", v)} />
              <CheckGroup title="Ngành nghề" items={industries} selected={filters.industries} onChange={v => set("industries", v)} max={6} />
              <CheckGroup title="Loại doanh nghiệp" items={COMPANY_TYPES} selected={filters.companyTypes} onChange={v => set("companyTypes", v)} />
              <CheckGroup title="Quy mô doanh nghiệp" items={COMPANY_SIZES} selected={filters.companySizes} onChange={v => set("companySizes", v)} />

              {/* Nâng cao button */}
              <button onClick={openPanel}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#b4cbbb] py-2.5 text-sm font-semibold text-[#397468] transition-colors hover:bg-[#edf2eb]">
                <Filter className="w-4 h-4" />Thêm bộ lọc nâng cao
                <span className="text-xs text-slate-400">(+14 tiêu chí)</span>
              </button>
            </div>
          </div>
        </aside>

        {/* ── Job list ─────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0">
          {/* Sort bar */}
          <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
            <p className="text-sm text-slate-500">
              <span className="font-extrabold text-slate-800">{displayJobs.length.toLocaleString("vi-VN")}</span> kết quả việc làm trong danh sách
              {activeCount > 0 && <span className="text-[#397468]"> (đang lọc)</span>}
              <span className="block text-xs text-slate-400 mt-1">Danh sách lấy tối đa 100 tin mới nhất từ API.</span>
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 hidden sm:block">Sắp xếp:</span>
              <div className="flex gap-1">
                {SORT_OPTIONS.map(opt => (
                  <button key={opt} onClick={() => setSortBy(opt)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${sortBy === opt ? "bg-[#176b60] text-white shadow-sm" : "border border-[#deddd3] bg-[#fbfaf6] text-[#617168] hover:border-[#8fb5a7] hover:text-[#176b60]"}`}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mb-5">
            {siteFeatures?.companyTourVisible === true && <Link href="/tham-quan" className="text-xs text-orange-700 bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-full">Khám phá Company Tour</Link>}
            {siteFeatures?.careerFairVisible === true && <Link href="/career-fair" className="text-xs text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full">Khám phá Career Fair</Link>}
          </div>

          {/* Mobile filter button */}
          <button onClick={openPanel} className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#b4cbbb] py-2.5 text-sm font-semibold text-[#397468] transition-colors hover:bg-[#edf2eb] lg:hidden">
            <Filter className="w-4 h-4" />
            Bộ lọc {activeCount > 0 && `(${activeCount} đang dùng)`}
          </button>

          {isLoading ? (
            <div className="space-y-4">
              {[1,2,3,4,5].map(i => <div key={i} className="h-36 bg-slate-100 animate-pulse rounded-2xl" />)}
            </div>
          ) : isError ? (
            <div role="alert" className="py-20 text-center bg-white rounded-2xl border text-red-700">
              <p>Không thể tải danh sách việc làm.</p>
              <p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayJobs.map(job => {
                const saved = savedItems.some(item => item.kind === "job" && item.id === String(job.id));
                return (
                  <div key={job.id} className="group rounded-2xl border border-[#e3e0d7] bg-[#fbfaf6] p-5 transition-all hover:border-[#a9c0b0] hover:shadow-md">
                    <div className="flex items-start gap-4">
                      {/* Logo */}
                      <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 group-hover:border-primary/20 transition-colors">
                        <Building2 className="w-6 h-6 text-slate-400" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap mb-0.5">
                          <Link href={`/viec-lam/${job.id}`} className="text-base font-extrabold text-[#293f38] transition-colors hover:text-[#176b60]">
                            {job.title}
                          </Link>
                          {job.status === "active" && <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-bold">Đang tuyển</Badge>}
                        </div>

                        <p className="text-sm text-slate-500 mb-2.5 font-medium">{job.companyName}</p>

                        <div className="flex flex-wrap gap-1.5 mb-3">
                          <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg">
                            <MapPin className="w-3 h-3 text-slate-400" />{job.location}
                          </span>
                          <span className="text-xs text-slate-600 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg">
                            {job.jobType === "full-time" ? "Full Time" : job.jobType}
                          </span>
                          <span className="text-xs text-slate-600 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg">{job.industry}</span>
                          {job.salaryMin && job.salaryMax && (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-lg font-semibold">
                              <DollarSign className="w-3 h-3" />{job.salaryMin} – {job.salaryMax} triệu
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-xs text-slate-400 px-2 py-1 rounded-lg">
                            <Clock className="w-3 h-3" />{postedDateLabel(job.createdAt)}
                          </span>
                        </div>

                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            aria-label={saved ? `Bỏ lưu ${job.title || "việc làm"}` : `Lưu ${job.title || "việc làm"}`}
                            data-testid={`button-save-job-${job.id}`}
                            onClick={() => toggleSavedItem({
                              id: String(job.id),
                              kind: "job",
                              title: job.title || "Tin tuyển dụng",
                              subtitle: job.companyName || undefined,
                              href: `/viec-lam/${job.id}`,
                            })}
                            className={`rounded-xl border p-2 transition-all ${saved ? "border-[#b4cbbb] bg-[#edf2eb] text-[#397468]" : "border-[#deddd3] text-slate-400 hover:border-[#b4cbbb] hover:text-[#397468]"}`}>
                            <Bookmark className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
                          </button>
                        </div>
                        <Link href={`/viec-lam/${job.id}`}>
                          <Button size="sm" className="rounded-xl bg-[#176b60] px-5 text-xs text-white hover:bg-[#12584f]">Ứng tuyển</Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}

              {displayJobs.length === 0 && (
                <div className="bg-white rounded-2xl border border-slate-100 py-24 text-center">
                  <Search className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <h3 className="font-bold text-slate-700 mb-1">Không tìm thấy kết quả</h3>
                  <p className="text-slate-400 text-sm">Thử thay đổi từ khóa hoặc bộ lọc.</p>
                  <Button variant="outline" size="sm" className="mt-4 rounded-xl" onClick={() => setFilters(EMPTY)}>Xóa bộ lọc</Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Advanced filter slide-over panel ──────────────────────────────── */}
      {panelOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Overlay */}
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setPanelOpen(false)} />

          {/* Panel */}
          <div ref={panelRef} className="w-full max-w-xl bg-white shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-primary/5 to-violet-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
                  <SlidersHorizontal className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-extrabold text-slate-800">Bộ lọc nâng cao</h2>
                  <p className="text-xs text-slate-500">21 tiêu chí tìm kiếm</p>
                </div>
              </div>
              <button onClick={() => setPanelOpen(false)} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-0">

              {/* F1 - Từ khóa */}
              <Section icon={<Search className="w-4 h-4 text-slate-500" />} title="Từ khóa">
                <input value={draft.keyword} onChange={e => setD("keyword", e.target.value)}
                  placeholder="Vị trí, tên công ty, mã tuyển dụng..."
                  className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
                <div className="flex gap-2 flex-wrap mt-2">
                  {["Sales","Marketing","Java","React","Intern"].map(s => (
                    <button key={s} onClick={() => setD("keyword", s)}
                      className="text-xs bg-slate-100 text-slate-600 hover:bg-primary/10 hover:text-primary px-2.5 py-1 rounded-full transition-colors">{s}</button>
                  ))}
                </div>
              </Section>

              {/* F2 - Ngành nghề */}
              <Section icon={<TrendingUp className="w-4 h-4 text-blue-500" />} title="Ngành nghề" desc="Chọn một hoặc nhiều ngành">
                <div className="grid grid-cols-2 gap-1.5">
                  {industries.map(ind => (
                    <button key={ind} onClick={() => setD("industries", toggle(draft.industries, ind))}
                      className={`text-left text-xs px-3 py-2 rounded-xl border transition-all font-medium ${draft.industries.includes(ind) ? "bg-primary text-white border-primary" : "border-slate-200 text-slate-600 hover:border-primary/40 hover:text-primary bg-white"}`}>
                      {ind}
                    </button>
                  ))}
                </div>
              </Section>

              {/* F3 - Chuyên ngành */}
              {draft.industries.length > 0 && (
                <Section icon={<span className="text-sm">🎓</span>} title="Chuyên ngành" desc="Chọn chuyên ngành trong ngành đã chọn" badge="Độc quyền">
                  {draft.industries.filter(ind => MAJORS[ind]).map(ind => (
                    <div key={ind} className="mb-3">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{ind}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(MAJORS[ind] ?? []).map(m => (
                          <button key={m} onClick={() => setD("majors", toggle(draft.majors, m))}
                            className={`text-xs px-3 py-1.5 rounded-xl border transition-all font-medium ${draft.majors.includes(m) ? "bg-violet-600 text-white border-violet-600" : "border-slate-200 text-slate-600 hover:border-violet-300 hover:text-violet-700"}`}>{m}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </Section>
              )}

              {/* F4 - Địa điểm */}
              <Section icon={<MapPin className="w-4 h-4 text-red-500" />} title="Địa điểm" desc="Theo vùng hoặc tỉnh thành">
                <input value={locSearch} onChange={e => setLocSearch(e.target.value)}
                  placeholder="Tìm tỉnh/thành..." className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-primary/40" />
                <div className="space-y-3 max-h-44 overflow-y-auto pr-1">
                  {Object.entries(LOCATIONS_REGIONS).map(([region, cities]) => {
                    const visible = cities.filter(c => c.toLowerCase().includes(locSearch.toLowerCase()));
                    if (!visible.length) return null;
                    return (
                      <div key={region}>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{region}</span>
                          <button onClick={() => {
                            const all = visible.every(c => draft.locations.includes(c));
                            setD("locations", all ? draft.locations.filter(l => !visible.includes(l)) : [...new Set([...draft.locations,...visible])]);
                          }} className="text-xs text-primary hover:underline">
                            {visible.every(c => draft.locations.includes(c)) ? "Bỏ chọn hết" : "Chọn hết"}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {visible.map(city => (
                            <button key={city} onClick={() => setD("locations", toggle(draft.locations, city))}
                              className={`text-xs px-2.5 py-1.5 rounded-xl border transition-all font-medium ${draft.locations.includes(city) ? "bg-red-500 text-white border-red-500" : "border-slate-200 text-slate-600 hover:border-red-300"}`}>{city}</button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Section>

              {/* F5+F6 - Loại hình + Hình thức */}
              <Section icon={<span className="text-sm">💼</span>} title="Loại hình & Hình thức làm việc">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Loại hình</p>
                    <div className="space-y-1.5">
                      {JOB_TYPES.map(t => <ChipToggle key={t} label={t} active={draft.jobTypes.includes(t)} onClick={() => setD("jobTypes", toggle(draft.jobTypes, t))} />)}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Hình thức</p>
                    <div className="space-y-1.5">
                      {WORK_MODES.map(m => <ChipToggle key={m} label={m} active={draft.workModes.includes(m)} onClick={() => setD("workModes", toggle(draft.workModes, m))} />)}
                    </div>
                  </div>
                </div>
              </Section>

              {/* F7 - Cấp bậc */}
              <Section icon={<span className="text-sm">🏆</span>} title="Cấp bậc">
                <div className="flex flex-wrap gap-2">
                  {LEVELS.map(l => (
                    <button key={l} onClick={() => setD("levels", toggle(draft.levels, l))}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.levels.includes(l) ? "bg-primary text-white border-primary" : "border-slate-200 text-slate-600 hover:border-primary/40 hover:text-primary"}`}>{l}</button>
                  ))}
                </div>
              </Section>

              {/* F8 - Kinh nghiệm */}
              <Section icon={<Clock className="w-4 h-4 text-amber-500" />} title="Kinh nghiệm">
                <div className="flex flex-wrap gap-2">
                  {EXPERIENCE.map(e => (
                    <button key={e} onClick={() => setD("experience", toggle(draft.experience, e))}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.experience.includes(e) ? "bg-amber-500 text-white border-amber-500" : "border-slate-200 text-slate-600 hover:border-amber-300"}`}>{e}</button>
                  ))}
                </div>
              </Section>

              {/* F9 - Mức lương */}
              <Section icon={<DollarSign className="w-4 h-4 text-emerald-500" />} title="Mức lương (VNĐ/tháng)">
                <div className="flex flex-wrap gap-2">
                  {SALARY_VND.map(s => (
                    <button key={s} onClick={() => setD("salary", toggle(draft.salary, s))}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.salary.includes(s) ? "bg-emerald-500 text-white border-emerald-500" : "border-slate-200 text-slate-600 hover:border-emerald-300"}`}>{s}</button>
                  ))}
                </div>
              </Section>

              {/* F10+F11 - Loại + quy mô DN */}
              <Section icon={<Building2 className="w-4 h-4 text-slate-500" />} title="Doanh nghiệp">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Loại hình DN</p>
                    <div className="space-y-1.5">
                      {COMPANY_TYPES.map(t => <ChipToggle key={t} label={t} active={draft.companyTypes.includes(t)} onClick={() => setD("companyTypes", toggle(draft.companyTypes, t))} />)}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Quy mô</p>
                    <div className="space-y-1.5">
                      {COMPANY_SIZES.map(s => <ChipToggle key={s} label={s} active={draft.companySizes.includes(s)} onClick={() => setD("companySizes", toggle(draft.companySizes, s))} />)}
                    </div>
                  </div>
                </div>
              </Section>

              {/* F12 - Trình độ học vấn */}
              <Section icon={<span className="text-sm">📚</span>} title="Trình độ học vấn">
                <div className="flex flex-wrap gap-2">
                  {EDUCATION.map(e => (
                    <button key={e} onClick={() => setD("education", toggle(draft.education, e))}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.education.includes(e) ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>{e}</button>
                  ))}
                </div>
              </Section>

              {/* F13 - Kỹ năng */}
              <Section icon={<span className="text-sm">⚡</span>} title="Kỹ năng" desc="Nhập và chọn nhiều kỹ năng">
                <div className="relative">
                  <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                    placeholder="Nhập kỹ năng... (React, Python, PLC...)"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
                  {skillSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-lg mt-1 z-10 py-1 max-h-40 overflow-y-auto">
                      {skillSuggestions.map(s => (
                        <button key={s} onClick={() => { setD("skills", [...draft.skills, s]); setSkillInput(""); }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-primary/8 hover:text-primary transition-colors">{s}</button>
                      ))}
                    </div>
                  )}
                </div>
                {draft.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {draft.skills.map(s => (
                      <span key={s} className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-semibold px-2.5 py-1 rounded-full">
                        {s}<button onClick={() => setD("skills", draft.skills.filter(x => x !== s))}><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                )}
              </Section>

              {/* F14 - Chứng chỉ */}
              <Section icon={<span className="text-sm">🏅</span>} title="Chứng chỉ yêu cầu">
                <div className="flex flex-wrap gap-2">
                  {CERTS.map(c => (
                    <button key={c} onClick={() => setD("certs", toggle(draft.certs, c))}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.certs.includes(c) ? "bg-amber-500 text-white border-amber-500" : "border-slate-200 text-slate-600 hover:border-amber-300"}`}>{c}</button>
                  ))}
                </div>
              </Section>

              {/* F15 - Ngoại ngữ */}
              <Section icon={<span className="text-sm">🌐</span>} title="Ngoại ngữ yêu cầu">
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map(l => (
                    <button key={l} onClick={() => setD("languages", toggle(draft.languages, l))}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.languages.includes(l) ? "bg-teal-600 text-white border-teal-600" : "border-slate-200 text-slate-600 hover:border-teal-300"}`}>{l}</button>
                  ))}
                </div>
              </Section>

              {/* F16 - Ngày đăng */}
              <Section icon={<span className="text-sm">📅</span>} title="Ngày đăng">
                <div className="flex gap-2 flex-wrap">
                  {POSTED.map(p => (
                    <button key={p} onClick={() => setD("postedWithin", draft.postedWithin === p ? "" : p)}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.postedWithin === p ? "bg-slate-800 text-white border-slate-800" : "border-slate-200 text-slate-600 hover:border-slate-400"}`}>{p}</button>
                  ))}
                </div>
              </Section>

              {/* F17 - Phúc lợi */}
              <Section icon={<span className="text-sm">🎁</span>} title="Phúc lợi">
                <div className="flex flex-wrap gap-2">
                  {BENEFITS.map(b => (
                    <button key={b} onClick={() => setD("benefits", toggle(draft.benefits, b))}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition-all ${draft.benefits.includes(b) ? "bg-pink-500 text-white border-pink-500" : "border-slate-200 text-slate-600 hover:border-pink-300"}`}>{b}</button>
                  ))}
                </div>
              </Section>

              {/* F18 - Thực tập */}
              <Section icon={<span className="text-sm">🎓</span>} title="Loại thực tập" badge="CareerConnect độc quyền">
                <div className="space-y-1.5">
                  {INTERN_TYPES.map(t => <ChipToggle key={t} label={t} active={draft.internshipTypes.includes(t)} onClick={() => setD("internshipTypes", toggle(draft.internshipTypes, t))} />)}
                </div>
              </Section>

              {/* F19 - Company Tour */}
              {siteFeatures?.companyTourVisible === true && <Section icon={<Camera className="w-4 h-4 text-orange-500" />} title="Company Tour" badge="Độc quyền">
                <div className="space-y-1.5">
                  {TOUR_TAGS.map(t => <ChipToggle key={t} label={t} active={draft.tourTags.includes(t)} onClick={() => setD("tourTags", toggle(draft.tourTags, t))} />)}
                </div>
              </Section>}

              {/* F20 - Career Fair */}
              {siteFeatures?.careerFairVisible === true && <Section icon={<CalendarDays className="w-4 h-4 text-blue-500" />} title="Career Fair" badge="Độc quyền">
                <div className="space-y-1.5">
                  {FAIR_TAGS.map(t => <ChipToggle key={t} label={t} active={draft.fairTags.includes(t)} onClick={() => setD("fairTags", toggle(draft.fairTags, t))} />)}
                </div>
              </Section>}

            </div>

            {/* Footer actions */}
            <div className="border-t border-slate-100 px-6 py-4 bg-white shrink-0 flex items-center justify-between gap-3">
              <button onClick={() => setDraft(EMPTY)} className="text-sm text-slate-500 hover:text-red-500 transition-colors flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" />Xóa tất cả bộ lọc
              </button>
              <div className="flex gap-2">
                <Button variant="outline" className="rounded-xl" onClick={() => setPanelOpen(false)}>Hủy</Button>
                <Button className="rounded-xl px-6 gap-2" onClick={applyPanel}>
                  <Check className="w-4 h-4" />
                  Áp dụng
                  {countActive(draft) > 0 && <span className="bg-white text-primary rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">{countActive(draft)}</span>}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}

// ─── Small reusable sub-components ──────────────────────────────────────────
function Section({ icon, title, desc, badge, children, last = false }: {
  icon: React.ReactNode; title: string; desc?: string; badge?: string;
  children: React.ReactNode; last?: boolean;
}) {
  return (
    <div className={`py-5 ${last ? "" : "border-b border-slate-100"}`}>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h4 className="font-extrabold text-sm text-slate-800">{title}</h4>
        {badge && <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-bold">{badge}</span>}
      </div>
      {desc && <p className="text-xs text-slate-400 mb-3">{desc}</p>}
      {children}
    </div>
  );
}

function ChipToggle({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer group" onClick={onClick}>
      <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all ${active ? "bg-primary border-primary" : "border-slate-300 group-hover:border-primary/60"}`}>
        {active && <Check className="w-3 h-3 text-white" />}
      </div>
      <span className={`text-sm transition-colors ${active ? "text-primary font-semibold" : "text-slate-600 group-hover:text-slate-900"}`}>{label}</span>
    </label>
  );
}

function MiniSelect({ label, options, selected, onChange }: {
  label: string; options: string[]; selected: string[]; onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(p => !p)}
        className={`flex items-center gap-1.5 bg-slate-50 rounded-xl px-3 py-2.5 text-sm whitespace-nowrap transition-all border ${selected.length > 0 ? "border-primary/40 text-primary font-semibold bg-primary/5" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100"}`}>
        {selected.length > 0 ? `${label} (${selected.length})` : label}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl p-2 min-w-48 z-30 max-h-64 overflow-y-auto">
          {options.map(opt => (
            <button key={opt} onClick={() => onChange(toggle(selected, opt))}
              className={`w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${selected.includes(opt) ? "bg-primary/10 text-primary font-semibold" : "hover:bg-slate-50 text-slate-700"}`}>
              <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${selected.includes(opt) ? "bg-primary border-primary" : "border-slate-300"}`}>
                {selected.includes(opt) && <Check className="w-3 h-3 text-white" />}
              </div>
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function LocationPicker({ selected, onChange }: { selected: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(p => !p)}
        className={`flex items-center gap-1.5 bg-slate-50 rounded-xl px-3 py-2.5 text-sm whitespace-nowrap transition-all border ${selected.length > 0 ? "border-primary/40 text-primary font-semibold bg-primary/5" : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100"}`}>
        <MapPin className="w-3.5 h-3.5" />
        {selected.length > 0 ? `${selected.length} địa điểm` : "Địa điểm"}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-slate-100 rounded-2xl shadow-xl p-3 w-64 z-30">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tỉnh thành..."
            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-primary/30" />
          <div className="max-h-52 overflow-y-auto space-y-3">
            {Object.entries(LOCATIONS_REGIONS).map(([region, cities]) => {
              const visible = cities.filter(c => c.toLowerCase().includes(search.toLowerCase()));
              if (!visible.length) return null;
              return (
                <div key={region}>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">{region}</p>
                  {visible.map(city => (
                    <button key={city} onClick={() => onChange(toggle(selected, city))}
                      className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-colors ${selected.includes(city) ? "bg-primary/10 text-primary font-semibold" : "hover:bg-slate-50 text-slate-700"}`}>
                      <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${selected.includes(city) ? "bg-primary border-primary" : "border-slate-300"}`}>
                        {selected.includes(city) && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      {city}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
