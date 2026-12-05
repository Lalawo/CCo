import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  GraduationCap, Search, Users, Calendar, Building2, ChevronRight,
  Star, CheckCircle, BarChart3, ArrowRight, Send, RefreshCw,
  BookOpen, Briefcase, TrendingUp, Zap, Globe, Filter, AlertCircle,
  Check, X, Eye, Download, MapPin,
} from "lucide-react";

/* ── Mock data ── */
const DEMANDS = [
  { id:"d-001", school:"ĐH Bách Khoa Hà Nội", schoolShort:"HUST", faculty:"Cơ khí", major:"Cơ khí & Chế tạo máy", type:"academic",    qty:100, allocated:85, province:"Hà Nội",  startDate:"01/03/2027", endDate:"30/06/2027", status:"in_progress", offersCount:4, matchedCount:3 },
  { id:"d-002", school:"ĐH Bách Khoa Hà Nội", schoolShort:"HUST", faculty:"CNTT",   major:"Công nghệ thông tin",       type:"recruitment", qty:200, allocated:140,province:"Hà Nội",  startDate:"01/07/2026", endDate:"30/09/2026", status:"in_progress", offersCount:4, matchedCount:3 },
  { id:"d-003", school:"FPT University",        schoolShort:"FU",   faculty:"SE",     major:"Software Engineering",      type:"recruitment", qty:300, allocated:0,  province:"Hà Nội",  startDate:"01/07/2027", endDate:"30/09/2027", status:"seeking",     offersCount:0, matchedCount:0 },
  { id:"d-004", school:"ĐH Kinh tế TP.HCM",    schoolShort:"UEH",  faculty:"QT",     major:"Quản trị Kinh doanh",       type:"academic",    qty:150, allocated:150,province:"TP.HCM", startDate:"01/03/2026", endDate:"31/05/2026", status:"completed",   offersCount:3, matchedCount:3 },
  { id:"d-005", school:"ĐH Cần Thơ",           schoolShort:"CTU",  faculty:"NN",     major:"Nông nghiệp & Công nghệ thực phẩm", type:"academic", qty:80, allocated:20, province:"Cần Thơ", startDate:"01/06/2027", endDate:"31/08/2027", status:"seeking", offersCount:1, matchedCount:0 },
];

const OFFERS = [
  { id:"o-001", company:"Bosch Vietnam",      companyShort:"BSH", demandId:"d-001", school:"HUST", major:"Cơ khí", accepted:20, placed:18, province:"Hà Nội",  status:"active",    respondedAt:"15/01/2027" },
  { id:"o-002", company:"THACO Industries",   companyShort:"THC", demandId:"d-001", school:"HUST", major:"Cơ khí", accepted:30, placed:25, province:"Bình Định",status:"active",    respondedAt:"17/01/2027" },
  { id:"o-003", company:"VinFast",            companyShort:"VFT", demandId:"d-001", school:"HUST", major:"Cơ khí", accepted:25, placed:21, province:"Hải Phòng",status:"active",    respondedAt:"20/01/2027" },
  { id:"o-004", company:"Schaeffler Vietnam", companyShort:"SCH", demandId:"d-001", school:"HUST", major:"Cơ khí", accepted:15, placed:8,  province:"Hà Nội",  status:"partial",   respondedAt:"22/01/2027" },
  { id:"o-005", company:"FPT Software",       companyShort:"FPT", demandId:"d-002", school:"HUST", major:"CNTT",   accepted:50, placed:45, province:"Hà Nội",  status:"active",    respondedAt:"25/04/2026" },
  { id:"o-006", company:"TMA Solutions",      companyShort:"TMA", demandId:"d-002", school:"HUST", major:"CNTT",   accepted:30, placed:28, province:"TP.HCM",  status:"active",    respondedAt:"27/04/2026" },
  { id:"o-007", company:"KMS Technology",     companyShort:"KMS", demandId:"d-002", school:"CNTT", major:"CNTT",   accepted:40, placed:27, province:"TP.HCM",  status:"partial",   respondedAt:"28/04/2026" },
  { id:"o-008", company:"Vingroup",           companyShort:"VIC", demandId:"d-004", school:"UEH",  major:"QT",     accepted:60, placed:59, province:"Hà Nội",  status:"completed", respondedAt:"20/12/2025" },
];

const MATCH_PAIRS = [
  { demand:DEMANDS[0], offers:OFFERS.slice(0,4) },
  { demand:DEMANDS[1], offers:OFFERS.slice(4,7) },
];

const STUDENT_APPS = [
  { id:"sa-001", name:"Nguyễn Minh Tuấn",   school:"ĐH Bách Khoa HN",  major:"Kỹ thuật phần mềm", gpa:"3.4/4.0", skills:["React","Node.js","SQL"], internType:"graduation", location:"Hà Nội",  available:"01/07/2026", status:"new",        submittedAt:"10/06/2026", forwardedTo:0, matchScore:94 },
  { id:"sa-002", name:"Trần Thị Lan Anh",    school:"FPT University",   major:"Software Engineering",gpa:"3.6/4.0", skills:["Java","Spring","AWS"], internType:"graduation", location:"Hà Nội",  available:"01/07/2026", status:"forwarded",  submittedAt:"08/06/2026", forwardedTo:3, matchScore:96 },
  { id:"sa-003", name:"Lê Quang Huy",        school:"ĐH Bách Khoa HN",  major:"Cơ điện tử",        gpa:"3.2/4.0", skills:["AutoCAD","SolidWorks","PLC"],internType:"graduation",location:"Hà Nội", available:"01/03/2027", status:"new",       submittedAt:"12/06/2026", forwardedTo:0, matchScore:88 },
  { id:"sa-004", name:"Phạm Ngọc Linh",      school:"ĐH Kinh tế HCM",   major:"Quản trị KD",       gpa:"3.3/4.0", skills:["Excel","Power BI","Marketing"],internType:"academic",location:"TP.HCM",available:"15/07/2026",status:"reviewing", submittedAt:"05/06/2026", forwardedTo:0, matchScore:82 },
  { id:"sa-005", name:"Đặng Trung Hiếu",     school:"ĐH Ngoại thương",  major:"Kinh doanh QT",     gpa:"3.5/4.0", skills:["English","Sales","Negotiation"],internType:"recruitment",location:"TP.HCM",available:"01/08/2026",status:"forwarded",submittedAt:"01/06/2026", forwardedTo:2, matchScore:91 },
  { id:"sa-006", name:"Vũ Thị Hoa",          school:"ĐH Cần Thơ",       major:"Nông nghiệp CN TP",  gpa:"3.1/4.0", skills:["Lab Testing","Chemistry","Excel"],internType:"graduation",location:"Cần Thơ",available:"01/06/2027",status:"new",    submittedAt:"14/06/2026", forwardedTo:0, matchScore:76 },
  { id:"sa-007", name:"Hoàng Minh Quân",     school:"ĐH Bách Khoa HCM", major:"Kỹ thuật Điện",     gpa:"3.0/4.0", skills:["PLC","AutoCAD","Electrical"],internType:"graduation", location:"TP.HCM",available:"01/07/2026", status:"accepted",   submittedAt:"25/05/2026", forwardedTo:4, matchScore:89 },
];
const SA_STATUS: Record<string,{label:string;color:string}> = {
  new:       { label:"Mới nộp",      color:"bg-blue-100 text-blue-700 border-blue-200" },
  reviewing: { label:"Đang xét",     color:"bg-amber-100 text-amber-700 border-amber-200" },
  forwarded: { label:"Đã gửi DN",    color:"bg-violet-100 text-violet-700 border-violet-200" },
  accepted:  { label:"Đã được nhận", color:"bg-emerald-100 text-emerald-700 border-emerald-200" },
};

const PLACEMENTS = [
  { id:"pl-001", student:"Nguyễn Thành Long", school:"HUST",  company:"Bosch Vietnam",    major:"Cơ khí", startDate:"01/03/2027", status:"active",    score:null },
  { id:"pl-002", student:"Trần Thị Lan Anh",  school:"HUST",  company:"THACO Industries", major:"Cơ khí", startDate:"01/03/2027", status:"active",    score:null },
  { id:"pl-003", student:"Lê Quang Huy",      school:"HUST",  company:"FPT Software",     major:"CNTT",   startDate:"01/07/2026", status:"completed", score:8.7 },
  { id:"pl-004", student:"Phạm Minh Khoa",    school:"HUST",  company:"TMA Solutions",    major:"CNTT",   startDate:"01/07/2026", status:"completed", score:9.2 },
  { id:"pl-005", student:"Vũ Thị Hoa",        school:"FU",    company:"KMS Technology",   major:"SE",     startDate:"01/07/2026", status:"active",    score:null },
  { id:"pl-006", student:"Đặng Trung Hiếu",   school:"UEH",   company:"Vingroup",         major:"QT",     startDate:"01/03/2026", status:"completed", score:8.9 },
];

const TYPE_BADGE: Record<string,string> = {
  academic:    "bg-violet-100 text-violet-700 border-violet-200",
  recruitment: "bg-blue-100 text-blue-700 border-blue-200",
};
const STATUS_CFG: Record<string,{label:string;color:string}> = {
  seeking:     { label:"Đang tìm DN",    color:"bg-amber-100 text-amber-700 border-amber-200" },
  in_progress: { label:"Đang thực hiện", color:"bg-blue-100 text-blue-700 border-blue-200" },
  completed:   { label:"Hoàn thành",     color:"bg-emerald-100 text-emerald-700 border-emerald-200" },
};

export default function SuperAdminInternshipExchange() {
  const linkedProvince = new URLSearchParams(window.location.search).get("province") || "";
  const [tab, setTab] = useState<"overview"|"demands"|"offers"|"matching"|"placements"|"analytics"|"students">(linkedProvince ? "demands" : "overview");
  const [forwardModal, setForwardModal] = useState<typeof STUDENT_APPS[0] | null>(null);
  const [forwardSelected, setForwardSelected] = useState<string[]>([]);
  const [search, setSearch] = useState(linkedProvince);
  const { toast } = useToast();

  const totalDemand  = DEMANDS.reduce((a,d) => a + d.qty, 0);
  const totalAlloc   = DEMANDS.reduce((a,d) => a + d.allocated, 0);
  const totalPlaced  = PLACEMENTS.length;
  const totalOffers  = OFFERS.reduce((a,o) => a + o.accepted, 0);

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-5 gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-blue-600 rounded-xl flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-2xl font-extrabold text-slate-800">Internship Exchange</h1>
            </div>
            <p className="text-slate-500 text-sm">CareerConnect đóng vai trò <strong>sàn giao dịch</strong> — kết nối nhu cầu thực tập của trường với năng lực tiếp nhận của doanh nghiệp</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5">
              <RefreshCw className="w-4 h-4" />Chạy Matching Engine
            </Button>
            <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5">
              <Download className="w-4 h-4" />Xuất báo cáo
            </Button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
          {[
            ["Trường đăng ký",  DEMANDS.length + " trường",        "from-violet-500 to-purple-600"],
            ["Tổng nhu cầu",    totalDemand.toLocaleString("vi-VN") + " sv", "from-blue-500 to-blue-700"],
            ["Đã phân bổ",      totalAlloc.toLocaleString("vi-VN") + " sv",  "from-teal-500 to-emerald-600"],
            ["Doanh nghiệp",    OFFERS.length + " đơn vị",         "from-amber-500 to-orange-500"],
            ["Tỷ lệ đáp ứng",   Math.round((totalAlloc/totalDemand)*100)+"%","from-rose-500 to-red-600"],
          ].map(([l,v,g]) => (
            <div key={l as string} className={`bg-gradient-to-br ${g} rounded-2xl p-4 text-white`}>
              <div className="text-2xl font-extrabold">{v}</div>
              <div className="text-xs opacity-80 mt-0.5">{l}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-5 bg-white rounded-2xl border border-slate-100 shadow-sm p-1 overflow-x-auto">
          {[
            ["overview",    "Tổng quan"],
            ["demands",     "Nhu cầu Trường (" + DEMANDS.length + ")"],
            ["offers",      "Đề xuất DN (" + OFFERS.length + ")"],
            ["matching",    "Matching"],
            ["placements",  "Kết quả (" + PLACEMENTS.length + ")"],
            ["analytics",   "Phân tích"],
            ["students",    "Đơn sinh viên (" + STUDENT_APPS.length + ")"],
          ].map(([id, label]) => (
            <button key={id as string} onClick={() => setTab(id as any)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${tab === id ? "bg-violet-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}>
              {label}
            </button>
          ))}
        </div>

        {/* ── TAB: OVERVIEW ── */}
        {tab === "overview" && (
          <div className="space-y-5">
            {/* Flow diagram */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-extrabold text-slate-800 mb-5 flex items-center gap-2"><Zap className="w-4 h-4 text-violet-600" />Luồng hoạt động Internship Exchange</h3>
              <div className="flex items-stretch gap-4 overflow-x-auto pb-2">
                {[
                  { icon:"🎓", title:"Trường tạo\nnhu cầu", desc:"Career Center khai báo: ngành, số lượng, thời gian, mục tiêu", color:"bg-violet-50 border-violet-200", count: DEMANDS.length + " chương trình" },
                  { icon:"⚡", title:"CareerConnect\nMatching Engine", desc:"Tự động khớp theo ngành, tỉnh, thời gian, số lượng, lịch sử hợp tác", color:"bg-blue-50 border-blue-200", count: "AI-powered" },
                  { icon:"🏭", title:"DN nhận &\nphản hồi", desc:"Doanh nghiệp xem yêu cầu và xác nhận số lượng có thể tiếp nhận", color:"bg-teal-50 border-teal-200", count: OFFERS.length + " đề xuất" },
                  { icon:"📊", title:"Phân bổ\nslot tự động", desc:"CareerConnect phân bổ sinh viên vào từng doanh nghiệp theo slot đã nhận", color:"bg-amber-50 border-amber-200", count: totalAlloc + " sv" },
                  { icon:"✅", title:"Thực tập &\nĐánh giá", desc:"Sinh viên thực tập, doanh nghiệp đánh giá, trường nhận báo cáo", color:"bg-emerald-50 border-emerald-200", count: PLACEMENTS.filter(p=>p.status==="completed").length + " hoàn thành" },
                ].map((step, i) => (
                  <div key={i} className="flex items-center gap-3 shrink-0">
                    <div className={`border rounded-2xl p-4 w-44 ${step.color}`}>
                      <div className="text-2xl mb-2">{step.icon}</div>
                      <div className="font-bold text-sm text-slate-800 whitespace-pre-line leading-snug mb-1">{step.title}</div>
                      <div className="text-xs text-slate-500 leading-relaxed mb-2">{step.desc}</div>
                      <div className="text-xs font-bold text-slate-700">{step.count}</div>
                    </div>
                    {i < 4 && <ArrowRight className="w-5 h-5 text-slate-300 shrink-0" />}
                  </div>
                ))}
              </div>
            </div>

            {/* Seeking attention */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-amber-800 flex items-center gap-2"><AlertCircle className="w-4 h-4" />Cần xử lý ngay ({DEMANDS.filter(d=>d.status==="seeking").length} chương trình chưa tìm được DN)</h3>
                <Button size="sm" className="bg-amber-600 hover:bg-amber-500 rounded-xl gap-1.5">
                  <Zap className="w-3.5 h-3.5" />Chạy Matching tự động
                </Button>
              </div>
              <div className="space-y-2">
                {DEMANDS.filter(d => d.status === "seeking").map(d => (
                  <div key={d.id} className="flex items-center gap-3 bg-white border border-amber-100 rounded-xl px-4 py-3">
                    <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 font-bold text-xs">{d.schoolShort}</div>
                    <div className="flex-1">
                      <div className="font-semibold text-sm text-slate-800">{d.school} · {d.faculty}</div>
                      <div className="text-xs text-slate-500">Cần {d.qty} sv · {d.major} · {d.startDate}</div>
                    </div>
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">Chưa có DN</Badge>
                    <button onClick={() => toast({ title: `📨 Đã gửi matching cho ${d.school}` })}
                      className="text-xs text-violet-600 hover:underline flex items-center gap-1">
                      <Send className="w-3 h-3" />Gửi ngay
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: DEMANDS ── */}
        {tab === "demands" && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex gap-3">
              <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><Input className="pl-9 h-9 rounded-xl" placeholder="Tìm trường, ngành..." value={search} onChange={e => setSearch(e.target.value)} /></div>
            </div>
            {DEMANDS.filter(d => !search || d.school.toLowerCase().includes(search.toLowerCase()) ||
              d.major.toLowerCase().includes(search.toLowerCase()) || d.province.toLowerCase().includes(search.toLowerCase())).map(d => {
              const scfg = STATUS_CFG[d.status];
              const pct = Math.round((d.allocated / d.qty) * 100);
              return (
                <div key={d.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all">
                  <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-violet-700 font-extrabold text-xs shrink-0">{d.schoolShort}</div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <span className="font-extrabold text-slate-800">{d.school}</span>
                          <Badge className={TYPE_BADGE[d.type] + " text-xs"}>{d.type === "academic" ? "Tốt nghiệp" : "Tuyển dụng"}</Badge>
                          <Badge className={scfg.color + " text-xs"}>{scfg.label}</Badge>
                        </div>
                        <p className="text-sm text-slate-500">{d.faculty} · {d.major}</p>
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3" />{d.province} · {d.startDate} → {d.endDate}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-sm shrink-0">
                      <div className="text-center">
                        <div className="font-extrabold text-slate-800 text-lg">{d.qty}</div>
                        <div className="text-xs text-slate-400">sv cần</div>
                      </div>
                      <ArrowRight className="text-slate-300" />
                      <div className="text-center">
                        <div className="font-extrabold text-blue-600 text-lg">{d.allocated}</div>
                        <div className="text-xs text-slate-400">đã phân bổ</div>
                      </div>
                      <div className="text-center">
                        <div className="font-extrabold text-violet-600 text-lg">{d.offersCount}</div>
                        <div className="text-xs text-slate-400">DN đề xuất</div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full">
                      <div className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs font-bold text-slate-600">{pct}%</span>
                    {d.status === "seeking" && (
                      <button onClick={() => toast({ title: "📨 Matching Engine đang tìm DN phù hợp..." })}
                        className="flex items-center gap-1.5 text-xs bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-xl font-semibold">
                        <Zap className="w-3 h-3" />Auto Match
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── TAB: OFFERS ── */}
        {tab === "offers" && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-700">Tất cả đề xuất từ Doanh nghiệp ({OFFERS.length})</h3>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50/60 border-b border-slate-100 text-xs text-slate-500">
                <th className="text-left px-5 py-3 font-medium">Doanh nghiệp</th>
                <th className="text-left px-4 py-3 font-medium">Trường / Ngành</th>
                <th className="text-left px-4 py-3 font-medium">Nhận</th>
                <th className="text-left px-4 py-3 font-medium">Đặt chỗ</th>
                <th className="text-left px-4 py-3 font-medium">Tiến độ</th>
                <th className="text-left px-4 py-3 font-medium">Phản hồi</th>
                <th className="text-left px-4 py-3 font-medium">Trạng thái</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {OFFERS.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">{o.companyShort}</div>
                        <div>
                          <div className="font-semibold text-slate-800 text-xs">{o.company}</div>
                          <div className="text-xs text-slate-400">{o.province}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{o.school} · {o.major}</td>
                    <td className="px-4 py-3 font-bold text-blue-600">{o.accepted} sv</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">{o.placed} sv</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-slate-100 rounded-full">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.round((o.placed/o.accepted)*100)}%` }} />
                        </div>
                        <span className="text-xs text-slate-500">{Math.round((o.placed/o.accepted)*100)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">{o.respondedAt}</td>
                    <td className="px-4 py-3">
                      <Badge className={
                        o.status === "completed" ? "bg-emerald-100 text-emerald-700 border-0 text-xs" :
                        o.status === "partial"   ? "bg-orange-100 text-orange-700 border-0 text-xs" :
                        "bg-blue-100 text-blue-700 border-0 text-xs"
                      }>
                        {o.status === "completed" ? "Hoàn thành" : o.status === "partial" ? "Một phần" : "Đang TT"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB: MATCHING ── */}
        {tab === "matching" && (
          <div className="space-y-5">
            <div className="bg-gradient-to-br from-violet-600 to-blue-700 rounded-2xl p-5 text-white">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <div className="font-extrabold text-xl mb-1">Internship Matching Engine</div>
                  <div className="text-violet-200 text-sm">Thuật toán khớp nhu cầu trường ↔ năng lực doanh nghiệp theo: Ngành · Địa điểm · Thời gian · Số lượng · Lịch sử hợp tác</div>
                </div>
                <Button className="bg-white/20 hover:bg-white/30 text-white border-0 rounded-xl gap-1.5" onClick={() => toast({ title: "⚡ Matching Engine đang chạy...", description: "Tìm thấy 12 cặp phù hợp mới" })}>
                  <Zap className="w-4 h-4" />Chạy lại Matching
                </Button>
              </div>
            </div>

            {MATCH_PAIRS.map(({ demand, offers }) => (
              <div key={demand.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xs">{demand.schoolShort}</div>
                  <div className="flex-1">
                    <div className="font-extrabold text-slate-800">{demand.school} — {demand.faculty}</div>
                    <div className="text-xs text-slate-500">Cần {demand.qty} sv · {demand.major} · {demand.startDate} → {demand.endDate}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-violet-600">{demand.allocated}/{demand.qty}</div>
                    <div className="text-xs text-slate-400">sv đã phân bổ</div>
                  </div>
                </div>

                <div className="space-y-2">
                  {offers.map((o, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-emerald-100 border border-emerald-200 rounded flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                      </div>
                      <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">{o.companyShort}</div>
                      <div className="flex-1">
                        <div className="font-semibold text-sm text-slate-800">{o.company}</div>
                        <div className="text-xs text-slate-400">{o.province} · Nhận {o.accepted} sv</div>
                      </div>
                      <div className="w-32">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-400">Đặt chỗ</span>
                          <span className="font-bold text-emerald-600">{o.placed}/{o.accepted}</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(o.placed/o.accepted)*100}%` }} />
                        </div>
                      </div>
                      <div className="text-xs font-bold text-emerald-600 w-12 text-right">{Math.round((o.placed/o.accepted)*100)}%</div>
                    </div>
                  ))}
                </div>

                {demand.allocated < demand.qty && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-sm text-amber-600 font-semibold">⚠️ Còn thiếu {demand.qty - demand.allocated} chỗ</span>
                    <button onClick={() => toast({ title: "📨 Đang tìm thêm doanh nghiệp phù hợp..." })}
                      className="text-xs text-violet-600 hover:text-violet-700 font-semibold flex items-center gap-1 border border-violet-200 px-3 py-1.5 rounded-xl hover:bg-violet-50 transition-all">
                      <Send className="w-3 h-3" />Mở rộng tìm kiếm
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── TAB: PLACEMENTS ── */}
        {tab === "placements" && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-700">Kết quả đặt chỗ sinh viên ({PLACEMENTS.length})</h3>
              <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs">
                <Download className="w-3.5 h-3.5" />Xuất Excel
              </Button>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50/60 border-b border-slate-100 text-xs text-slate-500">
                <th className="text-left px-5 py-3 font-medium">Sinh viên</th>
                <th className="text-left px-4 py-3 font-medium">Trường</th>
                <th className="text-left px-4 py-3 font-medium">Ngành</th>
                <th className="text-left px-4 py-3 font-medium">Doanh nghiệp</th>
                <th className="text-left px-4 py-3 font-medium">Bắt đầu</th>
                <th className="text-left px-4 py-3 font-medium">Kết quả</th>
                <th className="text-left px-4 py-3 font-medium">Trạng thái</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-50">
                {PLACEMENTS.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xs">{p.student[0]}</div>
                        <span className="font-semibold text-slate-800">{p.student}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-violet-700">{p.school}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{p.major}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{p.company}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{p.startDate}</td>
                    <td className="px-4 py-3">
                      {p.score ? <span className="flex items-center gap-1 font-bold text-emerald-600"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{p.score}</span>
                        : <span className="text-xs text-slate-300">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={p.status === "completed" ? "bg-emerald-100 text-emerald-700 border-0 text-xs" : "bg-blue-100 text-blue-700 border-0 text-xs"}>
                        {p.status === "completed" ? "Hoàn thành" : "Đang TT"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── TAB: ANALYTICS ── */}
        {tab === "analytics" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-violet-500" />Nhu cầu theo Ngành</h3>
              {[
                ["Công nghệ thông tin", 500, "bg-blue-500"],
                ["Cơ khí",             180, "bg-violet-500"],
                ["Quản trị KD",        150, "bg-emerald-500"],
                ["Điện-Điện tử",        80, "bg-amber-500"],
                ["Nông nghiệp",         80, "bg-teal-500"],
              ].map(([name, n, color]) => (
                <div key={name as string} className="mb-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">{name}</span>
                    <span className="font-bold text-slate-800">{n} sv</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full">
                    <div className={`h-full ${color} rounded-full`} style={{ width: `${(n as number) / 5}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-700 mb-4">Top Doanh nghiệp tiếp nhận</h3>
              {[
                ["FPT Software",       50, "FPT", "bg-blue-100 text-blue-700"],
                ["Vingroup",           60, "VIC", "bg-violet-100 text-violet-700"],
                ["THACO Industries",   30, "THC", "bg-emerald-100 text-emerald-700"],
                ["Bosch Vietnam",      20, "BSH", "bg-red-100 text-red-700"],
                ["KMS Technology",     40, "KMS", "bg-amber-100 text-amber-700"],
              ].map(([name, n, logo, c]) => (
                <div key={name as string} className="flex items-center gap-3 mb-3 last:mb-0">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${c}`}>{logo}</div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-slate-700">{name}</div>
                    <div className="h-1 bg-slate-100 rounded-full mt-1"><div className="h-full bg-blue-400 rounded-full" style={{ width: `${(n as number)/60*100}%` }} /></div>
                  </div>
                  <span className="font-extrabold text-slate-800 text-sm">{n} sv</span>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-700 mb-4">Phân bổ theo Tỉnh/Thành</h3>
              {[
                ["Hà Nội",     "375", 75, "bg-blue-500"],
                ["TP.HCM",    "150", 30, "bg-violet-500"],
                ["Bình Dương", "80",  16, "bg-emerald-500"],
                ["Đà Nẵng",   "45",  9,  "bg-amber-500"],
                ["Cần Thơ",   "20",  4,  "bg-teal-500"],
              ].map(([name, n, pct, color]) => (
                <div key={name as string} className="flex items-center gap-3 mb-3 last:mb-0">
                  <span className="text-sm text-slate-600 w-24 shrink-0">{name}</span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full">
                    <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-bold text-slate-800 text-sm w-10 text-right">{n}</span>
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-br from-violet-600 to-blue-700 rounded-2xl p-5 text-white">
              <h3 className="font-bold mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4" />Tổng kết Internship Exchange</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  ["Trường tham gia", "12"],
                  ["DN tiếp nhận",    "47"],
                  ["Tổng SV", "2.840"],
                  ["Tỷ lệ đáp ứng", "78%"],
                  ["Tỷ lệ hoàn thành", "94%"],
                  ["Điểm TB intern", "8.6"],
                ].map(([l,v]) => (
                  <div key={l as string} className="bg-white/10 rounded-xl p-3">
                    <div className="text-2xl font-extrabold">{v}</div>
                    <div className="text-violet-200 text-xs mt-0.5">{l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB: STUDENT APPS ── */}
        {tab === "students" && (
          <div className="space-y-4">
            {/* Summary strip */}
            <div className="grid grid-cols-4 gap-3">
              {[
                ["Tổng đơn", STUDENT_APPS.length, "from-violet-500 to-purple-600"],
                ["Mới nộp", STUDENT_APPS.filter(s=>s.status==="new").length, "from-blue-500 to-blue-700"],
                ["Đã gửi DN", STUDENT_APPS.filter(s=>s.status==="forwarded").length, "from-teal-500 to-emerald-600"],
                ["Được nhận", STUDENT_APPS.filter(s=>s.status==="accepted").length, "from-emerald-500 to-green-600"],
              ].map(([l,v,g]) => (
                <div key={l as string} className={`bg-gradient-to-br ${g} rounded-2xl p-4 text-white`}>
                  <div className="text-2xl font-extrabold">{v}</div>
                  <div className="text-xs opacity-80 mt-0.5">{l}</div>
                </div>
              ))}
            </div>

            {/* Search + filter bar */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input className="w-full pl-9 pr-3 h-9 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-400" placeholder="Tìm tên sinh viên, trường, ngành..." />
              </div>
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm">
                <option>Tất cả loại</option>
                <option>Tốt nghiệp</option>
                <option>Học phần</option>
                <option>Tuyển dụng</option>
              </select>
              <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm">
                <option>Tất cả trạng thái</option>
                <option>Mới nộp</option>
                <option>Đang xét</option>
                <option>Đã gửi DN</option>
                <option>Đã được nhận</option>
              </select>
              <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5">
                <Zap className="w-4 h-4" />Matching hàng loạt
              </Button>
            </div>

            {/* Cards */}
            <div className="space-y-3">
              {STUDENT_APPS.map(sa => {
                const sc = SA_STATUS[sa.status];
                const typeColor = sa.internType === "graduation" ? "bg-violet-100 text-violet-700 border-violet-200" : sa.internType === "academic" ? "bg-blue-100 text-blue-700 border-blue-200" : "bg-teal-100 text-teal-700 border-teal-200";
                const typeLabel = sa.internType === "graduation" ? "Tốt nghiệp" : sa.internType === "academic" ? "Học phần" : "Tuyển dụng";
                return (
                  <div key={sa.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shrink-0">
                        {sa.name.split(" ").slice(-1)[0].slice(0,2).toUpperCase()}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-extrabold text-slate-800">{sa.name}</span>
                          <Badge className={`${typeColor} text-xs`}>{typeLabel}</Badge>
                          <Badge className={`${sc.color} text-xs`}>{sc.label}</Badge>
                          {sa.matchScore >= 90 && <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-200">⭐ AI Match {sa.matchScore}%</span>}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap mb-2">
                          <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{sa.school} · {sa.major}</span>
                          <span className="flex items-center gap-1"><Star className="w-3 h-3" />GPA: {sa.gpa}</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{sa.location}</span>
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />Từ {sa.available}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {sa.skills.map(sk => (
                            <span key={sk} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">{sk}</span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 items-end shrink-0">
                        <span className="text-xs text-slate-400">Nộp: {sa.submittedAt}</span>
                        {sa.forwardedTo > 0 && (
                          <span className="text-xs text-violet-600 font-semibold">📨 Đã gửi {sa.forwardedTo} DN</span>
                        )}
                        <div className="flex gap-2 mt-1">
                          <Button variant="outline" size="sm" className="rounded-xl gap-1.5 h-8">
                            <Eye className="w-3.5 h-3.5" />Xem
                          </Button>
                          {(sa.status === "new" || sa.status === "reviewing") && (
                            <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8"
                              onClick={() => { setForwardModal(sa); setForwardSelected([]); }}>
                              <Send className="w-3.5 h-3.5" />Gửi đến DN
                            </Button>
                          )}
                          {sa.status === "forwarded" && (
                            <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8 text-violet-600 border-violet-200"
                              onClick={() => { setForwardModal(sa); setForwardSelected([]); }}>
                              <Send className="w-3.5 h-3.5" />Gửi thêm
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── FORWARD TO COMPANY MODAL ── */}
      {forwardModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setForwardModal(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800">Gửi hồ sơ đến Doanh nghiệp</h2>
                <p className="text-sm text-slate-500 mt-0.5">Sinh viên: <strong>{forwardModal.name}</strong> · {forwardModal.major}</p>
              </div>
              <button onClick={() => setForwardModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-600 shrink-0" />
              <p className="text-xs text-violet-700">AI đã phân tích và gợi ý các doanh nghiệp phù hợp nhất bên dưới</p>
            </div>

            <p className="text-sm font-bold text-slate-700 mb-2">Chọn doanh nghiệp để gửi hồ sơ:</p>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {[
                { name:"FPT Software", industry:"CNTT", location:"Hà Nội", slots:5, score:96 },
                { name:"TMA Solutions", industry:"CNTT", location:"TP.HCM", slots:3, score:91 },
                { name:"KMS Technology", industry:"CNTT", location:"TP.HCM", slots:4, score:88 },
                { name:"VNG Corporation", industry:"Internet", location:"TP.HCM", slots:2, score:85 },
                { name:"Viettel Solutions", industry:"Viễn thông", location:"Hà Nội", slots:6, score:83 },
              ].map(co => {
                const sel = forwardSelected.includes(co.name);
                return (
                  <button key={co.name} onClick={() => setForwardSelected(p => sel ? p.filter(x=>x!==co.name) : [...p, co.name])}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${sel ? "bg-violet-50 border-violet-400" : "border-slate-200 hover:border-violet-200"}`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold ${sel ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                      {sel ? <Check className="w-4 h-4" /> : co.name.slice(0,2).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-800">{co.name}</p>
                      <p className="text-xs text-slate-400">{co.industry} · {co.location} · {co.slots} suất còn trống</p>
                    </div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${co.score >= 90 ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-600"}`}>
                      {co.score}%
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setForwardModal(null)}>Huỷ</Button>
              <Button disabled={forwardSelected.length === 0}
                className="flex-1 bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"
                onClick={() => {
                  setForwardModal(null);
                  toast({ title: `📨 Đã gửi hồ sơ ${forwardModal.name} đến ${forwardSelected.length} doanh nghiệp`, description: forwardSelected.join(" · ") });
                }}>
                <Send className="w-4 h-4" />Gửi đến {forwardSelected.length > 0 ? forwardSelected.length : ""} DN
              </Button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
}
