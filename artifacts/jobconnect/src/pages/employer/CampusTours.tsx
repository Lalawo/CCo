import { useState } from "react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Camera, Calendar, MapPin, Users, CheckCircle, Clock, Building2,
  GraduationCap, Star, TrendingUp, Plus, Eye, ChevronRight, X,
  Zap, BarChart3, MessageSquare, QrCode, ArrowRight, Info,
  AlertCircle, Check, Download, Bell, Briefcase,
} from "lucide-react";

const MY_TOURS = [
  {
    id: 1,
    name: "Bosch Factory Tour 2027",
    location: "KCN VSIP II, Bình Dương",
    date: "15/03/2027",
    plan: "Premium",
    studentTarget: 100,
    schools: ["ĐH Bách Khoa","ĐH SPKT","ĐH Công Nghiệp","ĐH Việt Đức"],
    majors: ["Cơ khí","Điện","Tự động hóa"],
    status: "Pending",
    registered: 0,
    approved: 0,
    confirmedSchools: [],
    internAfter: 0,
    hiredAfter: 0,
  },
  {
    id: 2,
    name: "Bosch Innovation Day 2026",
    location: "Văn phòng Bosch, Hà Nội",
    date: "20/09/2026",
    plan: "Standard",
    studentTarget: 60,
    schools: ["ĐH Bách Khoa HN","ĐH SPKT HN"],
    majors: ["Cơ khí","Tự động hóa"],
    status: "Published",
    registered: 54,
    approved: 48,
    confirmedSchools: [
      { name: "ĐH Bách Khoa HN", count: 28 },
      { name: "ĐH SPKT HN", count: 20 },
    ],
    internAfter: 18,
    hiredAfter: 6,
  },
  {
    id: 3,
    name: "Bosch Manufacturing Excellence Tour",
    location: "Nhà máy Bosch, Long Thành",
    date: "10/11/2025",
    plan: "Premium",
    studentTarget: 100,
    schools: ["ĐH Bách Khoa","ĐH SPKT","ĐH Công Nghiệp"],
    majors: ["Cơ khí","Điện","IoT"],
    status: "Completed",
    registered: 98,
    approved: 90,
    confirmedSchools: [
      { name: "ĐH Bách Khoa", count: 40 },
      { name: "ĐH SPKT", count: 30 },
      { name: "ĐH Công Nghiệp", count: 20 },
    ],
    internAfter: 35,
    hiredAfter: 14,
  },
];

const STUDENT_LIST = [
  { id: 1, mssv: "B21DCK001", name: "Nguyễn Văn An", school: "ĐH Bách Khoa", major: "Cơ khí", year: "Năm 3", gpa: "3.4", status: "Chờ xác nhận" },
  { id: 2, mssv: "B21DCK024", name: "Trần Thị Bình", school: "ĐH SPKT", major: "Tự động hóa", year: "Năm 4", gpa: "3.7", status: "Chờ xác nhận" },
  { id: 3, mssv: "B22DCK010", name: "Lê Hoàng Cường", school: "ĐH Bách Khoa", major: "Điện", year: "Năm 3", gpa: "3.1", status: "Chờ xác nhận" },
  { id: 4, mssv: "B21DCK055", name: "Phạm Thu Dung", school: "ĐH Công Nghiệp", major: "Cơ điện tử", year: "Năm 4", gpa: "3.5", status: "Chờ xác nhận" },
  { id: 5, mssv: "B22DCK033", name: "Võ Minh Đức", school: "ĐH Việt Đức", major: "Cơ khí", year: "Năm 3", gpa: "3.8", status: "Chờ xác nhận" },
  { id: 6, mssv: "B21DCK071", name: "Hoàng Lan Anh", school: "ĐH SPKT", major: "Tự động hóa", year: "Năm 4", gpa: "3.2", status: "Chờ xác nhận" },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  Draft: { label: "Bản nháp", color: "text-slate-600", bg: "bg-slate-100", dot: "bg-slate-400" },
  Pending: { label: "Chờ JC duyệt", color: "text-amber-700", bg: "bg-amber-100", dot: "bg-amber-500" },
  Approved: { label: "Đã duyệt", color: "text-blue-700", bg: "bg-blue-100", dot: "bg-blue-500" },
  Published: { label: "Đang mở ĐK", color: "text-teal-700", bg: "bg-teal-100", dot: "bg-teal-500" },
  Completed: { label: "Hoàn thành", color: "text-emerald-700", bg: "bg-emerald-100", dot: "bg-emerald-500" },
  Rejected: { label: "Bị từ chối", color: "text-red-700", bg: "bg-red-100", dot: "bg-red-500" },
};

const PLAN_FEATURES = {
  Basic:    { schools: 1, students: 100, price: "5.000.000 ₫" },
  Standard: { schools: 5, students: 300, price: "10.000.000 ₫" },
  Premium:  { schools: 10, students: 500, price: "20.000.000 ₫" },
};

export default function EmployerCampusTours() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"list"|"detail"|"create"|"confirm">("list");
  const [selectedTour, setSelectedTour] = useState<typeof MY_TOURS[0] | null>(null);
  const [confirmedStudents, setConfirmedStudents] = useState<number[]>([]);
  const [createStep, setCreateStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "", location: "", date: "", time: "", studentTarget: "", plan: "Standard",
    majors: [] as string[], schools: [] as string[], description: "", agenda: "",
  });

  const MAJOR_OPTIONS = ["Cơ khí","Điện","Tự động hóa","Cơ điện tử","CNTT","AI/ML","Tài chính","Kế toán"];
  const SCHOOL_OPTIONS = ["ĐH Bách Khoa","ĐH SPKT","ĐH Công Nghiệp","ĐH Việt Đức","ĐHQGHN","Tất cả các trường phù hợp"];

  const toggleMajor = (m: string) => setFormData(d => ({ ...d, majors: d.majors.includes(m) ? d.majors.filter(x => x !== m) : [...d.majors, m] }));
  const toggleSchool = (s: string) => setFormData(d => ({ ...d, schools: d.schools.includes(s) ? d.schools.filter(x => x !== s) : [...d.schools, s] }));
  const toggleStudent = (id: number) => setConfirmedStudents(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (createStep < 3) { setCreateStep(s => s + 1); return; }
    toast({ title: "Tour đã được gửi! 🎉", description: "CareerConnect sẽ kiểm duyệt trong 1–2 ngày làm việc. Bạn sẽ nhận thông báo qua email." });
    setActiveTab("list");
    setCreateStep(1);
    setFormData({ name:"",location:"",date:"",time:"",studentTarget:"",plan:"Standard",majors:[],schools:[],description:"",agenda:"" });
  };

  const handleConfirmStudents = () => {
    toast({ title: "Xác nhận danh sách thành công!", description: `${confirmedStudents.length} sinh viên đã được xác nhận. Hệ thống sẽ gửi QR ticket qua email.` });
    setActiveTab("list");
    setConfirmedStudents([]);
  };

  return (
    <EmployerAdminLayout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Campus Engagement</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý Company Tour · Kết nối với sinh viên qua hệ thống CareerConnect</p>
          </div>
          <Button className="bg-teal-600 hover:bg-teal-500 gap-2 rounded-xl" onClick={() => { setActiveTab("create"); setCreateStep(1); }}>
            <Plus className="w-4 h-4" />Tạo Tour mới
          </Button>
        </div>

        {/* ── TOUR LIST VIEW ── */}
        {activeTab === "list" && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                ["Tổng tour", MY_TOURS.length, Camera, "text-teal-600"],
                ["Đang mở", MY_TOURS.filter(t=>t.status==="Published").length, Bell, "text-blue-600"],
                ["Sinh viên tham gia", MY_TOURS.reduce((a,t)=>a+t.approved,0), Users, "text-violet-600"],
                ["Tuyển dụng từ Tour", MY_TOURS.reduce((a,t)=>a+t.hiredAfter,0), Briefcase, "text-emerald-600"],
              ].map(([label, value, Icon, color]) => {
                const Ic = Icon as any;
                return (
                  <div key={label as string} className="bg-white rounded-2xl border border-slate-100 p-5">
                    <div className={`text-3xl font-extrabold ${color} mb-1`}>{value as number}</div>
                    <div className="text-sm text-slate-500">{label as string}</div>
                  </div>
                );
              })}
            </div>

            {/* Conversion Funnel summary */}
            <div className="bg-gradient-to-br from-teal-700 to-cyan-800 rounded-2xl p-5 text-white mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-lg">KPI Chuyển đổi tổng hợp</h3>
                  <p className="text-teal-200 text-sm">Từ Company Tour → Tuyển dụng chính thức (2025–2026)</p>
                </div>
                <TrendingUp className="w-8 h-8 text-teal-300" />
              </div>
              <div className="grid grid-cols-4 gap-3">
                {[
                  ["Tour tổ chức", "3", "100%"],
                  ["Sinh viên tham gia", "238", "100%"],
                  ["Đăng ký thực tập", "53", "22%"],
                  ["Tuyển dụng chính thức", "20", "8.4%"],
                ].map(([label, val, pct]) => (
                  <div key={label as string} className="bg-white/15 rounded-xl p-3 text-center">
                    <div className="text-2xl font-extrabold">{val}</div>
                    <div className="text-xs text-teal-200 mt-0.5">{label}</div>
                    <div className="text-xs text-white font-bold mt-1">{pct}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tour Cards */}
            <div className="space-y-4">
              {MY_TOURS.map((tour) => {
                const cfg = STATUS_CONFIG[tour.status];
                const pct = tour.studentTarget > 0 ? Math.round((tour.approved / tour.studentTarget) * 100) : 0;
                return (
                  <div key={tour.id} className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md transition-all">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap mb-2">
                          <h3 className="font-extrabold text-slate-800 text-lg">{tour.name}</h3>
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${cfg.bg} ${cfg.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />{cfg.label}
                          </span>
                          <Badge className={`${tour.plan === "Premium" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-blue-100 text-blue-700 border-blue-200"} text-xs`}>
                            {tour.plan}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-3">
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-teal-500" />{tour.date}</span>
                          <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-teal-500" />{tour.location}</span>
                          <span className="flex items-center gap-1.5"><GraduationCap className="w-3.5 h-3.5 text-teal-500" />{tour.schools.length} trường</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {tour.majors.map(m => <span key={m} className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">{m}</span>)}
                        </div>
                        {tour.status !== "Pending" && tour.status !== "Draft" && (
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                              <span><Users className="w-3 h-3 inline mr-1" />{tour.approved}/{tour.studentTarget} sinh viên được duyệt</span>
                              <span className="font-semibold">{pct}%</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <Button size="sm" variant="outline" className="rounded-xl gap-1.5" onClick={() => { setSelectedTour(tour); setActiveTab("detail"); }}>
                          <Eye className="w-3.5 h-3.5" />Chi tiết
                        </Button>
                        {tour.status === "Published" && tour.registered > 0 && (
                          <Button size="sm" className="bg-teal-600 hover:bg-teal-500 rounded-xl gap-1.5 text-xs" onClick={() => { setSelectedTour(tour); setActiveTab("confirm"); }}>
                            <CheckCircle className="w-3.5 h-3.5" />Xác nhận danh sách
                          </Button>
                        )}
                      </div>
                    </div>
                    {(tour.internAfter > 0 || tour.hiredAfter > 0) && (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex gap-6 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5 text-teal-500" />{tour.internAfter} sinh viên thực tập sau tour</span>
                        <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5 text-blue-500" />{tour.hiredAfter} được tuyển dụng</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── TOUR DETAIL VIEW ── */}
        {activeTab === "detail" && selectedTour && (
          <div>
            <button className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-5 transition-colors" onClick={() => setActiveTab("list")}>
              ← Quay lại danh sách
            </button>
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="bg-gradient-to-r from-teal-700 to-cyan-700 p-6 text-white">
                <div className="flex items-center gap-3 mb-2">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATUS_CONFIG[selectedTour.status].bg} ${STATUS_CONFIG[selectedTour.status].color}`}>
                    {STATUS_CONFIG[selectedTour.status].label}
                  </span>
                  <Badge className="bg-white/20 border-white/30 text-white text-xs">{selectedTour.plan}</Badge>
                </div>
                <h2 className="text-2xl font-extrabold mb-1">{selectedTour.name}</h2>
                <div className="flex flex-wrap gap-4 text-teal-200 text-sm">
                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{selectedTour.date}</span>
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{selectedTour.location}</span>
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left */}
                <div className="lg:col-span-2 space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      ["Suất sinh viên", selectedTour.studentTarget],
                      ["Đã đăng ký", selectedTour.registered],
                      ["Được duyệt", selectedTour.approved],
                    ].map(([l, v]) => (
                      <div key={l as string} className="bg-slate-50 rounded-2xl p-4 text-center">
                        <div className="text-3xl font-extrabold text-slate-800">{v}</div>
                        <div className="text-xs text-slate-400 mt-1">{l}</div>
                      </div>
                    ))}
                  </div>

                  {selectedTour.confirmedSchools.length > 0 && (
                    <div>
                      <h3 className="font-bold text-slate-700 mb-3">Phân bổ theo trường</h3>
                      <div className="space-y-2">
                        {selectedTour.confirmedSchools.map((s) => {
                          const pct = Math.round((s.count / selectedTour.approved) * 100);
                          return (
                            <div key={s.name} className="flex items-center gap-3">
                              <div className="w-32 text-sm text-slate-700 shrink-0">{s.name}</div>
                              <div className="flex-1 h-6 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full flex items-center pl-2" style={{ width: `${pct}%` }}>
                                  <span className="text-white text-xs font-bold">{s.count} SV</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="font-bold text-slate-700 mb-2">Chuyên ngành mục tiêu</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedTour.majors.map(m => <span key={m} className="text-sm bg-teal-50 border border-teal-200 text-teal-700 px-3 py-1 rounded-full">{m}</span>)}
                    </div>
                  </div>
                </div>

                {/* Right */}
                <div className="space-y-4">
                  <div className="bg-slate-50 rounded-2xl p-4">
                    <h3 className="font-bold text-slate-700 mb-3 text-sm">Trường học tham gia</h3>
                    {selectedTour.schools.map(s => (
                      <div key={s} className="flex items-center gap-2 py-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                        <span className="text-sm text-slate-700">{s}</span>
                      </div>
                    ))}
                  </div>

                  {selectedTour.status === "Published" && selectedTour.registered > 0 && (
                    <Button className="w-full bg-teal-600 hover:bg-teal-500 rounded-2xl gap-2" onClick={() => setActiveTab("confirm")}>
                      <CheckCircle className="w-4 h-4" />Xem & Xác nhận danh sách
                    </Button>
                  )}

                  {(selectedTour.internAfter > 0) && (
                    <div className="bg-gradient-to-br from-teal-600 to-cyan-700 rounded-2xl p-4 text-white">
                      <p className="text-sm font-semibold mb-3">Kết quả chuyển đổi</p>
                      {[
                        ["Sinh viên tham gia", selectedTour.approved],
                        ["Đăng ký thực tập", selectedTour.internAfter],
                        ["Tuyển dụng chính thức", selectedTour.hiredAfter],
                      ].map(([l, v]) => (
                        <div key={l as string} className="flex justify-between py-1 border-b border-white/10 last:border-0">
                          <span className="text-teal-200 text-sm">{l}</span>
                          <span className="font-extrabold">{v}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── CONFIRM STUDENTS VIEW ── */}
        {activeTab === "confirm" && selectedTour && (
          <div>
            <button className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-5 transition-colors" onClick={() => setActiveTab("detail")}>
              ← Quay lại chi tiết tour
            </button>
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-700 to-indigo-700 p-5 text-white flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold">Xác nhận Danh sách Sinh viên</h2>
                  <p className="text-blue-200 text-sm">Bước 8 — {selectedTour.name}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold">{STUDENT_LIST.length}</div>
                  <div className="text-blue-200 text-xs">Sinh viên chờ xác nhận</div>
                </div>
              </div>

              <div className="p-5">
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 flex items-start gap-2 text-blue-700 text-sm mb-4">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Danh sách này đã được Career Center của các trường sàng lọc theo tiêu chí (Năm 3–4, GPA &gt; 2.8). Bạn có thể bỏ chọn nếu cần điều chỉnh.</span>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-slate-700">Đã chọn: <span className="text-teal-600">{confirmedStudents.length}/{STUDENT_LIST.length}</span></span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setConfirmedStudents(STUDENT_LIST.map(s=>s.id))}>Chọn tất cả</Button>
                    <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setConfirmedStudents([])}>Bỏ chọn</Button>
                    <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1"><Download className="w-3 h-3" />Xuất Excel</Button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="w-8 px-2 py-2.5"></th>
                        {["MSSV","Họ tên","Trường","Ngành","Năm","GPA","Trạng thái"].map(h => (
                          <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {STUDENT_LIST.map((s) => {
                        const checked = confirmedStudents.includes(s.id);
                        return (
                          <tr key={s.id} className={`hover:bg-slate-50 transition-colors ${checked ? "bg-teal-50/40" : ""}`}>
                            <td className="px-2 py-3">
                              <button onClick={() => toggleStudent(s.id)} className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${checked ? "bg-teal-500 border-teal-500" : "border-slate-300"}`}>
                                {checked && <Check className="w-3 h-3 text-white" />}
                              </button>
                            </td>
                            <td className="px-3 py-3 font-mono text-xs text-slate-500">{s.mssv}</td>
                            <td className="px-3 py-3 font-semibold text-slate-800">{s.name}</td>
                            <td className="px-3 py-3 text-slate-600 text-xs">{s.school}</td>
                            <td className="px-3 py-3 text-slate-600 text-xs">{s.major}</td>
                            <td className="px-3 py-3 text-slate-600 text-xs">{s.year}</td>
                            <td className="px-3 py-3">
                              <span className={`font-bold text-sm ${parseFloat(s.gpa) >= 3.5 ? "text-emerald-600" : parseFloat(s.gpa) >= 3.0 ? "text-blue-600" : "text-amber-600"}`}>{s.gpa}</span>
                            </td>
                            <td className="px-3 py-3">
                              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{s.status}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex gap-3 mt-5 pt-5 border-t border-slate-100">
                  <Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setActiveTab("detail")}>Hủy</Button>
                  <Button className="flex-2 bg-teal-600 hover:bg-teal-500 rounded-2xl px-8 gap-2" disabled={confirmedStudents.length === 0} onClick={handleConfirmStudents}>
                    <QrCode className="w-4 h-4" />Xác nhận {confirmedStudents.length} sinh viên & Phát QR ticket
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── CREATE TOUR VIEW ── */}
        {activeTab === "create" && (
          <div>
            <button className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-5 transition-colors" onClick={() => setActiveTab("list")}>
              ← Quay lại danh sách
            </button>

            {/* Step indicator */}
            <div className="flex items-center gap-0 mb-6">
              {[["1","Thông tin Tour"],["2","Trường & Ngành"],["3","Nội dung & Gói"]].map(([num, label], i) => (
                <div key={i} className="flex items-center flex-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm transition-all ${createStep > i+1 ? "bg-emerald-500 text-white" : createStep === i+1 ? "bg-teal-600 text-white" : "bg-slate-200 text-slate-500"}`}>
                      {createStep > i+1 ? <Check className="w-4 h-4" /> : num}
                    </div>
                    <span className={`text-sm font-semibold hidden sm:block ${createStep === i+1 ? "text-teal-700" : "text-slate-400"}`}>{label}</span>
                  </div>
                  {i < 2 && <div className={`flex-1 h-0.5 mx-3 ${createStep > i+1 ? "bg-emerald-400" : "bg-slate-200"}`} />}
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmitCreate}>
              <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-5">
                {createStep === 1 && (
                  <>
                    <h2 className="font-extrabold text-xl text-slate-800">Thông tin cơ bản</h2>
                    <div>
                      <label className="text-sm font-semibold text-slate-600 block mb-1.5">Tên tour *</label>
                      <input className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="Ví dụ: Bosch Factory Tour 2027"
                        value={formData.name} onChange={e => setFormData(d=>({...d,name:e.target.value}))} required />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold text-slate-600 block mb-1.5">Địa điểm *</label>
                        <input className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="KCN Long Thành, Đồng Nai"
                          value={formData.location} onChange={e => setFormData(d=>({...d,location:e.target.value}))} required />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-slate-600 block mb-1.5">Số lượng sinh viên *</label>
                        <input type="number" className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="Ví dụ: 100"
                          value={formData.studentTarget} onChange={e => setFormData(d=>({...d,studentTarget:e.target.value}))} required />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold text-slate-600 block mb-1.5">Ngày tổ chức *</label>
                        <input type="date" className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 transition-colors"
                          value={formData.date} onChange={e => setFormData(d=>({...d,date:e.target.value}))} required />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-slate-600 block mb-1.5">Giờ tổ chức</label>
                        <input className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="08:30 – 12:00"
                          value={formData.time} onChange={e => setFormData(d=>({...d,time:e.target.value}))} />
                      </div>
                    </div>
                  </>
                )}

                {createStep === 2 && (
                  <>
                    <h2 className="font-extrabold text-xl text-slate-800">Chuyên ngành & Trường học</h2>
                    <div>
                      <label className="text-sm font-semibold text-slate-600 block mb-2">Chuyên ngành mong muốn *</label>
                      <p className="text-xs text-slate-400 mb-3">AI Engine sẽ dùng thông tin này để phân phối tới trường phù hợp</p>
                      <div className="flex flex-wrap gap-2">
                        {MAJOR_OPTIONS.map(m => (
                          <button type="button" key={m} onClick={() => toggleMajor(m)}
                            className={`px-3.5 py-2 rounded-xl text-sm font-medium border-2 transition-all ${formData.majors.includes(m) ? "bg-teal-600 border-teal-600 text-white" : "border-slate-200 text-slate-600 hover:border-teal-300"}`}>
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-slate-600 block mb-2">Trường ưu tiên</label>
                      <p className="text-xs text-slate-400 mb-3">Chọn trường cụ thể hoặc để AI Engine tự động chọn</p>
                      <div className="flex flex-wrap gap-2">
                        {SCHOOL_OPTIONS.map(s => (
                          <button type="button" key={s} onClick={() => toggleSchool(s)}
                            className={`px-3.5 py-2 rounded-xl text-sm font-medium border-2 transition-all ${formData.schools.includes(s) ? "bg-violet-600 border-violet-600 text-white" : "border-slate-200 text-slate-600 hover:border-violet-300"}`}>
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    {formData.majors.length > 0 && (
                      <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-sm text-purple-700">
                        <div className="flex items-center gap-2 font-bold mb-2"><Zap className="w-4 h-4" />AI Engine Preview</div>
                        <p>Dựa trên ngành <strong>{formData.majors.join(", ")}</strong>, hệ thống sẽ tự động phân phối tới:</p>
                        <ul className="mt-2 space-y-1 ml-4">
                          {["ĐH Bách Khoa TP.HCM","ĐH SPKT TP.HCM","ĐH Công Nghiệp TP.HCM","ĐH Việt Đức"].map(s => (
                            <li key={s} className="flex items-center gap-1.5"><CheckCircle className="w-3.5 h-3.5 text-purple-500" />{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {createStep === 3 && (
                  <>
                    <h2 className="font-extrabold text-xl text-slate-800">Nội dung & Gói dịch vụ</h2>
                    <div>
                      <label className="text-sm font-semibold text-slate-600 block mb-1.5">Mô tả tour</label>
                      <textarea className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 resize-none min-h-[100px]" placeholder="Mô tả chi tiết về tour tham quan..."
                        value={formData.description} onChange={e => setFormData(d=>({...d,description:e.target.value}))} />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-slate-600 block mb-1.5">Chương trình (agenda)</label>
                      <textarea className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 resize-none min-h-[100px]" placeholder="08:30 – Đón tiếp & check-in&#10;09:00 – Tham quan nhà máy&#10;10:30 – Q&A với kỹ sư&#10;11:30 – Gặp HR & cơ hội thực tập"
                        value={formData.agenda} onChange={e => setFormData(d=>({...d,agenda:e.target.value}))} />
                    </div>

                    <div>
                      <label className="text-sm font-semibold text-slate-600 block mb-3">Chọn gói Campus Engagement</label>
                      <div className="grid grid-cols-3 gap-3">
                        {Object.entries(PLAN_FEATURES).map(([plan, feat]) => (
                          <button type="button" key={plan} onClick={() => setFormData(d=>({...d,plan}))}
                            className={`border-2 rounded-2xl p-4 text-left transition-all ${formData.plan === plan ? "border-teal-500 bg-teal-50" : "border-slate-200 hover:border-teal-300"}`}>
                            <div className="font-extrabold text-slate-800 mb-1">{plan}</div>
                            <div className="text-2xl font-extrabold text-teal-700 mb-2">{feat.price}</div>
                            <div className="text-xs text-slate-500 space-y-1">
                              <div className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-teal-500" />{feat.schools} trường</div>
                              <div className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-teal-500" />{feat.students} sinh viên</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-3 mt-4">
                {createStep > 1 && <Button type="button" variant="outline" className="flex-1 rounded-2xl" onClick={() => setCreateStep(s=>s-1)}>← Trước</Button>}
                <Button type="submit" className="flex-2 bg-teal-600 hover:bg-teal-500 rounded-2xl px-8">
                  {createStep < 3 ? "Tiếp theo →" : "Gửi yêu cầu tạo Tour ✓"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </EmployerAdminLayout>
  );
}
