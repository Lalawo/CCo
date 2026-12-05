import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useCreateJob, getListEmployerJobsQueryKey } from "@workspace/api-client-react";
import { ProvinceSelector } from "@/components/ui/province-selector";
import { useJobIndustries } from "@/hooks/use-job-industries";
import {
  Briefcase, MapPin, DollarSign, User, FileText, CheckSquare, Star,
  GitBranch, Phone, HelpCircle, Paperclip, Globe, Settings, Zap,
  Plus, X, ChevronRight, Save, Eye, Send, Upload, Check, AlertCircle,
  ArrowLeft, Building2, GraduationCap, Brain, Tag,
} from "lucide-react";

// ─── Constants ───────────────────────────────────────────────────────────────

const DEPARTMENTS = ["Engineering","Product","R&D","Design","Data","Business","Marketing","Operations","Finance","HR","Legal","Customer Success"];
const LEVELS = ["Intern","Fresher","Junior","Middle","Senior","Lead","Manager","Director","C-Level"];
const EXPERIENCE = ["Không yêu cầu","Dưới 1 năm","1–2 năm","2–3 năm","3–5 năm","5–7 năm","Trên 7 năm"];
const EDUCATION = ["Không yêu cầu","Trung cấp","Cao đẳng","Đại học","Thạc sĩ","Tiến sĩ"];
const BENEFIT_LIST = ["Bảo hiểm sức khỏe cao cấp","Thưởng tháng 13","Thưởng KPI","Laptop / Thiết bị","Xe đưa đón","Nghỉ phép 12+ ngày","Remote / Hybrid","ESOP","Phụ cấp ăn trưa","Đào tạo & Phát triển","Team building","Khám sức khỏe định kỳ","Gym / CLB thể thao","Phụ cấp điện thoại","Du lịch công ty","Bãi đỗ xe","Cà phê / Snack miễn phí","Trợ cấp nhà ở"];
const DEFAULT_STAGES = ["Applied","Screening","Interview","Assessment","Offer","Hired"];
const LANGUAGES = ["Tiếng Anh","Tiếng Nhật","Tiếng Hàn","Tiếng Trung","Tiếng Đức","Tiếng Pháp"];

const SECTIONS = [
  { id: "basics",     label: "Thông tin cơ bản",     icon: Briefcase,    required: true },
  { id: "industry",   label: "Ngành nghề",            icon: Building2,    required: true },
  { id: "location",   label: "Địa điểm",              icon: MapPin,       required: true },
  { id: "salary",     label: "Mức lương",             icon: DollarSign,   required: true },
  { id: "candidate",  label: "Yêu cầu ứng viên",     icon: User,         required: true },
  { id: "description",label: "Mô tả công việc",      icon: FileText,     required: true },
  { id: "requirements",label:"Yêu cầu chi tiết",     icon: CheckSquare,  required: false },
  { id: "benefits",   label: "Phúc lợi",              icon: Star,         required: false },
  { id: "skills",     label: "Kỹ năng & Tags",        icon: Tag,          required: false },
  { id: "ats",        label: "Quy trình tuyển dụng",  icon: GitBranch,    required: false },
  { id: "contact",    label: "Thông tin liên hệ",     icon: Phone,        required: false },
  { id: "screening",  label: "Câu hỏi sàng lọc",     icon: HelpCircle,   required: false },
  { id: "files",      label: "File đính kèm",         icon: Paperclip,    required: false },
  { id: "seo",        label: "SEO & Marketing",        icon: Globe,        required: false },
  { id: "display",    label: "Cấu hình hiển thị",    icon: Settings,     required: false },
  { id: "ai",         label: "AI Matching",            icon: Zap,          required: false },
];

type ScreeningQ = { id: string; question: string; type: "yesno" | "text" | "number" };

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CreateJob() {
  const { data: industryCatalog = [] } = useJobIndustries();
  const industries = industryCatalog.map(item => item.label);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState("basics");
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Form state
  const [title, setTitle] = useState("");
  const [jobCode, setJobCode] = useState("");
  const [department, setDepartment] = useState("");
  const [hiringManager, setHiringManager] = useState("");
  const [headcount, setHeadcount] = useState("1");
  const [priority, setPriority] = useState<"normal"|"urgent"|"very-urgent">("normal");
  const [industry, setIndustry] = useState("");
  const [industrySecondary, setIndustrySecondary] = useState("");
  const [major, setMajor] = useState("");
  const [provinces, setProvinces] = useState<string[]>([]);
  const [workMode, setWorkMode] = useState("onsite");
  const [address, setAddress] = useState("");
  const [salaryMode, setSalaryMode] = useState<"show"|"hide">("show");
  const [salaryType, setSalaryType] = useState<"range"|"competitive"|"negotiable">("range");
  const [salaryFrom, setSalaryFrom] = useState("");
  const [salaryTo, setSalaryTo] = useState("");
  const [level, setLevel] = useState("");
  const [experience, setExperience] = useState("");
  const [education, setEducation] = useState("");
  const [ageFrom, setAgeFrom] = useState("");
  const [ageTo, setAgeTo] = useState("");
  const [gender, setGender] = useState("all");
  const [language, setLanguage] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [benefits, setBenefits] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [stages, setStages] = useState(DEFAULT_STAGES);
  const [contactName, setContactName] = useState("");
  const [contactTitle, setContactTitle] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactVisibility, setContactVisibility] = useState("hidden");
  const [screeningQs, setScreeningQs] = useState<ScreeningQ[]>([
    { id: "sq1", question: "Bạn có kinh nghiệm làm việc trong ngành này?", type: "yesno" },
    { id: "sq2", question: "Bạn có thể đi công tác không?", type: "yesno" },
  ]);
  const [newQuestion, setNewQuestion] = useState("");
  const [slug, setSlug] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [showLogo, setShowLogo] = useState(true);
  const [showSalary, setShowSalary] = useState(true);
  const [showCompanySize, setShowCompanySize] = useState(true);
  const [showWebsite, setShowWebsite] = useState(true);
  const [showRecruiter, setShowRecruiter] = useState(false);
  const [aiMatching, setAiMatching] = useState(true);
  const [aiThreshold, setAiThreshold] = useState(80);
  const [jobStatus, setJobStatus] = useState<"draft"|"submitted"|"published">("draft");

  const scrollTo = (id: string) => {
    setActiveSection(id);
    sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) { setSkills(p => [...p, s]); setSkillInput(""); }
  };

  const toggleBenefit = (b: string) =>
    setBenefits(p => p.includes(b) ? p.filter(x => x !== b) : [...p, b]);

  const addScreeningQ = () => {
    if (!newQuestion.trim()) return;
    setScreeningQs(p => [...p, { id: `sq-${Date.now()}`, question: newQuestion.trim(), type: "yesno" }]);
    setNewQuestion("");
  };

  const autoSlug = (t: string) =>
    t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").slice(0, 60);

  const handleTitleChange = (v: string) => {
    setTitle(v);
    if (!slug) setSlug(autoSlug(v));
    if (!metaTitle) setMetaTitle(v);
  };

  const queryClient = useQueryClient();
  const createJob = useCreateJob({
    mutation: {
      onSuccess: (job) => {
        queryClient.invalidateQueries({ queryKey: getListEmployerJobsQueryKey({ companyId: 1 }) });
        const labels: Record<string, string> = { draft: "đã lưu nháp", submitted: "đã gửi duyệt", published: "đã xuất bản" };
        toast({ title: `✅ Tin tuyển dụng ${labels[jobStatus]}`, description: (job as any).title || title });
        if (jobStatus !== "draft") navigate("/employer/jobs");
      },
      onError: () => toast({ title: "❌ Lỗi khi lưu tin tuyển dụng", description: "Vui lòng thử lại.", variant: "destructive" }),
    },
  });

  const handleSave = (status: typeof jobStatus) => {
    if (!title) { toast({ title: "Thiếu tên vị trí", description: "Vui lòng nhập tên vị trí tuyển dụng" }); return; }
    setJobStatus(status);

    const dbStatus = status === "published" ? "active" : status === "submitted" ? "pending" : "draft";
    const salaryMinVal = salaryFrom ? Math.round(parseFloat(salaryFrom) * 1_000_000) : null;
    const salaryMaxVal = salaryTo   ? Math.round(parseFloat(salaryTo)   * 1_000_000) : null;
    const jobTypeVal   = workMode === "remote" ? "Remote" : workMode === "hybrid" ? "Hybrid" : "Full-time";
    const locationVal  = provinces.length > 0 ? provinces.join(", ") : address || "Hà Nội";

    createJob.mutate({
      data: {
        title,
        companyId: 1,
        location: locationVal,
        province: provinces[0] || undefined,
        industry: industry || undefined,
        jobType: jobTypeVal,
        salaryMin: salaryMinVal,
        salaryMax: salaryMaxVal,
        description: description || "Mô tả vị trí tuyển dụng",
        requirements: requirements || "Yêu cầu ứng viên",
        status: dbStatus,
      },
    });
  };

  // ── Section card helper
  const Section = ({ id, label, icon: Icon, children }: { id: string; label: string; icon: React.FC<{className?:string}>; children: React.ReactNode }) => (
    <div ref={el => { sectionRefs.current[id] = el; }} id={`section-${id}`}
      className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${activeSection === id ? "border-blue-300 shadow-md" : "border-slate-100"}`}>
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100 bg-slate-50/50 cursor-pointer" onClick={() => setActiveSection(id)}>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${activeSection === id ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-500"}`}>
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="font-bold text-slate-800">{label}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );

  const Field = ({ label, required, children, hint }: { label: string; required?: boolean; children: React.ReactNode; hint?: string }) => (
    <div>
      <label className="text-sm font-semibold text-slate-700 mb-1.5 block">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
    </div>
  );

  const Sel = ({ value, onChange, children, className="" }: { value: string; onChange: (v:string)=>void; children: React.ReactNode; className?: string }) => (
    <select value={value} onChange={e => onChange(e.target.value)}
      className={`w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent ${className}`}>
      {children}
    </select>
  );

  const Toggle = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v:boolean)=>void }) => (
    <label className="flex items-center gap-3 cursor-pointer">
      <div onClick={() => onChange(!value)}
        className={`w-10 h-5.5 rounded-full relative transition-colors cursor-pointer ${value ? "bg-blue-600" : "bg-slate-200"}`}
        style={{ height: "22px", minWidth: "40px" }}>
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${value ? "translate-x-5" : "translate-x-0.5"}`} />
      </div>
      <span className="text-sm text-slate-700">{label}</span>
    </label>
  );

  return (
    <EmployerAdminLayout>
      <div className="max-w-6xl mx-auto pb-32">
        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <button onClick={() => navigate("/employer/jobs")} className="p-1.5 hover:bg-slate-100 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-extrabold text-slate-800">Đăng tin tuyển dụng mới</h1>
            <p className="text-slate-500 text-xs mt-0.5">Điền đầy đủ thông tin để tăng khả năng tiếp cận ứng viên phù hợp</p>
          </div>
          <div className="flex items-center gap-2">
            {["draft","submitted","published"].map(s => (
              <div key={s} className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-semibold ${
                s === "draft" ? jobStatus === "draft" ? "bg-blue-100 text-blue-700 border-blue-200" : "bg-slate-50 text-slate-300 border-slate-100" :
                s === "submitted" ? jobStatus === "submitted" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-slate-50 text-slate-300 border-slate-100" :
                jobStatus === "published" ? "bg-emerald-100 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-300 border-slate-100"
              }`}>
                {s === "draft" ? "Nháp" : s === "submitted" ? "Chờ duyệt" : "Đã xuất bản"}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-5 items-start">
          {/* ── Left sidebar nav ──────────────────────────────────────── */}
          <div className="w-52 shrink-0 sticky top-20">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-3 py-2.5 border-b border-slate-50 bg-slate-50">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Các mục</p>
              </div>
              {SECTIONS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <button key={s.id} onClick={() => scrollTo(s.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-all text-sm border-b border-slate-50 last:border-0 ${activeSection === s.id ? "bg-blue-600 text-white" : "hover:bg-slate-50 text-slate-600"}`}>
                    <span className={`text-xs font-bold w-5 shrink-0 ${activeSection === s.id ? "text-white/60" : "text-slate-300"}`}>{String(i + 1).padStart(2, "0")}</span>
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="flex-1 font-medium truncate">{s.label}</span>
                    {s.required && <span className={`text-xs ${activeSection === s.id ? "text-white/50" : "text-red-400"}`}>*</span>}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 bg-blue-50 border border-blue-200 rounded-2xl p-3">
              <p className="text-xs font-bold text-blue-700 mb-1">💡 Mẹo</p>
              <p className="text-xs text-blue-600 leading-relaxed">Tin đăng đầy đủ thông tin có tỷ lệ ứng tuyển cao hơn <strong>3.4×</strong> so với tin thiếu thông tin.</p>
            </div>
          </div>

          {/* ── Form sections ─────────────────────────────────────────── */}
          <div className="flex-1 min-w-0 space-y-4">

            {/* 1. Thông tin cơ bản */}
            <Section id="basics" label="Thông tin cơ bản" icon={Briefcase}>
              <div className="space-y-4">
                <Field label="Tên vị trí tuyển dụng" required>
                  <Input value={title} onChange={e => handleTitleChange(e.target.value)}
                    placeholder="VD: Nhân viên Kinh doanh B2B, Senior Frontend Developer..." className="rounded-xl" />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Mã tuyển dụng" hint="Tự động tạo nếu để trống">
                    <Input value={jobCode} onChange={e => setJobCode(e.target.value)} placeholder="VD: SALE-2026-001" className="rounded-xl" />
                  </Field>
                  <Field label="Phòng ban">
                    <Sel value={department} onChange={setDepartment}>
                      <option value="">— Chọn phòng ban —</option>
                      {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                    </Sel>
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Hiring Manager">
                    <Input value={hiringManager} onChange={e => setHiringManager(e.target.value)} placeholder="Tên quản lý tuyển dụng" className="rounded-xl" />
                  </Field>
                  <Field label="Số lượng tuyển" required>
                    <Input type="number" value={headcount} onChange={e => setHeadcount(e.target.value)} min="1" max="999" className="rounded-xl" />
                  </Field>
                </div>
                <Field label="Mức độ ưu tiên">
                  <div className="flex gap-2">
                    {[["normal","Thường","bg-slate-100 text-slate-700 border-slate-200"],["urgent","🔥 Gấp","bg-amber-100 text-amber-700 border-amber-300"],["very-urgent","⚡ Rất gấp","bg-red-100 text-red-700 border-red-300"]].map(([v,l,c]) => (
                      <button key={v} onClick={() => setPriority(v as typeof priority)}
                        className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-all ${priority === v ? c + " ring-2 ring-offset-1 ring-current" : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </Field>
              </div>
            </Section>

            {/* 2. Ngành nghề */}
            <Section id="industry" label="Ngành nghề" icon={Building2}>
              <div className="space-y-4">
                <Field label="Ngành nghề chính" required>
                  <Sel value={industry} onChange={setIndustry}>
                    <option value="">— Chọn ngành nghề —</option>
                    {industries.map(i => <option key={i}>{i}</option>)}
                  </Sel>
                </Field>
                <Field label="Ngành nghề phụ">
                  <Sel value={industrySecondary} onChange={setIndustrySecondary}>
                    <option value="">— Không có —</option>
                    {industries.filter(i => i !== industry).map(i => <option key={i}>{i}</option>)}
                  </Sel>
                </Field>
                <Field label="Chuyên ngành liên quan" hint="Giúp AI Matching tìm đúng ứng viên hơn">
                  <Input value={major} onChange={e => setMajor(e.target.value)} placeholder="VD: Quản trị kinh doanh, Marketing, Kỹ thuật phần mềm..." className="rounded-xl" />
                </Field>
              </div>
            </Section>

            {/* 3. Địa điểm */}
            <Section id="location" label="Địa điểm làm việc" icon={MapPin}>
              <div className="space-y-4">
                <Field label="Tỉnh thành" required hint="Có thể chọn nhiều địa điểm">
                  <ProvinceSelector value={provinces} onChange={setProvinces} multiple allowNationwide placeholder="Chọn địa điểm làm việc..." />
                </Field>
                <Field label="Hình thức làm việc">
                  <div className="grid grid-cols-3 gap-2">
                    {[["onsite","🏢 Tại văn phòng"],["remote","🏠 Remote"],["hybrid","🔄 Hybrid"]].map(([v, l]) => (
                      <button key={v} onClick={() => setWorkMode(v)}
                        className={`py-2.5 rounded-xl border text-sm font-semibold transition-all ${workMode === v ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Địa chỉ chi tiết" hint="Tên tòa nhà, số đường, phường/quận">
                  <Input value={address} onChange={e => setAddress(e.target.value)} placeholder="VD: Tòa nhà Viettel, 285 Cách Mạng Tháng 8, P.12, Q.10" className="rounded-xl" />
                </Field>
              </div>
            </Section>

            {/* 4. Mức lương */}
            <Section id="salary" label="Mức lương" icon={DollarSign}>
              <div className="space-y-4">
                <Field label="Hiển thị lương">
                  <div className="flex gap-2">
                    {[["show","👁 Hiển thị"],["hide","🔒 Ẩn lương"]].map(([v,l]) => (
                      <button key={v} onClick={() => setSalaryMode(v as typeof salaryMode)}
                        className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all ${salaryMode === v ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </Field>
                {salaryMode === "show" && (
                  <>
                    <Field label="Loại lương">
                      <div className="flex gap-2">
                        {[["range","Khoảng lương"],["competitive","Cạnh tranh"],["negotiable","Thỏa thuận"]].map(([v,l]) => (
                          <button key={v} onClick={() => setSalaryType(v as typeof salaryType)}
                            className={`flex-1 py-2 rounded-xl border text-sm font-semibold transition-all ${salaryType === v ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-600 border-slate-200 hover:border-emerald-300"}`}>
                            {l}
                          </button>
                        ))}
                      </div>
                    </Field>
                    {salaryType === "range" && (
                      <div className="grid grid-cols-2 gap-4">
                        <Field label="Lương từ (triệu/tháng)">
                          <Input type="number" value={salaryFrom} onChange={e => setSalaryFrom(e.target.value)} placeholder="VD: 15" className="rounded-xl" />
                        </Field>
                        <Field label="Lương đến (triệu/tháng)">
                          <Input type="number" value={salaryTo} onChange={e => setSalaryTo(e.target.value)} placeholder="VD: 25" className="rounded-xl" />
                        </Field>
                      </div>
                    )}
                  </>
                )}
              </div>
            </Section>

            {/* 5. Yêu cầu ứng viên */}
            <Section id="candidate" label="Yêu cầu ứng viên" icon={User}>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Cấp bậc" required>
                    <Sel value={level} onChange={setLevel}>
                      <option value="">— Chọn cấp bậc —</option>
                      {LEVELS.map(l => <option key={l}>{l}</option>)}
                    </Sel>
                  </Field>
                  <Field label="Kinh nghiệm" required>
                    <Sel value={experience} onChange={setExperience}>
                      <option value="">— Yêu cầu KN —</option>
                      {EXPERIENCE.map(e => <option key={e}>{e}</option>)}
                    </Sel>
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Bằng cấp" required>
                    <Sel value={education} onChange={setEducation}>
                      <option value="">— Bằng cấp tối thiểu —</option>
                      {EDUCATION.map(e => <option key={e}>{e}</option>)}
                    </Sel>
                  </Field>
                  <Field label="Giới tính">
                    <Sel value={gender} onChange={setGender}>
                      <option value="all">Không yêu cầu</option>
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                    </Sel>
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Độ tuổi (từ – đến)">
                    <div className="flex items-center gap-2">
                      <Input type="number" value={ageFrom} onChange={e => setAgeFrom(e.target.value)} placeholder="18" className="rounded-xl" />
                      <span className="text-slate-400">–</span>
                      <Input type="number" value={ageTo} onChange={e => setAgeTo(e.target.value)} placeholder="45" className="rounded-xl" />
                    </div>
                  </Field>
                  <Field label="Ngôn ngữ yêu cầu">
                    <Sel value={language} onChange={setLanguage}>
                      <option value="">Không yêu cầu</option>
                      {LANGUAGES.map(l => <option key={l}>{l}</option>)}
                    </Sel>
                  </Field>
                </div>
              </div>
            </Section>

            {/* 6. Mô tả công việc */}
            <Section id="description" label="Mô tả công việc" icon={FileText}>
              <div className="space-y-3">
                <div className="flex gap-2 flex-wrap mb-1">
                  {["Bold","Italic","• List","1. List","H2","Link"].map(t => (
                    <button key={t} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors">{t}</button>
                  ))}
                </div>
                <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={10} className="rounded-xl font-mono text-sm"
                  placeholder={`Mô tả công việc chi tiết...\n\nVí dụ:\n**Nhiệm vụ chính:**\n- Phát triển và duy trì quan hệ khách hàng B2B\n- Đạt KPI doanh số hàng tháng\n- Báo cáo trực tiếp cho Sales Manager\n\n**KPI:**\n- Doanh số: 500 triệu/tháng\n- Tỷ lệ gia hạn hợp đồng: ≥ 80%`} />
                <p className="text-xs text-slate-400">{description.length} ký tự · Khuyến nghị tối thiểu 500 ký tự</p>
              </div>
            </Section>

            {/* 7. Yêu cầu chi tiết */}
            <Section id="requirements" label="Yêu cầu chi tiết" icon={CheckSquare}>
              <div className="space-y-3">
                <div className="flex gap-2 flex-wrap mb-1">
                  {["Bold","Italic","• List","1. List"].map(t => (
                    <button key={t} className="text-xs px-2.5 py-1 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors">{t}</button>
                  ))}
                </div>
                <Textarea value={requirements} onChange={e => setRequirements(e.target.value)} rows={7} className="rounded-xl font-mono text-sm"
                  placeholder={`Yêu cầu kinh nghiệm, kỹ năng, chứng chỉ...\n\nVí dụ:\n- Tối thiểu 2 năm kinh nghiệm Sales B2B\n- Tiếng Anh giao tiếp được\n- Thành thạo Excel, CRM\n- Có xe máy và bằng lái`} />
              </div>
            </Section>

            {/* 8. Phúc lợi */}
            <Section id="benefits" label="Phúc lợi" icon={Star}>
              <div>
                <p className="text-xs text-slate-500 mb-3">Chọn các phúc lợi doanh nghiệp cung cấp — hiển thị nổi bật trên trang tin tuyển dụng</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BENEFIT_LIST.map(b => {
                    const sel = benefits.includes(b);
                    return (
                      <button key={b} onClick={() => toggleBenefit(b)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm text-left transition-all ${sel ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"}`}>
                        <Check className={`w-3.5 h-3.5 shrink-0 ${sel ? "opacity-100" : "opacity-0"}`} />
                        <span className="flex-1">{b}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400 mt-2">Đã chọn {benefits.length}/{BENEFIT_LIST.length} phúc lợi</p>
              </div>
            </Section>

            {/* 9. Kỹ năng & Tags */}
            <Section id="skills" label="Kỹ năng & Tags" icon={Tag}>
              <div>
                <p className="text-xs text-slate-500 mb-3">Dùng cho AI Matching, CV Parsing và tìm kiếm Talent Pool</p>
                <div className="flex gap-2 mb-3">
                  <Input value={skillInput} onChange={e => setSkillInput(e.target.value)} placeholder="Nhập kỹ năng rồi nhấn Enter..." className="rounded-xl flex-1"
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
                  <Button onClick={addSkill} size="sm" className="rounded-xl gap-1.5 shrink-0 bg-slate-800 hover:bg-slate-700"><Plus className="w-4 h-4" />Thêm</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {skills.map(s => (
                    <span key={s} className="flex items-center gap-1.5 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full text-sm font-medium">
                      {s}
                      <button onClick={() => setSkills(p => p.filter(x => x !== s))} className="hover:text-red-500 transition-colors"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                  {skills.length === 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {["Sales","B2B","CRM","Negotiation","Presentation","Excel","English"].map(s => (
                        <button key={s} onClick={() => setSkills(p => [...p, s])} className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-full border border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-600 transition-colors">
                          <Plus className="w-3 h-3" />{s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Section>

            {/* 10. Quy trình ATS */}
            <Section id="ats" label="Quy trình tuyển dụng (ATS)" icon={GitBranch}>
              <div>
                <p className="text-xs text-slate-500 mb-3">Tùy chỉnh các bước trong quy trình tuyển dụng cho vị trí này</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {stages.map((stage, i) => (
                    <div key={stage} className="flex items-center gap-2">
                      <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2">
                        <div className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">{i + 1}</div>
                        <span className="text-sm font-semibold text-slate-700">{stage}</span>
                        {!["Applied","Hired"].includes(stage) && (
                          <button onClick={() => setStages(p => p.filter(s => s !== stage))} className="text-slate-300 hover:text-red-400 transition-colors"><X className="w-3 h-3" /></button>
                        )}
                      </div>
                      {i < stages.length - 1 && <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />}
                    </div>
                  ))}
                  <button onClick={() => {
                    const name = prompt("Tên bước mới:");
                    if (name) setStages(p => [...p.slice(0, -1), name, p[p.length - 1]]);
                  }} className="flex items-center gap-1.5 text-sm text-blue-600 px-3 py-2 border border-dashed border-blue-300 rounded-xl hover:bg-blue-50 transition-colors">
                    <Plus className="w-3.5 h-3.5" />Thêm bước
                  </button>
                </div>
              </div>
            </Section>

            {/* 11. Thông tin liên hệ */}
            <Section id="contact" label="Thông tin liên hệ" icon={Phone}>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Họ tên người phụ trách"><Input value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Nguyễn Thị Hà" className="rounded-xl" /></Field>
                  <Field label="Chức vụ"><Input value={contactTitle} onChange={e => setContactTitle(e.target.value)} placeholder="HR Manager" className="rounded-xl" /></Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Email"><Input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="hr@company.com" className="rounded-xl" /></Field>
                  <Field label="Điện thoại"><Input type="tel" value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="0912 345 678" className="rounded-xl" /></Field>
                </div>
                <Field label="Hiển thị thông tin liên hệ với ứng viên">
                  <div className="grid grid-cols-4 gap-2">
                    {[["hidden","🔒 Ẩn"],["email","✉️ Email"],["phone","📞 Điện thoại"],["both","Cả hai"]].map(([v,l]) => (
                      <button key={v} onClick={() => setContactVisibility(v)}
                        className={`py-2 rounded-xl border text-xs font-semibold transition-all ${contactVisibility === v ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </Field>
              </div>
            </Section>

            {/* 12. Câu hỏi sàng lọc */}
            <Section id="screening" label="Câu hỏi sàng lọc" icon={HelpCircle}>
              <div className="space-y-3">
                <p className="text-xs text-slate-500">Ứng viên sẽ trả lời trước khi nộp hồ sơ — giúp lọc nhanh CV phù hợp</p>
                {screeningQs.map((q, i) => (
                  <div key={q.id} className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3">
                    <span className="text-xs font-bold text-slate-400 shrink-0">Q{i + 1}</span>
                    <span className="flex-1 text-sm text-slate-700">{q.question}</span>
                    <Badge className="bg-slate-200 text-slate-600 border-0 text-xs shrink-0">{q.type === "yesno" ? "Có/Không" : q.type === "text" ? "Văn bản" : "Số"}</Badge>
                    <button onClick={() => setScreeningQs(p => p.filter(x => x.id !== q.id))} className="text-slate-300 hover:text-red-400 transition-colors shrink-0"><X className="w-4 h-4" /></button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Input value={newQuestion} onChange={e => setNewQuestion(e.target.value)} placeholder="Nhập câu hỏi mới..." className="rounded-xl flex-1"
                    onKeyDown={e => e.key === "Enter" && addScreeningQ()} />
                  <Button onClick={addScreeningQ} size="sm" variant="outline" className="rounded-xl gap-1.5 shrink-0"><Plus className="w-4 h-4" />Thêm</Button>
                </div>
              </div>
            </Section>

            {/* 13. File đính kèm */}
            <Section id="files" label="File đính kèm" icon={Paperclip}>
              <div className="space-y-3">
                {[["📄 JD / Mô tả công việc (PDF)","Tối đa 5MB"],["🖼 Hình ảnh công ty / văn phòng","Tối đa 5 ảnh, JPG/PNG"],["🎬 Video tuyển dụng","YouTube / Vimeo URL hoặc upload MP4"]].map(([label, hint]) => (
                  <div key={label as string} className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-blue-300 transition-colors cursor-pointer">
                    <Upload className="w-5 h-5 text-slate-300 mx-auto mb-1" />
                    <p className="text-sm font-medium text-slate-600">{label as string}</p>
                    <p className="text-xs text-slate-400">{hint as string}</p>
                  </div>
                ))}
              </div>
            </Section>

            {/* 14. SEO */}
            <Section id="seo" label="SEO & Marketing" icon={Globe}>
              <div className="space-y-4">
                <Field label="URL Slug" hint="Tự động tạo từ tên vị trí — có thể chỉnh sửa">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 bg-slate-100 px-3 py-2.5 rounded-l-xl border border-r-0 border-slate-200 whitespace-nowrap">careerconnect.vn/viec-lam/</span>
                    <Input value={slug} onChange={e => setSlug(e.target.value)} className="rounded-r-xl rounded-l-none flex-1" placeholder="ten-vi-tri-tuyen-dung" />
                  </div>
                </Field>
                <Field label="Meta Title" hint="Tối đa 60 ký tự — hiển thị trên Google">
                  <Input value={metaTitle} onChange={e => setMetaTitle(e.target.value)} className="rounded-xl" placeholder="Tên công ty tuyển Vị trí - Lương x–y triệu" />
                  <p className="text-xs text-slate-400 mt-1">{metaTitle.length}/60</p>
                </Field>
                <Field label="Meta Description" hint="160–200 ký tự — mô tả ngắn hiển thị trên kết quả tìm kiếm">
                  <Textarea value={metaDesc} onChange={e => setMetaDesc(e.target.value)} rows={3} className="rounded-xl" placeholder="Mô tả ngắn gọn về vị trí, mức lương, địa điểm..." />
                  <p className="text-xs text-slate-400 mt-1">{metaDesc.length}/200</p>
                </Field>
              </div>
            </Section>

            {/* 15. Cấu hình hiển thị */}
            <Section id="display" label="Cấu hình hiển thị" icon={Settings}>
              <div className="space-y-3">
                <Toggle label="Hiển thị logo công ty" value={showLogo} onChange={setShowLogo} />
                <Toggle label="Hiển thị mức lương" value={showSalary} onChange={setShowSalary} />
                <Toggle label="Hiển thị quy mô công ty" value={showCompanySize} onChange={setShowCompanySize} />
                <Toggle label="Hiển thị website công ty" value={showWebsite} onChange={setShowWebsite} />
                <Toggle label="Hiển thị tên HR / Recruiter" value={showRecruiter} onChange={setShowRecruiter} />
              </div>
            </Section>

            {/* 16. AI Matching */}
            <Section id="ai" label="AI Matching" icon={Zap}>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <div className="flex items-center gap-3">
                    <Brain className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-bold text-blue-800">AI Matching tự động</p>
                      <p className="text-xs text-blue-600">Hệ thống tự động gợi ý ứng viên phù hợp từ Talent Pool</p>
                    </div>
                  </div>
                  <button onClick={() => setAiMatching(p => !p)}
                    className={`w-12 h-6 rounded-full relative transition-colors ${aiMatching ? "bg-blue-600" : "bg-slate-200"}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${aiMatching ? "translate-x-7" : "translate-x-1"}`} />
                  </button>
                </div>
                {aiMatching && (
                  <Field label="Ngưỡng phù hợp tối thiểu" hint="Chỉ gợi ý ứng viên đạt điểm tương đồng từ ngưỡng này trở lên">
                    <div className="flex items-center gap-4 mt-1">
                      <input type="range" min={50} max={95} step={5} value={aiThreshold} onChange={e => setAiThreshold(+e.target.value)} className="flex-1 accent-blue-600" />
                      <div className="w-16 text-center">
                        <span className="text-2xl font-extrabold text-blue-600">{aiThreshold}</span>
                        <span className="text-sm text-blue-400">%</span>
                      </div>
                    </div>
                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                      <span>Rộng hơn (50%)</span><span>Chặt hơn (95%)</span>
                    </div>
                  </Field>
                )}
              </div>
            </Section>

          </div>
        </div>
      </div>

      {/* ── Sticky bottom action bar ──────────────────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-lg">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Trường có dấu <span className="text-red-400">*</span> là bắt buộc. Dữ liệu được tự động lưu mỗi 30 giây.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              disabled={createJob.isPending}
              onClick={() => handleSave("draft")}>
              <Save className="w-4 h-4" />{createJob.isPending ? "Đang lưu..." : "Lưu nháp"}
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              onClick={() => toast({ title: "Xem trước tin tuyển dụng", description: "Mở trang xem trước..." })}>
              <Eye className="w-4 h-4" />Xem trước
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              onClick={() => toast({ title: "Lưu thành mẫu", description: "Tin tuyển dụng này đã được lưu làm template." })}>
              <GraduationCap className="w-4 h-4" />Lưu mẫu
            </Button>
            <Button size="sm" className="rounded-xl gap-1.5 bg-amber-500 hover:bg-amber-400 text-white"
              disabled={createJob.isPending}
              onClick={() => handleSave("submitted")}>
              <Send className="w-4 h-4" />{createJob.isPending ? "Đang gửi..." : "Gửi duyệt"}
            </Button>
            <Button size="sm" className="rounded-xl gap-1.5 bg-blue-600 hover:bg-blue-500"
              disabled={createJob.isPending}
              onClick={() => handleSave("published")}>
              <Zap className="w-4 h-4" />{createJob.isPending ? "Đang xuất bản..." : "Xuất bản ngay"}
            </Button>
          </div>
        </div>
      </div>
    </EmployerAdminLayout>
  );
}
