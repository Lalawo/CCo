import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetCareerFair, getGetCareerFairQueryKey } from "@workspace/api-client-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar, MapPin, Users, ChevronLeft, Building2, Briefcase,
  QrCode, Video, FileText, Clock, Ticket, Mic,
} from "lucide-react";

const MOCK_BOOTHS = [
  { id: 1, company: "FPT Software", industry: "Công nghệ thông tin", jobs: 12, logo: null, tier: "platinum", description: "Tập đoàn phần mềm hàng đầu, tuyển kỹ sư, BA, PM" },
  { id: 2, company: "VNG Corporation", industry: "Game & Technology", jobs: 8, logo: null, tier: "gold", description: "Nhà phát hành game số 1 Việt Nam, tuyển dev, artist" },
  { id: 3, company: "Vingroup", industry: "Tập đoàn đa ngành", jobs: 25, logo: null, tier: "platinum", description: "Cơ hội tại VinAI, VinFast, Vinhomes, VinHealth" },
  { id: 4, company: "KPMG Việt Nam", industry: "Kiểm toán & Tư vấn", jobs: 6, logo: null, tier: "gold", description: "Big4 kiểm toán, tuyển auditor, consultant" },
  { id: 5, company: "Techcombank", industry: "Ngân hàng & Fintech", jobs: 10, logo: null, tier: "silver", description: "Ngân hàng số hàng đầu, tuyển IT, Finance" },
  { id: 6, company: "Masan Group", industry: "FMCG & Thực phẩm", jobs: 15, logo: null, tier: "silver", description: "Tập đoàn tiêu dùng, tuyển Sales, Marketing, Supply Chain" },
  { id: 7, company: "NTT Data Vietnam", industry: "Công nghệ thông tin", jobs: 9, logo: null, tier: "gold", description: "Công ty IT Nhật Bản, tuyển developer Bridge SE" },
  { id: 8, company: "Bosch Vietnam", industry: "Kỹ thuật & Manufacturing", jobs: 7, logo: null, tier: "silver", description: "Tập đoàn công nghệ Đức, tuyển kỹ sư cơ điện tử" },
];

const MOCK_SCHEDULE = [
  { time: "08:00 – 08:30", event: "Đón tiếp và check-in", type: "checkin" },
  { time: "08:30 – 09:00", event: "Lễ khai mạc & phát biểu", type: "ceremony" },
  { time: "09:00 – 11:00", event: "Phiên giao lưu doanh nghiệp – sinh viên (Sảnh A)", type: "main" },
  { time: "09:30 – 10:30", event: "Livestream: \"AI và tương lai nghề nghiệp\" – FPT AI Lab", type: "livestream" },
  { time: "10:30 – 11:30", event: "Workshop: Viết CV chinh phục nhà tuyển dụng", type: "workshop" },
  { time: "11:00 – 12:00", event: "Panel Talk: Startup & Cơ hội cho sinh viên", type: "main" },
  { time: "12:00 – 13:30", event: "Nghỉ trưa", type: "break" },
  { time: "13:30 – 15:30", event: "Phiên phỏng vấn nhanh 1:1 với doanh nghiệp", type: "main" },
  { time: "14:00 – 15:00", event: "Livestream: Chia sẻ kinh nghiệm từ KPMG & Techcombank", type: "livestream" },
  { time: "15:30 – 16:30", event: "Trao giải & Tổng kết", type: "ceremony" },
];

const TIER_CONFIG = {
  platinum: { label: "Platinum", className: "bg-slate-800 text-white", border: "border-slate-300" },
  gold: { label: "Gold", className: "bg-amber-500 text-white", border: "border-amber-300" },
  silver: { label: "Silver", className: "bg-slate-400 text-white", border: "border-slate-200" },
};

const TYPE_CONFIG: Record<string, { color: string; icon: React.ElementType }> = {
  checkin: { color: "text-green-600 bg-green-50", icon: QrCode },
  ceremony: { color: "text-violet-600 bg-violet-50", icon: Ticket },
  main: { color: "text-blue-600 bg-blue-50", icon: Users },
  livestream: { color: "text-red-600 bg-red-50", icon: Video },
  workshop: { color: "text-orange-600 bg-orange-50", icon: Mic },
  break: { color: "text-slate-500 bg-slate-50", icon: Clock },
};

function queryErrorMessage(error: unknown) {
  if (error instanceof Error) {
    const status = "status" in error ? (error as Error & { status?: number }).status : undefined;
    if (status === 401) return "Cần đăng nhập để xem thông tin này. " + error.message;
    if (status === 403) return "Bạn không có quyền xem thông tin này. " + error.message;
    return error.message;
  }
  return "Vui lòng thử lại sau.";
}

export default function CareerFairDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<"booths" | "schedule" | "qr" | "cv">("booths");
  const [boothFilter, setBoothFilter] = useState("Tất cả");

  const fairId = Number(id);
  const { data: fair, isLoading, isError, error } = useGetCareerFair(fairId, {
    query: { queryKey: getGetCareerFairQueryKey(fairId), enabled: Number.isFinite(fairId) },
  });
  const fairDate = fair?.startDate ? new Date(fair.startDate).toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }) : "";

  const industries = ["Tất cả", ...Array.from(new Set(MOCK_BOOTHS.map((b) => b.industry)))];
  const filteredBooths = boothFilter === "Tất cả" ? MOCK_BOOTHS : MOCK_BOOTHS.filter((b) => b.industry === boothFilter);

  const TABS = [
    { id: "booths", label: "Gian hàng", icon: Building2 },
    { id: "schedule", label: "Lịch trình", icon: Calendar },
    { id: "qr", label: "QR Check-in", icon: QrCode },
    { id: "cv", label: "Nộp CV", icon: FileText },
  ] as const;

  if (isLoading) {
    return <PublicLayout><div className="container mx-auto px-4 py-16"><div className="h-64 bg-slate-100 animate-pulse rounded-2xl" /></div></PublicLayout>;
  }

  if (isError || !fair) {
    return <PublicLayout><div role="alert" className="container mx-auto px-4 py-20 text-center"><p>{isError ? "Không thể tải thông tin sự kiện." : "Không tìm thấy sự kiện."}</p>{isError && <p className="text-sm text-red-700 mt-2">{queryErrorMessage(error)}</p>}<Button variant="outline" className="mt-5" onClick={() => navigate("/career-fair")}>Quay lại danh sách</Button></div></PublicLayout>;
  }

  return (
    <PublicLayout>
      {/* Hero */}
      <div className="bg-gradient-to-br from-orange-600 via-red-600 to-rose-700 text-white py-10">
        <div className="container mx-auto px-4">
          <button onClick={() => navigate("/career-fair")} className="flex items-center gap-1.5 text-orange-200 hover:text-white text-sm mb-5 transition-colors">
            <ChevronLeft className="w-4 h-4" />
            Career Fairs
          </button>
          <div className="flex flex-col md:flex-row items-start gap-6">
            <div className="flex-1">
              <div className="flex flex-wrap gap-2 mb-3">
                <Badge className="bg-white/20 text-white border-white/30">Sự kiện</Badge>
                <Badge className="bg-amber-100 text-amber-900 border-amber-300">DEMO · gian hàng, lịch và thao tác bên dưới là minh họa</Badge>
              </div>
              <h1 className="text-3xl md:text-4xl font-display font-bold mb-3">{fair.name}</h1>
              <div className="flex flex-wrap items-center gap-5 text-orange-100 text-sm mb-6">
                {fairDate && <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />{fairDate}{fair.endDate !== fair.startDate ? ` – ${new Date(fair.endDate).toLocaleDateString("vi-VN")}` : ""}</span>}
                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{fair.location}</span>
                {fair.companyCount != null && <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4" />{fair.companyCount} doanh nghiệp</span>}
                {fair.attendeeCount != null && <span className="flex items-center gap-1.5"><Users className="w-4 h-4" />{fair.attendeeCount.toLocaleString("vi-VN")} người tham dự</span>}
              </div>
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" className="border-white/40 text-white hover:bg-white/15" onClick={() => setActiveTab("qr")}>
                  <QrCode className="w-4 h-4 mr-2" />
                  Xem check-in DEMO
                </Button>
                <Button variant="outline" className="border-white/40 text-white hover:bg-white/15" onClick={() => setActiveTab("cv")}>
                  <FileText className="w-4 h-4 mr-2" />
                  Xem nộp CV DEMO
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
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

        <div role="note" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          DEMO: gian hàng và lịch trình không đến từ API sự kiện; check-in và gửi CV chưa được tích hợp, không có dữ liệu nào được ghi nhận.
        </div>

        {/* Booths Tab */}
        {activeTab === "booths" && (
          <div>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
              {industries.map((ind) => (
                <button
                  key={ind}
                  onClick={() => setBoothFilter(ind)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-sm border transition-all ${
                    boothFilter === ind ? "bg-orange-600 text-white border-orange-600" : "bg-white text-slate-600 border-slate-200 hover:border-orange-400"
                  }`}
                >
                  {ind}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredBooths.map((booth) => {
                const tier = TIER_CONFIG[booth.tier as keyof typeof TIER_CONFIG];
                return (
                  <div key={booth.id} className={`bg-white rounded-2xl border-2 ${tier.border} shadow-sm p-5 hover:shadow-md transition-all`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-slate-400" />
                      </div>
                      <Badge className={`${tier.className} text-xs`}>{tier.label}</Badge>
                    </div>
                    <h3 className="font-bold text-slate-800 text-sm mb-1">{booth.company}</h3>
                    <p className="text-xs text-slate-400 mb-2">{booth.industry}</p>
                    <p className="text-xs text-slate-500 mb-3 line-clamp-2">{booth.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-xs text-orange-600 font-semibold">
                        <Briefcase className="w-3.5 h-3.5" />
                        {booth.jobs} vị trí
                      </span>
                      <Button size="sm" variant="outline" className="h-7 text-xs px-3" disabled>
                        DEMO · Chưa tích hợp
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === "schedule" && (
          <div className="max-w-2xl mx-auto">
            <h2 className="text-lg font-bold text-slate-800 mb-5">Lịch trình sự kiện</h2>
            <div className="space-y-3">
              {MOCK_SCHEDULE.map((item, i) => {
                const cfg = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.main;
                const Icon = cfg.icon;
                return (
                  <div key={i} className="flex gap-4 items-start bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cfg.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-slate-400 font-mono">{item.time}</p>
                      <p className="text-sm font-medium text-slate-700 mt-0.5">{item.event}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* QR Check-in Tab */}
        {activeTab === "qr" && (
          <div className="max-w-md mx-auto text-center">
            <div className="bg-white rounded-3xl border border-slate-100 shadow-lg p-8">
              <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <QrCode className="w-10 h-10 text-orange-500" />
              </div>
              <Badge className="mb-3 bg-amber-100 text-amber-900 border-amber-300">DEMO</Badge>
              <h2 className="text-xl font-bold text-slate-800 mb-2">Check-in chưa được tích hợp</h2>
              <p className="text-slate-500 text-sm mb-6">Không có mã QR thật và thao tác check-in chưa ghi nhận dữ liệu.</p>
              <Button disabled className="w-full">Check-in hiện chưa khả dụng</Button>
            </div>
          </div>
        )}

        {/* CV Submit Tab */}
        {activeTab === "cv" && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-3xl border border-slate-100 shadow-lg p-8">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-8 h-8 text-orange-600" />
                </div>
                <Badge className="mb-3 bg-amber-100 text-amber-900 border-amber-300">DEMO</Badge>
                <h2 className="text-xl font-bold text-slate-800 mb-1">Gửi CV chưa được tích hợp</h2>
                <p className="text-sm text-slate-500">Chưa thể gửi CV cho doanh nghiệp từ trang này; không có tệp nào được tải lên.</p>
              </div>
              <Button disabled className="w-full">Gửi CV hiện chưa khả dụng</Button>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
