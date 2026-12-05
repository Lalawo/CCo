import { useState } from "react";
import PublicLayout from "@/components/layout/PublicLayout";
import { DemoNotice } from "@/recruitment/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ProvinceSelector } from "@/components/ui/province-selector";
import { useJobIndustries } from "@/hooks/use-job-industries";
import {
  GraduationCap, ArrowRight, Check, Clock, Building2, Send,
  User, BookOpen, MapPin, Star, Paperclip, ChevronRight,
  CheckCircle, Zap, Eye, X, Plus, AlertCircle, Calendar,
} from "lucide-react";

// ─── Mock submitted applications ─────────────────────────────────────────────

type AppStatus = "submitted" | "reviewing" | "forwarded" | "accepted" | "rejected";
type ForwardedCompany = { name: string; matchScore: number; status: "pending" | "accepted" | "rejected" | "interview" };

type MyApp = {
  id: string; title: string; school: string; major: string; type: string;
  submittedAt: string; status: AppStatus; statusAt: string;
  forwardedTo: ForwardedCompany[]; result?: string;
};

const MY_APPS: MyApp[] = [
  {
    id: "app-001",
    title: "Thực tập tốt nghiệp — Kỹ thuật phần mềm",
    school: "ĐH Bách Khoa Hà Nội", major: "Kỹ thuật phần mềm",
    type: "graduation",
    submittedAt: "10/06/2026", statusAt: "12/06/2026",
    status: "forwarded",
    forwardedTo: [
      { name: "FPT Software", matchScore: 96, status: "pending" },
      { name: "TMA Solutions", matchScore: 91, status: "accepted" },
      { name: "KMS Technology", matchScore: 87, status: "interview" },
    ],
  },
  {
    id: "app-002",
    title: "Thực tập học phần — HK2/2025",
    school: "ĐH Bách Khoa Hà Nội", major: "Kỹ thuật phần mềm",
    type: "academic",
    submittedAt: "01/03/2025", statusAt: "15/03/2025",
    status: "accepted",
    forwardedTo: [{ name: "Bosch Vietnam", matchScore: 88, status: "accepted" }],
    result: "Đã được nhận vào Bosch Vietnam (01/06/2025 – 31/08/2025). Điểm đánh giá: 8.9/10.",
  },
];

const STATUS_FLOW: { key: AppStatus; label: string; icon: string; desc: string }[] = [
  { key: "submitted",  label: "Đã nộp đơn",           icon: "📝", desc: "CareerConnect đã nhận đơn của bạn" },
  { key: "reviewing",  label: "CareerConnect đang xét",   icon: "🔍", desc: "AI đang phân tích hồ sơ và tìm DN phù hợp" },
  { key: "forwarded",  label: "Đã gửi đến doanh nghiệp", icon: "📨", desc: "CareerConnect đã gửi hồ sơ của bạn đến các DN phù hợp" },
  { key: "accepted",   label: "Được chấp nhận",        icon: "✅", desc: "Chúc mừng! Doanh nghiệp đã đồng ý nhận bạn" },
];

const STATUS_IDX: Record<AppStatus, number> = { submitted: 0, reviewing: 1, forwarded: 2, accepted: 3, rejected: 2 };

const SKILLS_SUGGEST = ["Python","Java","ReactJS","SQL","Excel","AutoCAD","SolidWorks","Tiếng Anh","Digital Marketing","Power BI","Figma","Node.js"];
const SCHOOLS = ["ĐH Bách Khoa Hà Nội","ĐH Bách Khoa TP.HCM","FPT University","ĐH Kinh tế TP.HCM","ĐH Cần Thơ","ĐH Đà Nẵng","ĐH Ngoại thương","Học viện Kỹ thuật Quân sự","ĐH Quốc gia Hà Nội","ĐH Quốc gia TP.HCM"];

export default function StudentInternshipApply() {
  const { data: industryCatalog = [] } = useJobIndustries();
  const industries = industryCatalog.map(item => item.label);
  const [tab, setTab] = useState<"apply"|"track">("apply");
  const { toast } = useToast();

  // Form state
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [school, setSchool] = useState("");
  const [faculty, setFaculty] = useState("");
  const [major, setMajor] = useState("");
  const [classCode, setClassCode] = useState("");
  const [gpa, setGpa] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [internType, setInternType] = useState<"graduation"|"academic"|"recruitment">("graduation");
  const [availFrom, setAvailFrom] = useState("");
  const [availTo, setAvailTo] = useState("");
  const [preferProvinces, setPreferProvinces] = useState<string[]>([]);
  const [preferIndustry, setPreferIndustry] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) { setSkills(p => [...p, s]); setSkillInput(""); }
  };

  const handleSubmit = () => {
    if (!fullName || !school || !major || !email) {
      toast({ title: "Thiếu thông tin", description: "Vui lòng điền đầy đủ các trường có dấu *" });
      return;
    }
    setSubmitted(true);
    toast({ title: "✅ Đã nộp đơn xin thực tập thành công!", description: "CareerConnect sẽ xét duyệt và gửi hồ sơ của bạn đến doanh nghiệp trong 1–3 ngày làm việc." });
    setTimeout(() => setTab("track"), 1500);
  };

  const Sel = ({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) => (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white outline-none focus:ring-2 focus:ring-blue-400">
      {children}
    </select>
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

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 pt-4"><DemoNotice path="/sinh-vien/thuc-tap-tot-nghiep" /></div>
      <div className="bg-gradient-to-br from-violet-600 via-blue-600 to-teal-500 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white">Xin Thực tập Tốt nghiệp</h1>
              <p className="text-white/80 text-sm">Nộp đơn một lần — CareerConnect kết nối bạn đến hàng trăm doanh nghiệp phù hợp</p>
            </div>
          </div>

          {/* Flow diagram */}
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {[
              { icon: "👤", label: "Bạn nộp đơn", sub: "1 lần duy nhất" },
              { icon: "🤖", label: "AI phân tích", sub: "Matching tự động" },
              { icon: "📨", label: "CareerConnect gửi", sub: "Đến DN phù hợp" },
              { icon: "🏢", label: "DN phản hồi", sub: "Chấp nhận / Hẹn PV" },
              { icon: "✅", label: "Xác nhận TT", sub: "Bắt đầu thực tập" },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-2 shrink-0">
                <div className="bg-white/15 rounded-xl px-3 py-2 text-center">
                  <div className="text-xl">{s.icon}</div>
                  <div className="text-white text-xs font-bold mt-0.5">{s.label}</div>
                  <div className="text-white/60 text-xs">{s.sub}</div>
                </div>
                {i < 4 && <ArrowRight className="w-4 h-4 text-white/40 shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-4xl py-8">
        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-1 w-fit mb-6">
          {[["apply","📝 Đăng ký thực tập"],["track","📊 Theo dõi đơn"]].map(([t, l]) => (
            <button key={t} onClick={() => setTab(t as any)}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all ${tab === t ? "bg-violet-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              {l}
              {t === "track" && MY_APPS.length > 0 && (
                <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${tab === t ? "bg-white/30" : "bg-violet-100 text-violet-700"}`}>{MY_APPS.length}</span>
              )}
            </button>
          ))}
        </div>

        {/* ── TAB: APPLY FORM ──────────────────────────────── */}
        {tab === "apply" && !submitted && (
          <div className="space-y-5">
            {/* Intern type */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-extrabold text-slate-800 mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-600" />Loại thực tập
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  ["graduation","🎓 Tốt nghiệp","Báo cáo TN, đồ án cuối khóa"],
                  ["academic","📚 Học phần","Thực tập theo chương trình đào tạo"],
                  ["recruitment","💼 Tuyển dụng","Hướng đến nhận việc sau TT"],
                ].map(([v, l, d]) => (
                  <button key={v} onClick={() => setInternType(v as typeof internType)}
                    className={`p-4 rounded-xl border text-left transition-all ${internType === v ? "bg-violet-600 border-violet-600 text-white" : "bg-white border-slate-200 text-slate-700 hover:border-violet-300"}`}>
                    <div className="text-lg mb-1">{l}</div>
                    <p className={`text-xs leading-relaxed ${internType === v ? "text-white/70" : "text-slate-400"}`}>{d}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Personal info */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />Thông tin sinh viên
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Họ và tên" required>
                  <Input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Nguyễn Văn An" className="rounded-xl" />
                </Field>
                <Field label="Mã sinh viên">
                  <Input value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="VD: 20201234" className="rounded-xl" />
                </Field>
                <Field label="Trường" required>
                  <Sel value={school} onChange={setSchool}>
                    <option value="">— Chọn trường —</option>
                    {SCHOOLS.map(s => <option key={s}>{s}</option>)}
                    <option value="other">Trường khác...</option>
                  </Sel>
                </Field>
                <Field label="Khoa / Viện">
                  <Input value={faculty} onChange={e => setFaculty(e.target.value)} placeholder="VD: Khoa Công nghệ thông tin" className="rounded-xl" />
                </Field>
                <Field label="Chuyên ngành" required>
                  <Input value={major} onChange={e => setMajor(e.target.value)} placeholder="VD: Kỹ thuật phần mềm" className="rounded-xl" />
                </Field>
                <Field label="Lớp">
                  <Input value={classCode} onChange={e => setClassCode(e.target.value)} placeholder="VD: SE20A" className="rounded-xl" />
                </Field>
                <Field label="GPA / Điểm TB" hint="Thang 4.0 hoặc 10">
                  <Input value={gpa} onChange={e => setGpa(e.target.value)} placeholder="VD: 3.2 / 8.4" className="rounded-xl" />
                </Field>
                <Field label="Email liên hệ" required>
                  <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="sv@email.com" className="rounded-xl" />
                </Field>
                <div className="col-span-2">
                  <Field label="Số điện thoại">
                    <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="09xx xxx xxx" className="rounded-xl" />
                  </Field>
                </div>
              </div>
            </div>

            {/* Preferences */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-600" />Yêu cầu & Mong muốn
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Thời gian bắt đầu">
                  <Input type="date" value={availFrom} onChange={e => setAvailFrom(e.target.value)} className="rounded-xl" />
                </Field>
                <Field label="Thời gian kết thúc">
                  <Input type="date" value={availTo} onChange={e => setAvailTo(e.target.value)} className="rounded-xl" />
                </Field>
                <div className="col-span-2">
                  <Field label="Địa điểm mong muốn" hint="Có thể chọn nhiều tỉnh thành">
                    <ProvinceSelector value={preferProvinces} onChange={setPreferProvinces} multiple allowNationwide placeholder="Chọn địa điểm thực tập mong muốn..." />
                  </Field>
                </div>
                <Field label="Lĩnh vực / Ngành nghề">
                  <Sel value={preferIndustry} onChange={setPreferIndustry}>
                    <option value="">— Tất cả ngành —</option>
                    {industries.map(i => <option key={i}>{i}</option>)}
                  </Sel>
                </Field>
                <Field label="Quy mô công ty mong muốn">
                  <Sel value={companySize} onChange={setCompanySize}>
                    <option value="">— Không yêu cầu —</option>
                    <option value="startup">Startup / SME (dưới 200 người)</option>
                    <option value="medium">Công ty tầm trung (200–1000 người)</option>
                    <option value="large">Tập đoàn lớn (trên 1000 người)</option>
                    <option value="fdi">FDI / Công ty nước ngoài</option>
                    <option value="mnc">Tập đoàn đa quốc gia (MNC)</option>
                  </Sel>
                </Field>
              </div>
            </div>

            {/* Skills */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-extrabold text-slate-800 mb-3 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />Kỹ năng hiện có
                <span className="text-xs text-slate-400 font-normal">— Dùng cho AI Matching</span>
              </h3>
              <div className="flex gap-2 mb-3">
                <Input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
                  placeholder="Nhập kỹ năng rồi Enter..." className="rounded-xl flex-1" />
                <Button onClick={addSkill} size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-4 h-4" />Thêm</Button>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {skills.map(s => (
                  <span key={s} className="flex items-center gap-1.5 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full text-sm font-medium">
                    {s}<button onClick={() => setSkills(p => p.filter(x => x !== s))}><X className="w-3 h-3 hover:text-red-500" /></button>
                  </span>
                ))}
                {skills.length === 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {SKILLS_SUGGEST.map(s => (
                      <button key={s} onClick={() => setSkills(p => [...p, s])}
                        className="text-xs px-2.5 py-1.5 rounded-full border border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-600 transition-colors flex items-center gap-1">
                        <Plus className="w-3 h-3" />{s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Notes + upload */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-slate-500" />Hồ sơ & Ghi chú
              </h3>
              <div className="space-y-3">
                <Field label="Ghi chú / Mong muốn thêm">
                  <Textarea value={note} onChange={e => setNote(e.target.value)} rows={3} className="rounded-xl"
                    placeholder="VD: Tôi muốn thực tập tại công ty có mentor kèm cặp, ưu tiên làm việc theo Agile/Scrum..." />
                </Field>
                <div className="grid grid-cols-3 gap-3">
                  {[["📄 Bảng điểm (PDF)","Bắt buộc với TT tốt nghiệp"],["📎 CV của bạn","Tối đa 5MB"],["📜 Thư giới thiệu","Nếu có"]].map(([l, hint]) => (
                    <div key={l as string} className="border-2 border-dashed border-slate-200 rounded-xl p-3 text-center hover:border-violet-300 transition-colors cursor-pointer">
                      <p className="text-sm font-medium text-slate-600">{l as string}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{hint}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl p-5 text-white">
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <h3 className="font-extrabold text-lg mb-1">Sẵn sàng nộp đơn?</h3>
                  <p className="text-white/80 text-sm">CareerConnect sẽ phân tích hồ sơ và gửi đến các doanh nghiệp phù hợp trong <strong>1–3 ngày làm việc</strong>. Bạn có thể theo dõi tiến độ tại tab "Theo dõi đơn".</p>
                </div>
                <Button onClick={handleSubmit} className="bg-white text-violet-700 hover:bg-white/90 rounded-xl gap-2 font-bold shrink-0">
                  <Send className="w-4 h-4" />Nộp đơn ngay
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ── SUBMITTED SUCCESS ──────────────────────────────── */}
        {tab === "apply" && submitted && (
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-10 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-800 mb-2">Đã nộp đơn thành công!</h2>
            <p className="text-slate-500 text-sm mb-6">CareerConnect đã nhận đơn thực tập tốt nghiệp của bạn. Chúng tôi sẽ phân tích hồ sơ và gửi đến các doanh nghiệp phù hợp trong 1–3 ngày làm việc.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" className="rounded-xl" onClick={() => setSubmitted(false)}>Nộp đơn khác</Button>
              <Button className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-2" onClick={() => setTab("track")}>
                <Eye className="w-4 h-4" />Theo dõi đơn của tôi
              </Button>
            </div>
          </div>
        )}

        {/* ── TAB: TRACK ──────────────────────────────────────── */}
        {tab === "track" && (
          <div className="space-y-5">
            {MY_APPS.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center">
                <GraduationCap className="w-10 h-10 mx-auto mb-3 text-slate-200" />
                <p className="text-slate-500 font-medium">Bạn chưa có đơn thực tập nào</p>
                <Button className="mt-4 bg-violet-600 hover:bg-violet-500 rounded-xl gap-2" onClick={() => setTab("apply")}>
                  <Plus className="w-4 h-4" />Nộp đơn xin thực tập
                </Button>
              </div>
            ) : (
              MY_APPS.map(app => {
                const stepIdx = STATUS_IDX[app.status];
                return (
                  <div key={app.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    {/* Header */}
                    <div className="p-5 border-b border-slate-100">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <h3 className="font-extrabold text-slate-800">{app.title}</h3>
                            <Badge className={`${app.type === "graduation" ? "bg-violet-100 text-violet-700 border-violet-200" : app.type === "academic" ? "bg-blue-100 text-blue-700 border-blue-200" : "bg-teal-100 text-teal-700 border-teal-200"} text-xs`}>
                              {app.type === "graduation" ? "Tốt nghiệp" : app.type === "academic" ? "Học phần" : "Tuyển dụng"}
                            </Badge>
                          </div>
                          <p className="text-slate-500 text-sm">{app.school} · {app.major}</p>
                          <p className="text-slate-400 text-xs mt-0.5">Nộp ngày: {app.submittedAt}</p>
                        </div>
                        <div className={`px-3 py-1.5 rounded-xl text-sm font-bold border ${
                          app.status === "accepted" ? "bg-emerald-100 text-emerald-700 border-emerald-200" :
                          app.status === "rejected" ? "bg-red-100 text-red-700 border-red-200" :
                          app.status === "forwarded" ? "bg-blue-100 text-blue-700 border-blue-200" :
                          "bg-amber-100 text-amber-700 border-amber-200"
                        }`}>
                          {STATUS_FLOW[stepIdx]?.icon} {STATUS_FLOW[stepIdx]?.label ?? app.status}
                        </div>
                      </div>
                    </div>

                    {/* Progress timeline */}
                    <div className="px-5 py-4 bg-slate-50/50">
                      <div className="flex items-center gap-0">
                        {STATUS_FLOW.map((step, i) => {
                          const done = i <= stepIdx;
                          const current = i === stepIdx;
                          return (
                            <div key={step.key} className="flex items-center flex-1 last:flex-none">
                              <div className="flex flex-col items-center">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                                  done ? current ? "bg-blue-600 text-white ring-4 ring-blue-200" : "bg-emerald-500 text-white" : "bg-slate-200 text-slate-400"
                                }`}>
                                  {done && !current ? <Check className="w-4 h-4" /> : current ? <Clock className="w-4 h-4 animate-pulse" /> : i + 1}
                                </div>
                                <div className={`text-xs mt-1.5 font-semibold text-center max-w-20 leading-tight ${done ? current ? "text-blue-600" : "text-emerald-600" : "text-slate-300"}`}>
                                  {step.label}
                                </div>
                              </div>
                              {i < STATUS_FLOW.length - 1 && (
                                <div className={`h-0.5 flex-1 mx-1 mb-5 ${i < stepIdx ? "bg-emerald-400" : "bg-slate-200"}`} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Forwarded companies */}
                    {app.forwardedTo.length > 0 && (
                      <div className="px-5 py-4 border-t border-slate-100">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                          Doanh nghiệp đã nhận hồ sơ ({app.forwardedTo.length})
                        </p>
                        <div className="space-y-2">
                          {app.forwardedTo.map(co => (
                            <div key={co.name} className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-2.5">
                              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center text-white text-xs font-extrabold">
                                {co.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-slate-800">{co.name}</p>
                                <p className="text-xs text-slate-400">AI Match Score: <strong className="text-blue-600">{co.matchScore}%</strong></p>
                              </div>
                              <span className={`text-xs px-2.5 py-1 rounded-full font-bold border ${
                                co.status === "accepted" ? "bg-emerald-100 text-emerald-700 border-emerald-200" :
                                co.status === "interview" ? "bg-blue-100 text-blue-700 border-blue-200" :
                                co.status === "rejected" ? "bg-red-100 text-red-700 border-red-200" :
                                "bg-amber-100 text-amber-700 border-amber-200"
                              }`}>
                                {co.status === "accepted" ? "✅ Đã nhận" : co.status === "interview" ? "📅 Hẹn PV" : co.status === "rejected" ? "❌ Từ chối" : "⏳ Chờ phản hồi"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Result */}
                    {app.result && (
                      <div className="px-5 py-4 bg-emerald-50 border-t border-emerald-200">
                        <p className="text-sm font-semibold text-emerald-800">🎉 Kết quả: {app.result}</p>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-blue-800">Hỗ trợ sinh viên</p>
                <p className="text-xs text-blue-600 mt-0.5">Nếu cần hỗ trợ, liên hệ CareerConnect qua email <strong>internship@careerconnect.vn</strong> hoặc hotline <strong>1900-xxxx</strong> (8:00–17:30, T2–T6).</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
