import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useListInternships, getListInternshipsQueryKey } from "@workspace/api-client-react";
import { GraduationCap, MapPin, Search, Clock, DollarSign, BookOpen, SlidersHorizontal, Bookmark, Briefcase, ArrowRight, Building2, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import PublicLayout from "@/components/layout/PublicLayout";

const DURATIONS = ["1 - 2 tháng", "3 - 4 tháng", "5 - 6 tháng", "Trên 6 tháng"];
const INDUSTRIES = ["Công nghệ thông tin", "Tài chính - Ngân hàng", "Marketing & Truyền thông", "Kế toán - Kiểm toán", "Thương mại điện tử"];

function getInitialSearch() {
  const params = new URLSearchParams(window.location.search);
  return params.get("q")?.trim() || params.get("search")?.trim() || "";
}

export default function Internships() {
  const [keyword, setKeyword] = useState(getInitialSearch);
  const search = keyword.trim();
  const params = { search: search || undefined, limit: 100 };
  const { data: internships = [], isLoading, isError, error } = useListInternships(params, {
    query: { queryKey: getListInternshipsQueryKey(params) },
  });
  const filteredInternships = useMemo(() => {
    if (!search) return internships;
    const term = search.toLocaleLowerCase();
    return internships.filter(internship =>
      [internship.title, internship.companyName, internship.province, internship.location, internship.industry]
        .some(value => value?.toLocaleLowerCase().includes(term)),
    );
  }, [internships, search]);

  return (
    <PublicLayout>
      <div className="bg-[#e9ede3] py-12 text-[#243d36]">
        <div className="container mx-auto px-4">
          <Badge className="mb-4 border-[#c9d5c7] bg-[#f5f6ef] text-[#486d60]">Danh mục công khai</Badge>
          <h1 className="mb-2 font-display text-4xl font-bold tracking-tight">Thực tập việc làm</h1>
          <p className="mb-8 max-w-2xl text-[#617168]">Các vị trí thực tập hiện có trong danh mục, dành cho người muốn khám phá trải nghiệm công việc.</p>
          <form onSubmit={event => event.preventDefault()} className="flex max-w-3xl flex-col items-center gap-2 rounded-2xl border border-[#d9d6ca] bg-[#fbfaf6] p-2 shadow-[0_18px_45px_-30px_rgba(22,57,52,.42)] sm:flex-row">
            <div className="flex-1 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-50 w-full">
              <Search className="w-4 h-4 shrink-0 text-[#728078]" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Vị trí thực tập, ngành nghề..."
                className="w-full bg-transparent text-sm text-[#263e37] outline-none placeholder:text-[#92958c]"
              />
            </div>
            <div className="flex-1 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-50 w-full">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <input type="text" placeholder="Thành phố" className="w-full outline-none bg-transparent text-slate-800 text-sm placeholder:text-slate-400" />
            </div>
            <Button type="submit" className="w-full shrink-0 rounded-xl bg-[#176b60] px-8 text-white hover:bg-[#12584f] sm:w-auto">Tìm kiếm</Button>
          </form>
          <div className="flex flex-wrap gap-2 mt-5">
            {["Thực tập CNTT", "Marketing", "Tài chính", "Kế toán", "Thiết kế"].map((tag) => (
              <button key={tag} onClick={() => setKeyword(tag)} className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-full transition-colors border border-white/20">
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pt-8">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#9bbba7] bg-[#edf2eb] p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#176b60] text-white"><Briefcase className="h-5 w-5" /></div>
              <div>
                <Badge className="mb-2 border-[#c6d8c8] bg-[#f7f7ef] text-[#486d60]">Danh mục hiện tại</Badge>
                <h2 className="text-lg font-bold text-[#293f38]">Thực tập việc làm</h2>
                <p className="text-sm text-slate-600 mt-1">Sinh viên ứng tuyển vào vị trí thực tế tại doanh nghiệp để tích lũy kinh nghiệm, nhận trợ cấp và phát triển thành nhân sự chính thức.</p>
              </div>
            </div>
          </div>
          <Link href="/thuc-tap/tot-nghiep" className="group rounded-2xl border border-[#e3e0d7] bg-[#fbfaf6] p-5 transition-all hover:border-[#9bbba7] hover:shadow-md">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8eee5] text-[#397468]"><GraduationCap className="h-5 w-5" /></div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-[#293f38] group-hover:text-[#176b60]">Thực tập làm đề án tốt nghiệp</h2>
                <p className="text-sm text-slate-600 mt-1">Dành cho sinh viên muốn gắn trải nghiệm doanh nghiệp với đề án tốt nghiệp; nội dung và quy trình tùy theo chương trình.</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#397468]">Xem track riêng <ArrowRight className="h-4 w-4" /></span>
              </div>
            </div>
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-4 w-4 text-[#548174]" />Sinh viên tìm hiểu</span>
          <ArrowRight className="w-3.5 h-3.5" />
          <span className="inline-flex items-center gap-1.5"><Building2 className="h-4 w-4 text-[#548174]" />Doanh nghiệp tuyển chọn</span>
          <ArrowRight className="w-3.5 h-3.5" />
          <span className="inline-flex items-center gap-1.5"><School className="h-4 w-4 text-[#548174]" />Trường học</span>
        </div>
        <p className="mt-3 text-center text-xs leading-5 text-[#788078]">Thông tin lấy từ danh mục hiện có; hồ sơ hiển thị không đồng nghĩa cơ hội đã được xác minh.</p>
      </div>

      <div className="container mx-auto px-4 py-10 flex gap-8">
        <aside className="w-72 hidden lg:block shrink-0">
          <div className="sticky top-20 space-y-4">
            <div className="bg-white rounded-2xl border p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <SlidersHorizontal className="w-4 h-4 text-[#548174]" />
                <h3 className="font-bold text-sm">Bộ lọc</h3>
              </div>
              <p className="text-xs text-slate-500 mb-4">Hiện chỉ có bộ lọc từ khóa hoạt động. Bộ lọc chi tiết chưa được hỗ trợ.</p>
              <div className="space-y-6">
                <div>
                  <h4 className="font-semibold text-sm mb-3 text-slate-700">Thời gian thực tập</h4>
                  <div className="space-y-2.5">
                    {DURATIONS.map((d) => (
                      <label key={d} className="flex items-center gap-3 cursor-pointer group">
                         <Checkbox disabled />
                        <span className="text-sm text-slate-600 group-hover:text-slate-900">{d}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="border-t pt-5">
                  <h4 className="font-semibold text-sm mb-3 text-slate-700">Ngành nghề</h4>
                  <div className="space-y-2.5">
                    {INDUSTRIES.map((ind) => (
                      <label key={ind} className="flex items-center gap-3 cursor-pointer group">
                         <Checkbox disabled />
                        <span className="text-sm text-slate-600 group-hover:text-slate-900">{ind}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-[#d9d6ca] bg-[#f2f0e8] p-5">
              <BookOpen className="mb-3 h-8 w-8 text-[#548174]" />
              <h4 className="font-bold text-sm text-slate-800 mb-2">Chuẩn bị cho thực tập</h4>
              <p className="text-xs text-slate-600 leading-relaxed">Hoàn thiện CV, viết thư xin việc chuyên nghiệp với sự hỗ trợ của CareerConnect.</p>
              <Button size="sm" variant="outline" className="mt-3 w-full border-[#b7cbbd] text-[#397468] hover:bg-[#e8eee5]">Tạo CV miễn phí</Button>
            </div>
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-5">
            <p className="text-sm text-slate-500">
              Tìm thấy <span className="font-semibold text-slate-800">{filteredInternships.length}</span> vị trí thực tập
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-2xl"/>)}</div>
          ) : isError ? (
            <div role="alert" className="py-20 text-center bg-white rounded-2xl border text-red-700">
              <p>Không thể tải danh sách thực tập.</p>
              <p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInternships.map((internship) => (
                <Link key={internship.id} href={`/thuc-tap/${internship.id}`} className="block group">
                  <div className="rounded-2xl border border-[#e3e0d7] bg-[#fbfaf6] p-5 transition-all duration-200 hover:border-[#a9c0b0] hover:shadow-md">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#d6e0d5] bg-[#e8eee5]">
                        <GraduationCap className="h-7 w-7 text-[#397468]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2 mb-1 flex-wrap">
                          <h3 className="text-base font-bold text-[#293f38] transition-colors group-hover:text-[#176b60]">{internship.title}</h3>
                          {internship.stipend != null && <Badge className="border-[#c9d5c7] bg-[#edf2eb] text-[#486d60] text-xs">Có thông tin trợ cấp</Badge>}
                        </div>
                        <p className="text-slate-500 text-sm mb-3">{internship.companyName}</p>
                        <div className="flex flex-wrap gap-2">
                          <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-50 border px-2.5 py-1 rounded-lg">
                            <MapPin className="w-3 h-3" />{internship.province}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-50 border px-2.5 py-1 rounded-lg">
                            <Clock className="w-3 h-3" />{internship.duration}
                          </span>
                          <span className="text-xs text-slate-600 bg-slate-50 border px-2.5 py-1 rounded-lg">{internship.industry}</span>
                          {internship.stipend != null && (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[#c9d5c7] bg-[#edf2eb] px-2.5 py-1 text-xs font-medium text-[#486d60]">
                              <DollarSign className="w-3 h-3" />{internship.stipend.toLocaleString("vi-VN")} đ
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                        <Button size="sm" className="w-full rounded-xl bg-[#176b60] text-white hover:bg-[#12584f] sm:w-auto">Ứng tuyển</Button>
                        <button className="p-2 rounded-lg border hover:bg-slate-50 transition-colors">
                          <Bookmark className="w-4 h-4 text-slate-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
              {filteredInternships.length === 0 && (
                <div className="rounded-2xl border border-[#e3e0d7] bg-[#fbfaf6] py-24 text-center">
                  <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="font-semibold text-slate-700 mb-2">Không có vị trí thực tập nào</h3>
                  <p className="text-slate-400 text-sm">Thử thay đổi từ khóa hoặc bộ lọc.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
