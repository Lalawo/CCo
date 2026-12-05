import { useState } from "react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Building2, MapPin, Calendar, Users, Clock, Star,
  CheckCircle, Camera, Search, ArrowRight, Award, Briefcase,
  Filter, ChevronRight, GraduationCap, ArrowUpRight, TrendingUp,
  Zap, Target, BarChart3, QrCode, MessageSquare, Bell, Shield,
  X, ChevronDown, Info,
} from "lucide-react";
import { Link } from "wouter";
import { useSiteFeatures } from "@/hooks/use-site-features";

const INDUSTRIES = ["Tất cả","Công nghệ","Kỹ thuật","Tài chính","Y tế","Sản xuất","Tư vấn"];

const MOCK_TOURS = [
  {
    id: 1,
    company: "FPT Software",
    shortName: "FPT",
    color: "from-orange-500 to-amber-500",
    bg: "bg-orange-500",
    industry: "Công nghệ thông tin",
    location: "Tòa FPT Tower, Cầu Giấy, Hà Nội",
    date: "2026-07-05",
    time: "09:00 – 12:00",
    slots: 100,
    registered: 74,
    schools: ["ĐH Bách Khoa","ĐHQGHN","PTIT"],
    highlights: ["Tham quan văn phòng & AI Lab","Gặp gỡ kỹ sư senior","Demo sản phẩm thực tế","Q&A với HR team"],
    rating: 4.8,
    reviews: 128,
    tags: ["AI/ML", "Backend", "Frontend"],
    plan: "Premium",
    internAfter: 40,
    hiredAfter: 12,
    targetMajors: ["CNTT","Khoa học máy tính","Điện tử viễn thông"],
  },
  {
    id: 2,
    company: "VNG Corporation",
    shortName: "VNG",
    color: "from-blue-600 to-indigo-600",
    bg: "bg-blue-600",
    industry: "Game & Công nghệ số",
    location: "Tòa nhà VNG, Tân Thuận, Quận 7, TP.HCM",
    date: "2026-07-12",
    time: "14:00 – 17:00",
    slots: 80,
    registered: 58,
    schools: ["ĐH CNTT","HCMUS","ĐH Bách Khoa"],
    highlights: ["Tham quan studio game","Demo sản phẩm Zalo","Văn hóa công ty","Career talk VNG"],
    rating: 4.9,
    reviews: 95,
    tags: ["Game Dev", "Backend", "Design"],
    plan: "Standard",
    internAfter: 22,
    hiredAfter: 8,
    targetMajors: ["CNTT","Game Design","UX/UI"],
  },
  {
    id: 3,
    company: "Vingroup – VinAI",
    shortName: "VinAI",
    color: "from-blue-900 to-blue-700",
    bg: "bg-blue-900",
    industry: "Trí tuệ Nhân tạo",
    location: "72 Lê Thánh Tôn, Hoàn Kiếm, Hà Nội",
    date: "2026-07-19",
    time: "09:00 – 12:00",
    slots: 50,
    registered: 50,
    schools: ["ĐH Bách Khoa","ĐHQGHN","ĐH CNTT"],
    highlights: ["AI Research Lab tour","Demo xe tự lái","Gặp researcher","Cơ hội ứng tuyển trực tiếp"],
    rating: 5.0,
    reviews: 67,
    tags: ["AI Research", "Computer Vision", "Autonomous"],
    plan: "Premium",
    internAfter: 18,
    hiredAfter: 7,
    targetMajors: ["Khoa học dữ liệu","CNTT","Điện tử"],
  },
  {
    id: 4,
    company: "KPMG Việt Nam",
    shortName: "KPMG",
    color: "from-slate-700 to-slate-900",
    bg: "bg-slate-700",
    industry: "Kiểm toán & Tư vấn",
    location: "Tòa nhà Sunwah, Quận 1, TP.HCM",
    date: "2026-07-26",
    time: "09:30 – 11:30",
    slots: 60,
    registered: 28,
    schools: ["UEH","ĐH Ngoại thương","NEU"],
    highlights: ["Tham quan văn phòng Big4","Case study thực tế","Lộ trình thăng tiến","Networking alumni"],
    rating: 4.7,
    reviews: 84,
    tags: ["Finance", "Audit", "Consulting"],
    plan: "Standard",
    internAfter: 15,
    hiredAfter: 5,
    targetMajors: ["Kế toán","Tài chính","Kinh tế"],
  },
  {
    id: 5,
    company: "Bosch Vietnam",
    shortName: "Bosch",
    color: "from-red-600 to-red-800",
    bg: "bg-red-700",
    industry: "Kỹ thuật & Sản xuất",
    location: "KCN VSIP II, Bình Dương",
    date: "2026-08-02",
    time: "08:30 – 12:00",
    slots: 100,
    registered: 45,
    schools: ["ĐH Bách Khoa","ĐH SPKT","ĐH Công Nghiệp"],
    highlights: ["Tham quan nhà máy ISO","Dây chuyền sản xuất","Kỹ sư Bosch Germany","Cơ hội thực tập"],
    rating: 4.6,
    reviews: 52,
    tags: ["Manufacturing", "IoT", "Automotive"],
    plan: "Premium",
    internAfter: 35,
    hiredAfter: 14,
    targetMajors: ["Cơ khí","Tự động hóa","Điện"],
  },
  {
    id: 6,
    company: "Techcombank",
    shortName: "TCB",
    color: "from-red-500 to-rose-600",
    bg: "bg-red-500",
    industry: "Ngân hàng số & Fintech",
    location: "191 Bà Triệu, Hai Bà Trưng, Hà Nội",
    date: "2026-08-09",
    time: "14:00 – 16:30",
    slots: 60,
    registered: 18,
    schools: ["NEU","ĐH Ngoại thương","HVNH"],
    highlights: ["Fintech Innovation Hub","Demo ứng dụng ngân hàng số","Digital Banking Career","Interview nhanh"],
    rating: 4.7,
    reviews: 73,
    tags: ["Fintech", "Data", "UX Design"],
    plan: "Standard",
    internAfter: 20,
    hiredAfter: 6,
    targetMajors: ["CNTT","Tài chính","Kinh tế số"],
  },
];

const WORKFLOW_STEPS = [
  { num: 1, icon: Building2, title: "Doanh nghiệp tạo Tour", desc: "Điền thông tin, chọn ngành/trường mục tiêu, số lượng sinh viên", who: "employer" },
  { num: 2, icon: Shield, title: "CareerConnect duyệt", desc: "Kiểm tra nội dung, địa điểm, an toàn và phê duyệt", who: "admin" },
  { num: 3, icon: Zap, title: "AI phân phối", desc: "Hệ thống AI tự động chọn trường phù hợp theo ngành, GPA", who: "ai" },
  { num: 4, icon: Bell, title: "Career Center nhận", desc: "Trường thông báo và mở đăng ký cho sinh viên", who: "school" },
  { num: 5, icon: GraduationCap, title: "Sinh viên đăng ký", desc: "Điền MSSV, ngành học, lý do tham gia và nộp đơn", who: "student" },
  { num: 6, icon: CheckCircle, title: "Trường xét duyệt", desc: "Chọn sinh viên theo tiêu chí năm học, GPA", who: "school" },
  { num: 7, icon: Building2, title: "Doanh nghiệp xác nhận", desc: "HR xem danh sách và confirm cuối cùng", who: "employer" },
  { num: 8, icon: QrCode, title: "QR Check-in", desc: "Phát QR ticket cho từng sinh viên khi tham quan", who: "system" },
  { num: 9, icon: MessageSquare, title: "Đánh giá sau tour", desc: "Sinh viên đánh giá nội dung, môi trường, khả năng thực tập", who: "student" },
  { num: 10, icon: TrendingUp, title: "Chuyển đổi → Tuyển dụng", desc: "Tour → Thực tập → Offer Letter — theo dõi toàn bộ funnel", who: "system" },
];

const WHO_COLORS: Record<string, string> = {
  employer: "bg-rose-500",
  admin: "bg-amber-500",
  ai: "bg-purple-500",
  school: "bg-violet-500",
  student: "bg-blue-500",
  system: "bg-teal-500",
};

const PRICING_PLANS = [
  { name: "Basic", price: "5 triệu", period: "/tour", schools: 1, students: 100, color: "border-slate-200", badge: "" },
  { name: "Standard", price: "10 triệu", period: "/tour", schools: 5, students: 300, color: "border-blue-400 ring-2 ring-blue-200", badge: "Phổ biến" },
  { name: "Premium", price: "20 triệu", period: "/tour", schools: 10, students: 500, color: "border-primary ring-2 ring-primary/20", badge: "Hot" },
];

const TOUR_REVIEWS = [
  { name: "Nguyễn Minh Anh", school: "ĐHBK Hà Nội", company: "FPT Software", content: "Tour rất bổ ích! Được gặp trực tiếp các kỹ sư và hiểu rõ môi trường làm việc thực tế. Sau tour mình ứng tuyển ngay và được nhận!", rating: 5, avatar: "N" },
  { name: "Trần Thu Hà", school: "UEH", company: "KPMG Việt Nam", content: "Case study thực tế giúp mình hiểu Big4 làm gì hàng ngày. Nhân viên rất thân thiện và chia sẻ rất nhiều về lộ trình sự nghiệp.", rating: 5, avatar: "T" },
  { name: "Lê Văn Hoàng", school: "ĐH Kinh tế Quốc dân", company: "Techcombank", content: "Fintech Innovation Hub ấn tượng lắm. Xem demo live banking app và biết roadmap sản phẩm — cảm giác được làm việc thật sự ở đây!", rating: 5, avatar: "L" },
];

export default function CompanyTour() {
  const { data: siteFeatures, isLoading: isLoadingFeatures } = useSiteFeatures();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("Tất cả");
  const [selectedTour, setSelectedTour] = useState<typeof MOCK_TOURS[0] | null>(null);
  const [detailTour, setDetailTour] = useState<typeof MOCK_TOURS[0] | null>(null);
  const [registered, setRegistered] = useState<number[]>([]);
  const [formStep, setFormStep] = useState(1);
  const [formData, setFormData] = useState({ mssv: "", name: "", email: "", phone: "", school: "", major: "", year: "", gpa: "", reason: "" });

  const filtered = MOCK_TOURS.filter((t) => {
    const matchSearch = !search || t.company.toLowerCase().includes(search.toLowerCase()) || t.industry.toLowerCase().includes(search.toLowerCase()) || t.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()));
    const matchInd = industry === "Tất cả" || t.industry.includes(industry.replace("Tất cả",""));
    return matchSearch && matchInd;
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (formStep === 1) { setFormStep(2); return; }
    if (!selectedTour) return;
    setRegistered((r) => [...r, selectedTour.id]);
    setSelectedTour(null);
    setFormStep(1);
    setFormData({ mssv: "", name: "", email: "", phone: "", school: "", major: "", year: "", gpa: "", reason: "" });
    toast({ title: "Đăng ký thành công! 🎉", description: `Hồ sơ của bạn đã được gửi tới Career Center. Bạn sẽ nhận thông báo qua email trong 3–5 ngày làm việc.` });
  };

  if (isLoadingFeatures) {
    return <PublicLayout><div className="container mx-auto px-4 py-24"><div className="h-48 bg-slate-100 animate-pulse rounded-2xl" /></div></PublicLayout>;
  }
  if (siteFeatures?.companyTourVisible !== true) {
    return <PublicLayout><div className="container mx-auto px-4 py-24 text-center"><Camera className="w-12 h-12 text-slate-300 mx-auto mb-4" /><h1 className="text-2xl font-bold text-slate-800">Company Tour đang tạm ẩn</h1><p className="text-slate-500 mt-2 mb-6">Chương trình hiện chưa được hiển thị trên website.</p><Button asChild><Link href="/">Về trang chủ</Link></Button></div></PublicLayout>;
  }

  return (
    <PublicLayout>
      {/* ── HERO ── */}
      <section className="bg-gradient-to-br from-slate-950 via-teal-950 to-slate-950 text-white py-20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-teal-500/15 border border-teal-500/30 rounded-full px-4 py-1.5 text-sm text-teal-400 font-medium mb-6">
            <Camera className="w-4 h-4" />
            Campus Engagement Marketplace
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold font-display mb-4 tracking-tight">
            Trải nghiệm thực tế.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400">
              Quyết định vững chắc.
            </span>
          </h1>
          <p className="text-slate-400 text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
            Khám phá môi trường làm việc thực tế tại các doanh nghiệp hàng đầu. Gặp gỡ kỹ sư, HR, CEO — trước khi ứng tuyển.
          </p>

          <div className="flex gap-3 max-w-lg mx-auto mb-10">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                className="pl-10 h-12 w-full bg-white/10 border border-white/20 rounded-2xl text-white placeholder:text-slate-400 text-sm outline-none focus:border-teal-500/60 focus:bg-white/15 transition-all px-4"
                placeholder="Tên công ty, ngành, kỹ năng..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button size="lg" className="bg-teal-500 hover:bg-teal-400 text-white h-12 px-6 rounded-2xl font-semibold shrink-0">
              Tìm tour
            </Button>
          </div>

          {/* Quick stats */}
          <div className="flex flex-wrap justify-center gap-8">
            {[["120+","Tour đã tổ chức"],["50K+","Sinh viên tham gia"],["89%","Hài lòng sau tour"],["Tour→Intern","40% chuyển đổi"]].map(([v, l]) => (
              <div key={l} className="text-center">
                <div className="text-2xl font-extrabold text-white mb-0.5">{v}</div>
                <div className="text-xs text-slate-400">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-16 bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="bg-amber-100 text-amber-700 border-amber-200 mb-3">Quy trình 10 bước</Badge>
            <h2 className="text-3xl md:text-4xl font-extrabold font-display mb-3">Cách CareerConnect vận hành Company Tour</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">Không chỉ là sự kiện đơn lẻ — đây là <strong>Campus Engagement Marketplace</strong> kết nối toàn hệ sinh thái.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            {WORKFLOW_STEPS.map((step, i) => {
              const Icon = step.icon;
              const dotColor = WHO_COLORS[step.who];
              return (
                <div key={i} className="relative">
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 h-full hover:shadow-md transition-all hover:border-teal-200 group">
                    <div className={`w-8 h-8 ${dotColor} rounded-full flex items-center justify-center text-white font-bold text-xs mb-3`}>
                      {step.num}
                    </div>
                    <Icon className="w-5 h-5 text-slate-500 mb-2 group-hover:text-teal-600 transition-colors" />
                    <h3 className="font-bold text-slate-800 text-xs leading-tight mb-1">{step.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{step.desc}</p>
                  </div>
                  {i < WORKFLOW_STEPS.length - 1 && i % 5 !== 4 && (
                    <div className="hidden md:block absolute top-1/2 -right-2 w-4 h-px bg-slate-200 z-10" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap justify-center gap-4 text-xs">
            {[["employer","Doanh nghiệp"],["admin","CareerConnect"],["ai","AI Engine"],["school","Trường học"],["student","Sinh viên"],["system","Hệ thống"]].map(([key, label]) => (
              <div key={key} className="flex items-center gap-1.5">
                <div className={`w-2.5 h-2.5 rounded-full ${WHO_COLORS[key]}`} />
                <span className="text-slate-500">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TOUR LISTINGS ── */}
      <section className="py-12 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row gap-8">
            {/* Sidebar filter */}
            <div className="md:w-64 shrink-0 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-100 p-5">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Filter className="w-4 h-4" />Lọc tour</h3>
                <div className="space-y-1">
                  {INDUSTRIES.map((ind) => (
                    <button key={ind} onClick={() => setIndustry(ind)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all ${industry === ind ? "bg-teal-600 text-white font-semibold" : "text-slate-600 hover:bg-slate-50 hover:text-teal-600"}`}>
                      {ind}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conversion funnel */}
              <div className="bg-gradient-to-br from-teal-600 to-cyan-700 rounded-2xl p-5 text-white">
                <h3 className="font-bold mb-1 text-sm">KPI Chuyển đổi</h3>
                <p className="text-teal-100 text-xs mb-4">Từ Company Tour → Tuyển dụng</p>
                {[["Tour","100 SV","bg-white/30"],["Thực tập","40 SV","bg-white/25"],["Job App","20 SV","bg-white/20"],["Tuyển dụng","10 SV","bg-white/15"]].map(([step, count, bg]) => (
                  <div key={step} className={`${bg} rounded-xl px-3 py-2 mb-2 flex items-center justify-between`}>
                    <span className="text-xs font-medium">{step}</span>
                    <span className="text-xs font-bold">{count}</span>
                  </div>
                ))}
              </div>

              {/* For employers */}
              <div className="bg-white rounded-2xl border border-slate-100 p-5">
                <h3 className="font-bold text-slate-800 mb-2 text-sm">Bạn là doanh nghiệp?</h3>
                <p className="text-xs text-slate-500 mb-3">Tổ chức Company Tour tiếp cận sinh viên chất lượng cao từ các trường đại học hàng đầu.</p>
                <Button size="sm" className="w-full bg-teal-600 hover:bg-teal-500 rounded-xl text-sm">
                  Đăng ký tổ chức tour
                </Button>
              </div>
            </div>

            {/* Main listings */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-extrabold text-xl text-slate-800">{filtered.length} tour sắp diễn ra</h2>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span>Sắp xếp:</span>
                  <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm outline-none bg-white">
                    <option>Ngày sắp tới</option>
                    <option>Còn chỗ nhiều nhất</option>
                    <option>Đánh giá cao nhất</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                {filtered.map((tour) => {
                  const isFull = tour.registered >= tour.slots;
                  const isRegistered = registered.includes(tour.id);
                  const daysLeft = Math.max(0, Math.round((new Date(tour.date).getTime() - Date.now()) / 86400000));
                  const pct = Math.round((tour.registered / tour.slots) * 100);
                  const remaining = tour.slots - tour.registered;

                  return (
                    <div key={tour.id} className="bg-white rounded-3xl border border-slate-100 overflow-hidden hover:shadow-xl transition-all duration-300 group">
                      <div className={`h-1.5 bg-gradient-to-r ${tour.color}`} />
                      <div className="p-5">
                        <div className="flex items-start gap-4">
                          {/* Logo */}
                          <div className={`w-14 h-14 rounded-2xl ${tour.bg} flex items-center justify-center text-white font-extrabold text-lg shrink-0 shadow-md`}>
                            {tour.shortName[0]}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 flex-wrap">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-extrabold text-slate-800 text-lg group-hover:text-teal-700 transition-colors">{tour.company}</h3>
                                  <Badge className={`text-xs ${tour.plan === "Premium" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-blue-100 text-blue-700 border-blue-200"}`}>
                                    {tour.plan}
                                  </Badge>
                                </div>
                                <p className="text-slate-400 text-sm">{tour.industry}</p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                                <span className="font-bold text-slate-800">{tour.rating}</span>
                                <span className="text-xs text-slate-400">({tour.reviews} đánh giá)</span>
                              </div>
                            </div>

                            {/* Meta */}
                            <div className="flex flex-wrap gap-4 mt-2.5 text-sm text-slate-500">
                              <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-teal-500" />
                                {new Date(tour.date).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}
                              </span>
                              <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-teal-500" />{tour.time}</span>
                              <span className="flex items-center gap-1.5 max-w-xs truncate"><MapPin className="w-3.5 h-3.5 text-teal-500 shrink-0" />{tour.location}</span>
                            </div>

                            {/* Tags */}
                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                              {tour.tags.map((tag) => (
                                <span key={tag} className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">{tag}</span>
                              ))}
                            </div>

                            {/* Schools targeting */}
                            <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                              <span className="text-xs text-slate-400 font-medium">Trường mục tiêu:</span>
                              {tour.schools.map((s) => (
                                <span key={s} className="text-xs bg-violet-50 text-violet-700 border border-violet-200 px-2 py-0.5 rounded-full">{s}</span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Highlights */}
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          {tour.highlights.map((h) => (
                            <div key={h} className="flex items-center gap-1.5 text-xs text-slate-600">
                              <CheckCircle className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                              {h}
                            </div>
                          ))}
                        </div>

                        {/* Slots progress + actions */}
                        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                <span className="font-medium">{remaining}</span> chỗ còn lại / {tour.slots} tổng
                              </span>
                              <span className={`font-semibold ${daysLeft <= 7 ? "text-red-500" : "text-slate-400"}`}>
                                {daysLeft > 0 ? `Còn ${daysLeft} ngày` : "Hôm nay!"}
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full transition-all bg-gradient-to-r ${pct >= 90 ? "from-red-500 to-rose-600" : pct >= 70 ? "from-amber-400 to-orange-500" : `${tour.color}`}`}
                                style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button size="sm" variant="ghost" className="h-9 text-slate-500 rounded-xl text-xs"
                              onClick={() => setDetailTour(tour)}>
                              Chi tiết
                            </Button>
                            {isRegistered ? (
                              <Badge className="bg-green-100 text-green-700 border-green-200 px-3 py-1.5">
                                <CheckCircle className="w-3 h-3 mr-1" />Đã đăng ký
                              </Badge>
                            ) : isFull ? (
                              <Badge variant="secondary" className="px-3 py-1.5">Hết chỗ</Badge>
                            ) : (
                              <Button size="sm" className="bg-teal-600 hover:bg-teal-500 h-9 px-5 rounded-xl text-xs font-semibold"
                                onClick={() => { setSelectedTour(tour); setFormStep(1); }}>
                                Đăng ký tham quan →
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Conversion mini KPI */}
                        <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
                          <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3 text-teal-500" />{tour.internAfter} đã thực tập sau tour</span>
                          <span className="flex items-center gap-1"><Briefcase className="w-3 h-3 text-teal-500" />{tour.hiredAfter} được tuyển dụng</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-10">
            <Badge className="bg-rose-100 text-rose-700 border-rose-200 mb-3">Dành cho Doanh nghiệp</Badge>
            <h2 className="text-3xl font-extrabold font-display mb-2">Gói Campus Engagement</h2>
            <p className="text-slate-500">Chọn gói phù hợp để tiếp cận sinh viên chất lượng cao qua hệ thống CareerConnect.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PRICING_PLANS.map((plan) => (
              <div key={plan.name} className={`border-2 ${plan.color} rounded-3xl p-6 relative bg-white hover:shadow-xl transition-all`}>
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full text-white ${plan.name === "Premium" ? "bg-primary" : "bg-blue-500"}`}>{plan.badge}</span>
                  </div>
                )}
                <h3 className="font-extrabold text-xl text-slate-800 mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-extrabold text-slate-900">{plan.price}</span>
                  <span className="text-slate-400 text-sm">{plan.period}</span>
                </div>
                <ul className="space-y-2.5 mb-6">
                  {[
                    `${plan.schools} trường tham gia`,
                    `${plan.students} sinh viên/tour`,
                    "AI phân phối tự động",
                    "Dashboard theo dõi real-time",
                    plan.name !== "Basic" ? "Báo cáo chuyển đổi chi tiết" : null,
                    plan.name === "Premium" ? "Priority support 24/7" : null,
                  ].filter(Boolean).map((feat) => (
                    <li key={feat as string} className="flex items-center gap-2 text-sm text-slate-600">
                      <CheckCircle className="w-4 h-4 text-teal-500 shrink-0" />{feat}
                    </li>
                  ))}
                </ul>
                <Button className={`w-full rounded-2xl ${plan.name === "Basic" ? "variant-outline border-slate-300 text-slate-700 bg-transparent hover:bg-slate-50" : plan.name === "Standard" ? "bg-blue-600 hover:bg-blue-500" : "bg-gradient-to-r from-primary to-rose-600 border-0"}`}>
                  Đăng ký {plan.name}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── REVIEWS ── */}
      <section className="py-16 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold font-display mb-2">Sinh viên nói gì về Company Tour?</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {TOUR_REVIEWS.map((r, i) => (
              <div key={i} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-all">
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: r.rating }).map((_, j) => <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />)}
                </div>
                <p className="text-slate-600 text-sm leading-relaxed mb-4 italic">"{r.content}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm ${["bg-blue-500","bg-rose-500","bg-violet-500"][i]}`}>{r.avatar}</div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">{r.name}</p>
                    <p className="text-xs text-slate-400">{r.school} · Tour {r.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── REGISTRATION MODAL ── */}
      {selectedTour && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className={`bg-gradient-to-r ${selectedTour.color} p-6 text-white`}>
              <div className="flex items-center justify-between mb-3">
                <Badge className="bg-white/20 border-white/30 text-white text-xs">Bước {formStep}/2</Badge>
                <button onClick={() => setSelectedTour(null)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h2 className="text-xl font-extrabold mb-0.5">Đăng ký tham quan</h2>
              <p className="text-white/80 text-sm">{selectedTour.company} · {new Date(selectedTour.date).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}</p>
            </div>

            <form onSubmit={handleRegister} className="p-6 space-y-4">
              {formStep === 1 ? (
                <>
                  <p className="text-sm text-slate-500 font-medium mb-2">Thông tin cá nhân</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">MSSV *</label>
                      <input className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="Ví dụ: B21DCCN001"
                        value={formData.mssv} onChange={(e) => setFormData(d => ({...d, mssv: e.target.value}))} required />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Họ và tên *</label>
                      <input className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="Nguyễn Văn A"
                        value={formData.name} onChange={(e) => setFormData(d => ({...d, name: e.target.value}))} required />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Email *</label>
                      <input type="email" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="email@example.com"
                        value={formData.email} onChange={(e) => setFormData(d => ({...d, email: e.target.value}))} required />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Số điện thoại *</label>
                      <input className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="0901234567"
                        value={formData.phone} onChange={(e) => setFormData(d => ({...d, phone: e.target.value}))} required />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Trường *</label>
                      <select className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors bg-white"
                        value={formData.school} onChange={(e) => setFormData(d => ({...d, school: e.target.value}))} required>
                        <option value="">Chọn trường</option>
                        {selectedTour.schools.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Ngành học *</label>
                      <select className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors bg-white"
                        value={formData.major} onChange={(e) => setFormData(d => ({...d, major: e.target.value}))} required>
                        <option value="">Chọn ngành</option>
                        {selectedTour.targetMajors.map((m) => <option key={m}>{m}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">Năm học *</label>
                      <select className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors bg-white"
                        value={formData.year} onChange={(e) => setFormData(d => ({...d, year: e.target.value}))} required>
                        <option value="">Năm mấy?</option>
                        {["Năm 1","Năm 2","Năm 3","Năm 4","Năm 5"].map((y) => <option key={y}>{y}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 mb-1 block">GPA *</label>
                      <input type="number" step="0.1" min="0" max="4" className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-teal-400 transition-colors" placeholder="Ví dụ: 3.2"
                        value={formData.gpa} onChange={(e) => setFormData(d => ({...d, gpa: e.target.value}))} required />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-slate-500 font-medium mb-2">Lý do muốn tham gia *</p>
                  <textarea
                    className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm outline-none focus:border-teal-400 transition-colors min-h-[140px] resize-none"
                    placeholder="Ví dụ: Em muốn tìm hiểu về môi trường làm việc tại {company}, đặc biệt quan tâm đến mảng AI/ML. Em dự định ứng tuyển vị trí thực tập sau khi tham quan và muốn có trải nghiệm thực tế..."
                    value={formData.reason}
                    onChange={(e) => setFormData(d => ({...d, reason: e.target.value}))}
                    required
                  />
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex gap-2 text-xs text-amber-700">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Hồ sơ sẽ được Career Center của trường xét duyệt. Kết quả thông báo qua email trong <strong>3–5 ngày làm việc</strong>.</span>
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-2">
                {formStep === 2 && (
                  <Button type="button" variant="outline" className="flex-1 rounded-2xl" onClick={() => setFormStep(1)}>← Quay lại</Button>
                )}
                <Button type="submit" className="flex-1 bg-teal-600 hover:bg-teal-500 text-white rounded-2xl font-semibold">
                  {formStep === 1 ? "Tiếp theo →" : "Gửi đăng ký ✓"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DETAIL MODAL ── */}
      {detailTour && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className={`bg-gradient-to-r ${detailTour.color} p-6 text-white`}>
              <div className="flex items-center justify-between mb-3">
                <Badge className="bg-white/20 border-white/30 text-white">{detailTour.plan}</Badge>
                <button onClick={() => setDetailTour(null)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"><X className="w-4 h-4" /></button>
              </div>
              <h2 className="text-2xl font-extrabold mb-1">{detailTour.company}</h2>
              <p className="text-white/80">{detailTour.industry}</p>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                {[
                  [Calendar, "Ngày tổ chức", new Date(detailTour.date).toLocaleDateString("vi-VN", { weekday:"long", day:"2-digit", month:"2-digit", year:"numeric" })],
                  [Clock, "Thời gian", detailTour.time],
                  [MapPin, "Địa điểm", detailTour.location],
                  [Users, "Số chỗ", `${detailTour.slots - detailTour.registered} còn lại / ${detailTour.slots} tổng`],
                ].map(([Icon, label, val]: any) => (
                  <div key={label} className="flex items-start gap-2">
                    <Icon className="w-4 h-4 text-teal-500 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-400">{label}</div>
                      <div className="text-sm font-semibold text-slate-800">{val}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="font-bold text-slate-800 mb-2">Hoạt động trong tour</h3>
                <div className="grid grid-cols-2 gap-2">
                  {detailTour.highlights.map((h) => (
                    <div key={h} className="flex items-center gap-2 bg-teal-50 border border-teal-100 rounded-xl px-3 py-2 text-sm text-teal-700">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />{h}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-bold text-slate-800 mb-2">Trường học tham gia</h3>
                <div className="flex flex-wrap gap-2">
                  {detailTour.schools.map((s) => <span key={s} className="bg-violet-50 border border-violet-200 text-violet-700 text-sm px-3 py-1 rounded-full">{s}</span>)}
                </div>
              </div>

              <div>
                <h3 className="font-bold text-slate-800 mb-2">Ngành học mong muốn</h3>
                <div className="flex flex-wrap gap-2">
                  {detailTour.targetMajors.map((m) => <span key={m} className="bg-blue-50 border border-blue-200 text-blue-700 text-sm px-3 py-1 rounded-full">{m}</span>)}
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4">
                <h3 className="font-bold text-slate-800 mb-2 text-sm">Kết quả từ các tour trước</h3>
                <div className="flex gap-6">
                  <div className="text-center">
                    <div className="text-2xl font-extrabold text-teal-600">{detailTour.internAfter}</div>
                    <div className="text-xs text-slate-400">Sinh viên thực tập</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-extrabold text-rose-600">{detailTour.hiredAfter}</div>
                    <div className="text-xs text-slate-400">Được tuyển dụng</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-extrabold text-amber-600">{detailTour.rating}</div>
                    <div className="text-xs text-slate-400">Điểm đánh giá</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setDetailTour(null)}>Đóng</Button>
                {!registered.includes(detailTour.id) && detailTour.registered < detailTour.slots && (
                  <Button className="flex-1 bg-teal-600 hover:bg-teal-500 rounded-2xl" onClick={() => { setDetailTour(null); setSelectedTour(detailTour); setFormStep(1); }}>
                    Đăng ký tham quan →
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
