import { useState } from "react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BookOpen, Play, Award, Users, Clock, Star,
  Search, Filter, Mic, Monitor, ChevronRight,
  TrendingUp, Lock, CheckCircle, Calendar,
} from "lucide-react";

const CATEGORIES = ["Tất cả", "Lập trình", "Kinh doanh", "Thiết kế", "Kỹ năng mềm", "Tài chính", "Marketing", "Ngoại ngữ"];

const MOCK_COURSES = [
  {
    id: 1, type: "course",
    title: "Machine Learning với Python – Từ cơ bản đến nâng cao",
    provider: "FPT AI Lab",
    category: "Lập trình",
    duration: "32 giờ",
    lessons: 48,
    students: 12400,
    rating: 4.9,
    price: 0,
    level: "Trung cấp",
    certificate: true,
    image: null,
    tags: ["Python", "AI", "ML"],
    popular: true,
  },
  {
    id: 2, type: "course",
    title: "Product Management từ A đến Z – Dành cho PM mới",
    provider: "VNG Academy",
    category: "Kinh doanh",
    duration: "24 giờ",
    lessons: 36,
    students: 8700,
    rating: 4.8,
    price: 599000,
    level: "Cơ bản",
    certificate: true,
    image: null,
    tags: ["Product", "Agile", "Startup"],
    popular: true,
  },
  {
    id: 3, type: "course",
    title: "UI/UX Design: Figma cho người mới bắt đầu",
    provider: "Topica Native",
    category: "Thiết kế",
    duration: "18 giờ",
    lessons: 28,
    students: 15600,
    rating: 4.7,
    price: 0,
    level: "Cơ bản",
    certificate: false,
    image: null,
    tags: ["Figma", "UI", "UX"],
    popular: false,
  },
  {
    id: 4, type: "course",
    title: "Phân tích Dữ liệu với SQL & Power BI",
    provider: "KPMG Academy",
    category: "Tài chính",
    duration: "28 giờ",
    lessons: 40,
    students: 9800,
    rating: 4.8,
    price: 799000,
    level: "Trung cấp",
    certificate: true,
    image: null,
    tags: ["SQL", "Power BI", "Data"],
    popular: true,
  },
  {
    id: 5, type: "course",
    title: "Kỹ năng Thuyết trình & Giao tiếp Chuyên nghiệp",
    provider: "Toastmasters Vietnam",
    category: "Kỹ năng mềm",
    duration: "12 giờ",
    lessons: 20,
    students: 22000,
    rating: 4.9,
    price: 0,
    level: "Cơ bản",
    certificate: true,
    image: null,
    tags: ["Presentation", "Communication", "Leadership"],
    popular: false,
  },
  {
    id: 6, type: "course",
    title: "Digital Marketing: SEO, Google Ads & Meta Ads",
    provider: "Brandsvietnam",
    category: "Marketing",
    duration: "20 giờ",
    lessons: 32,
    students: 7400,
    rating: 4.6,
    price: 499000,
    level: "Cơ bản",
    certificate: true,
    image: null,
    tags: ["SEO", "Google Ads", "Social"],
    popular: false,
  },
];

const MOCK_WEBINARS = [
  {
    id: 1,
    title: "AI trong Tuyển dụng: Cơ hội & Thách thức 2026",
    speaker: "TS. Nguyễn Đức Minh – VinAI Research",
    date: "2026-06-20",
    time: "19:00 – 20:30",
    registered: 1240,
    free: true,
    live: true,
  },
  {
    id: 2,
    title: "Từ Sinh viên đến Senior Engineer trong 3 năm",
    speaker: "Phạm Văn Hùng – Staff Engineer, Shopee",
    date: "2026-06-25",
    time: "20:00 – 21:00",
    registered: 850,
    free: true,
    live: false,
  },
  {
    id: 3,
    title: "Chiến lược đàm phán lương cho fresher & junior",
    speaker: "Lê Thu Hương – HR Director, FPT Software",
    date: "2026-07-02",
    time: "19:30 – 21:00",
    registered: 620,
    free: true,
    live: false,
  },
];

const MOCK_WORKSHOPS = [
  {
    id: 1,
    title: "Hackathon AI Solutions – Build & Deploy trong 24h",
    type: "Hackathon",
    organizer: "VNG & AWS Vietnam",
    date: "2026-07-05 – 07/07",
    location: "Hà Nội & Online",
    slots: 200,
    registered: 145,
    prize: "100 triệu VNĐ",
    tags: ["AI", "Cloud", "Startup"],
  },
  {
    id: 2,
    title: "UX Design Sprint – Thiết kế trong 5 ngày",
    type: "Workshop",
    organizer: "Topica Native",
    date: "2026-07-12 – 16/07",
    location: "TP. Hồ Chí Minh",
    slots: 30,
    registered: 27,
    prize: null,
    tags: ["Design", "UX", "Research"],
  },
  {
    id: 3,
    title: "Bootcamp Data Engineering – 8 tuần thực chiến",
    type: "Bootcamp",
    organizer: "KPMG & Microsoft",
    date: "2026-08-01",
    location: "Hybrid – Hà Nội & Online",
    slots: 50,
    registered: 38,
    prize: null,
    tags: ["Data", "SQL", "Azure"],
  },
];

const MOCK_CERTIFICATES = [
  { id: 1, name: "Chứng chỉ Phân tích Dữ liệu", issuer: "CareerConnect × KPMG", level: "Professional", duration: "6 tháng", recognized: 120 },
  { id: 2, name: "Chứng chỉ AI Engineer", issuer: "CareerConnect × VinAI", level: "Advanced", duration: "8 tháng", recognized: 85 },
  { id: 3, name: "Chứng chỉ Digital Marketing", issuer: "CareerConnect × Google", level: "Beginner", duration: "3 tháng", recognized: 200 },
  { id: 4, name: "Chứng chỉ Product Management", issuer: "CareerConnect × VNG", level: "Professional", duration: "5 tháng", recognized: 95 },
];

const STATS = [
  { value: "200+", label: "Khóa học", icon: BookOpen },
  { value: "50K+", label: "Học viên", icon: Users },
  { value: "85+", label: "Chứng chỉ", icon: Award },
  { value: "4.8/5", label: "Đánh giá trung bình", icon: Star },
];

type Tab = "courses" | "webinars" | "workshops" | "certificates";

export default function LearningHub() {
  const [activeTab, setActiveTab] = useState<Tab>("courses");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tất cả");

  const filtered = MOCK_COURSES.filter((c) => {
    const matchSearch = !search || c.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "Tất cả" || c.category === category;
    return matchSearch && matchCat;
  });

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "courses", label: "Khóa học", icon: BookOpen },
    { id: "webinars", label: "Webinar", icon: Monitor },
    { id: "workshops", label: "Workshop & Hackathon", icon: Mic },
    { id: "certificates", label: "Chứng chỉ", icon: Award },
  ];

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="bg-gradient-to-br from-emerald-800 via-teal-800 to-cyan-900 text-white py-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-300 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-200 rounded-full blur-3xl" />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 rounded-full px-4 py-1.5 text-sm mb-6">
              <BookOpen className="w-4 h-4" />
              <span>Learning Hub – Học để tăng trưởng</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4 leading-tight">
              Nâng tầm kỹ năng.<br />
              <span className="text-emerald-300">Tăng tốc sự nghiệp.</span>
            </h1>
            <p className="text-emerald-100 text-lg mb-8">
              Hơn 200 khóa học, chứng chỉ được công nhận, webinar và workshop từ các chuyên gia hàng đầu Việt Nam.
            </p>
            <div className="flex gap-3 max-w-xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  className="pl-10 bg-white text-slate-900 border-0 h-12 rounded-xl"
                  placeholder="Tìm khóa học, kỹ năng..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button size="lg" className="bg-emerald-500 hover:bg-emerald-400 h-12 px-6 rounded-xl">Tìm</Button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {STATS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="bg-white/10 border border-white/15 rounded-2xl p-4 text-center">
                  <Icon className="w-5 h-5 mx-auto mb-1.5 text-emerald-300" />
                  <div className="text-2xl font-bold">{s.value}</div>
                  <div className="text-xs text-emerald-200">{s.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl mb-6 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap flex-1 justify-center ${
                  activeTab === tab.id ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Courses Tab */}
        {activeTab === "courses" && (
          <div>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-sm border transition-all ${
                    category === cat ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filtered.filter((c) => c.popular).length > 0 && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-lg font-bold text-slate-800">Khóa học phổ biến</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filtered.filter((c) => c.popular).map((course) => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-lg font-bold text-slate-800 mb-4">Tất cả khóa học</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.filter((c) => !c.popular).map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Webinars Tab */}
        {activeTab === "webinars" && (
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-800">Webinar sắp tới</h2>
              <Badge variant="secondary">{MOCK_WEBINARS.length} sự kiện</Badge>
            </div>
            <div className="space-y-4">
              {MOCK_WEBINARS.map((webinar) => (
                <div key={webinar.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                      <Monitor className="w-7 h-7 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-2 mb-2">
                        {webinar.free && <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">Miễn phí</Badge>}
                        {webinar.live && <Badge className="bg-red-100 text-red-600 border-red-200 text-xs">🔴 Sắp phát live</Badge>}
                      </div>
                      <h3 className="font-bold text-slate-800 mb-1">{webinar.title}</h3>
                      <p className="text-sm text-slate-500 mb-3">🎤 {webinar.speaker}</p>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                        <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-emerald-500" />
                          {new Date(webinar.date).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })} · {webinar.time}
                        </span>
                        <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-emerald-500" />{webinar.registered.toLocaleString("vi-VN")} đăng ký</span>
                      </div>
                    </div>
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 shrink-0">
                      Đăng ký
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Past webinars notice */}
            <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
              <p className="text-sm text-slate-500">
                Bạn đã bỏ lỡ? <span className="text-emerald-600 font-medium cursor-pointer">Xem lại 50+ webinar đã qua →</span>
              </p>
            </div>
          </div>
        )}

        {/* Workshops Tab */}
        {activeTab === "workshops" && (
          <div className="max-w-3xl mx-auto">
            <h2 className="text-lg font-bold text-slate-800 mb-5">Workshop & Hackathon sắp tới</h2>
            <div className="space-y-4">
              {MOCK_WORKSHOPS.map((ws) => {
                const pct = Math.round((ws.registered / ws.slots) * 100);
                return (
                  <div key={ws.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all">
                    <div className="flex items-start gap-4">
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 ${ws.type === "Hackathon" ? "bg-orange-50 border border-orange-100" : "bg-emerald-50 border border-emerald-100"}`}>
                        {ws.type === "Hackathon" ? <TrendingUp className="w-7 h-7 text-orange-600" /> : <Mic className="w-7 h-7 text-emerald-600" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap gap-2 mb-2">
                          <Badge variant="outline" className="text-xs">{ws.type}</Badge>
                          {ws.prize && <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">🏆 {ws.prize}</Badge>}
                        </div>
                        <h3 className="font-bold text-slate-800 mb-1">{ws.title}</h3>
                        <p className="text-sm text-slate-500 mb-3">Tổ chức bởi {ws.organizer}</p>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {ws.tags.map((tag) => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-3">
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-emerald-500" />{ws.date}</span>
                          <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-emerald-500" />{ws.location}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <div className="flex justify-between text-xs text-slate-400 mb-1">
                              <span>{ws.registered}/{ws.slots} chỗ</span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 rounded-full">
                              <div className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <Button size="sm" className={`shrink-0 ${pct >= 100 ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-500"}`} disabled={pct >= 100}>
                            {pct >= 100 ? "Hết chỗ" : "Đăng ký"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Certificates Tab */}
        {activeTab === "certificates" && (
          <div>
            <div className="max-w-2xl mx-auto text-center mb-8">
              <h2 className="text-xl font-bold text-slate-800 mb-2">Chứng chỉ được công nhận bởi 500+ doanh nghiệp</h2>
              <p className="text-slate-500">Hoàn thành chương trình học và nhận chứng chỉ uy tín, có giá trị với nhà tuyển dụng hàng đầu Việt Nam.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl mx-auto">
              {MOCK_CERTIFICATES.map((cert) => (
                <div key={cert.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shrink-0">
                      <Award className="w-7 h-7 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{cert.name}</h3>
                      <p className="text-sm text-slate-500">{cert.issuer}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mb-4 text-center">
                    <div className="bg-slate-50 rounded-xl p-2">
                      <div className="text-sm font-semibold text-slate-700">{cert.level}</div>
                      <div className="text-xs text-slate-400">Cấp độ</div>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2">
                      <div className="text-sm font-semibold text-slate-700">{cert.duration}</div>
                      <div className="text-xs text-slate-400">Thời gian</div>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2">
                      <div className="text-sm font-semibold text-emerald-600">{cert.recognized}+</div>
                      <div className="text-xs text-slate-400">DN công nhận</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-1">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                      Công nhận bởi {cert.recognized}+ doanh nghiệp
                    </div>
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 h-8 px-4">
                      Đăng ký học
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

function MapPin({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className ?? "w-4 h-4"}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function CourseCard({ course }: { course: typeof MOCK_COURSES[0] }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all group cursor-pointer">
      <div className="h-32 bg-gradient-to-br from-emerald-400 to-teal-600 relative">
        <div className="absolute inset-0 flex items-center justify-center">
          <BookOpen className="w-12 h-12 text-white/40" />
        </div>
        <div className="absolute top-3 left-3 flex gap-2">
          {course.price === 0 && <Badge className="bg-green-500 text-white border-0 text-xs">Miễn phí</Badge>}
          {course.certificate && <Badge className="bg-amber-500 text-white border-0 text-xs"><Award className="w-3 h-3 mr-1" />Chứng chỉ</Badge>}
        </div>
        <div className="absolute bottom-3 right-3">
          <div className="w-9 h-9 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
            <Play className="w-4 h-4 text-white fill-white ml-0.5" />
          </div>
        </div>
      </div>
      <div className="p-4">
        <Badge variant="outline" className="text-xs mb-2">{course.category}</Badge>
        <h3 className="font-bold text-slate-800 text-sm leading-snug mb-1 line-clamp-2 group-hover:text-emerald-700 transition-colors">{course.title}</h3>
        <p className="text-xs text-slate-500 mb-3">{course.provider}</p>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {course.tags.map((tag) => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.duration} · {course.lessons} bài</span>
          <span className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400 fill-amber-400" />{course.rating}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <Users className="w-3 h-3" />{course.students.toLocaleString("vi-VN")} học viên
          </div>
          <div className="text-sm font-bold text-slate-800">
            {course.price === 0 ? <span className="text-green-600">Miễn phí</span> : `${(course.price / 1000).toFixed(0)}k`}
          </div>
        </div>
        <Button className="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 h-8 text-sm">
          Học ngay
        </Button>
      </div>
    </div>
  );
}
