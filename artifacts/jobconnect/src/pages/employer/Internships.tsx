import { useState } from "react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  GraduationCap, Search, Plus, Users, Calendar, Star, ChevronRight,
  Building2, Clock, Check, X, Edit, FileText, BarChart3, Send,
  BookOpen, Briefcase, CheckCircle, AlertCircle, MessageSquare, Award,
} from "lucide-react";

/* ── Mock data ── */
const SCHOOL_REQUESTS = [
  {
    id: "req-001",
    school: "ĐH Bách Khoa Hà Nội",
    schoolCode: "HUST",
    faculty: "Khoa Cơ khí",
    major: "Cơ khí & Chế tạo máy",
    type: "academic",
    quantity: 100,
    duration: "4 tháng",
    startDate: "01/03/2027",
    endDate: "30/06/2027",
    objectives: ["Thu thập số liệu thực tế", "Làm báo cáo tốt nghiệp", "Hoàn thiện đồ án"],
    status: "pending",
    receivedAt: "12/01/2027",
    matchScore: 94,
    acceptedQty: 0,
  },
  {
    id: "req-002",
    school: "ĐH Bách Khoa Hà Nội",
    schoolCode: "HUST",
    faculty: "Khoa CNTT",
    major: "Công nghệ thông tin",
    type: "recruitment",
    quantity: 200,
    duration: "3 tháng",
    startDate: "01/07/2026",
    endDate: "30/09/2026",
    objectives: ["Thực tập có kèm cặp mentor", "Cơ hội tuyển dụng sau TT"],
    status: "accepted",
    receivedAt: "22/04/2026",
    matchScore: 98,
    acceptedQty: 30,
  },
  {
    id: "req-003",
    school: "FPT University",
    schoolCode: "FU",
    faculty: "Khoa Kỹ thuật phần mềm",
    major: "Software Engineering",
    type: "recruitment",
    quantity: 300,
    duration: "3 tháng",
    startDate: "01/07/2027",
    endDate: "30/09/2027",
    objectives: ["Agile/Scrum thực chiến", "Tham gia sprint thực tế"],
    status: "pending",
    receivedAt: "15/02/2027",
    matchScore: 91,
    acceptedQty: 0,
  },
  {
    id: "req-004",
    school: "ĐH Kinh tế TP.HCM",
    schoolCode: "UEH",
    faculty: "Khoa Quản trị KD",
    major: "Quản trị Kinh doanh",
    type: "academic",
    quantity: 50,
    duration: "3 tháng",
    startDate: "01/03/2027",
    endDate: "31/05/2027",
    objectives: ["Nghiên cứu quy trình vận hành", "Báo cáo tốt nghiệp"],
    status: "declined",
    receivedAt: "10/01/2027",
    matchScore: 72,
    acceptedQty: 0,
  },
];

const MY_PROGRAMS = [
  { id:"p001", title:"Software Engineering Internship – HK2/2026", dept:"Engineering", duration:"3 tháng", slots:30, enrolled:28, startDate:"01/07/2026", endDate:"30/09/2026", status:"active", salary:"7–10 triệu/tháng", schools:["HUST","FPT University"], avgScore:null, reqId:"req-002" },
  { id:"p002", title:"AI/ML Research Internship – 2026", dept:"R&D", duration:"6 tháng", slots:10, enrolled:10, startDate:"01/07/2026", endDate:"31/12/2026", status:"full", salary:"10–15 triệu/tháng", schools:["HUST","VNU-HCM"], avgScore:null, reqId:null },
  { id:"p003", title:"Summer Internship 2025", dept:"Engineering", duration:"2 tháng", slots:20, enrolled:20, startDate:"01/06/2025", endDate:"31/07/2025", status:"completed", salary:"5–8 triệu/tháng", schools:["HUST","VNU-HCM","FPT University"], avgScore:8.6, reqId:null },
];

const INTERNS = [
  { id:"sv001", name:"Nguyễn Thành Long", school:"HUST", major:"Cơ khí", mentor:"Kỹ sư Minh", startDate:"01/07/2026", program:"SE Internship", status:"active", score:null, attendance:95 },
  { id:"sv002", name:"Trần Thị Lan Anh", school:"FPT University", major:"CNTT", mentor:"Kỹ sư Hùng", startDate:"01/07/2026", program:"SE Internship", status:"active", score:null, attendance:98 },
  { id:"sv003", name:"Lê Quang Huy", school:"HUST", major:"CNTT", mentor:"Kỹ sư Minh", startDate:"01/07/2025", program:"Summer 2025", status:"completed", score:8.7, attendance:100 },
  { id:"sv004", name:"Phạm Minh Khoa", school:"VNU-HCM", major:"CNTT", mentor:"Kỹ sư Hà", startDate:"01/07/2025", program:"Summer 2025", status:"completed", score:9.2, attendance:97 },
  { id:"sv005", name:"Vũ Thị Hoa", school:"FPT University", major:"SE", mentor:"Kỹ sư Hùng", startDate:"01/07/2025", program:"Summer 2025", status:"completed", score:8.4, attendance:93 },
];

const FORWARDED_STUDENTS = [
  { id:"fs-001", name:"Trần Thị Lan Anh",  school:"FPT University",   major:"Software Engineering",gpa:"3.6/4.0", skills:["Java","Spring","AWS"],       internType:"graduation", available:"01/07/2026", location:"Hà Nội",  matchScore:96, status:"pending",   forwardedAt:"12/06/2026", note:"Từng thực tập tại startup, thành thạo Agile" },
  { id:"fs-002", name:"Nguyễn Minh Tuấn",  school:"ĐH Bách Khoa HN",  major:"Kỹ thuật phần mềm", gpa:"3.4/4.0", skills:["React","Node.js","SQL"],       internType:"graduation", available:"01/07/2026", location:"Hà Nội",  matchScore:94, status:"interview", forwardedAt:"12/06/2026", note:"Có kinh nghiệm freelance, tự học tốt" },
  { id:"fs-003", name:"Đặng Trung Hiếu",   school:"ĐH Ngoại thương",  major:"Kinh doanh QT",     gpa:"3.5/4.0", skills:["English","Sales","CRM"],       internType:"recruitment",available:"01/08/2026", location:"TP.HCM",  matchScore:91, status:"accepted",  forwardedAt:"05/06/2026", note:"IELTS 7.5, có kinh nghiệm bán hàng B2B" },
  { id:"fs-004", name:"Lê Thị Kim Ngân",   school:"ĐH Kinh tế HCM",   major:"Tài chính - NH",    gpa:"3.3/4.0", skills:["Excel","Power BI","Finance"],  internType:"graduation", available:"01/07/2026", location:"TP.HCM",  matchScore:86, status:"pending",   forwardedAt:"14/06/2026", note:"Giải Ba Olympic Kinh tế toàn quốc 2025" },
  { id:"fs-005", name:"Phạm Quang Việt",   school:"ĐH Bách Khoa HCM", major:"Kỹ thuật điện tử",  gpa:"3.1/4.0", skills:["Embedded C","PCB Design","IoT"],internType:"graduation", available:"15/07/2026",location:"TP.HCM",  matchScore:83, status:"rejected",  forwardedAt:"08/06/2026", note:"Đã có đề tài IoT tại lab nhà trường" },
];
const FS_STATUS: Record<string,{label:string;color:string}> = {
  pending:   { label:"Chờ phản hồi",    color:"bg-amber-100 text-amber-700 border-amber-200" },
  interview: { label:"Đặt lịch PV",     color:"bg-blue-100 text-blue-700 border-blue-200" },
  accepted:  { label:"Đã nhận",         color:"bg-emerald-100 text-emerald-700 border-emerald-200" },
  rejected:  { label:"Đã từ chối",      color:"bg-red-100 text-red-700 border-red-200" },
};

const TYPE_CFG: Record<string,{label:string;color:string}> = {
  academic:    { label:"Thực tập tốt nghiệp", color:"bg-violet-100 text-violet-700 border-violet-200" },
  recruitment: { label:"Thực tập tuyển dụng", color:"bg-blue-100 text-blue-700 border-blue-200" },
};

const REQ_STATUS: Record<string,{label:string;color:string}> = {
  pending:  { label:"Chờ phản hồi", color:"bg-amber-100 text-amber-700 border-amber-200" },
  accepted: { label:"Đã chấp nhận", color:"bg-emerald-100 text-emerald-700 border-emerald-200" },
  declined: { label:"Đã từ chối",   color:"bg-red-100 text-red-700 border-red-200" },
};

const PROG_STATUS: Record<string,{label:string;color:string}> = {
  active:    { label:"Đang diễn ra", color:"bg-emerald-100 text-emerald-700 border-emerald-200" },
  full:      { label:"Đã đủ chỗ",   color:"bg-blue-100 text-blue-700 border-blue-200" },
  upcoming:  { label:"Sắp mở",      color:"bg-amber-100 text-amber-700 border-amber-200" },
  completed: { label:"Hoàn thành",  color:"bg-slate-100 text-slate-600 border-slate-200" },
};

export default function EmployerInternships() {
  const [tab, setTab] = useState<"requests"|"programs"|"interns"|"eval"|"student_from_jc">("requests");
  const [fsStudents, setFsStudents] = useState(FORWARDED_STUDENTS);
  const [showStudentDetail, setShowStudentDetail] = useState<typeof FORWARDED_STUDENTS[0] | null>(null);
  const [search, setSearch] = useState("");
  const [showAccept, setShowAccept] = useState<typeof SCHOOL_REQUESTS[0] | null>(null);
  const [acceptQty, setAcceptQty] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showEval, setShowEval] = useState<typeof INTERNS[0] | null>(null);
  const { toast } = useToast();

  const pendingCount = SCHOOL_REQUESTS.filter(r => r.status === "pending").length;
  const totalInterns = INTERNS.filter(i => i.status === "active").length;

  return (
    <EmployerAdminLayout>
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-5 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Chương trình Thực tập</h1>
            <p className="text-slate-500 text-sm mt-0.5">Tiếp nhận yêu cầu từ trường · Quản lý intern · Đánh giá kết quả</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-500 gap-1.5 rounded-xl" onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4" />Đăng chương trình mới
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {[
            ["Yêu cầu từ trường", SCHOOL_REQUESTS.length, pendingCount + " chờ phản hồi", "bg-amber-50 border-amber-100 text-amber-800"],
            ["Đang tiếp nhận",    totalInterns, "intern đang làm việc", "bg-blue-50 border-blue-100 text-blue-800"],
            ["Đã hoàn thành",     INTERNS.filter(i=>i.status==="completed").length, "intern kỳ trước", "bg-emerald-50 border-emerald-100 text-emerald-800"],
            ["Điểm TB",           "8.8", "điểm đánh giá intern", "bg-violet-50 border-violet-100 text-violet-800"],
          ].map(([l,v,sub,c]) => (
            <div key={l as string} className={`rounded-2xl border p-4 ${c}`}>
              <div className="text-2xl font-extrabold">{v}</div>
              <div className="text-sm font-medium">{l}</div>
              <div className="text-xs opacity-70 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-5 bg-white rounded-2xl border border-slate-100 shadow-sm p-1 w-fit">
          {[
            ["requests",  "Yêu cầu từ Trường", pendingCount > 0 ? String(pendingCount) : ""],
            ["programs",  "Chương trình của tôi", ""],
            ["interns",   "Intern hiện tại", String(totalInterns)],
            ["eval",      "Đánh giá",         ""],
            ["student_from_jc", "Đơn từ CareerConnect", String(fsStudents.filter(s=>s.status==="pending").length)],
          ].map(([id, label, badge]) => (
            <button key={id as string} onClick={() => setTab(id as any)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${tab === id ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}>
              {label}
              {badge && <span className={`text-xs px-1.5 py-0.5 rounded-full leading-none ${tab === id ? "bg-blue-400/50" : "bg-slate-200 text-slate-600"}`}>{badge}</span>}
            </button>
          ))}
        </div>

        {/* ── TAB: SCHOOL REQUESTS ── */}
        {tab === "requests" && (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-blue-800 text-sm">CareerConnect Internship Exchange</div>
                <div className="text-xs text-blue-700 mt-0.5">Các trường đại học gửi nhu cầu thực tập qua hệ thống. Bạn có thể chấp nhận một phần hoặc toàn bộ số lượng.</div>
              </div>
            </div>

            {SCHOOL_REQUESTS.map(req => (
              <div key={req.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-700 font-extrabold text-sm shrink-0">{req.schoolCode}</div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <h3 className="font-extrabold text-slate-800">{req.school}</h3>
                        <Badge className={TYPE_CFG[req.type].color + " text-xs"}>{TYPE_CFG[req.type].label}</Badge>
                        <Badge className={REQ_STATUS[req.status].color + " text-xs"}>{REQ_STATUS[req.status].label}</Badge>
                      </div>
                      <p className="text-sm text-slate-500">{req.faculty} · {req.major}</p>
                      <p className="text-xs text-slate-400 mt-0.5">Nhận: {req.receivedAt} · Match score: <span className="font-bold text-emerald-600">{req.matchScore}%</span></p>
                    </div>
                  </div>
                  {req.status === "pending" && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="rounded-xl gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
                        onClick={() => toast({ title: "Đã từ chối yêu cầu từ " + req.school })}>
                        <X className="w-3.5 h-3.5" />Từ chối
                      </Button>
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 rounded-xl gap-1.5"
                        onClick={() => { setShowAccept(req); setAcceptQty(""); }}>
                        <Check className="w-3.5 h-3.5" />Chấp nhận
                      </Button>
                    </div>
                  )}
                  {req.status === "accepted" && (
                    <div className="text-right">
                      <div className="text-sm font-bold text-emerald-600">✅ Đã nhận {req.acceptedQty} sinh viên</div>
                      <button className="text-xs text-slate-400 hover:text-slate-600 mt-0.5">Xem danh sách →</button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    ["Số lượng cần",  req.quantity + " sv"],
                    ["Thời gian",     req.duration],
                    ["Bắt đầu",      req.startDate],
                    ["Kết thúc",     req.endDate],
                  ].map(([l,v]) => (
                    <div key={l as string} className="bg-slate-50 rounded-xl p-3 text-center">
                      <div className="font-bold text-slate-800 text-sm">{v}</div>
                      <div className="text-xs text-slate-400">{l}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-400 mb-2 font-medium">Mục tiêu chương trình:</p>
                  <div className="flex flex-wrap gap-2">
                    {req.objectives.map((o, i) => (
                      <span key={i} className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <CheckCircle className="w-3 h-3 text-emerald-500" />{o}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── TAB: MY PROGRAMS ── */}
        {tab === "programs" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MY_PROGRAMS.map(p => (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-blue-600" />
                  </div>
                  <Badge className={PROG_STATUS[p.status].color + " text-xs"}>{PROG_STATUS[p.status].label}</Badge>
                </div>
                <h3 className="font-extrabold text-slate-800 mb-0.5">{p.title}</h3>
                <p className="text-sm text-slate-500 mb-3">{p.dept} · {p.duration} · {p.salary}</p>
                <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                  <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{p.enrolled}/{p.slots}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{p.startDate}</span>
                  {p.avgScore && <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{p.avgScore}</span>}
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full mb-3">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(100,(p.enrolled/p.slots)*100)}%` }} />
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {p.schools.map(s => <span key={s} className="text-xs bg-violet-50 border border-violet-100 text-violet-700 px-2 py-0.5 rounded-full">{s}</span>)}
                </div>
                {p.reqId && <div className="text-xs text-blue-600 flex items-center gap-1"><Send className="w-3 h-3" />Từ yêu cầu của trường</div>}
              </div>
            ))}
            <button onClick={() => setShowCreate(true)}
              className="border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/20 rounded-2xl p-5 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-blue-500 transition-all">
              <Plus className="w-8 h-8" />
              <span className="font-semibold text-sm">Tạo chương trình mới</span>
            </button>
          </div>
        )}

        {/* ── TAB: INTERNS ── */}
        {tab === "interns" && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-700">Danh sách Intern ({INTERNS.length})</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <Input className="pl-8 h-8 text-sm rounded-xl w-48" placeholder="Tìm intern..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50/60 border-b border-slate-100 text-xs text-slate-500">
                <th className="text-left px-5 py-3 font-medium">Intern</th>
                <th className="text-left px-4 py-3 font-medium">Trường</th>
                <th className="text-left px-4 py-3 font-medium">Mentor</th>
                <th className="text-left px-4 py-3 font-medium">Chương trình</th>
                <th className="text-left px-4 py-3 font-medium">Chuyên cần</th>
                <th className="text-left px-4 py-3 font-medium">Kết quả</th>
                <th className="text-left px-4 py-3 font-medium">TT</th>
                <th className="px-4 py-3" />
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {INTERNS.filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase())).map(sv => (
                  <tr key={sv.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">{sv.name[0]}</div>
                        <div>
                          <div className="font-semibold text-slate-800">{sv.name}</div>
                          <div className="text-xs text-slate-400">{sv.major}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-violet-700 bg-violet-50/30">{sv.school}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{sv.mentor}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-32 truncate">{sv.program}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${sv.attendance}%` }} />
                        </div>
                        <span className="text-xs text-slate-500">{sv.attendance}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {sv.score ? (
                        <span className="flex items-center gap-1 font-bold text-emerald-600">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{sv.score}
                        </span>
                      ) : <span className="text-xs text-slate-300">Chưa có</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={sv.status === "completed" ? "bg-emerald-100 text-emerald-700 border-0 text-xs" : "bg-blue-100 text-blue-700 border-0 text-xs"}>
                        {sv.status === "completed" ? "Hoàn thành" : "Đang TT"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {sv.status === "completed" && (
                        <button onClick={() => setShowEval(sv)}
                          className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                          <Star className="w-3 h-3" />Đánh giá
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB: EVALUATION ── */}
        {tab === "eval" && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 mb-2">
              {[
                ["Điểm trung bình", "8.8 / 10", "text-emerald-600"],
                ["Tỷ lệ hoàn thành", "100%",    "text-blue-600"],
                ["Được giữ lại",     "40%",      "text-violet-600"],
              ].map(([l,v,c]) => (
                <div key={l as string} className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm text-center">
                  <div className={`text-3xl font-extrabold ${c}`}>{v}</div>
                  <div className="text-sm text-slate-500 mt-1">{l}</div>
                </div>
              ))}
            </div>
            {INTERNS.filter(i => i.status === "completed").map(sv => (
              <div key={sv.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold">{sv.name[0]}</div>
                    <div>
                      <div className="font-bold text-slate-800">{sv.name}</div>
                      <div className="text-xs text-slate-400">{sv.school} · {sv.major} · {sv.program}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      {[1,2,3,4,5].map(i => (
                        <Star key={i} className={`w-4 h-4 ${i <= Math.round((sv.score ?? 0)/2) ? "text-amber-400 fill-amber-400" : "text-slate-200 fill-slate-200"}`} />
                      ))}
                    </div>
                    <span className="font-extrabold text-lg text-emerald-600">{sv.score}</span>
                    <button onClick={() => setShowEval(sv)}
                      className="text-xs text-blue-600 hover:text-blue-700 border border-blue-200 px-3 py-1.5 rounded-xl hover:bg-blue-50 transition-all">
                      Xem chi tiết
                    </button>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {[
                    ["Chuyên môn",    sv.score ?? 0],
                    ["Thái độ",       sv.score ? Math.min(10, sv.score + 0.3) : 0],
                    ["Đúng giờ",      sv.attendance / 10],
                  ].map(([l, v]) => (
                    <div key={l as string} className="text-center bg-slate-50 rounded-xl p-3">
                      <div className="text-sm font-bold text-slate-700">{(v as number).toFixed(1)}</div>
                      <div className="text-xs text-slate-400">{l}</div>
                      <div className="mt-1.5 h-1 bg-slate-200 rounded-full"><div className="h-full bg-blue-500 rounded-full" style={{ width: `${(v as number)*10}%` }} /></div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <span className={`text-xs px-3 py-1.5 rounded-xl font-semibold ${(sv.score ?? 0) >= 8.5 ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                    {(sv.score ?? 0) >= 8.5 ? "✅ Đề xuất tuyển dụng" : "Không đề xuất"}
                  </span>
                  <span className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-xl">Mentor: {sv.mentor}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── ACCEPT MODAL ── */}
      {showAccept && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAccept(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Chấp nhận yêu cầu thực tập</h2>
              <button onClick={() => setShowAccept(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="bg-violet-50 border border-violet-100 rounded-xl p-4 mb-4">
              <div className="font-bold text-violet-800">{showAccept.school}</div>
              <div className="text-sm text-violet-600">{showAccept.faculty} · {showAccept.major}</div>
              <div className="text-xs text-violet-500 mt-0.5">{showAccept.duration} · {showAccept.startDate} → {showAccept.endDate}</div>
            </div>
            <div className="mb-4">
              <label className="text-sm font-bold text-slate-700 block mb-2">
                Số lượng bạn có thể tiếp nhận (tối đa {showAccept.quantity} sv)
              </label>
              <div className="flex gap-2 mb-2">
                {[10, 20, 30, Math.floor(showAccept.quantity / 2), showAccept.quantity].map(n => (
                  <button key={n} onClick={() => setAcceptQty(String(n))}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${acceptQty === String(n) ? "bg-emerald-600 text-white border-emerald-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                    {n}
                  </button>
                ))}
              </div>
              <Input type="number" placeholder="Hoặc nhập số khác..." value={acceptQty} onChange={e => setAcceptQty(e.target.value)}
                min={1} max={showAccept.quantity} className="rounded-xl" />
            </div>
            <div className="mb-4">
              <label className="text-sm font-bold text-slate-700 block mb-1">Bộ phận tiếp nhận</label>
              <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm">
                {["Engineering","R&D","Product","Data","Design"].map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="mb-4">
              <label className="text-sm font-bold text-slate-700 block mb-1">Ghi chú cho trường</label>
              <textarea className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" rows={2} placeholder="VD: Ưu tiên sinh viên có GPA ≥ 3.2, biết tiếng Anh..." />
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowAccept(null)}>Huỷ</Button>
              <Button className="flex-1 bg-emerald-600 hover:bg-emerald-500 rounded-xl gap-1.5"
                onClick={() => {
                  setShowAccept(null);
                  toast({ title: `✅ Đã chấp nhận ${acceptQty || "?"} sinh viên từ ${showAccept?.school}`, description: "Trường sẽ được thông báo qua CareerConnect" });
                }}>
                <Check className="w-4 h-4" />Xác nhận nhận {acceptQty || "?"} sv
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── EVALUATION MODAL ── */}
      {/* ── TAB: FORWARDED STUDENTS FROM CAREERCONNECT ── */}
      {tab === "student_from_jc" && (
        <div className="space-y-4">
          {/* Info banner */}
          <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4 flex items-start gap-3">
            <Send className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-violet-800 text-sm">Sinh viên xin thực tập tốt nghiệp — Gợi ý từ CareerConnect</div>
              <div className="text-xs text-violet-700 mt-0.5">Đây là sinh viên cá nhân đã nộp đơn xin thực tập tốt nghiệp qua CareerConnect. AI đã phân tích và chọn lọc những hồ sơ phù hợp nhất với doanh nghiệp của bạn.</div>
            </div>
          </div>

          {/* Summary strip */}
          <div className="grid grid-cols-4 gap-3">
            {[
              ["Tổng đơn nhận", fsStudents.length, "bg-blue-50 border-blue-100 text-blue-800"],
              ["Chờ phản hồi", fsStudents.filter(s=>s.status==="pending").length, "bg-amber-50 border-amber-100 text-amber-800"],
              ["Đặt lịch PV", fsStudents.filter(s=>s.status==="interview").length, "bg-violet-50 border-violet-100 text-violet-800"],
              ["Đã nhận", fsStudents.filter(s=>s.status==="accepted").length, "bg-emerald-50 border-emerald-100 text-emerald-800"],
            ].map(([l,v,c]) => (
              <div key={l as string} className={`rounded-2xl border p-4 ${c}`}>
                <div className="text-2xl font-extrabold">{v}</div>
                <div className="text-sm font-medium">{l}</div>
              </div>
            ))}
          </div>

          {/* Student cards */}
          <div className="space-y-3">
            {fsStudents.map(fs => {
              const sc = FS_STATUS[fs.status];
              const typeColor = fs.internType === "graduation" ? "bg-violet-100 text-violet-700 border-violet-200" : fs.internType === "academic" ? "bg-blue-100 text-blue-700 border-blue-200" : "bg-teal-100 text-teal-700 border-teal-200";
              const typeLabel = fs.internType === "graduation" ? "Tốt nghiệp" : fs.internType === "academic" ? "Học phần" : "Tuyển dụng";
              return (
                <div key={fs.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-violet-600 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shrink-0">
                      {fs.name.split(" ").slice(-1)[0].slice(0,2).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-extrabold text-slate-800">{fs.name}</span>
                        <Badge className={`${typeColor} text-xs`}>{typeLabel}</Badge>
                        <Badge className={`${sc.color} text-xs`}>{sc.label}</Badge>
                        {fs.matchScore >= 90 && (
                          <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-200">⭐ Match {fs.matchScore}%</span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap mb-1.5">
                        <span>{fs.school} · {fs.major}</span>
                        <span>GPA: <strong className="text-slate-700">{fs.gpa}</strong></span>
                        <span>📍 {fs.location}</span>
                        <span>📅 Từ {fs.available}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {fs.skills.map(sk => (
                          <span key={sk} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{sk}</span>
                        ))}
                      </div>
                      {fs.note && (
                        <p className="text-xs text-slate-500 italic bg-slate-50 rounded-lg px-3 py-1.5">💬 "{fs.note}"</p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 items-end shrink-0">
                      <span className="text-xs text-slate-400">CareerConnect gửi: {fs.forwardedAt}</span>
                      {fs.status === "pending" && (
                        <div className="flex gap-2 mt-1">
                          <Button size="sm" variant="outline"
                            className="rounded-xl h-8 gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
                            onClick={() => {
                              setFsStudents(p => p.map(s => s.id === fs.id ? {...s, status:"rejected"} : s));
                              toast({ title: `Đã từ chối hồ sơ ${fs.name}` });
                            }}>
                            <X className="w-3.5 h-3.5" />Từ chối
                          </Button>
                          <Button size="sm" variant="outline"
                            className="rounded-xl h-8 gap-1.5 border-blue-200 text-blue-600 hover:bg-blue-50"
                            onClick={() => {
                              setFsStudents(p => p.map(s => s.id === fs.id ? {...s, status:"interview"} : s));
                              toast({ title: `📅 Đã đặt lịch phỏng vấn với ${fs.name}` });
                            }}>
                            <Calendar className="w-3.5 h-3.5" />Hẹn PV
                          </Button>
                          <Button size="sm"
                            className="bg-emerald-600 hover:bg-emerald-500 rounded-xl h-8 gap-1.5"
                            onClick={() => {
                              setFsStudents(p => p.map(s => s.id === fs.id ? {...s, status:"accepted"} : s));
                              toast({ title: `✅ Đã nhận hồ sơ ${fs.name}`, description: "Sinh viên và CareerConnect đã được thông báo." });
                            }}>
                            <Check className="w-3.5 h-3.5" />Nhận ngay
                          </Button>
                        </div>
                      )}
                      {fs.status === "interview" && (
                        <div className="flex gap-2 mt-1">
                          <Button size="sm" variant="outline"
                            className="rounded-xl h-8 gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
                            onClick={() => {
                              setFsStudents(p => p.map(s => s.id === fs.id ? {...s, status:"rejected"} : s));
                              toast({ title: `Đã từ chối sau phỏng vấn — ${fs.name}` });
                            }}>
                            <X className="w-3.5 h-3.5" />Từ chối
                          </Button>
                          <Button size="sm"
                            className="bg-emerald-600 hover:bg-emerald-500 rounded-xl h-8 gap-1.5"
                            onClick={() => {
                              setFsStudents(p => p.map(s => s.id === fs.id ? {...s, status:"accepted"} : s));
                              toast({ title: `✅ Đã nhận ${fs.name} sau phỏng vấn` });
                            }}>
                            <Check className="w-3.5 h-3.5" />Nhận sau PV
                          </Button>
                        </div>
                      )}
                      {(fs.status === "accepted" || fs.status === "rejected") && (
                        <span className={`text-xs font-bold px-3 py-1 rounded-full border mt-1 ${sc.color}`}>{sc.label}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── STUDENT DETAIL MODAL ── */}
      {showStudentDetail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowStudentDetail(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Hồ sơ sinh viên</h2>
              <button onClick={() => setShowStudentDetail(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-500">{showStudentDetail.name} · {showStudentDetail.school}</p>
          </div>
        </div>
      )}

      {showEval && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowEval(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Đánh giá Intern</h2>
              <button onClick={() => setShowEval(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold text-lg">{showEval.name[0]}</div>
              <div>
                <div className="font-bold text-slate-800">{showEval.name}</div>
                <div className="text-sm text-slate-500">{showEval.school} · {showEval.major}</div>
              </div>
            </div>
            <div className="space-y-4">
              {[["Chuyên môn & Kỹ thuật","Năng lực thực hiện công việc chuyên môn"],["Thái độ & Tinh thần","Chủ động, tích cực, hòa đồng"],["Giao tiếp","Kỹ năng trình bày và làm việc nhóm"],["Đúng giờ & Trách nhiệm","Chấp hành nội quy, hoàn thành đúng hạn"]].map(([name, desc]) => (
                <div key={name as string}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-semibold text-slate-700">{name}</span>
                    <span className="text-sm font-bold text-blue-600">{showEval.score?.toFixed(1) ?? "—"}</span>
                  </div>
                  <div className="text-xs text-slate-400 mb-1">{desc}</div>
                  <div className="flex gap-1">{[...Array(10)].map((_,i) => (
                    <button key={i} className={`flex-1 h-2 rounded-full transition-all ${i < Math.round(showEval.score ?? 0) ? "bg-blue-500" : "bg-slate-100"}`} />
                  ))}</div>
                </div>
              ))}
              <div>
                <label className="text-sm font-semibold text-slate-700 block mb-1">Nhận xét tổng quan</label>
                <textarea className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" rows={3} defaultValue={`${showEval.name} là intern xuất sắc, nắm bắt công việc nhanh, thái độ chuyên nghiệp.`} />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked={(showEval.score ?? 0) >= 8.5} className="w-4 h-4 accent-emerald-600" />
                <span className="text-sm font-semibold text-slate-700">Đề xuất tuyển dụng chính thức</span>
              </label>
            </div>
            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowEval(null)}>Huỷ</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5" onClick={() => { setShowEval(null); toast({ title: `✅ Đã gửi đánh giá cho ${showEval?.name}` }); }}>
                <Send className="w-4 h-4" />Gửi đánh giá
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE PROGRAM MODAL ── */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Đăng chương trình thực tập</h2>
              <button onClick={() => setShowCreate(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="space-y-3">
              <div><label className="text-sm font-medium text-slate-700 block mb-1">Tên chương trình</label><Input placeholder="Software Engineering Internship" className="rounded-xl" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Phòng ban</label><select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm">{["Engineering","R&D","Product","Design","Data"].map(d=><option key={d}>{d}</option>)}</select></div>
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Số lượng</label><Input type="number" placeholder="10" className="rounded-xl" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Bắt đầu</label><Input type="date" className="rounded-xl" /></div>
                <div><label className="text-sm font-medium text-slate-700 block mb-1">Kết thúc</label><Input type="date" className="rounded-xl" /></div>
              </div>
              <div><label className="text-sm font-medium text-slate-700 block mb-1">Mức hỗ trợ</label><Input placeholder="VD: 7–10 triệu/tháng" className="rounded-xl" /></div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 accent-blue-600" />
                <span className="text-sm text-slate-600">Đăng lên CareerConnect để trường có thể thấy</span>
              </label>
            </div>
            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowCreate(false)}>Huỷ</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-500 rounded-xl" onClick={() => { setShowCreate(false); toast({ title: "✅ Đã đăng chương trình thực tập" }); }}>Đăng chương trình</Button>
            </div>
          </div>
        </div>
      )}
    </EmployerAdminLayout>
  );
}
