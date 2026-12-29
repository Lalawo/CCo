import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Globe, Home, Briefcase, GraduationCap, Camera, Star, Users, School, Building2,
  Search, FileText, Bot, Mail, Bell, Image, Settings, Save, Eye, Upload,
  ChevronRight, GripVertical, Plus, Trash2, Edit, CheckCircle, ArrowRight,
  ToggleLeft, ToggleRight, Sliders, Zap, Shield, Database,
} from "lucide-react";

const SECTIONS = [
  { id: "career-site",          label: "Career Site",               icon: Globe,         group: "Hiển thị" },
  { id: "homepage",             label: "Homepage",                  icon: Home,          group: "Hiển thị" },
  { id: "job-display",          label: "Job Display",               icon: Briefcase,     group: "Hiển thị" },
  { id: "internship-display",   label: "Internship Display",        icon: GraduationCap, group: "Hiển thị" },
  { id: "company-tour-display", label: "Company Tour Display",      icon: Camera,        group: "Hiển thị" },
  { id: "career-fair-display",  label: "Career Fair Display",       icon: Star,          group: "Hiển thị" },
  { id: "ats-workflow",         label: "ATS Workflow",              icon: Zap,           group: "Quy trình" },
  { id: "internship-workflow",  label: "Internship Workflow",       icon: GraduationCap, group: "Quy trình" },
  { id: "company-tour-workflow",label: "Company Tour Workflow",     icon: Camera,        group: "Quy trình" },
  { id: "candidate-settings",   label: "Candidate Settings",        icon: Users,         group: "Đối tượng" },
  { id: "employer-settings",    label: "Employer Settings",         icon: Building2,     group: "Đối tượng" },
  { id: "school-settings",      label: "School Settings",           icon: School,        group: "Đối tượng" },
  { id: "search-settings",      label: "Search Settings",           icon: Search,        group: "Nâng cao" },
  { id: "seo-settings",         label: "SEO Settings",              icon: FileText,      group: "Nâng cao" },
  { id: "ai-settings",          label: "AI Settings",               icon: Bot,           group: "Nâng cao" },
  { id: "email-settings",       label: "Email Settings",            icon: Mail,          group: "Hệ thống" },
  { id: "notification-settings",label: "Notification Settings",     icon: Bell,          group: "Hệ thống" },
  { id: "default-assets",       label: "Default Assets",            icon: Image,         group: "Hệ thống" },
];

const GROUPS = ["Hiển thị", "Quy trình", "Đối tượng", "Nâng cao", "Hệ thống"];

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-colors ${value ? "bg-blue-600" : "bg-slate-200"}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? "translate-x-5" : ""}`} />
    </button>
  );
}

function FieldRow({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
      <div>
        <div className="text-sm font-medium text-slate-700">{label}</div>
        {desc && <div className="text-xs text-slate-400 mt-0.5">{desc}</div>}
      </div>
      <div className="ml-4 shrink-0">{children}</div>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
      <h3 className="font-bold text-slate-800 mb-3">{title}</h3>
      {children}
    </div>
  );
}

function ActionBar({ onSave }: { onSave: () => void }) {
  return (
    <div className="flex flex-wrap gap-2 mb-5">
      <Button size="sm" className="bg-blue-600 hover:bg-blue-500 gap-1.5 rounded-xl" onClick={onSave}><Save className="w-4 h-4" />Lưu thay đổi</Button>
      <Button size="sm" variant="outline" className="gap-1.5 rounded-xl"><Eye className="w-4 h-4" />Xem trước</Button>
      <Button size="sm" variant="outline" className="gap-1.5 rounded-xl text-slate-400">Khôi phục mặc định</Button>
    </div>
  );
}

/* ─── ATS Workflow Stage ─── */
const DEFAULT_ATS = [
  { id: "applied",    label: "Applied",    color: "#6366f1", auto: true  },
  { id: "screening",  label: "Screening",  color: "#0ea5e9", auto: false },
  { id: "interview",  label: "Interview",  color: "#f59e0b", auto: false },
  { id: "assessment", label: "Assessment", color: "#8b5cf6", auto: false },
  { id: "offer",      label: "Offer",      color: "#10b981", auto: false },
  { id: "hired",      label: "Hired",      color: "#059669", auto: false },
];
const DEFAULT_INTERNSHIP_ACADEMIC = [
  { id: "draft", label: "Draft", color: "#94a3b8" },
  { id: "submitted", label: "Submitted", color: "#6366f1" },
  { id: "approved", label: "Approved", color: "#0ea5e9" },
  { id: "matching", label: "Matching", color: "#f59e0b" },
  { id: "allocated", label: "Allocated", color: "#8b5cf6" },
  { id: "interning", label: "Interning", color: "#10b981" },
  { id: "completed", label: "Completed", color: "#059669" },
];
const DEFAULT_TOUR_WORKFLOW = [
  { id: "draft", label: "Draft", color: "#94a3b8" },
  { id: "submitted", label: "Submitted", color: "#6366f1" },
  { id: "approved", label: "Approved", color: "#0ea5e9" },
  { id: "published", label: "Published", color: "#f59e0b" },
  { id: "school-reg", label: "School Reg.", color: "#8b5cf6" },
  { id: "student-reg", label: "Student Reg.", color: "#10b981" },
  { id: "closed", label: "Closed", color: "#059669" },
];

function WorkflowEditor({ stages, onUpdate }: { stages: typeof DEFAULT_ATS; onUpdate: (s: typeof DEFAULT_ATS) => void }) {
  return (
    <div className="space-y-2">
      {stages.map((stage, i) => (
        <div key={stage.id} className="flex items-center gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
          <GripVertical className="w-4 h-4 text-slate-300 shrink-0 cursor-grab" />
          <div className="w-3 h-3 rounded-full shrink-0" style={{ background: stage.color }} />
          <span className="flex-1 text-sm font-medium text-slate-700">{stage.label}</span>
          {"auto" in stage && (
            <span className="text-xs text-slate-400 mr-1">Tự động</span>
          )}
          {"auto" in stage && (
            <Toggle value={(stage as any).auto} onChange={(v) => {
              const n = [...stages]; (n[i] as any).auto = v; onUpdate(n);
            }} />
          )}
          <button className="p-1 hover:bg-slate-200 rounded-lg ml-1"><Edit className="w-3.5 h-3.5 text-slate-400" /></button>
          {i > 0 && i < stages.length - 1 && (
            <button onClick={() => { const n = stages.filter((_,j) => j !== i); onUpdate(n); }} className="p-1 hover:bg-red-100 rounded-lg">
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
            </button>
          )}
        </div>
      ))}
      <button onClick={() => onUpdate([...stages.slice(0,-1), { id: `stage-${Date.now()}`, label: "Giai đoạn mới", color: "#64748b", auto: false }, stages[stages.length-1]])}
        className="w-full border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl py-2 text-sm text-slate-400 hover:text-blue-600 transition-all flex items-center justify-center gap-1.5">
        <Plus className="w-4 h-4" />Thêm giai đoạn
      </button>
    </div>
  );
}

export default function RecruitmentSettings() {
  const [activeSection, setActiveSection] = useState("career-site");
  const { toast } = useToast();

  // Career Site
  const [siteName, setSiteName] = useState("CareerConnect.vn");
  const [siteSlogan, setSiteSlogan] = useState("Vietnam's Career Ecosystem");
  const [supportEmail, setSupportEmail] = useState("support@careerconnect.vn");
  const [hotline, setHotline] = useState("1900 1234");
  const [defaultLang, setDefaultLang] = useState("vi");

  // Homepage
  const [heroTitle, setHeroTitle] = useState("Kết nối tài năng – Kiến tạo tương lai");
  const [heroSubtitle, setHeroSubtitle] = useState("Nền tảng tuyển dụng & thực tập hàng đầu Việt Nam");
  const [heroPlaceholder, setHeroPlaceholder] = useState("Tìm kiếm việc làm, thực tập, trường học...");
  const [ctaText, setCtaText] = useState("Khám phá ngay");
  const [countersMode, setCountersMode] = useState<"auto"|"manual">("auto");
  const [counterJobs, setCounterJobs] = useState("12,400");
  const [counterCompanies, setCounterCompanies] = useState("1,200");
  const [counterSchools, setCounterSchools] = useState("152");
  const [counterStudents, setCounterStudents] = useState("240,000");

  // Job Display toggles
  const [jobToggles, setJobToggles] = useState({ salary: true, logo: true, size: true, experience: true, location: true, industry: false, benefits: true, companyProfile: true, relatedJobs: true, similarJobs: true, photos: false, applyCv: true, applyProfile: true, quickApply: true, linkedinApply: false });

  // Internship Display toggles
  const [internToggles, setInternToggles] = useState({ school: true, academic: true, recruitment: true, gpa: true, supervisor: false, period: true });

  // Company Tour Display
  const [tourDisplayToggles, setTourDisplayToggles] = useState({ profile: true, gallery: true, video: true, agenda: true, benefits: true, faq: true, locationMap: true });

  // Career Fair Display
  const [fairDisplayToggles, setFairDisplayToggles] = useState({ exhibitors: true, livestream: false, agenda: true, qrRegistration: true, speaker: true });

  // Workflows
  const [atsStages, setAtsStages] = useState(DEFAULT_ATS);
  const [internshipStages, setInternshipStages] = useState(DEFAULT_INTERNSHIP_ACADEMIC);
  const [tourWorkflowStages, setTourWorkflowStages] = useState(DEFAULT_TOUR_WORKFLOW);

  // Candidate Settings
  const [mandatoryProfile, setMandatoryProfile] = useState("70");
  const [mandatoryCv, setMandatoryCv] = useState(true);
  const [mandatoryAvatar, setMandatoryAvatar] = useState(false);
  const [maxApplyPerDay, setMaxApplyPerDay] = useState("10");
  const [allowMultipleCv, setAllowMultipleCv] = useState(true);
  const [allowAnonymous, setAllowAnonymous] = useState(false);

  // Employer Settings
  const [businessLicense, setBusinessLicense] = useState(false);
  const [taxCodeRequired, setTaxCodeRequired] = useState(true);
  const [emailVerification, setEmailVerification] = useState(true);
  const [maxJobs, setMaxJobs] = useState("50");
  const [maxInternships, setMaxInternships] = useState("20");
  const [maxRecruiters, setMaxRecruiters] = useState("10");

  // School Settings
  const [universityApproval, setUniversityApproval] = useState(true);
  const [schoolLogoRequired, setSchoolLogoRequired] = useState(true);
  const [schoolEmailRequired, setSchoolEmailRequired] = useState(true);
  const [allowAcademic, setAllowAcademic] = useState(true);
  const [allowRecruitment, setAllowRecruitment] = useState(true);
  const [requireLecturer, setRequireLecturer] = useState(false);

  // Search Settings
  const [jobWeights, setJobWeights] = useState({ industry: 30, skill: 40, location: 20, salary: 10 });
  const [candidateWeights, setCandidateWeights] = useState({ education: 25, experience: 35, skill: 30, certificate: 10 });

  // SEO Settings
  const [metaTitle, setMetaTitle] = useState("CareerConnect.vn – Tuyển dụng & Thực tập Việt Nam");
  const [metaDesc, setMetaDesc] = useState("Nền tảng kết nối doanh nghiệp, trường học và sinh viên Việt Nam");
  const [keywords, setKeywords] = useState("tuyển dụng, thực tập, việc làm, sinh viên");
  const [gtm, setGtm] = useState("");
  const [ga, setGa] = useState("G-XXXXXXXXXX");
  const [pixel, setPixel] = useState("");

  // AI Settings
  const [enableMatching, setEnableMatching] = useState(true);
  const [matchingThreshold, setMatchingThreshold] = useState("75");
  const [autoRecommend, setAutoRecommend] = useState(true);
  const [enableCvReview, setEnableCvReview] = useState(true);
  const [enableCvBuilder, setEnableCvBuilder] = useState(false);
  const [enableCareerCoach, setEnableCareerCoach] = useState(true);

  // Email SMTP
  const [smtpHost, setSmtpHost] = useState("smtp.mailgun.org");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("noreply@careerconnect.vn");
  const [smtpSenderName, setSmtpSenderName] = useState("CareerConnect.vn");

  // Notifications
  const [notifChannels, setNotifChannels] = useState({ email: true, sms: false, push: true, inApp: true });
  const [notifEvents, setNotifEvents] = useState({ newJob: true, newInternship: true, interview: true, offer: true, companyTour: true, careerFair: false });

  // Default Assets
  const [assets, setAssets] = useState({ companyLogo: "", schoolLogo: "", candidateAvatar: "", jobBanner: "", internshipBanner: "", tourBanner: "", fairBanner: "" });

  const handleSave = () => toast({ title: "✅ Đã lưu cấu hình", description: `Cài đặt "${SECTIONS.find(s => s.id === activeSection)?.label}" đã được cập nhật.` });

  const currentSection = SECTIONS.find(s => s.id === activeSection)!;

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Cấu hình Tuyển dụng</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý toàn bộ hành vi hệ thống tuyển dụng, thực tập và campus engagement</p>
          </div>
          <Badge className="bg-blue-100 text-blue-700 border-blue-200">v2.5.0</Badge>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row">
          {/* Left nav */}
          <div className="w-full shrink-0 lg:w-56">
            <div className="max-h-64 overflow-y-auto rounded-2xl border border-slate-100 bg-white shadow-sm lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)]">
              {GROUPS.map(group => (
                <div key={group}>
                  <div className="px-3 pt-3 pb-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">{group}</div>
                  {SECTIONS.filter(s => s.group === group).map(section => {
                    const Icon = section.icon;
                    const active = activeSection === section.id;
                    return (
                      <button key={section.id} onClick={() => setActiveSection(section.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-all ${active ? "bg-blue-600 text-white font-semibold" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="flex-1 text-left truncate">{section.label}</span>
                        {active && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="h-3" />
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <ActionBar onSave={handleSave} />

            {/* ── Career Site ── */}
            {activeSection === "career-site" && (
              <>
                <SectionCard title="Thông tin chung">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label className="text-xs text-slate-500 mb-1 block">Website Name</label><Input value={siteName} onChange={e => setSiteName(e.target.value)} className="rounded-xl" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Slogan</label><Input value={siteSlogan} onChange={e => setSiteSlogan(e.target.value)} className="rounded-xl" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Support Email</label><Input value={supportEmail} onChange={e => setSupportEmail(e.target.value)} className="rounded-xl" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Hotline</label><Input value={hotline} onChange={e => setHotline(e.target.value)} className="rounded-xl" /></div>
                  </div>
                </SectionCard>
                <SectionCard title="Ngôn ngữ">
                  <div className="flex flex-wrap gap-3">
                    {[["vi","🇻🇳 Tiếng Việt"],["en","🇬🇧 English"],["ja","🇯🇵 日本語"],["ko","🇰🇷 한국어"]].map(([code, label]) => (
                      <label key={code} className={`border-2 rounded-xl px-4 py-2.5 cursor-pointer transition-all text-sm font-medium ${defaultLang === code ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-100 hover:bg-slate-50"}`}>
                        <input type="radio" className="sr-only" checked={defaultLang === code} onChange={() => setDefaultLang(code)} />{label}
                      </label>
                    ))}
                  </div>
                </SectionCard>
                <SectionCard title="Logo & Favicon">
                  {[["Header Logo","Hiển thị ở thanh điều hướng"],["Footer Logo","Hiển thị ở phần chân trang"],["Favicon","Biểu tượng tab trình duyệt (32×32px)"]].map(([label, desc]) => (
                    <FieldRow key={label} label={label} desc={desc}>
                      <Button size="sm" variant="outline" className="gap-1.5 rounded-xl"><Upload className="w-3.5 h-3.5" />Tải lên</Button>
                    </FieldRow>
                  ))}
                </SectionCard>
              </>
            )}

            {/* ── Homepage ── */}
            {activeSection === "homepage" && (
              <>
                <SectionCard title="Hero Section">
                  <div className="space-y-3">
                    <div><label className="text-xs text-slate-500 mb-1 block">Tiêu đề chính</label><Input value={heroTitle} onChange={e => setHeroTitle(e.target.value)} className="rounded-xl" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Mô tả phụ</label><Input value={heroSubtitle} onChange={e => setHeroSubtitle(e.target.value)} className="rounded-xl" /></div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><label className="text-xs text-slate-500 mb-1 block">Search Placeholder</label><Input value={heroPlaceholder} onChange={e => setHeroPlaceholder(e.target.value)} className="rounded-xl" /></div>
                      <div><label className="text-xs text-slate-500 mb-1 block">Nút CTA</label><Input value={ctaText} onChange={e => setCtaText(e.target.value)} className="rounded-xl" /></div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div><label className="text-xs text-slate-500 mb-1 block">Hình ảnh Hero</label><Button variant="outline" size="sm" className="w-full gap-1.5 rounded-xl"><Upload className="w-4 h-4" />Tải lên ảnh</Button></div>
                      <div><label className="text-xs text-slate-500 mb-1 block">Video Hero (URL)</label><Input placeholder="https://youtube.com/..." className="rounded-xl" /></div>
                    </div>
                  </div>
                </SectionCard>
                <SectionCard title="Bộ đếm thống kê">
                  <FieldRow label="Chế độ dữ liệu">
                    <div className="flex gap-2">
                      {[["auto","Tự động"],["manual","Thủ công"]].map(([v,l]) => (
                        <button key={v} onClick={() => setCountersMode(v as any)}
                          className={`px-3 py-1.5 rounded-xl text-sm font-medium border transition-all ${countersMode === v ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 hover:bg-slate-50"}`}>{l}</button>
                      ))}
                    </div>
                  </FieldRow>
                  {countersMode === "manual" && (
                    <div className="grid gap-3 sm:grid-cols-2 mt-3">
                      {[["Số việc làm", counterJobs, setCounterJobs],["Số doanh nghiệp", counterCompanies, setCounterCompanies],["Số trường học", counterSchools, setCounterSchools],["Số sinh viên", counterStudents, setCounterStudents]].map(([label, val, setter]) => (
                        <div key={label as string}><label className="text-xs text-slate-500 mb-1 block">{label as string}</label><Input value={val as string} onChange={e => (setter as any)(e.target.value)} className="rounded-xl" /></div>
                      ))}
                    </div>
                  )}
                </SectionCard>
                <SectionCard title="Nội dung nổi bật">
                  {[["Việc làm nổi bật","Hiển thị các tin tuyển dụng được ghim",true],["Thực tập nổi bật","Hiển thị chương trình thực tập nổi bật",true],["Doanh nghiệp nổi bật","Logo và profile doanh nghiệp",true],["Trường học nổi bật","Hiển thị các trường đối tác",false],["Company Tour nổi bật","Lịch tour sắp tới",false]].map(([label, desc, defaultVal]) => (
                    <FieldRow key={label as string} label={label as string} desc={desc as string}>
                      <Toggle value={defaultVal as boolean} onChange={() => {}} />
                    </FieldRow>
                  ))}
                </SectionCard>
              </>
            )}

            {/* ── Job Display ── */}
            {activeSection === "job-display" && (
              <>
                <SectionCard title="Danh sách việc làm">
                  {[
                    ["salary","Hiển thị mức lương","Show salary range on job cards"],
                    ["logo","Hiển thị logo công ty","Company logo on listing"],
                    ["size","Hiển thị quy mô","Company size badge"],
                    ["experience","Hiển thị kinh nghiệm","Required experience"],
                    ["location","Hiển thị địa điểm","Job location"],
                    ["industry","Hiển thị ngành nghề","Industry category tag"],
                  ].map(([key, label, desc]) => (
                    <FieldRow key={key as string} label={label as string} desc={desc as string}>
                      <Toggle value={jobToggles[key as keyof typeof jobToggles]} onChange={v => setJobToggles(t => ({...t, [key as string]: v}))} />
                    </FieldRow>
                  ))}
                </SectionCard>
                <SectionCard title="Chi tiết việc làm">
                  {[
                    ["benefits","Hiển thị phúc lợi","Benefits & perks section"],
                    ["companyProfile","Hiển thị hồ sơ công ty","Company intro on job detail"],
                    ["relatedJobs","Việc làm liên quan","Related jobs section"],
                    ["similarJobs","Việc làm tương tự","AI-suggested similar jobs"],
                    ["photos","Ảnh văn phòng công ty","Company photos gallery"],
                  ].map(([key, label, desc]) => (
                    <FieldRow key={key as string} label={label as string} desc={desc as string}>
                      <Toggle value={jobToggles[key as keyof typeof jobToggles]} onChange={v => setJobToggles(t => ({...t, [key as string]: v}))} />
                    </FieldRow>
                  ))}
                </SectionCard>
                <SectionCard title="Cài đặt ứng tuyển">
                  {[
                    ["applyCv","Nộp CV","Cho phép upload CV"],
                    ["applyProfile","Nộp hồ sơ profile","Dùng profile trên hệ thống"],
                    ["quickApply","Quick Apply","Ứng tuyển nhanh 1 click"],
                    ["linkedinApply","Apply with LinkedIn","LinkedIn Easy Apply"],
                  ].map(([key, label, desc]) => (
                    <FieldRow key={key as string} label={label as string} desc={desc as string}>
                      <Toggle value={jobToggles[key as keyof typeof jobToggles]} onChange={v => setJobToggles(t => ({...t, [key as string]: v}))} />
                    </FieldRow>
                  ))}
                </SectionCard>
              </>
            )}

            {/* ── Internship Display ── */}
            {activeSection === "internship-display" && (
              <SectionCard title="Cài đặt hiển thị Thực tập">
                {[
                  ["school","Hiển thị trường","Tên trường liên quan"],
                  ["academic","Academic Internship","Thực tập học thuật (phân công trường)"],
                  ["recruitment","Recruitment Internship","Thực tập tuyển dụng (tự ứng tuyển)"],
                  ["gpa","GPA Requirement","Điều kiện GPA tối thiểu"],
                  ["supervisor","Người hướng dẫn","Tên giảng viên/mentor phụ trách"],
                  ["period","Thời gian thực tập","Thời lượng và thời gian bắt đầu"],
                ].map(([key, label, desc]) => (
                  <FieldRow key={key as string} label={label as string} desc={desc as string}>
                    <Toggle value={internToggles[key as keyof typeof internToggles]} onChange={v => setInternToggles(t => ({...t, [key as string]: v}))} />
                  </FieldRow>
                ))}
              </SectionCard>
            )}

            {/* ── Company Tour Display ── */}
            {activeSection === "company-tour-display" && (
              <SectionCard title="Cài đặt hiển thị Company Tour">
                {[
                  ["profile","Hồ sơ công ty","Company profile section"],
                  ["gallery","Thư viện ảnh","Photo gallery of past tours"],
                  ["video","Video giới thiệu","Tour introduction video"],
                  ["agenda","Lịch trình tour","Agenda / schedule"],
                  ["benefits","Lợi ích tham gia","Benefits section"],
                  ["faq","FAQ","Frequently asked questions"],
                  ["locationMap","Bản đồ địa điểm","Google Maps embed"],
                ].map(([key, label, desc]) => (
                  <FieldRow key={key as string} label={label as string} desc={desc as string}>
                    <Toggle value={tourDisplayToggles[key as keyof typeof tourDisplayToggles]} onChange={v => setTourDisplayToggles(t => ({...t, [key as string]: v}))} />
                  </FieldRow>
                ))}
              </SectionCard>
            )}

            {/* ── Career Fair Display ── */}
            {activeSection === "career-fair-display" && (
              <SectionCard title="Cài đặt hiển thị Career Fair">
                {[
                  ["exhibitors","Danh sách nhà triển lãm","List of participating companies"],
                  ["livestream","Livestream","Embed live stream link"],
                  ["agenda","Lịch trình sự kiện","Event agenda"],
                  ["qrRegistration","Đăng ký QR","QR code registration"],
                  ["speaker","Diễn giả","Speaker profiles"],
                ].map(([key, label, desc]) => (
                  <FieldRow key={key as string} label={label as string} desc={desc as string}>
                    <Toggle value={fairDisplayToggles[key as keyof typeof fairDisplayToggles]} onChange={v => setFairDisplayToggles(t => ({...t, [key as string]: v}))} />
                  </FieldRow>
                ))}
              </SectionCard>
            )}

            {/* ── ATS Workflow ── */}
            {activeSection === "ats-workflow" && (
              <>
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-4">
                  <div className="font-semibold text-blue-800 mb-1 flex items-center gap-2"><Zap className="w-4 h-4" />ATS Pipeline</div>
                  <p className="text-sm text-blue-700">Cấu hình luồng xử lý đơn ứng tuyển. Kéo thả để sắp xếp lại thứ tự giai đoạn.</p>
                </div>
                <SectionCard title="Giai đoạn xử lý">
                  <WorkflowEditor stages={atsStages} onUpdate={setAtsStages} />
                </SectionCard>
                <SectionCard title="Trực quan hóa">
                  <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    {atsStages.map((s, i) => (
                      <div key={s.id} className="flex items-center gap-2 shrink-0">
                        <div className="px-3 py-1.5 rounded-xl text-xs font-bold text-white shrink-0" style={{ background: s.color }}>{s.label}</div>
                        {i < atsStages.length - 1 && <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />}
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </>
            )}

            {/* ── Internship Workflow ── */}
            {activeSection === "internship-workflow" && (
              <>
                <SectionCard title="Academic Internship Workflow">
                  <WorkflowEditor stages={internshipStages as typeof DEFAULT_ATS} onUpdate={s => setInternshipStages(s as typeof DEFAULT_INTERNSHIP_ACADEMIC)} />
                </SectionCard>
                <SectionCard title="Recruitment Internship Workflow">
                  <WorkflowEditor stages={[
                    { id: "open", label: "Open", color: "#6366f1", auto: false },
                    { id: "apply", label: "Apply", color: "#0ea5e9", auto: false },
                    { id: "interview", label: "Interview", color: "#f59e0b", auto: false },
                    { id: "offer", label: "Offer", color: "#8b5cf6", auto: false },
                    { id: "interning", label: "Interning", color: "#10b981", auto: false },
                    { id: "hired", label: "Hired", color: "#059669", auto: false },
                  ]} onUpdate={() => {}} />
                </SectionCard>
              </>
            )}

            {/* ── Company Tour Workflow ── */}
            {activeSection === "company-tour-workflow" && (
              <SectionCard title="Company Tour Workflow">
                <WorkflowEditor stages={tourWorkflowStages as typeof DEFAULT_ATS} onUpdate={s => setTourWorkflowStages(s as typeof DEFAULT_TOUR_WORKFLOW)} />
              </SectionCard>
            )}

            {/* ── Candidate Settings ── */}
            {activeSection === "candidate-settings" && (
              <>
                <SectionCard title="Hồ sơ ứng viên">
                  <FieldRow label="Bắt buộc CV" desc="Yêu cầu CV khi ứng tuyển">
                    <Toggle value={mandatoryCv} onChange={setMandatoryCv} />
                  </FieldRow>
                  <FieldRow label="Bắt buộc ảnh đại diện" desc="Yêu cầu avatar trước khi ứng tuyển">
                    <Toggle value={mandatoryAvatar} onChange={setMandatoryAvatar} />
                  </FieldRow>
                  <FieldRow label="Độ hoàn thiện hồ sơ tối thiểu (%)" desc="Tỷ lệ tối thiểu để được ứng tuyển">
                    <Input value={mandatoryProfile} onChange={e => setMandatoryProfile(e.target.value)} className="w-20 rounded-xl text-center" type="number" min={0} max={100} />
                  </FieldRow>
                </SectionCard>
                <SectionCard title="Quy tắc ứng tuyển">
                  <FieldRow label="Số đơn ứng tuyển tối đa/ngày">
                    <Input value={maxApplyPerDay} onChange={e => setMaxApplyPerDay(e.target.value)} className="w-20 rounded-xl text-center" type="number" />
                  </FieldRow>
                  <FieldRow label="Cho phép nhiều CV" desc="Upload và lưu nhiều phiên bản CV">
                    <Toggle value={allowMultipleCv} onChange={setAllowMultipleCv} />
                  </FieldRow>
                  <FieldRow label="Cho phép hồ sơ ẩn danh" desc="Ứng viên có thể ẩn tên và ảnh">
                    <Toggle value={allowAnonymous} onChange={setAllowAnonymous} />
                  </FieldRow>
                </SectionCard>
              </>
            )}

            {/* ── Employer Settings ── */}
            {activeSection === "employer-settings" && (
              <>
                <SectionCard title="Xác minh doanh nghiệp">
                  <FieldRow label="Bắt buộc giấy phép kinh doanh"><Toggle value={businessLicense} onChange={setBusinessLicense} /></FieldRow>
                  <FieldRow label="Bắt buộc mã số thuế"><Toggle value={taxCodeRequired} onChange={setTaxCodeRequired} /></FieldRow>
                  <FieldRow label="Xác thực email doanh nghiệp"><Toggle value={emailVerification} onChange={setEmailVerification} /></FieldRow>
                </SectionCard>
                <SectionCard title="Giới hạn tuyển dụng">
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[["Max Jobs", maxJobs, setMaxJobs],["Max Internships", maxInternships, setMaxInternships],["Max Recruiters", maxRecruiters, setMaxRecruiters]].map(([label, val, setter]) => (
                      <div key={label as string}>
                        <label className="text-xs text-slate-500 mb-1 block">{label as string}</label>
                        <Input value={val as string} onChange={e => (setter as any)(e.target.value)} className="rounded-xl text-center" type="number" />
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </>
            )}

            {/* ── School Settings ── */}
            {activeSection === "school-settings" && (
              <>
                <SectionCard title="Xác minh trường học">
                  <FieldRow label="Bắt buộc phê duyệt của trường"><Toggle value={universityApproval} onChange={setUniversityApproval} /></FieldRow>
                  <FieldRow label="Bắt buộc logo trường"><Toggle value={schoolLogoRequired} onChange={setSchoolLogoRequired} /></FieldRow>
                  <FieldRow label="Bắt buộc email tên miền trường"><Toggle value={schoolEmailRequired} onChange={setSchoolEmailRequired} /></FieldRow>
                </SectionCard>
                <SectionCard title="Cài đặt thực tập">
                  <FieldRow label="Cho phép Academic Internship" desc="Phân công thực tập theo chương trình học"><Toggle value={allowAcademic} onChange={setAllowAcademic} /></FieldRow>
                  <FieldRow label="Cho phép Recruitment Internship" desc="Sinh viên tự ứng tuyển thực tập"><Toggle value={allowRecruitment} onChange={setAllowRecruitment} /></FieldRow>
                  <FieldRow label="Yêu cầu giảng viên phê duyệt" desc="Giảng viên duyệt trước khi sinh viên đăng ký"><Toggle value={requireLecturer} onChange={setRequireLecturer} /></FieldRow>
                </SectionCard>
              </>
            )}

            {/* ── Search Settings ── */}
            {activeSection === "search-settings" && (
              <>
                <SectionCard title="Trọng số tìm kiếm việc làm">
                  <p className="text-xs text-slate-400 mb-3">Tổng phải bằng 100%</p>
                  {(Object.entries(jobWeights) as [string, number][]).map(([key, val]) => (
                    <FieldRow key={key} label={key.charAt(0).toUpperCase() + key.slice(1) + " Weight"} desc={`Hiện tại: ${val}%`}>
                      <input type="range" min={0} max={100} value={val} onChange={e => setJobWeights(w => ({...w, [key]: Number(e.target.value)}))} className="w-32 accent-blue-600" />
                      <span className="ml-2 text-sm font-bold text-blue-600 w-8 inline-block">{val}%</span>
                    </FieldRow>
                  ))}
                </SectionCard>
                <SectionCard title="Trọng số tìm kiếm ứng viên">
                  {(Object.entries(candidateWeights) as [string, number][]).map(([key, val]) => (
                    <FieldRow key={key} label={key.charAt(0).toUpperCase() + key.slice(1) + " Weight"} desc={`Hiện tại: ${val}%`}>
                      <input type="range" min={0} max={100} value={val} onChange={e => setCandidateWeights(w => ({...w, [key]: Number(e.target.value)}))} className="w-32 accent-blue-600" />
                      <span className="ml-2 text-sm font-bold text-blue-600 w-8 inline-block">{val}%</span>
                    </FieldRow>
                  ))}
                </SectionCard>
              </>
            )}

            {/* ── SEO Settings ── */}
            {activeSection === "seo-settings" && (
              <>
                <SectionCard title="SEO Toàn hệ thống">
                  <div className="space-y-3">
                    <div><label className="text-xs text-slate-500 mb-1 block">Meta Title <span className="text-slate-300">({metaTitle.length}/60)</span></label><Input value={metaTitle} onChange={e => setMetaTitle(e.target.value)} maxLength={60} className="rounded-xl" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Meta Description <span className="text-slate-300">({metaDesc.length}/160)</span></label><textarea value={metaDesc} onChange={e => setMetaDesc(e.target.value)} maxLength={160} rows={3} className="w-full border border-input rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Keywords</label><Input value={keywords} onChange={e => setKeywords(e.target.value)} className="rounded-xl" placeholder="từ khóa 1, từ khóa 2, ..." /></div>
                  </div>
                </SectionCard>
                <SectionCard title="Analytics & Tracking">
                  <div className="space-y-3">
                    <div><label className="text-xs text-slate-500 mb-1 block">Google Analytics (G-ID)</label><Input value={ga} onChange={e => setGa(e.target.value)} className="rounded-xl font-mono" placeholder="G-XXXXXXXXXX" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Google Tag Manager (GTM-ID)</label><Input value={gtm} onChange={e => setGtm(e.target.value)} className="rounded-xl font-mono" placeholder="GTM-XXXXXXX" /></div>
                    <div><label className="text-xs text-slate-500 mb-1 block">Facebook Pixel ID</label><Input value={pixel} onChange={e => setPixel(e.target.value)} className="rounded-xl font-mono" placeholder="1234567890123456" /></div>
                  </div>
                </SectionCard>
              </>
            )}

            {/* ── AI Settings ── */}
            {activeSection === "ai-settings" && (
              <>
                <SectionCard title="AI Matching">
                  <FieldRow label="Bật AI Matching" desc="Gợi ý việc làm phù hợp cho ứng viên"><Toggle value={enableMatching} onChange={setEnableMatching} /></FieldRow>
                  <FieldRow label="Ngưỡng matching (%)" desc="Điểm tương đồng tối thiểu để hiện kết quả">
                    <div className="flex items-center gap-2">
                      <input type="range" min={50} max={100} value={Number(matchingThreshold)} onChange={e => setMatchingThreshold(e.target.value)} className="w-24 accent-blue-600" />
                      <span className="text-sm font-bold text-blue-600">{matchingThreshold}%</span>
                    </div>
                  </FieldRow>
                  <FieldRow label="Auto Recommendation" desc="Tự động gửi gợi ý cho ứng viên mỗi ngày"><Toggle value={autoRecommend} onChange={setAutoRecommend} /></FieldRow>
                </SectionCard>
                <SectionCard title="CV AI">
                  <FieldRow label="CV Review" desc="AI chấm điểm và nhận xét CV"><Toggle value={enableCvReview} onChange={setEnableCvReview} /></FieldRow>
                  <FieldRow label="CV Builder" desc="Công cụ tạo CV bằng AI"><Toggle value={enableCvBuilder} onChange={setEnableCvBuilder} /></FieldRow>
                </SectionCard>
                <SectionCard title="AI Career Coach">
                  <FieldRow label="Bật Career Coach" desc="Chatbot tư vấn định hướng nghề nghiệp"><Toggle value={enableCareerCoach} onChange={setEnableCareerCoach} /></FieldRow>
                </SectionCard>
              </>
            )}

            {/* ── Email Settings ── */}
            {activeSection === "email-settings" && (
              <SectionCard title="Cấu hình SMTP">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="text-xs text-slate-500 mb-1 block">SMTP Host</label><Input value={smtpHost} onChange={e => setSmtpHost(e.target.value)} className="rounded-xl font-mono" /></div>
                  <div><label className="text-xs text-slate-500 mb-1 block">SMTP Port</label><Input value={smtpPort} onChange={e => setSmtpPort(e.target.value)} className="rounded-xl font-mono" /></div>
                  <div><label className="text-xs text-slate-500 mb-1 block">Username</label><Input value={smtpUser} onChange={e => setSmtpUser(e.target.value)} className="rounded-xl font-mono" /></div>
                  <div><label className="text-xs text-slate-500 mb-1 block">Password</label><Input type="password" defaultValue="••••••••••" className="rounded-xl" /></div>
                  <div><label className="text-xs text-slate-500 mb-1 block">Sender Name</label><Input value={smtpSenderName} onChange={e => setSmtpSenderName(e.target.value)} className="rounded-xl" /></div>
                </div>
                <div className="flex gap-3 mt-4">
                  <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={() => toast({ title: "📧 Email test đã gửi", description: "Kiểm tra hộp thư đến của bạn." })}><Mail className="w-4 h-4" />Gửi Email Test</Button>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5" onClick={handleSave}><CheckCircle className="w-4 h-4" />Xác nhận kết nối</Button>
                </div>
              </SectionCard>
            )}

            {/* ── Notification Settings ── */}
            {activeSection === "notification-settings" && (
              <>
                <SectionCard title="Kênh thông báo">
                  {[["email","Email","Gửi qua SMTP"],["sms","SMS","Gửi qua Twilio / VIVAS"],["push","Push Notification","Web & mobile push"],["inApp","In-App","Thông báo trong ứng dụng"]].map(([key, label, desc]) => (
                    <FieldRow key={key as string} label={label as string} desc={desc as string}>
                      <Toggle value={notifChannels[key as keyof typeof notifChannels]} onChange={v => setNotifChannels(c => ({...c, [key as string]: v}))} />
                    </FieldRow>
                  ))}
                </SectionCard>
                <SectionCard title="Sự kiện kích hoạt thông báo">
                  {[["newJob","Việc làm mới","Khi có tin tuyển dụng mới"],["newInternship","Thực tập mới","Khi có cơ hội thực tập mới"],["interview","Lịch phỏng vấn","Nhắc lịch phỏng vấn"],["offer","Offer nhận được","Khi nhà tuyển dụng gửi offer"],["companyTour","Company Tour","Khi có tour mới phù hợp"],["careerFair","Career Fair","Khi có sự kiện Career Fair mới"]].map(([key, label, desc]) => (
                    <FieldRow key={key as string} label={label as string} desc={desc as string}>
                      <Toggle value={notifEvents[key as keyof typeof notifEvents]} onChange={v => setNotifEvents(c => ({...c, [key as string]: v}))} />
                    </FieldRow>
                  ))}
                </SectionCard>
              </>
            )}

            {/* ── Default Assets ── */}
            {activeSection === "default-assets" && (
              <SectionCard title="Ảnh mặc định hệ thống">
                {[["companyLogo","Default Company Logo","Hiển thị khi công ty chưa có logo"],["schoolLogo","Default School Logo","Hiển thị khi trường chưa có logo"],["candidateAvatar","Default Candidate Avatar","Ảnh đại diện mặc định ứng viên"],["jobBanner","Default Job Banner","Banner mặc định trang việc làm"],["internshipBanner","Default Internship Banner","Banner trang thực tập"],["tourBanner","Default Company Tour Banner","Banner trang Company Tour"],["fairBanner","Default Career Fair Banner","Banner trang Career Fair"]].map(([key, label, desc]) => (
                  <FieldRow key={key as string} label={label as string} desc={desc as string}>
                    <Button size="sm" variant="outline" className="gap-1.5 rounded-xl"><Upload className="w-3.5 h-3.5" />Tải lên</Button>
                  </FieldRow>
                ))}
              </SectionCard>
            )}

          </div>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
