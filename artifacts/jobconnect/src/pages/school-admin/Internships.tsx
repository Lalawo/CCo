import { useState } from "react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  GraduationCap, Users, Calendar, Building2, ChevronRight, Star, CheckCircle,
  BarChart3, ArrowRight, Send, X, Plus, Edit, BookOpen, Briefcase, FileText,
  AlertCircle, Clock, ClipboardList, Award, Layers, School, UserCheck,
  BookMarked, TrendingUp, Search, ChevronDown, ChevronLeft, MapPin, Zap,
  Download, Upload, Eye, Check, Hash,
} from "lucide-react";

/* ════════════════════════════════════════════════════════
   MOCK DATA
════════════════════════════════════════════════════════ */
const TERMS = [
  { id:"t1", name:"HK1 2027-2028", startDate:"01/03/2027", endDate:"30/06/2027", status:"active",   totalStudents:1250, allocated:890, pending:360, companies:47, supervisors:42 },
  { id:"t2", name:"HK2 2026-2027", startDate:"01/07/2026", endDate:"30/09/2026", status:"completed",totalStudents:980,  allocated:980, pending:0,   companies:38, supervisors:35 },
  { id:"t3", name:"HK1 2026-2027", startDate:"01/03/2026", endDate:"31/05/2026", status:"completed",totalStudents:850,  allocated:830, pending:20,  companies:32, supervisors:28 },
];

const FACULTIES = [
  { id:"f1", code:"CK",   name:"Cơ khí",                 students:2000, majors:4, classes:12, demands:2, color:"bg-blue-50 border-blue-200 text-blue-700" },
  { id:"f2", code:"CNTT", name:"Công nghệ thông tin",     students:3000, majors:5, classes:20, demands:3, color:"bg-violet-50 border-violet-200 text-violet-700" },
  { id:"f3", code:"DIEN", name:"Điện - Điện tử",          students:1500, majors:3, classes:10, demands:1, color:"bg-amber-50 border-amber-200 text-amber-700" },
  { id:"f4", code:"LOG",  name:"Logistics & Vận tải",     students:800,  majors:2, classes:6,  demands:1, color:"bg-teal-50 border-teal-200 text-teal-700" },
];

const MAJORS: Record<string, {id:string;code:string;name:string;classes:number;students:number}[]> = {
  f1: [
    { id:"m1", code:"KT-CK",  name:"Kỹ thuật Cơ khí",   classes:3, students:143 },
    { id:"m2", code:"CDT",    name:"Cơ điện tử",          classes:3, students:132 },
    { id:"m3", code:"CTM",    name:"Chế tạo máy",         classes:2, students:98  },
    { id:"m4", code:"OTO",    name:"Kỹ thuật ô tô",       classes:4, students:180 },
  ],
  f2: [
    { id:"m5", code:"KTPM",   name:"Kỹ thuật phần mềm",  classes:5, students:380 },
    { id:"m6", code:"HTTT",   name:"Hệ thống thông tin",  classes:4, students:290 },
    { id:"m7", code:"KHMT",   name:"Khoa học máy tính",   classes:3, students:220 },
    { id:"m8", code:"AN",     name:"An ninh mạng",         classes:4, students:260 },
    { id:"m9", code:"TTNT",   name:"Trí tuệ nhân tạo",    classes:4, students:300 },
  ],
};

const CLASSES: Record<string, {id:string;code:string;name:string;students:number;advisor:string;major:string}[]> = {
  m1: [
    { id:"c1", code:"CK20A", name:"Lớp CK20A", students:45, advisor:"TS. Nguyễn Văn An",    major:"Kỹ thuật Cơ khí" },
    { id:"c2", code:"CK20B", name:"Lớp CK20B", students:50, advisor:"ThS. Trần Thị Bình",  major:"Kỹ thuật Cơ khí" },
    { id:"c3", code:"CK20C", name:"Lớp CK20C", students:48, advisor:"TS. Lê Quang Cường",  major:"Kỹ thuật Cơ khí" },
  ],
  m2: [
    { id:"c4", code:"CDT20A", name:"Lớp CDT20A", students:44, advisor:"TS. Phạm Minh Đức",  major:"Cơ điện tử" },
    { id:"c5", code:"CDT20B", name:"Lớp CDT20B", students:46, advisor:"ThS. Vũ Hồng Em",   major:"Cơ điện tử" },
  ],
  m5: [
    { id:"c6", code:"SE20A", name:"Lớp SE20A", students:55, advisor:"TS. Hoàng Minh Phúc", major:"Kỹ thuật phần mềm" },
    { id:"c7", code:"SE20B", name:"Lớp SE20B", students:52, advisor:"ThS. Ngô Thị Quyên",  major:"Kỹ thuật phần mềm" },
  ],
};

const STUDENTS_SAMPLE = [
  { id:"sv001", code:"20230001", name:"Nguyễn Thành Long", gpa:3.6, class:"CK20A", status:"placed",   company:"Bosch Vietnam",    score:null },
  { id:"sv002", code:"20230002", name:"Trần Thị Lan Anh",  gpa:3.8, class:"CK20A", status:"placed",   company:"THACO Industries", score:null },
  { id:"sv003", code:"20230003", name:"Lê Quang Huy",      gpa:3.5, class:"CK20A", status:"placed",   company:"VinFast",          score:null },
  { id:"sv004", code:"20230004", name:"Phạm Minh Khoa",    gpa:3.9, class:"CK20B", status:"pending",  company:null,               score:null },
  { id:"sv005", code:"20230005", name:"Vũ Thị Hoa",        gpa:3.4, class:"CK20B", status:"pending",  company:null,               score:null },
  { id:"sv006", code:"20230006", name:"Đặng Trung Hiếu",   gpa:3.7, class:"CK20C", status:"completed",company:"Schaeffler VN",    score:8.9 },
];

const DEMANDS = [
  {
    id:"d1", term:"HK1 2027-2028", faculty:"Cơ khí", facultyCode:"CK",
    major:"Kỹ thuật Cơ khí", classes:["CK20A","CK20B","CK20C"],
    totalStudents:143, allocated:90, type:"academic",
    startDate:"01/03/2027", endDate:"30/06/2027", duration:"4 tháng",
    status:"in_progress",
    batches:[
      { name:"Nhóm A", count:50, company:"Bosch Vietnam",    status:"placed" },
      { name:"Nhóm B", count:50, company:"THACO Industries", status:"placed" },
      { name:"Nhóm C", count:43, company:null,               status:"pending" },
    ],
  },
  {
    id:"d2", term:"HK1 2027-2028", faculty:"CNTT", facultyCode:"CNTT",
    major:"Kỹ thuật phần mềm", classes:["SE20A","SE20B"],
    totalStudents:107, allocated:0, type:"recruitment",
    startDate:"01/07/2027", endDate:"30/09/2027", duration:"3 tháng",
    status:"seeking",
    batches:[],
  },
];

const PLACEMENTS_SAMPLE = [
  { company:"Bosch Vietnam",    count:50, supervisor:"TS. Nguyễn Văn An",   status:"active",    progress:80 },
  { company:"THACO Industries", count:50, supervisor:"ThS. Trần Thị Bình",  status:"active",    progress:65 },
  { company:"VinFast",          count:40, supervisor:"TS. Lê Quang Cường",  status:"active",    progress:70 },
  { company:"Schaeffler VN",    count:30, supervisor:"TS. Phạm Minh Đức",   status:"active",    progress:90 },
];

const LOGS_SAMPLE = [
  { student:"Nguyễn Thành Long", company:"Bosch Vietnam", week:3, content:"Khảo sát quy trình sản xuất dây chuyền CNC, lập báo cáo quan sát ban đầu.", submittedAt:"20/03/2027", status:"approved" },
  { student:"Trần Thị Lan Anh",  company:"THACO",         week:3, content:"Thu thập số liệu TPM từ xưởng, phân tích chỉ số OEE thiết bị.", submittedAt:"21/03/2027", status:"approved" },
  { student:"Lê Quang Huy",      company:"VinFast",       week:2, content:"Tham gia họp sprint lần 2, phân công công việc module kiểm tra xe.", submittedAt:"14/03/2027", status:"pending" },
  { student:"Vũ Thị Hoa",        company:"Bosch Vietnam", week:1, content:"Nhận bàn giao công việc, được giới thiệu cấu trúc phòng ban và quy trình onboarding.", submittedAt:"07/03/2027", status:"approved" },
];

const EVALS_SAMPLE = [
  { student:"Đặng Trung Hiếu", company:"Schaeffler VN", companyScore:8.9, supervisorScore:9.0, finalScore:8.95, status:"completed", recommend:true },
  { student:"Nguyễn Thành Long",company:"Bosch Vietnam", companyScore:null, supervisorScore:null, finalScore:null, status:"pending", recommend:null },
];

/* ════════════════════════════════════════════════════════
   HELPERS
════════════════════════════════════════════════════════ */
const SECTION_NAV = [
  { id:"overview",   label:"Tổng quan",            icon:BarChart3 },
  { id:"terms",      label:"Kỳ thực tập",          icon:Calendar },
  { id:"faculties",  label:"Khoa",                  icon:School },
  { id:"classes",    label:"Lớp học",               icon:Layers },
  { id:"students",   label:"Sinh viên",             icon:Users },
  { id:"demands",    label:"Nhu cầu thực tập",      icon:ClipboardList },
  { id:"matching",   label:"Ghép Doanh nghiệp",     icon:Zap },
  { id:"placement",  label:"Phân bổ",               icon:ArrowRight },
  { id:"supervisors",label:"Giảng viên HD",          icon:UserCheck },
  { id:"logs",       label:"Nhật ký thực tập",      icon:BookMarked },
  { id:"reports",    label:"Báo cáo",               icon:FileText },
  { id:"evaluations",label:"Đánh giá",              icon:Award },
  { id:"analytics",  label:"Phân tích",             icon:TrendingUp },
];

const TYPE_BADGE: Record<string,string> = {
  academic:    "bg-violet-100 text-violet-700 border-violet-200",
  recruitment: "bg-blue-100 text-blue-700 border-blue-200",
};
const TYPE_LABEL: Record<string,string> = { academic:"Tốt nghiệp", recruitment:"Tuyển dụng" };

/* ════════════════════════════════════════════════════════
   COMPONENT
════════════════════════════════════════════════════════ */
export default function SchoolAdminInternships() {
  const [activeTerm, setActiveTerm] = useState("t1");
  const [section, setSection] = useState("overview");
  const [selectedFaculty, setSelectedFaculty] = useState<typeof FACULTIES[0] | null>(null);
  const [selectedMajor, setSelectedMajor] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [showCreateTerm, setShowCreateTerm] = useState(false);
  const [showCreateDemand, setShowCreateDemand] = useState(false);
  const [showSendModal, setShowSendModal] = useState<typeof DEMANDS[0] | null>(null);
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const term = TERMS.find(t => t.id === activeTerm)!;

  /* ── Section renderer ── */
  const renderContent = () => {
    switch (section) {

      /* ═══════ OVERVIEW ═══════ */
      case "overview": return (
        <div className="space-y-5">
          {/* Term KPI */}
          <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-5 text-white">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-xs font-semibold opacity-70 uppercase tracking-wider mb-0.5">Kỳ thực tập đang hoạt động</div>
                <div className="text-2xl font-extrabold">{term.name}</div>
                <div className="text-sm opacity-70">{term.startDate} → {term.endDate}</div>
              </div>
              <Badge className="bg-emerald-400/30 text-white border-0 text-sm px-3 py-1">🟢 Đang diễn ra</Badge>
            </div>
            <div className="grid grid-cols-5 gap-3 pt-3 border-t border-white/20">
              {[
                ["Tổng SV TT", term.totalStudents],
                ["Đã phân bổ", term.allocated],
                ["Chưa phân bổ", term.pending],
                ["Doanh nghiệp", term.companies],
                ["Giảng viên", term.supervisors],
              ].map(([l,v]) => (
                <div key={l as string} className="text-center">
                  <div className="text-2xl font-extrabold">{v}</div>
                  <div className="text-xs opacity-70">{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Progress bar */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex justify-between items-center mb-2">
              <span className="font-bold text-slate-700">Tiến độ phân bổ toàn trường</span>
              <span className="font-extrabold text-violet-600">{Math.round((term.allocated / term.totalStudents)*100)}%</span>
            </div>
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full transition-all"
                style={{ width: `${(term.allocated / term.totalStudents)*100}%` }} />
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-1.5">
              <span>0</span><span>{term.allocated} đã phân bổ / {term.totalStudents} sinh viên</span><span>{term.totalStudents}</span>
            </div>
          </div>

          {/* Faculties quick view */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {FACULTIES.map(f => (
              <button key={f.id} onClick={() => { setSelectedFaculty(f); setSection("faculties"); }}
                className={`${f.color} border rounded-2xl p-4 text-left hover:shadow-md transition-all group`}>
                <div className="text-xl font-extrabold mb-0.5">{f.code}</div>
                <div className="font-semibold text-sm mb-2">{f.name}</div>
                <div className="text-xs opacity-70">{f.students.toLocaleString("vi-VN")} SV · {f.classes} lớp</div>
                <div className="mt-2 flex items-center gap-1 text-xs font-semibold opacity-80 group-hover:opacity-100">
                  Xem chi tiết <ChevronRight className="w-3 h-3" />
                </div>
              </button>
            ))}
          </div>

          {/* Active demands */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-700 flex items-center gap-2"><ClipboardList className="w-4 h-4 text-violet-500" />Nhu cầu thực tập đang xử lý</h3>
              <button onClick={() => setSection("demands")} className="text-xs text-violet-600 hover:underline">Xem tất cả →</button>
            </div>
            {DEMANDS.map(d => (
              <div key={d.id} className="border border-slate-100 rounded-xl p-4 mb-2 last:mb-0 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-extrabold shrink-0 border ${FACULTIES.find(f=>f.code===d.facultyCode)?.color}`}>{d.facultyCode}</div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-800 text-sm">{d.faculty} — {d.major}</div>
                  <div className="text-xs text-slate-400">{d.totalStudents} sv · {d.duration} · {d.startDate}</div>
                </div>
                <div className="text-center">
                  <div className="font-extrabold text-violet-600">{d.allocated}/{d.totalStudents}</div>
                  <div className="text-xs text-slate-400">phân bổ</div>
                </div>
                <Badge className={d.status === "in_progress" ? "bg-blue-100 text-blue-700 border-0 text-xs" : "bg-amber-100 text-amber-700 border-0 text-xs"}>
                  {d.status === "in_progress" ? "Đang thực hiện" : "Tìm DN"}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      );

      /* ═══════ TERMS ═══════ */
      case "terms": return (
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-extrabold text-slate-800">Kỳ thực tập</h2>
            <Button className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5" size="sm" onClick={() => setShowCreateTerm(true)}>
              <Plus className="w-4 h-4" />Thêm kỳ thực tập
            </Button>
          </div>
          {TERMS.map(t => (
            <div key={t.id} onClick={() => setActiveTerm(t.id)}
              className={`rounded-2xl border p-5 cursor-pointer transition-all hover:shadow-md ${activeTerm === t.id ? "border-violet-400 bg-violet-50 ring-2 ring-violet-200" : "border-slate-100 bg-white"}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-extrabold text-slate-800 text-lg">{t.name}</h3>
                    {t.status === "active" && <Badge className="bg-emerald-100 text-emerald-700 border-0">Đang hoạt động</Badge>}
                    {t.status === "completed" && <Badge className="bg-slate-100 text-slate-500 border-0">Hoàn thành</Badge>}
                  </div>
                  <div className="text-sm text-slate-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{t.startDate} → {t.endDate}</div>
                </div>
                {activeTerm === t.id && <CheckCircle className="w-5 h-5 text-violet-600 shrink-0" />}
              </div>
              <div className="grid grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-100">
                {[["Tổng SV",t.totalStudents],["Đã phân bổ",t.allocated],["Chờ phân bổ",t.pending],["Doanh nghiệp",t.companies],["Giảng viên HD",t.supervisors]].map(([l,v]) => (
                  <div key={l as string} className="text-center">
                    <div className="font-extrabold text-slate-800">{(v as number).toLocaleString("vi-VN")}</div>
                    <div className="text-xs text-slate-400">{l}</div>
                  </div>
                ))}
              </div>
              {t.totalStudents > 0 && (
                <div className="mt-3">
                  <div className="h-1.5 bg-slate-100 rounded-full">
                    <div className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full" style={{ width: `${(t.allocated/t.totalStudents)*100}%` }} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      );

      /* ═══════ FACULTIES ═══════ */
      case "faculties":
        if (selectedFaculty) {
          const majors = MAJORS[selectedFaculty.id] ?? [];
          if (selectedMajor) {
            const major = majors.find(m => m.id === selectedMajor)!;
            const classes = CLASSES[selectedMajor] ?? [];
            if (selectedClass) {
              const cls = classes.find(c => c.id === selectedClass)!;
              const students = STUDENTS_SAMPLE.filter(s => s.class === cls.code);
              return (
                <div>
                  {/* Breadcrumb */}
                  <div className="flex items-center gap-1.5 text-sm text-slate-500 mb-4 flex-wrap">
                    <button onClick={() => { setSelectedFaculty(null); setSelectedMajor(null); setSelectedClass(null); }} className="hover:text-violet-600">Khoa</button>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <button onClick={() => { setSelectedMajor(null); setSelectedClass(null); }} className="hover:text-violet-600">{selectedFaculty.name}</button>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <button onClick={() => setSelectedClass(null)} className="hover:text-violet-600">{major.name}</button>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span className="font-bold text-slate-800">{cls.code}</span>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-xl font-extrabold text-slate-800">{cls.name}</h2>
                        <p className="text-slate-500 text-sm mt-0.5">{major.name} · Ngành {selectedFaculty.name}</p>
                        <p className="text-slate-500 text-sm">GVHD: <span className="font-semibold text-slate-700">{cls.advisor}</span></p>
                      </div>
                      <div className="text-center bg-violet-50 rounded-xl p-3">
                        <div className="text-2xl font-extrabold text-violet-700">{cls.students}</div>
                        <div className="text-xs text-violet-500">sinh viên</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="font-bold text-slate-700">Sinh viên ({cls.students})</h3>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs"><Upload className="w-3.5 h-3.5" />Import</Button>
                        <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs"><Download className="w-3.5 h-3.5" />Xuất</Button>
                      </div>
                    </div>
                    <table className="w-full text-sm">
                      <thead><tr className="bg-slate-50/60 border-b border-slate-100 text-xs text-slate-500">
                        <th className="text-left px-5 py-3 font-medium">Sinh viên</th>
                        <th className="text-left px-4 py-3 font-medium">MSSV</th>
                        <th className="text-left px-4 py-3 font-medium">GPA</th>
                        <th className="text-left px-4 py-3 font-medium">Trạng thái TT</th>
                        <th className="text-left px-4 py-3 font-medium">Doanh nghiệp</th>
                        <th className="text-left px-4 py-3 font-medium">Kết quả</th>
                      </tr></thead>
                      <tbody className="divide-y divide-slate-50">
                        {(students.length ? students : Array.from({length:cls.students > 6 ? 3 : cls.students}).map((_,i) => ({
                          id:`x${i}`, code:`202300${i+10}`, name:`Sinh viên ${i+1}`, gpa:3.2+Math.random()*0.8, class:cls.code, status:"pending", company:null, score:null
                        }))).map((sv,i) => (
                          <tr key={sv.id} className="hover:bg-slate-50/50">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xs">{(sv.name)[0]}</div>
                                <span className="font-semibold text-slate-800">{sv.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-500">{sv.code}</td>
                            <td className="px-4 py-3 font-bold text-emerald-600">{(sv.gpa as number).toFixed(1)}</td>
                            <td className="px-4 py-3">
                              <Badge className={sv.status === "placed" ? "bg-blue-100 text-blue-700 border-0 text-xs" : sv.status === "completed" ? "bg-emerald-100 text-emerald-700 border-0 text-xs" : "bg-amber-100 text-amber-700 border-0 text-xs"}>
                                {sv.status === "placed" ? "Đang TT" : sv.status === "completed" ? "Hoàn thành" : "Chưa phân bổ"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-slate-600">{sv.company ?? <span className="text-slate-300">—</span>}</td>
                            <td className="px-4 py-3">
                              {sv.score ? <span className="flex items-center gap-1 font-bold text-emerald-600"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{sv.score}</span> : <span className="text-slate-300 text-xs">—</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {cls.students > 3 && <div className="px-5 py-3 text-xs text-slate-400 border-t border-slate-50">Hiển thị 3/{cls.students} sinh viên (dữ liệu mẫu)</div>}
                  </div>
                </div>
              );
            }

            /* Major → Classes */
            return (
              <div>
                <div className="flex items-center gap-1.5 text-sm text-slate-500 mb-4">
                  <button onClick={() => { setSelectedFaculty(null); setSelectedMajor(null); }} className="hover:text-violet-600">Khoa</button>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <button onClick={() => setSelectedMajor(null)} className="hover:text-violet-600">{selectedFaculty.name}</button>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="font-bold text-slate-800">{major.name}</span>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
                  <h2 className="text-xl font-extrabold text-slate-800 mb-0.5">{major.name}</h2>
                  <p className="text-slate-500 text-sm">Mã ngành: {major.code} · {selectedFaculty.name}</p>
                  <div className="flex gap-4 mt-3 text-sm">
                    <span className="text-slate-500">Lớp: <strong className="text-slate-800">{major.classes}</strong></span>
                    <span className="text-slate-500">Sinh viên: <strong className="text-slate-800">{major.students}</strong></span>
                  </div>
                </div>
                <div className="space-y-2">
                  {classes.map(cls => (
                    <button key={cls.id} onClick={() => setSelectedClass(cls.id)}
                      className="w-full bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hover:shadow-md hover:border-violet-200 transition-all flex items-center gap-4 text-left group">
                      <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-violet-700 font-extrabold text-sm shrink-0">{cls.code.slice(0,3)}</div>
                      <div className="flex-1">
                        <div className="font-extrabold text-slate-800 group-hover:text-violet-700">{cls.code}</div>
                        <div className="text-xs text-slate-400">GVHD: {cls.advisor}</div>
                      </div>
                      <div className="text-center">
                        <div className="font-extrabold text-slate-800">{cls.students}</div>
                        <div className="text-xs text-slate-400">sinh viên</div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-violet-400" />
                    </button>
                  ))}
                  {classes.length === 0 && (
                    <div className="bg-slate-50 rounded-2xl p-8 text-center text-slate-400">
                      <Layers className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">Chưa có lớp cho ngành này</p>
                    </div>
                  )}
                </div>
              </div>
            );
          }

          /* Faculty → Majors */
          return (
            <div>
              <div className="flex items-center gap-1.5 text-sm text-slate-500 mb-4">
                <button onClick={() => setSelectedFaculty(null)} className="hover:text-violet-600">Khoa</button>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="font-bold text-slate-800">{selectedFaculty.name}</span>
              </div>

              <div className={`${selectedFaculty.color} border rounded-2xl p-5 mb-5`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-3xl font-extrabold mb-0.5">{selectedFaculty.code}</div>
                    <div className="text-xl font-bold">{selectedFaculty.name}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    {[["Sinh viên", selectedFaculty.students.toLocaleString("vi-VN")],["Ngành",selectedFaculty.majors],["Lớp",selectedFaculty.classes]].map(([l,v]) => (
                      <div key={l as string}>
                        <div className="font-extrabold text-lg">{v}</div>
                        <div className="text-xs opacity-70">{l}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <h3 className="font-bold text-slate-700 mb-3">Ngành học ({majors.length})</h3>
              <div className="space-y-2">
                {majors.map(m => (
                  <button key={m.id} onClick={() => setSelectedMajor(m.id)}
                    className="w-full bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hover:shadow-md hover:border-violet-200 transition-all flex items-center gap-4 text-left group">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 font-extrabold text-xs shrink-0">{m.code}</div>
                    <div className="flex-1">
                      <div className="font-extrabold text-slate-800 group-hover:text-violet-700">{m.name}</div>
                      <div className="text-xs text-slate-400">{m.classes} lớp · {m.students} sinh viên</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-violet-400" />
                  </button>
                ))}
              </div>
            </div>
          );
        }

        /* All Faculties grid */
        return (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Khoa — {term.name}</h2>
              <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-3.5 h-3.5" />Thêm khoa</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FACULTIES.map(f => (
                <button key={f.id} onClick={() => setSelectedFaculty(f)}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md hover:border-violet-200 transition-all text-left group">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`${f.color} border rounded-xl px-3 py-1.5 text-sm font-extrabold`}>{f.code}</div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-violet-400" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-lg mb-1 group-hover:text-violet-700">{f.name}</h3>
                  <div className="grid grid-cols-4 gap-2 mt-3 text-center">
                    {[["Sinh viên",f.students.toLocaleString("vi-VN")],["Ngành",f.majors],["Lớp",f.classes],["Nhu cầu TT",f.demands]].map(([l,v]) => (
                      <div key={l as string} className="bg-slate-50 rounded-xl p-2">
                        <div className="font-extrabold text-slate-800">{v}</div>
                        <div className="text-xs text-slate-400">{l}</div>
                      </div>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      /* ═══════ CLASSES ═══════ */
      case "classes": return (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-slate-800">Lớp học — {term.name}</h2>
            <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-3.5 h-3.5" />Thêm lớp</Button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50/60 border-b border-slate-100 text-xs text-slate-500">
                <th className="text-left px-5 py-3 font-medium">Lớp</th>
                <th className="text-left px-4 py-3 font-medium">Ngành</th>
                <th className="text-left px-4 py-3 font-medium">Khoa</th>
                <th className="text-left px-4 py-3 font-medium">GVHD</th>
                <th className="text-left px-4 py-3 font-medium">SV</th>
                <th className="text-left px-4 py-3 font-medium">Phân bổ</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {Object.entries(CLASSES).flatMap(([majorId, cls]) =>
                  cls.map(c => {
                    const major = Object.values(MAJORS).flat().find(m => m.id === majorId);
                    const faculty = Object.entries(MAJORS).find(([fid, ms]) => ms.find(m => m.id === majorId));
                    const fac = faculty ? FACULTIES.find(f => f.id === faculty[0]) : null;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/50 cursor-pointer"
                        onClick={() => { setSelectedFaculty(fac ?? null); setSelectedMajor(majorId); setSelectedClass(c.id); setSection("faculties"); }}>
                        <td className="px-5 py-3 font-bold text-violet-700">{c.code}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{major?.name}</td>
                        <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full border ${fac?.color}`}>{fac?.code}</span></td>
                        <td className="px-4 py-3 text-xs text-slate-500">{c.advisor}</td>
                        <td className="px-4 py-3 font-bold text-slate-800">{c.students}</td>
                        <td className="px-4 py-3">
                          <div className="w-20 h-1.5 bg-slate-100 rounded-full"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.random()>0.4 ? 60+Math.random()*40 : 0}%` }} /></div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      );

      /* ═══════ STUDENTS ═══════ */
      case "students": return (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-slate-800">Sinh viên thực tập — {term.name}</h2>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Upload className="w-3.5 h-3.5" />Import Excel</Button>
              <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Download className="w-3.5 h-3.5" />Xuất</Button>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-4 flex gap-3">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><Input className="pl-9 h-9 rounded-xl" placeholder="Tìm sinh viên, MSSV..." value={search} onChange={e => setSearch(e.target.value)} /></div>
            <select className="border border-slate-200 rounded-xl px-3 text-sm bg-white"><option>Tất cả khoa</option>{FACULTIES.map(f=><option key={f.id}>{f.name}</option>)}</select>
            <select className="border border-slate-200 rounded-xl px-3 text-sm bg-white"><option>Tất cả trạng thái</option><option>Chưa phân bổ</option><option>Đang TT</option><option>Hoàn thành</option></select>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50/60 border-b border-slate-100 text-xs text-slate-500">
                <th className="text-left px-5 py-3 font-medium">Sinh viên</th>
                <th className="text-left px-4 py-3 font-medium">MSSV</th>
                <th className="text-left px-4 py-3 font-medium">Lớp</th>
                <th className="text-left px-4 py-3 font-medium">GPA</th>
                <th className="text-left px-4 py-3 font-medium">TT</th>
                <th className="text-left px-4 py-3 font-medium">Doanh nghiệp</th>
                <th className="text-left px-4 py-3 font-medium">Kết quả</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {STUDENTS_SAMPLE.filter(sv => !search || sv.name.toLowerCase().includes(search.toLowerCase()) || sv.code.includes(search)).map(sv => (
                  <tr key={sv.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3"><div className="flex items-center gap-2"><div className="w-7 h-7 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xs">{sv.name[0]}</div><span className="font-semibold text-slate-800">{sv.name}</span></div></td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{sv.code}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-violet-700">{sv.class}</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">{sv.gpa}</td>
                    <td className="px-4 py-3"><Badge className={sv.status==="placed"?"bg-blue-100 text-blue-700 border-0 text-xs":sv.status==="completed"?"bg-emerald-100 text-emerald-700 border-0 text-xs":"bg-amber-100 text-amber-700 border-0 text-xs"}>{sv.status==="placed"?"Đang TT":sv.status==="completed"?"Hoàn thành":"Chưa phân bổ"}</Badge></td>
                    <td className="px-4 py-3 text-xs text-slate-600">{sv.company ?? <span className="text-slate-300">—</span>}</td>
                    <td className="px-4 py-3">{sv.score?<span className="flex items-center gap-1 font-bold text-emerald-600"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400"/>{sv.score}</span>:<span className="text-slate-300 text-xs">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

      /* ═══════ DEMANDS ═══════ */
      case "demands": return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-800">Nhu cầu thực tập — {term.name}</h2>
            <Button className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5" size="sm" onClick={() => setShowCreateDemand(true)}>
              <Plus className="w-4 h-4" />Tạo nhu cầu mới
            </Button>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-sm text-blue-700">
              <strong>Quy trình:</strong> Trường tạo nhu cầu theo Khoa → Ngành → Lớp. CareerConnect sẽ điều phối và gửi tới các doanh nghiệp phù hợp.
            </div>
          </div>

          {DEMANDS.map(d => (
            <div key={d.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-xs font-extrabold px-2.5 py-1 rounded-xl border ${FACULTIES.find(f=>f.code===d.facultyCode)?.color}`}>{d.facultyCode}</span>
                    <Badge className={TYPE_BADGE[d.type] + " text-xs"}>{TYPE_LABEL[d.type]}</Badge>
                    <Badge className={d.status==="in_progress"?"bg-blue-100 text-blue-700 border-0 text-xs":"bg-amber-100 text-amber-700 border-0 text-xs"}>
                      {d.status==="in_progress"?"Đang thực hiện":"Đang tìm DN"}
                    </Badge>
                  </div>
                  <div className="font-extrabold text-slate-800 text-lg">{d.faculty} — {d.major}</div>
                  <div className="text-xs text-slate-400 mt-0.5">Lớp: {d.classes.join(", ")} · {d.duration} · {d.startDate} → {d.endDate}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-2xl font-extrabold text-violet-700">{d.allocated}<span className="text-slate-400 text-lg">/{d.totalStudents}</span></div>
                  <div className="text-xs text-slate-400">sv đã phân bổ</div>
                </div>
              </div>

              {/* Progress */}
              <div className="h-2 bg-slate-100 rounded-full mb-3">
                <div className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full" style={{ width: `${(d.allocated/d.totalStudents)*100}%` }} />
              </div>

              {/* Batches */}
              {d.batches.length > 0 ? (
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-2">Nhóm sinh viên:</div>
                  <div className="grid grid-cols-3 gap-2">
                    {d.batches.map((b,i) => (
                      <div key={i} className={`rounded-xl border p-3 text-center ${b.company ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
                        <div className="font-extrabold text-slate-800">{b.name}</div>
                        <div className="text-xs text-slate-500">{b.count} sv</div>
                        {b.company ? (
                          <div className="text-xs font-semibold text-emerald-700 mt-1 truncate">{b.company}</div>
                        ) : (
                          <div className="text-xs font-semibold text-amber-600 mt-1">Chờ phân bổ</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-3 text-slate-400 text-sm">Chưa có nhóm sinh viên</div>
              )}

              <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
                {d.status === "seeking" && (
                  <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"
                    onClick={() => setShowSendModal(d)}>
                    <Send className="w-3.5 h-3.5" />Gửi CareerConnect tìm DN
                  </Button>
                )}
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs"><Edit className="w-3.5 h-3.5" />Chỉnh sửa</Button>
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs ml-auto"><Users className="w-3.5 h-3.5" />Xem sinh viên ({d.totalStudents})</Button>
              </div>
            </div>
          ))}
        </div>
      );

      /* ═══════ MATCHING ═══════ */
      case "matching": return (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-slate-800">Ghép Doanh nghiệp — {term.name}</h2>
          <div className="bg-gradient-to-br from-violet-600 to-blue-700 rounded-2xl p-5 text-white">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="font-extrabold text-xl mb-1 flex items-center gap-2"><Zap className="w-5 h-5" />CareerConnect Matching Engine</div>
                <div className="text-violet-200 text-sm">Tự động ghép nhu cầu theo: Ngành · Địa điểm · Thời gian · Số lượng · Lịch sử hợp tác</div>
              </div>
              <Button className="bg-white/20 hover:bg-white/30 text-white border-0 rounded-xl"
                onClick={() => toast({ title: "⚡ Đang chạy Matching Engine...", description: "Tìm thấy 8 cặp phù hợp mới" })}>
                <Zap className="w-4 h-4 mr-1.5" />Chạy Matching
              </Button>
            </div>
          </div>

          {DEMANDS.map(d => (
            <div key={d.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100">
                <div className={`w-10 h-10 rounded-xl text-sm font-extrabold flex items-center justify-center border ${FACULTIES.find(f=>f.code===d.facultyCode)?.color}`}>{d.facultyCode}</div>
                <div className="flex-1">
                  <div className="font-extrabold text-slate-800">{d.faculty} — {d.major}</div>
                  <div className="text-xs text-slate-400">Cần {d.totalStudents} sv · {d.duration}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-2xl text-violet-700">{Math.round((d.allocated/d.totalStudents)*100)}%</div>
                  <div className="text-xs text-slate-400">đáp ứng</div>
                </div>
              </div>

              {d.batches.filter(b => b.company).map((b, i) => (
                <div key={i} className="flex items-center gap-4 bg-emerald-50 rounded-xl px-4 py-3 mb-2">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-sm text-slate-800">{b.company}</div>
                    <div className="text-xs text-slate-400">{b.name} · {b.count} sinh viên</div>
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-700 border-0 text-xs">Đã ghép</Badge>
                </div>
              ))}

              {d.batches.filter(b => !b.company).map((b, i) => (
                <div key={i} className="flex items-center gap-4 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-sm text-slate-800">{b.name} — {b.count} sinh viên</div>
                    <div className="text-xs text-amber-600">Chưa tìm được doanh nghiệp phù hợp</div>
                  </div>
                  <button onClick={() => toast({ title: "📨 Đang tìm DN phù hợp cho " + b.name })}
                    className="text-xs text-violet-600 border border-violet-200 px-3 py-1.5 rounded-xl hover:bg-violet-50 flex items-center gap-1">
                    <Send className="w-3 h-3" />Gửi tìm
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      );

      /* ═══════ PLACEMENT ═══════ */
      case "placement": return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-800">Phân bổ sinh viên — {term.name}</h2>
            <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Download className="w-3.5 h-3.5" />Xuất danh sách</Button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[["Tổng đã phân bổ","240 sv","text-violet-700 bg-violet-50"],["Doanh nghiệp","4 đơn vị","text-blue-700 bg-blue-50"],["Chưa phân bổ","43 sv","text-amber-700 bg-amber-50"]].map(([l,v,c]) => (
              <div key={l as string} className={`rounded-2xl border p-4 text-center ${c} border-current/20`}>
                <div className="text-2xl font-extrabold">{v}</div>
                <div className="text-sm mt-0.5">{l}</div>
              </div>
            ))}
          </div>

          {PLACEMENTS_SAMPLE.map((p, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-lg">{p.company}</h3>
                  <div className="text-xs text-slate-400 mt-0.5">GVHD: {p.supervisor}</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold text-blue-600">{p.count}</div>
                  <div className="text-xs text-slate-400">sinh viên</div>
                </div>
              </div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex-1 h-2 bg-slate-100 rounded-full">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${p.progress}%` }} />
                </div>
                <span className="text-xs font-bold text-slate-600">{p.progress}% hoàn thành</span>
              </div>
              <div className="flex gap-2">
                <button className="text-xs text-blue-600 border border-blue-200 px-3 py-1.5 rounded-xl hover:bg-blue-50 flex items-center gap-1">
                  <Eye className="w-3 h-3" />Xem {p.count} sinh viên
                </button>
                <button className="text-xs text-slate-500 border border-slate-200 px-3 py-1.5 rounded-xl hover:bg-slate-50 flex items-center gap-1">
                  <FileText className="w-3 h-3" />Nhật ký
                </button>
              </div>
            </div>
          ))}
        </div>
      );

      /* ═══════ SUPERVISORS ═══════ */
      case "supervisors": return (
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 mb-4">Giảng viên hướng dẫn — {term.name}</h2>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50/60 border-b border-slate-100 text-xs text-slate-500">
                <th className="text-left px-5 py-3 font-medium">Giảng viên</th>
                <th className="text-left px-4 py-3 font-medium">Doanh nghiệp</th>
                <th className="text-left px-4 py-3 font-medium">SV phụ trách</th>
                <th className="text-left px-4 py-3 font-medium">Khoa</th>
                <th className="text-left px-4 py-3 font-medium">TT nhật ký</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {PLACEMENTS_SAMPLE.map((p, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xs">{p.supervisor[4]}</div>
                        <span className="font-semibold text-slate-800">{p.supervisor}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.company}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{p.count}</td>
                    <td className="px-4 py-3 text-xs"><span className="bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded-full">CK</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${p.progress}%` }} /></div>
                        <span className="text-xs text-slate-500">{p.progress}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

      /* ═══════ LOGS ═══════ */
      case "logs": return (
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 mb-4">Nhật ký thực tập — {term.name}</h2>
          <div className="space-y-3">
            {LOGS_SAMPLE.map((log, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-sm shrink-0">{log.student[0]}</div>
                    <div>
                      <div className="font-bold text-slate-800">{log.student}</div>
                      <div className="text-xs text-slate-400">{log.company} · Tuần {log.week}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">{log.submittedAt}</span>
                    <Badge className={log.status==="approved"?"bg-emerald-100 text-emerald-700 border-0 text-xs":"bg-amber-100 text-amber-700 border-0 text-xs"}>
                      {log.status==="approved"?"Đã duyệt":"Chờ duyệt"}
                    </Badge>
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600 leading-relaxed">{log.content}</div>
                {log.status === "pending" && (
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 rounded-xl gap-1.5 text-xs"
                      onClick={() => toast({ title: "✅ Đã duyệt nhật ký" })}><Check className="w-3 h-3" />Duyệt</Button>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs border-red-200 text-red-600"><X className="w-3 h-3" />Yêu cầu bổ sung</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );

      /* ═══════ REPORTS ═══════ */
      case "reports": return (
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 mb-4">Báo cáo thực tập — {term.name}</h2>
          <div className="space-y-3">
            {STUDENTS_SAMPLE.filter(sv => sv.status !== "pending").map((sv, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold shrink-0">{sv.name[0]}</div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-800">{sv.name}</div>
                  <div className="text-xs text-slate-400">{sv.class} · {sv.company}</div>
                </div>
                {sv.status === "completed" ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <FileText className="w-3 h-3" />Báo cáo.pdf
                    </span>
                    <button className="text-xs text-blue-600 hover:underline flex items-center gap-1"><Eye className="w-3 h-3" />Xem</button>
                  </div>
                ) : (
                  <Badge className="bg-amber-100 text-amber-700 border-0 text-xs">Chờ nộp báo cáo</Badge>
                )}
              </div>
            ))}
          </div>
        </div>
      );

      /* ═══════ EVALUATIONS ═══════ */
      case "evaluations": return (
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 mb-4">Đánh giá thực tập — {term.name}</h2>
          <div className="grid grid-cols-3 gap-4 mb-5">
            {[["Điểm DN (50%)", "Kỷ luật, chuyên môn, tinh thần"],["Điểm GVHD (30%)", "Nhật ký, báo cáo, bảo vệ"],["Điểm tổng (100%)", "Kết quả chính thức"]].map(([l,d]) => (
              <div key={l as string} className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                <div className="font-bold text-slate-700 text-sm mb-1">{l}</div>
                <div className="text-xs text-slate-400">{d}</div>
              </div>
            ))}
          </div>
          {EVALS_SAMPLE.map((ev, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-3">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-400 to-purple-600 flex items-center justify-center text-white font-bold">{ev.student[0]}</div>
                <div className="flex-1">
                  <div className="font-bold text-slate-800">{ev.student}</div>
                  <div className="text-xs text-slate-400">{ev.company}</div>
                </div>
                {ev.finalScore && <div className="flex items-center gap-1.5"><Star className="w-4 h-4 text-amber-400 fill-amber-400" /><span className="text-xl font-extrabold text-emerald-600">{ev.finalScore}</span></div>}
                <Badge className={ev.status==="completed"?"bg-emerald-100 text-emerald-700 border-0":"bg-amber-100 text-amber-700 border-0"}>
                  {ev.status==="completed"?"Hoàn thành":"Chờ đánh giá"}
                </Badge>
              </div>
              {ev.companyScore ? (
                <div className="grid grid-cols-3 gap-3">
                  {[["Điểm DN", ev.companyScore],["Điểm GVHD", ev.supervisorScore],["Điểm tổng", ev.finalScore]].map(([l,v]) => (
                    <div key={l as string} className="text-center bg-slate-50 rounded-xl p-3">
                      <div className="text-xl font-extrabold text-slate-800">{v}</div>
                      <div className="text-xs text-slate-400">{l}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-3 text-slate-400 text-sm">Chưa có điểm đánh giá</div>
              )}
              {ev.recommend && <div className="mt-3 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">✅ Doanh nghiệp đề xuất tuyển dụng chính thức</div>}
            </div>
          ))}
        </div>
      );

      /* ═══════ ANALYTICS ═══════ */
      case "analytics": return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-violet-500" />Phân bổ theo Khoa</h3>
            {FACULTIES.map((f,i) => {
              const pct = [85,47,60,25][i];
              return (
                <div key={f.id} className="mb-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">{f.name}</span>
                    <span className="font-bold text-slate-800">{pct}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full">
                    <div className={`h-full rounded-full ${["bg-blue-500","bg-violet-500","bg-amber-500","bg-teal-500"][i]}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-700 mb-4">Top Doanh nghiệp tiếp nhận</h3>
            {PLACEMENTS_SAMPLE.map((p, i) => (
              <div key={i} className="flex items-center gap-3 mb-3 last:mb-0">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-600">{i+1}</div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-slate-700">{p.company}</div>
                  <div className="h-1 bg-slate-100 rounded-full mt-1"><div className="h-full bg-violet-500 rounded-full" style={{ width: `${p.count/50*100}%` }} /></div>
                </div>
                <span className="font-extrabold text-slate-800">{p.count} sv</span>
              </div>
            ))}
          </div>
          <div className="bg-gradient-to-br from-violet-600 to-purple-700 rounded-2xl p-5 text-white md:col-span-2">
            <h3 className="font-bold mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4" />Tổng kết — {term.name}</h3>
            <div className="grid grid-cols-5 gap-4 text-center">
              {[["Tổng SV",term.totalStudents],["Đã phân bổ",term.allocated],["Đang TT","187"],["Hoàn thành","43"],["Điểm TB","8.7"]].map(([l,v]) => (
                <div key={l as string} className="bg-white/10 rounded-xl p-3">
                  <div className="text-2xl font-extrabold">{v}</div>
                  <div className="text-violet-200 text-xs mt-0.5">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

      default: return null;
    }
  };

  return (
    <SchoolAdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* ── Page header ── */}
        <div className="flex items-start justify-between mb-5 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Quản lý Thực tập</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý theo cấu trúc học vụ: Kỳ → Khoa → Ngành → Lớp → Sinh viên → Doanh nghiệp</p>
          </div>
          {/* Term selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Kỳ:</span>
            <select
              value={activeTerm}
              onChange={e => setActiveTerm(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold bg-white text-slate-700 hover:border-violet-300 transition-colors">
              {TERMS.map(t => <option key={t.id} value={t.id}>{t.name} {t.status==="active"?"✦":""}</option>)}
            </select>
          </div>
        </div>

        {/* ── Main layout: left mini-nav + content ── */}
        <div className="flex gap-5">
          {/* Left nav */}
          <aside className="w-52 shrink-0">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-2 sticky top-4">
              {SECTION_NAV.map(nav => {
                const Icon = nav.icon;
                return (
                  <button key={nav.id} onClick={() => { setSection(nav.id); setSelectedFaculty(null); setSelectedMajor(null); setSelectedClass(null); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all mb-0.5 ${section === nav.id ? "bg-violet-600 text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-left leading-snug">{nav.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Content */}
          <main className="flex-1 min-w-0">
            {renderContent()}
          </main>
        </div>
      </div>

      {/* ── CREATE TERM MODAL ── */}
      {showCreateTerm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCreateTerm(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-extrabold text-slate-800">Thêm kỳ thực tập</h2>
              <button onClick={() => setShowCreateTerm(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="space-y-3">
              <div><label className="text-sm font-medium text-slate-700 block mb-1">Tên kỳ</label><Input placeholder="VD: HK2 2027-2028" className="rounded-xl" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Từ ngày</label><Input type="date" className="rounded-xl" /></div>
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Đến ngày</label><Input type="date" className="rounded-xl" /></div>
              </div>
              <div><label className="text-sm font-medium text-slate-700 block mb-1">Loại kỳ</label>
                <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm">
                  <option>Thực tập tốt nghiệp</option><option>Thực tập tuyển dụng</option><option>Cả hai</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowCreateTerm(false)}>Huỷ</Button>
              <Button className="flex-1 bg-violet-600 hover:bg-violet-500 rounded-xl"
                onClick={() => { setShowCreateTerm(false); toast({ title: "✅ Đã tạo kỳ thực tập mới" }); }}>Tạo kỳ</Button>
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE DEMAND MODAL ── */}
      {showCreateDemand && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCreateDemand(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-extrabold text-slate-800">Tạo nhu cầu thực tập</h2>
              <button onClick={() => setShowCreateDemand(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            {/* Breadcrumb selector */}
            <div className="bg-violet-50 border border-violet-100 rounded-xl p-4 mb-4">
              <div className="text-xs font-semibold text-violet-600 mb-2">Chọn phạm vi (Khoa → Ngành → Lớp)</div>
              <div className="flex items-center gap-2 flex-wrap text-sm">
                <select className="border border-violet-200 rounded-lg px-2 py-1 text-sm bg-white">
                  <option>Khoa Cơ khí</option><option>Khoa CNTT</option><option>Khoa Điện</option>
                </select>
                <ArrowRight className="w-3 h-3 text-violet-400" />
                <select className="border border-violet-200 rounded-lg px-2 py-1 text-sm bg-white">
                  <option>Kỹ thuật Cơ khí</option><option>Cơ điện tử</option>
                </select>
                <ArrowRight className="w-3 h-3 text-violet-400" />
                <select className="border border-violet-200 rounded-lg px-2 py-1 text-sm bg-white">
                  <option>CK20A (45 sv)</option><option>CK20B (50 sv)</option><option>CK20C (48 sv)</option>
                </select>
              </div>
              <div className="mt-2 text-xs text-violet-600 font-semibold">→ Tổng: ~143 sinh viên đủ điều kiện</div>
            </div>

            <div className="space-y-3">
              <div><label className="text-sm font-medium text-slate-700 block mb-1">Loại thực tập</label>
                <div className="grid grid-cols-2 gap-2">
                  {[["academic","🎓 Tốt nghiệp"],["recruitment","💼 Tuyển dụng"]].map(([v,l]) => (
                    <label key={v} className="flex items-center gap-2 border rounded-xl p-3 cursor-pointer hover:bg-violet-50">
                      <input type="radio" name="tt_type" value={v} className="w-4 h-4 accent-violet-600" defaultChecked={v==="academic"} />
                      <span className="text-sm font-medium">{l}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Bắt đầu</label><Input type="date" className="rounded-xl" /></div>
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Kết thúc</label><Input type="date" className="rounded-xl" /></div>
              </div>
              <div><label className="text-sm font-medium text-slate-700 block mb-1">Số nhóm chia</label>
                <div className="flex gap-2">
                  {[1,2,3,4].map(n => <button key={n} className="flex-1 py-2 border border-slate-200 rounded-xl text-sm hover:border-violet-400 hover:bg-violet-50 font-semibold transition-all">{n} nhóm</button>)}
                </div>
              </div>
              <div><label className="text-sm font-medium text-slate-700 block mb-1">Mục tiêu chương trình</label>
                <textarea className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" rows={3} placeholder="Thu thập số liệu thực tế&#10;Hoàn thiện đồ án tốt nghiệp&#10;..." />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowCreateDemand(false)}>Huỷ</Button>
              <Button className="flex-1 bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"
                onClick={() => { setShowCreateDemand(false); toast({ title: "✅ Đã tạo nhu cầu thực tập", description: "CareerConnect sẽ tìm doanh nghiệp phù hợp" }); }}>
                <Send className="w-4 h-4" />Tạo & Gửi CareerConnect
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── SEND TO EXCHANGE MODAL ── */}
      {showSendModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowSendModal(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Gửi tới CareerConnect Exchange</h2>
              <button onClick={() => setShowSendModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="bg-violet-50 border border-violet-100 rounded-xl p-4 mb-4">
              <div className="font-bold text-violet-800">{showSendModal.faculty} — {showSendModal.major}</div>
              <div className="text-xs text-violet-600 mt-0.5">{showSendModal.totalStudents} sinh viên · {showSendModal.duration} · {showSendModal.startDate}</div>
            </div>
            <p className="text-sm text-slate-600 mb-3">CareerConnect sẽ tự động gửi yêu cầu tới các doanh nghiệp phù hợp theo ngành và vị trí. Doanh nghiệp sẽ phản hồi trong vòng 48 giờ.</p>
            <div className="space-y-2 mb-4">
              {["Bosch Vietnam","THACO Industries","VinFast","Schaeffler Vietnam","Robert Bosch Engineering"].map((c, i) => (
                <label key={c} className="flex items-center gap-3 border border-slate-100 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-slate-50">
                  <input type="checkbox" defaultChecked className="w-4 h-4 accent-violet-600" />
                  <div className="flex-1 text-sm font-medium text-slate-700">{c}</div>
                  <span className="text-xs text-emerald-600 font-semibold">Match {97 - i*5}%</span>
                </label>
              ))}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowSendModal(null)}>Huỷ</Button>
              <Button className="flex-1 bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"
                onClick={() => { setShowSendModal(null); toast({ title: "📨 Đã gửi tới 5 doanh nghiệp", description: "Đang chờ phản hồi từ Internship Exchange" }); }}>
                <Send className="w-4 h-4" />Gửi yêu cầu
              </Button>
            </div>
          </div>
        </div>
      )}
    </SchoolAdminLayout>
  );
}
