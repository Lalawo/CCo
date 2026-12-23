import { useState } from "react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Camera, Calendar, MapPin, Users, CheckCircle, Clock, Building2,
  GraduationCap, TrendingUp, Eye, ChevronRight, X, Info,
  AlertCircle, Check, Download, Bell, QrCode, Star, Zap,
  Search, Filter, BarChart3, MessageSquare, ArrowRight, XCircle,
} from "lucide-react";

const INCOMING_TOURS = [
  {
    id: 1,
    name: "Bosch Factory Tour 2027",
    company: "Bosch Vietnam",
    companyType: "Kỹ thuật & Sản xuất",
    location: "KCN VSIP II, Bình Dương",
    date: "15/03/2027",
    plan: "Premium",
    slotsForSchool: 30,
    totalSlots: 100,
    majors: ["Cơ khí","Điện","Tự động hóa","Cơ điện tử"],
    status: "New",
    registered: 0,
    approved: 0,
    deadline: "01/02/2027",
    description: "Tham quan nhà máy sản xuất đạt chuẩn ISO, gặp gỡ kỹ sư Bosch từ Đức, tìm hiểu cơ hội thực tập.",
    criteria: { years: ["Năm 3","Năm 4"], minGpa: 2.8 },
  },
  {
    id: 2,
    name: "FPT AI Innovation Day",
    company: "FPT Software",
    companyType: "Công nghệ thông tin",
    location: "Tòa FPT Tower, Hà Nội",
    date: "05/07/2026",
    plan: "Standard",
    slotsForSchool: 25,
    totalSlots: 80,
    majors: ["CNTT","AI/ML","Điện tử viễn thông"],
    status: "Open",
    registered: 42,
    approved: 25,
    deadline: "20/06/2026",
    description: "Trải nghiệm văn phòng FPT, gặp kỹ sư AI senior, Q&A về lộ trình sự nghiệp.",
    criteria: { years: ["Năm 3","Năm 4"], minGpa: 3.0 },
  },
  {
    id: 3,
    name: "VinAI Research Open Day",
    company: "Vingroup – VinAI",
    companyType: "Trí tuệ Nhân tạo",
    location: "72 Lê Thánh Tôn, Hà Nội",
    date: "19/07/2026",
    plan: "Premium",
    slotsForSchool: 20,
    totalSlots: 50,
    majors: ["CNTT","Khoa học máy tính","Điện tử"],
    status: "Closed",
    registered: 38,
    approved: 20,
    deadline: "05/07/2026",
    description: "Tham quan AI Research Lab, demo xe tự lái, gặp trực tiếp researcher. Cơ hội ứng tuyển tại chỗ.",
    criteria: { years: ["Năm 4"], minGpa: 3.2 },
  },
  {
    id: 4,
    name: "Techcombank Digital Tour",
    company: "Techcombank",
    companyType: "Ngân hàng số",
    location: "191 Bà Triệu, Hà Nội",
    date: "09/08/2026",
    plan: "Standard",
    slotsForSchool: 15,
    totalSlots: 60,
    majors: ["CNTT","Tài chính","Kinh tế số"],
    status: "New",
    registered: 0,
    approved: 0,
    deadline: "25/07/2026",
    description: "Tham quan Fintech Innovation Hub, xem demo ứng dụng ngân hàng số, nghe chia sẻ career path.",
    criteria: { years: ["Năm 3","Năm 4"], minGpa: 2.8 },
  },
];

const STUDENT_APPLICANTS = [
  { id: 1, mssv: "B21DCKT001", name: "Nguyễn Văn An", major: "Cơ khí", year: "Năm 3", gpa: 3.4, reason: "Em muốn tìm hiểu về quy trình sản xuất thực tế và tìm kiếm cơ hội thực tập tại Bosch.", status: "Chờ duyệt" },
  { id: 2, mssv: "B21DCKT024", name: "Trần Thị Bình", major: "Tự động hóa", year: "Năm 4", gpa: 3.7, reason: "Em đang nghiên cứu về hệ thống tự động và muốn học hỏi từ các chuyên gia Bosch.", status: "Chờ duyệt" },
  { id: 3, mssv: "B22DCKT010", name: "Lê Hoàng Cường", major: "Điện", year: "Năm 3", gpa: 3.1, reason: "Em muốn có kinh nghiệm thực tế trước khi tốt nghiệp.", status: "Chờ duyệt" },
  { id: 4, mssv: "B21DCKT055", name: "Phạm Thu Dung", major: "Cơ điện tử", year: "Năm 4", gpa: 3.5, reason: "Em rất muốn tìm hiểu về môi trường làm việc đạt chuẩn quốc tế.", status: "Chờ duyệt" },
  { id: 5, mssv: "B22DCKT033", name: "Võ Minh Đức", major: "Cơ khí", year: "Năm 3", gpa: 3.8, reason: "Em quan tâm đến công nghệ IoT trong sản xuất.", status: "Chờ duyệt" },
  { id: 6, mssv: "B21DCKT071", name: "Hoàng Lan Anh", major: "Tự động hóa", year: "Năm 4", gpa: 3.2, reason: "Em muốn ứng tuyển thực tập sau tour.", status: "Chờ duyệt" },
  { id: 7, mssv: "B21DCKT092", name: "Đỗ Thanh Hà", major: "Điện", year: "Năm 4", gpa: 2.9, reason: "Em muốn tìm hiểu về hệ thống điện trong nhà máy.", status: "Chờ duyệt" },
];

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  New:    { label: "Mới nhận", color: "text-amber-700",  bg: "bg-amber-50",   border: "border-amber-200" },
  Open:   { label: "Đang mở ĐK", color: "text-teal-700",   bg: "bg-teal-50",    border: "border-teal-200" },
  Closed: { label: "Đã đóng ĐK", color: "text-slate-600",  bg: "bg-slate-100",  border: "border-slate-200" },
  Declined:{ label: "Đã từ chối", color: "text-red-700",  bg: "bg-red-50",    border: "border-red-200" },
};

export default function SchoolIncomingTours() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"list"|"registrations">("list");
  const [selectedTour, setSelectedTour] = useState<typeof INCOMING_TOURS[0] | null>(null);
  const [tourStatuses, setTourStatuses] = useState<Record<number, string>>({});
  const [approved, setApproved] = useState<number[]>([]);
  const [detailModal, setDetailModal] = useState<typeof INCOMING_TOURS[0] | null>(null);

  const getStatus = (t: typeof INCOMING_TOURS[0]) => tourStatuses[t.id] ?? t.status;

  const handleOpen = (tour: typeof INCOMING_TOURS[0]) => {
    setTourStatuses(prev => ({ ...prev, [tour.id]: "Open" }));
    setDetailModal(null);
    toast({ title: "Đã mở đăng ký! 📢", description: `Khoa liên quan đã nhận thông báo về ${tour.name}. Sinh viên có thể đăng ký ngay.` });
  };
  const handleDecline = (tour: typeof INCOMING_TOURS[0]) => {
    setTourStatuses(prev => ({ ...prev, [tour.id]: "Declined" }));
    setDetailModal(null);
    toast({ title: "Đã từ chối tour", variant: "destructive" });
  };
  const handleApproveStudents = () => {
    toast({ title: "Đã duyệt danh sách!", description: `${approved.length} sinh viên được chọn. Đã gửi danh sách tới doanh nghiệp để xác nhận cuối.` });
    setActiveTab("list");
    setApproved([]);
    setSelectedTour(null);
  };

  const newCount = INCOMING_TOURS.filter(t => getStatus(t) === "New").length;

  return (
    <SchoolAdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Đây là bản giới thiệu với dữ liệu minh họa. Thao tác trên trang không được lưu và không gửi cho doanh nghiệp hay sinh viên.</p>
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold text-slate-800">Campus Engagement</h1>
              {newCount > 0 && <Badge className="bg-amber-500 text-white border-0 text-xs">{newCount} mới</Badge>}
            </div>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý Company Tours từ doanh nghiệp · Bước 4–7 trong quy trình CareerConnect</p>
          </div>
        </div>

        {/* Workflow reminder */}
        <div className="bg-gradient-to-r from-[#a3193c] to-[#a3193c] rounded-2xl p-5 text-white">
          <h3 className="font-extrabold mb-3 flex items-center gap-2"><Zap className="w-4 h-4" />Quy trình xử lý của Career Center</h3>
          <div className="flex flex-wrap gap-2">
            {[
              ["4", "Nhận thông báo từ CareerConnect"],
              ["5", "Quyết định mở / từ chối"],
              ["6", "Sinh viên đăng ký"],
              ["7", "Career Center duyệt danh sách"],
            ].map(([num, label]) => (
              <div key={num} className="flex items-center gap-2 bg-white/15 rounded-xl px-3 py-2">
                <span className="w-5 h-5 bg-white text-[#a3193c] rounded-full flex items-center justify-center font-extrabold text-xs shrink-0">{num}</span>
                <span className="text-sm font-medium text-white/90">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ["Tour nhận được", INCOMING_TOURS.length, Camera, "text-[#bd1e46]"],
            ["Đang mở ĐK", INCOMING_TOURS.filter(t=>getStatus(t)==="Open").length, Bell, "text-teal-600"],
            ["Sinh viên đã đăng ký", INCOMING_TOURS.reduce((a,t)=>a+t.registered,0), Users, "text-blue-600"],
            ["Được duyệt tổng", INCOMING_TOURS.reduce((a,t)=>a+t.approved,0), CheckCircle, "text-emerald-600"],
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

        {/* Tour List */}
        {activeTab === "list" && (
          <div className="space-y-4">
            {INCOMING_TOURS.map((tour) => {
              const st = getStatus(tour);
              const cfg = STATUS_CFG[st] ?? STATUS_CFG.New;
              const pct = tour.slotsForSchool > 0 ? Math.round((tour.registered / tour.slotsForSchool) * 100) : 0;
              return (
                <div key={tour.id} className={`bg-white rounded-3xl border-2 ${cfg.border} overflow-hidden hover:shadow-md transition-all`}>
                  {st === "New" && (
                    <div className="bg-amber-50 border-b border-amber-100 px-5 py-2 flex items-center gap-2">
                      <Bell className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="text-xs font-semibold text-amber-700">Tour mới — CareerConnect đã phân phối. Vui lòng quyết định trước {tour.deadline}</span>
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap mb-2">
                          <h3 className="font-extrabold text-slate-800 text-lg">{tour.name}</h3>
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                          <Badge className={`text-xs ${tour.plan === "Premium" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-blue-100 text-blue-700 border-blue-200"}`}>{tour.plan}</Badge>
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-2.5">
                          <span className="flex items-center gap-1.5 font-semibold text-slate-700"><Building2 className="w-3.5 h-3.5 text-teal-500" />{tour.company}</span>
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-teal-500" />{tour.date}</span>
                          <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-teal-500" />{tour.location}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {tour.majors.map(m => <span key={m} className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">{m}</span>)}
                        </div>

                        <div className="flex items-center gap-6 text-sm">
                          <div>
                            <span className="text-slate-400 text-xs block">Suất cho trường</span>
                            <span className="font-extrabold text-slate-800 text-lg">{tour.slotsForSchool}</span>
                            <span className="text-slate-400 text-xs"> / {tour.totalSlots} tổng</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-xs block">Yêu cầu</span>
                            <span className="font-semibold text-slate-700 text-sm">{tour.criteria.years.join(", ")} · GPA ≥ {tour.criteria.minGpa}</span>
                          </div>
                        </div>

                        {st === "Open" && (
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                              <span><Users className="w-3 h-3 inline mr-1" />{tour.registered} đã đăng ký / {tour.slotsForSchool} suất</span>
                              <span className="font-semibold">{pct}%</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-[#bd1e46] to-[#bd1e46] rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 shrink-0">
                        <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1.5" onClick={() => setDetailModal(tour)}>
                          <Eye className="w-3.5 h-3.5" />Chi tiết
                        </Button>
                        {st === "New" && (
                          <Button size="sm" className="bg-teal-600 hover:bg-teal-500 rounded-xl text-xs gap-1.5" onClick={() => handleOpen(tour)}>
                            <CheckCircle className="w-3.5 h-3.5" />Mở đăng ký
                          </Button>
                        )}
                        {st === "Open" && tour.registered > 0 && (
                          <Button size="sm" className="bg-[#bd1e46] hover:bg-[#a3193c] rounded-xl text-xs gap-1.5" onClick={() => { setSelectedTour(tour); setActiveTab("registrations"); }}>
                            <GraduationCap className="w-3.5 h-3.5" />Duyệt sinh viên ({tour.registered})
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── STUDENT REGISTRATIONS VIEW ── */}
        {activeTab === "registrations" && selectedTour && (
          <div>
            <button className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-5 transition-colors" onClick={() => setActiveTab("list")}>
              ← Quay lại danh sách tour
            </button>

            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
              <div className="bg-gradient-to-r from-[#a3193c] to-[#a3193c] p-5 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[#efb8c5] text-sm mb-1">Bước 7 — Duyệt sinh viên</p>
                    <h2 className="text-xl font-extrabold">{selectedTour.name}</h2>
                    <p className="text-[#efb8c5] text-sm mt-0.5">{selectedTour.company} · {selectedTour.date}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-extrabold">{STUDENT_APPLICANTS.length}</div>
                    <div className="text-[#efb8c5] text-xs">Sinh viên đăng ký</div>
                    <div className="text-white font-bold text-sm mt-1">{selectedTour.slotsForSchool} suất</div>
                  </div>
                </div>
              </div>

              <div className="p-5">
                {/* Criteria reminder */}
                <div className="bg-[#fdf3f5] border border-[#efb8c5] rounded-2xl p-3 mb-4 flex items-start gap-2 text-[#a3193c] text-sm">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span><strong>Tiêu chí lựa chọn:</strong> {selectedTour.criteria.years.join(", ")} · GPA tối thiểu {selectedTour.criteria.minGpa} · Ưu tiên ngành: {selectedTour.majors.join(", ")}</span>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-bold text-slate-700">Đã chọn: <span className="text-[#a3193c]">{approved.length}/{selectedTour.slotsForSchool}</span> suất</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setApproved(STUDENT_APPLICANTS.filter(s=>s.gpa>=selectedTour.criteria.minGpa).map(s=>s.id))}>
                      Auto-select (GPA ≥ {selectedTour.criteria.minGpa})
                    </Button>
                    <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1"><Download className="w-3 h-3" />Xuất Excel</Button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="w-8 px-2 py-2.5"></th>
                        {["MSSV","Họ tên","Ngành","Năm","GPA","Lý do đăng ký"].map(h => (
                          <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {STUDENT_APPLICANTS.map((s) => {
                        const isChecked = approved.includes(s.id);
                        const meetsGpa = s.gpa >= selectedTour.criteria.minGpa;
                        return (
                          <tr key={s.id} className={`hover:bg-slate-50 transition-colors ${isChecked ? "bg-[#fdf3f5]/40" : ""}`}>
                            <td className="px-2 py-3">
                              <button onClick={() => setApproved(prev => prev.includes(s.id) ? prev.filter(x=>x!==s.id) : [...prev, s.id])}
                                className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${isChecked ? "bg-[#bd1e46] border-[#bd1e46]" : "border-slate-300"}`}>
                                {isChecked && <Check className="w-3 h-3 text-white" />}
                              </button>
                            </td>
                            <td className="px-3 py-3 font-mono text-xs text-slate-400">{s.mssv}</td>
                            <td className="px-3 py-3 font-semibold text-slate-800">{s.name}</td>
                            <td className="px-3 py-3 text-slate-600 text-xs">{s.major}</td>
                            <td className="px-3 py-3 text-slate-600 text-xs">{s.year}</td>
                            <td className="px-3 py-3">
                              <span className={`font-bold ${s.gpa >= 3.5 ? "text-emerald-600" : s.gpa >= 3.0 ? "text-blue-600" : meetsGpa ? "text-amber-600" : "text-red-500"}`}>{s.gpa.toFixed(1)}</span>
                              {!meetsGpa && <span className="ml-1 text-xs text-red-400">← Không đạt</span>}
                            </td>
                            <td className="px-3 py-3 max-w-xs">
                              <p className="text-xs text-slate-500 truncate">{s.reason}</p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex gap-3 mt-5 pt-4 border-t border-slate-100">
                  <Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setActiveTab("list")}>Hủy</Button>
                  <Button className="flex-2 bg-[#bd1e46] hover:bg-[#a3193c] rounded-2xl px-8 gap-2" disabled={approved.length === 0} onClick={handleApproveStudents}>
                    <ArrowRight className="w-4 h-4" />Gửi {approved.length} sinh viên → Doanh nghiệp xác nhận
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── DETAIL MODAL ── */}
      {detailModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-[#a3193c] to-[#a3193c] p-5 text-white">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-white/20 border-white/30 text-white text-xs">{detailModal.plan}</Badge>
                <button onClick={() => setDetailModal(null)} className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"><X className="w-4 h-4" /></button>
              </div>
              <h2 className="text-xl font-extrabold mb-0.5">{detailModal.name}</h2>
              <p className="text-[#efb8c5] text-sm">{detailModal.company}</p>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-slate-600 text-sm leading-relaxed">{detailModal.description}</p>

              <div className="grid grid-cols-2 gap-3">
                {[
                  [Calendar, "Ngày tổ chức", detailModal.date],
                  [MapPin, "Địa điểm", detailModal.location],
                  [Users, "Suất cho trường", `${detailModal.slotsForSchool} sinh viên`],
                  [Clock, "Hạn đăng ký", detailModal.deadline],
                ].map(([Icon, label, val]: any) => (
                  <div key={label} className="bg-slate-50 rounded-xl p-3 flex items-start gap-2">
                    <Icon className="w-4 h-4 text-[#bd1e46] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-400">{label}</div>
                      <div className="text-sm font-bold text-slate-800">{val}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-700 mb-2">Tiêu chí sinh viên</h3>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700 space-y-1">
                  <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5" />Năm học: {detailModal.criteria.years.join(", ")}</div>
                  <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5" />GPA tối thiểu: {detailModal.criteria.minGpa}</div>
                  <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5" />Ngành: {detailModal.majors.join(", ")}</div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1 rounded-2xl border-red-200 text-red-600 hover:bg-red-50" onClick={() => handleDecline(detailModal)}>
                  <XCircle className="w-4 h-4 mr-1.5" />Từ chối
                </Button>
                <Button className="flex-2 bg-teal-600 hover:bg-teal-500 rounded-2xl px-6 gap-2" onClick={() => handleOpen(detailModal)}>
                  <CheckCircle className="w-4 h-4" />Mở đăng ký
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SchoolAdminLayout>
  );
}
