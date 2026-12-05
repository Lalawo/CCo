import { useState } from "react";
import { Link } from "wouter";
import { useListCareerFairs, getListCareerFairsQueryKey } from "@workspace/api-client-react";
import { Calendar, MapPin, Building2, Users, Clock, ArrowRight, Sparkles, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PublicLayout from "@/components/layout/PublicLayout";

const FAIR_COLORS = [
  { bar: "from-primary to-rose-600", icon: "bg-primary/10 text-primary" },
  { bar: "from-blue-500 to-indigo-600", icon: "bg-blue-100 text-blue-600" },
  { bar: "from-emerald-500 to-teal-600", icon: "bg-emerald-100 text-emerald-600" },
  { bar: "from-violet-500 to-purple-600", icon: "bg-violet-100 text-violet-600" },
];

function formatDate(dateStr: string | undefined | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function CareerFairs() {
  const params = new URLSearchParams(window.location.search);
  const [keyword, setKeyword] = useState(params.get("q")?.trim() || params.get("search")?.trim() || "");
  const { data: fairs, isLoading, isError, error } = useListCareerFairs({
    query: { queryKey: getListCareerFairsQueryKey() },
  });
  const linkedProvince = new URLSearchParams(window.location.search).get("province");
  const term = keyword.trim().toLocaleLowerCase();
  const visibleFairs = fairs?.filter(fair =>
    (!linkedProvince || fair.location.toLocaleLowerCase().includes(linkedProvince.toLocaleLowerCase())) &&
    (!term || [fair.name, fair.location, fair.description].some(value => value?.toLocaleLowerCase().includes(term))),
  );
  const companyTotal = visibleFairs?.every(fair => fair.companyCount != null)
    ? visibleFairs.reduce((total, fair) => total + (fair.companyCount ?? 0), 0)
    : null;
  const attendeeTotal = visibleFairs?.every(fair => fair.attendeeCount != null)
    ? visibleFairs.reduce((total, fair) => total + (fair.attendeeCount ?? 0), 0)
    : null;

  return (
    <PublicLayout>
      {/* Hero */}
      <div className="bg-gradient-to-br from-orange-900 via-rose-900 to-slate-900 text-white py-12">
        <div className="container mx-auto px-4 text-center">
          <Badge className="mb-4 bg-orange-400/20 text-orange-300 border-orange-400/30">
            <Sparkles className="w-3 h-3 mr-1" />
            Sự kiện nổi bật
          </Badge>
          <h1 className="text-4xl font-bold font-display mb-2">Ngày hội việc làm</h1>
          <p className="text-orange-200 mb-6 max-w-2xl mx-auto">
            Gặp gỡ trực tiếp nhà tuyển dụng, nộp CV và nhận phỏng vấn ngay tại sự kiện. Cơ hội không thể bỏ lỡ!
          </p>
          <form onSubmit={event => event.preventDefault()} className="flex items-center max-w-2xl mx-auto bg-white rounded-xl p-1.5 mb-7">
            <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
            <input value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Tìm sự kiện hoặc địa điểm" className="w-full bg-transparent text-slate-800 outline-none px-3 py-2 text-sm" />
            <Button type="submit" className="rounded-lg">Tìm kiếm</Button>
          </form>
          <div className="flex justify-center gap-8 text-center">
            <div>
              <p className="text-3xl font-bold">{visibleFairs?.length ?? 0}</p>
              <p className="text-orange-300 text-sm">Sự kiện</p>
            </div>
            <div className="w-px bg-white/20" />
            <div>
              <p className="text-3xl font-bold">{companyTotal == null ? "—" : companyTotal.toLocaleString("vi-VN")}</p>
              <p className="text-orange-300 text-sm">Doanh nghiệp</p>
            </div>
            <div className="w-px bg-white/20" />
            <div>
              <p className="text-3xl font-bold">{attendeeTotal == null ? "—" : attendeeTotal.toLocaleString("vi-VN")}</p>
              <p className="text-orange-300 text-sm">Người tham dự</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold font-display">Sự kiện trong dữ liệu</h2>
            <p className="text-slate-500 text-sm mt-1">Thông tin sự kiện do API cung cấp.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1,2,3,4].map(i => <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-2xl" />)}
          </div>
        ) : isError ? (
          <div role="alert" className="text-center py-16 bg-white rounded-2xl border text-red-700">
            <p className="font-semibold">Không thể tải danh sách sự kiện.</p>
            <p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleFairs?.map((fair, i) => {
              const colors = FAIR_COLORS[i % FAIR_COLORS.length];
              const statusLabel = fair.status === "active" ? "Đang diễn ra" : fair.status === "upcoming" ? "Sắp diễn ra" : fair.status;
              return (
                <div key={fair.id} className="border rounded-2xl overflow-hidden bg-white hover:shadow-xl transition-all duration-300 group flex flex-col">
                  <div className={`h-2 bg-gradient-to-r ${colors.bar}`} />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-start justify-between mb-4">
                      <Badge className={
                        fair.status === "active"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-blue-50 text-blue-700 border-blue-200"
                      }>
                        {statusLabel}
                      </Badge>
                      <div className={`w-11 h-11 rounded-xl ${colors.icon} flex items-center justify-center shrink-0`}>
                        <Calendar className="w-5 h-5" />
                      </div>
                    </div>

                    <h3 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors leading-snug">{fair.name}</h3>
                    {fair.description && (
                      <p className="text-slate-500 text-sm mb-4 line-clamp-2 leading-relaxed">{fair.description}</p>
                    )}

                    <div className="space-y-2.5 mb-5 mt-auto">
                      <div className="flex items-start gap-2 text-sm text-slate-600">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{fair.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{formatDate(fair.startDate)}{fair.endDate && fair.endDate !== fair.startDate ? ` – ${formatDate(fair.endDate)}` : ""}</span>
                      </div>
                    </div>

                    <div className="border-t pt-4 flex items-center justify-between">
                      <div className="flex gap-4 text-sm">
                        {fair.companyCount != null && <div className="flex items-center gap-1.5 text-slate-600">
                          <Building2 className="w-4 h-4 text-slate-400" />
                          <span className="font-medium">{fair.companyCount}</span> DN
                        </div>}
                        {fair.attendeeCount != null && <div className="flex items-center gap-1.5 text-slate-600">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span className="font-medium">{fair.attendeeCount.toLocaleString("vi-VN")}</span> người
                        </div>}
                      </div>
                      <Button asChild size="sm" className={`rounded-xl bg-gradient-to-r ${colors.bar} border-0 gap-1.5`}>
                        <Link href={`/career-fair/${fair.id}`}>Xem chi tiết <ArrowRight className="w-3.5 h-3.5" /></Link>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!isLoading && !isError && visibleFairs?.length === 0 && <div className="mt-6 text-center py-16 bg-white rounded-2xl border text-slate-600">Không tìm thấy sự kiện phù hợp.</div>}

        {/* Tips section */}
        <div className="mt-12 bg-gradient-to-br from-slate-50 to-blue-50 rounded-2xl border border-blue-200 p-8">
          <h3 className="font-bold text-lg mb-4">💡 Mẹo tham gia Ngày hội việc làm hiệu quả</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { title: "Chuẩn bị CV", desc: "In nhiều bản CV, chuẩn bị portfolio và thư giới thiệu bản thân ngắn gọn." },
              { title: "Nghiên cứu trước", desc: "Tìm hiểu về các doanh nghiệp tham gia để có câu hỏi thông minh cho nhà tuyển dụng." },
              { title: "Trang phục chuyên nghiệp", desc: "Ăn mặc gọn gàng, lịch sự tạo ấn tượng tốt ngay từ lần gặp đầu tiên." },
            ].map((tip, i) => (
              <div key={i} className="bg-white rounded-xl p-4 border">
                <h4 className="font-semibold text-sm mb-1.5">{tip.title}</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{tip.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
