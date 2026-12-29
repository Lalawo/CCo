import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Camera, Building2, GraduationCap, Users, Calendar, CheckCircle, Clock,
  XCircle, Eye, ChevronRight, Search, Filter, BarChart3, TrendingUp,
  MapPin, Star, Zap, Shield, Bell, QrCode, MessageSquare, ArrowRight,
  MoreVertical, Download, RefreshCw, AlertCircle, Check, X,
} from "lucide-react";

const TOUR_STATS = [
  { label: "Tổng tour", value: "48", delta: "+12 tháng này", icon: Camera, color: "bg-teal-500" },
  { label: "Doanh nghiệp tham gia", value: "31", delta: "+5 mới", icon: Building2, color: "bg-blue-500" },
  { label: "Trường tham gia", value: "18", delta: "8 trường", icon: GraduationCap, color: "bg-violet-500" },
  { label: "Sinh viên tham gia", value: "4,820", delta: "+820 tháng này", icon: Users, color: "bg-emerald-500" },
];

const MOCK_TOURS = [
  {
    id: 1,
    name: "Bosch Factory Tour 2027",
    company: "Bosch Vietnam",
    companyType: "Kỹ thuật & Sản xuất",
    location: "KCN VSIP II, Bình Dương",
    date: "15/03/2027",
    schools: ["ĐH Bách Khoa","ĐH SPKT","ĐH Công Nghiệp","ĐH Việt Đức"],
    schoolCount: 4,
    studentTarget: 100,
    registered: 0,
    approved: 0,
    status: "Pending",
    majors: ["Cơ khí","Điện","Tự động hóa","Cơ điện tử"],
    plan: "Premium",
    submittedAt: "2026-06-10",
    reviewNote: "",
  },
  {
    id: 2,
    name: "FPT AI Innovation Day",
    company: "FPT Software",
    companyType: "Công nghệ thông tin",
    location: "Tòa FPT Tower, Hà Nội",
    date: "05/07/2026",
    schools: ["ĐHBK HN","ĐHQGHN","PTIT"],
    schoolCount: 3,
    studentTarget: 80,
    registered: 64,
    approved: 48,
    status: "Published",
    majors: ["CNTT","AI/ML","Điện tử"],
    plan: "Standard",
    submittedAt: "2026-05-20",
    reviewNote: "Đã kiểm tra và phê duyệt",
  },
  {
    id: 3,
    name: "VinAI Research Open Day",
    company: "Vingroup – VinAI",
    companyType: "Trí tuệ Nhân tạo",
    location: "72 Lê Thánh Tôn, Hà Nội",
    date: "19/07/2026",
    schools: ["ĐHBK HN","ĐHQGHN","HUST"],
    schoolCount: 3,
    studentTarget: 50,
    registered: 50,
    approved: 42,
    status: "Approved",
    majors: ["Khoa học máy tính","AI","Điện tử"],
    plan: "Premium",
    submittedAt: "2026-05-25",
    reviewNote: "Đã xác minh địa điểm và nội dung",
  },
  {
    id: 4,
    name: "KPMG Big4 Experience",
    company: "KPMG Việt Nam",
    companyType: "Kiểm toán & Tư vấn",
    location: "Sunwah Tower, TP.HCM",
    date: "26/07/2026",
    schools: ["UEH","ĐH Ngoại thương","NEU"],
    schoolCount: 3,
    studentTarget: 60,
    registered: 28,
    approved: 20,
    status: "Published",
    majors: ["Kế toán","Tài chính","Kinh tế"],
    plan: "Standard",
    submittedAt: "2026-05-28",
    reviewNote: "",
  },
  {
    id: 5,
    name: "Samsung Manufacturing Tour",
    company: "Samsung Electronics",
    companyType: "Điện tử",
    location: "KCN Yên Phong, Bắc Ninh",
    date: "10/08/2026",
    schools: [],
    schoolCount: 0,
    studentTarget: 120,
    registered: 0,
    approved: 0,
    status: "Draft",
    majors: ["Điện tử","Cơ khí","Vật liệu"],
    plan: "Premium",
    submittedAt: "2026-06-08",
    reviewNote: "",
  },
  {
    id: 6,
    name: "Startup Pitching Day",
    company: "VNG Corp",
    companyType: "Công nghệ",
    location: "Tòa nhà VNG, TP.HCM",
    date: "20/06/2026",
    schools: ["ĐH CNTT","HCMUS"],
    schoolCount: 2,
    studentTarget: 40,
    registered: 0,
    approved: 0,
    status: "Rejected",
    majors: ["CNTT","Kinh doanh"],
    plan: "Basic",
    submittedAt: "2026-06-01",
    reviewNote: "Nội dung chưa đủ chi tiết, cần bổ sung chương trình cụ thể",
  },
];

const CONVERSION_FUNNEL = [
  { step: "Tour tổ chức", count: 48, color: "bg-teal-500", pct: 100 },
  { step: "Đăng ký thực tập", count: 920, color: "bg-blue-500", pct: 72 },
  { step: "Được nhận thực tập", count: 412, color: "bg-violet-500", pct: 45 },
  { step: "Job Application", count: 280, color: "bg-amber-500", pct: 30 },
  { step: "Tuyển dụng chính thức", count: 104, color: "bg-emerald-500", pct: 15 },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  Draft: { label: "Bản nháp", color: "text-slate-600", bg: "bg-slate-100" },
  Pending: { label: "Chờ duyệt", color: "text-amber-700", bg: "bg-amber-100" },
  Approved: { label: "Đã duyệt", color: "text-blue-700", bg: "bg-blue-100" },
  Rejected: { label: "Từ chối", color: "text-red-700", bg: "bg-red-100" },
  Published: { label: "Đang mở", color: "text-emerald-700", bg: "bg-emerald-100" },
};

const SUB_TABS = ["Company Tours", "Career Talks", "Guest Lectures", "Open Days", "Factory Visits"];

export default function SuperAdminCampusEngagement() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [activeSubTab, setActiveSubTab] = useState("Company Tours");
  const [selectedTour, setSelectedTour] = useState<typeof MOCK_TOURS[0] | null>(null);
  const [approveModal, setApproveModal] = useState<typeof MOCK_TOURS[0] | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [tourStatuses, setTourStatuses] = useState<Record<number, string>>({});
  const { toast } = useToast();

  const getStatus = (tour: typeof MOCK_TOURS[0]) => tourStatuses[tour.id] ?? tour.status;

  const filtered = MOCK_TOURS.filter((t) => {
    const st = getStatus(t);
    const matchSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.company.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "Tất cả" || st === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleApprove = (tour: typeof MOCK_TOURS[0]) => {
    setTourStatuses(prev => ({ ...prev, [tour.id]: "Approved" }));
    setApproveModal(null);
    setSelectedTour(null);
    toast({ title: "✅ Tour đã được phê duyệt", description: `${tour.name} — ${tour.company} · Sẵn sàng phát hành` });
  };
  const handleReject = (tour: typeof MOCK_TOURS[0]) => {
    setTourStatuses(prev => ({ ...prev, [tour.id]: "Rejected" }));
    setApproveModal(null);
    setRejectNote("");
    setSelectedTour(null);
    toast({ title: "❌ Tour bị từ chối", description: `${tour.name} — Đã gửi thông báo đến ${tour.company}`, variant: "destructive" });
  };
  const handlePublish = (tour: typeof MOCK_TOURS[0]) => {
    setTourStatuses(prev => ({ ...prev, [tour.id]: "Published" }));
    setSelectedTour(null);
    toast({ title: "🚀 Tour đã phát hành", description: `${tour.name} — AI Engine đang phân phối đến ${tour.schoolCount || "các"} trường` });
  };

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Campus Engagement</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý toàn bộ chương trình kết nối doanh nghiệp ↔ trường học ↔ sinh viên</p>
          </div>
          <Button className="bg-teal-600 hover:bg-teal-500 gap-2 rounded-xl" onClick={() => toast({ title: "➕ Tạo Company Tour mới", description: "Đang mở form tạo tour thủ công..." })}>
            <Camera className="w-4 h-4" />+ Tạo Tour thủ công
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {TOUR_STATS.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-9 h-9 ${stat.color} rounded-xl flex items-center justify-center`}>
                    <Icon className="w-4.5 h-4.5 text-white" />
                  </div>
                  <span className="text-sm text-slate-500">{stat.label}</span>
                </div>
                <p className="text-3xl font-extrabold text-slate-800">{stat.value}</p>
                <p className="text-xs text-emerald-600 mt-1 font-medium">{stat.delta}</p>
              </div>
            );
          })}
        </div>

        {/* Conversion Funnel */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-extrabold text-slate-800">KPI Chuyển đổi: Tour → Tuyển dụng</h2>
              <p className="text-sm text-slate-400 mt-0.5">Theo dõi toàn bộ funnel từ Company Tour đến Tuyển dụng chính thức</p>
            </div>
            <Badge className="bg-teal-100 text-teal-700 border-teal-200">2026</Badge>
          </div>
          <div className="space-y-3">
            {CONVERSION_FUNNEL.map((item, i) => (
              <div key={i} className="flex items-center gap-2 sm:gap-4">
                <div className="w-24 text-sm text-slate-600 sm:w-40 font-medium shrink-0">{item.step}</div>
                <div className="flex-1 h-8 bg-slate-100 rounded-xl overflow-hidden">
                  <div className={`h-full ${item.color} rounded-xl flex items-center pl-3 transition-all duration-700`} style={{ width: `${item.pct}%` }}>
                    <span className="text-white text-xs font-bold">{item.count.toLocaleString()}</span>
                  </div>
                </div>
                <div className="w-12 text-right text-sm font-bold text-slate-600 shrink-0">{item.pct}%</div>
              </div>
            ))}
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <div className="border-b border-slate-100 flex overflow-x-auto">
            {SUB_TABS.map((tab) => (
              <button key={tab} onClick={() => setActiveSubTab(tab)}
                className={`px-5 py-3.5 text-sm font-semibold whitespace-nowrap transition-all border-b-2 ${activeSubTab === tab ? "border-teal-500 text-teal-700 bg-teal-50/50" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
                {tab}
                {tab === "Company Tours" && <Badge className="ml-1.5 bg-teal-100 text-teal-700 border-0 text-xs h-5">{MOCK_TOURS.length}</Badge>}
              </button>
            ))}
          </div>

          {activeSubTab === "Company Tours" ? (
            <div className="p-5">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3 mb-5">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-teal-400 transition-colors"
                    placeholder="Tìm theo tên tour, doanh nghiệp..."
                    value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {["Tất cả","Pending","Approved","Published","Rejected"].map((s) => (
                    <button key={s} onClick={() => setStatusFilter(s)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${statusFilter === s ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                      {s === "Tất cả" ? "Tất cả" : STATUS_CONFIG[s]?.label ?? s}
                      {s === "Pending" && <span className="ml-1 bg-amber-500 text-white rounded-full px-1 text-xs">{MOCK_TOURS.filter(t => (tourStatuses[t.id] ?? t.status) === "Pending").length}</span>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tour Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      {["Tên tour","Doanh nghiệp","Ngày","Trường","Sinh viên","Gói","Trạng thái","Thao tác"].map((h) => (
                        <th key={h} className="text-left px-3 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filtered.map((tour) => {
                      const st = getStatus(tour);
                      const cfg = STATUS_CONFIG[st];
                      return (
                        <tr key={tour.id} className="hover:bg-slate-50/80 transition-colors group">
                          <td className="px-3 py-3">
                            <div className="font-semibold text-slate-800 max-w-[180px] truncate">{tour.name}</div>
                            <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3" />{tour.location}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-lg bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-xs shrink-0">
                                {tour.company[0]}
                              </div>
                              <div>
                                <div className="font-medium text-slate-700 text-xs">{tour.company}</div>
                                <div className="text-xs text-slate-400">{tour.companyType}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-slate-600 whitespace-nowrap text-xs">{tour.date}</td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1">
                              <span className="font-semibold text-slate-700">{tour.schoolCount}</span>
                              <span className="text-slate-400 text-xs">trường</span>
                            </div>
                            <div className="text-xs text-slate-400 truncate max-w-[100px]">{tour.schools.slice(0,2).join(", ")}{tour.schools.length > 2 ? "..." : ""}</div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="text-slate-700 font-semibold">{tour.approved}/{tour.studentTarget}</div>
                            <div className="text-xs text-slate-400">{tour.registered} đăng ký</div>
                          </td>
                          <td className="px-3 py-3">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${tour.plan === "Premium" ? "bg-amber-100 text-amber-700" : tour.plan === "Standard" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                              {tour.plan}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1.5">
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 rounded-lg" onClick={() => setSelectedTour(tour)}>
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                              {st === "Pending" && (
                                <>
                                  <Button size="sm" className="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs" onClick={() => setApproveModal(tour)}>
                                    <Check className="w-3 h-3 mr-1" />Duyệt
                                  </Button>
                                  <Button size="sm" variant="outline" className="h-7 px-2.5 border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs" onClick={() => { setApproveModal(tour); }}>
                                    <X className="w-3 h-3 mr-1" />Từ chối
                                  </Button>
                                </>
                              )}
                              {st === "Approved" && (
                                <Button size="sm" className="h-7 px-2.5 bg-teal-600 hover:bg-teal-500 rounded-lg text-xs" onClick={() => handlePublish(tour)}>
                                  <Zap className="w-3 h-3 mr-1" />Phát hành
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400">
              <Camera className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-semibold">{activeSubTab} sắp ra mắt</p>
              <p className="text-sm mt-1">Module này đang được phát triển</p>
            </div>
          )}
        </div>
      </div>

      {/* ── DETAIL MODAL ── */}
      {selectedTour && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-teal-700 to-cyan-700 p-6 text-white">
              <div className="flex items-center justify-between mb-3">
                <Badge className={`${STATUS_CONFIG[getStatus(selectedTour)].bg} ${STATUS_CONFIG[getStatus(selectedTour)].color} border-0`}>
                  {STATUS_CONFIG[getStatus(selectedTour)].label}
                </Badge>
                <button onClick={() => setSelectedTour(null)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h2 className="text-xl font-extrabold mb-0.5">{selectedTour.name}</h2>
              <p className="text-teal-200">{selectedTour.company} · {selectedTour.companyType}</p>
            </div>

            <div className="p-6 space-y-5">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  [Calendar, "Ngày tổ chức", selectedTour.date],
                  [MapPin, "Địa điểm", selectedTour.location],
                  [Users, "Số lượng sinh viên", `${selectedTour.studentTarget} suất`],
                  [GraduationCap, "Số trường mục tiêu", `${selectedTour.schoolCount} trường`],
                ].map(([Icon, label, val]: any) => (
                  <div key={label} className="flex items-start gap-2.5 bg-slate-50 rounded-xl p-3">
                    <Icon className="w-4 h-4 text-teal-500 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-400">{label}</div>
                      <div className="text-sm font-bold text-slate-800">{val}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Majors */}
              <div>
                <h3 className="text-sm font-bold text-slate-700 mb-2">Chuyên ngành mong muốn</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedTour.majors.map((m) => <span key={m} className="text-xs bg-teal-50 border border-teal-200 text-teal-700 px-2.5 py-1 rounded-full">{m}</span>)}
                </div>
              </div>

              {/* Target schools with AI distribution */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-sm font-bold text-slate-700">Trường học phân phối</h3>
                  <Badge className="bg-purple-100 text-purple-700 border-0 text-xs">AI Engine</Badge>
                </div>
                {selectedTour.schools.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {selectedTour.schools.map((s) => (
                      <div key={s} className="flex items-center gap-2 bg-violet-50 border border-violet-100 rounded-xl px-3 py-2">
                        <GraduationCap className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                        <span className="text-sm text-violet-800 font-medium">{s}</span>
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-500 ml-auto shrink-0" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2 text-amber-700 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Chưa phân phối — AI Engine sẽ tự động chọn trường phù hợp khi tour được Approve
                  </div>
                )}
              </div>

              {/* Review note */}
              {selectedTour.reviewNote && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-700">
                  <strong>Ghi chú:</strong> {selectedTour.reviewNote}
                </div>
              )}

              {/* Registration stats */}
              {selectedTour.registered > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    ["Đã đăng ký", selectedTour.registered, "text-blue-600"],
                    ["Được duyệt", selectedTour.approved, "text-emerald-600"],
                    ["Tỷ lệ", `${Math.round((selectedTour.approved/selectedTour.studentTarget)*100)}%`, "text-amber-600"],
                  ].map(([l, v, c]) => (
                    <div key={l as string} className="bg-slate-50 rounded-xl p-3 text-center">
                      <div className={`text-2xl font-extrabold ${c}`}>{v}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{l}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setSelectedTour(null)}>Đóng</Button>
                {getStatus(selectedTour) === "Pending" && (
                  <>
                    <Button className="flex-1 bg-emerald-600 hover:bg-emerald-500 rounded-2xl gap-1.5" onClick={() => handleApprove(selectedTour)}>
                      <CheckCircle className="w-4 h-4" />Phê duyệt
                    </Button>
                    <Button variant="outline" className="flex-1 border-red-200 text-red-600 hover:bg-red-50 rounded-2xl gap-1.5" onClick={() => handleReject(selectedTour)}>
                      <XCircle className="w-4 h-4" />Từ chối
                    </Button>
                  </>
                )}
                {getStatus(selectedTour) === "Approved" && (
                  <Button className="flex-1 bg-teal-600 hover:bg-teal-500 rounded-2xl gap-1.5" onClick={() => handlePublish(selectedTour)}>
                    <Zap className="w-4 h-4" />Phát hành & Phân phối
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── APPROVE/REJECT MODAL ── */}
      {approveModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6">
            <h3 className="font-extrabold text-lg text-slate-800 mb-1">Duyệt / Từ chối Tour</h3>
            <p className="text-slate-500 text-sm mb-4">{approveModal.name} — {approveModal.company}</p>

            <div className="bg-slate-50 rounded-2xl p-4 mb-4 space-y-2 text-sm">
              {[["Địa điểm",approveModal.location],["Ngày tổ chức",approveModal.date],["Số lượng",`${approveModal.studentTarget} sinh viên`]].map(([l,v]) => (
                <div key={l as string} className="flex justify-between">
                  <span className="text-slate-500">{l}</span>
                  <span className="font-semibold text-slate-800">{v}</span>
                </div>
              ))}
            </div>

            <div className="mb-4">
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">Ghi chú kiểm duyệt</label>
              <textarea className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 resize-none min-h-[80px]"
                placeholder="Nhập ghi chú phê duyệt hoặc lý do từ chối..."
                value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} />
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setApproveModal(null)}>Huỷ</Button>
              <Button variant="outline" className="flex-1 border-red-200 text-red-600 hover:bg-red-50 rounded-2xl" onClick={() => handleReject(approveModal)}>
                <XCircle className="w-4 h-4 mr-1.5" />Từ chối
              </Button>
              <Button className="flex-1 bg-emerald-600 hover:bg-emerald-500 rounded-2xl" onClick={() => handleApprove(approveModal)}>
                <CheckCircle className="w-4 h-4 mr-1.5" />Phê duyệt
              </Button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
}
