import { useEffect, useState } from "react";
import BrandAvatar from "@/components/public/BrandAvatar";
import SchoolCover from "@/components/public/SchoolCover";
import { Link } from "wouter";
import { useListSchools, getListSchoolsQueryKey } from "@workspace/api-client-react";
import { GraduationCap, MapPin, Search, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import PublicLayout from "@/components/layout/PublicLayout";
import ScrollRow from "@/components/public/ScrollRow";
import SchoolFilterSelects from "@/components/schools/SchoolFilterSelects";
import { LEVELS, NO_FILTER, filterSchools, options } from "@/lib/school-classification";
import PageHero, { heroButton, heroField } from "@/components/public/PageHero";

/** Cards shown at once; the directory has hundreds of schools and rendering all of them makes an endless page on phones. */
const PAGE_SIZE = 12;

function getInitialSearch() {
  const params = new URLSearchParams(window.location.search);
  return params.get("q")?.trim() || params.get("search")?.trim() || "";
}

export default function Schools() {
  const [keyword, setKeyword] = useState(getInitialSearch);
  const [filter, setFilter] = useState(NO_FILTER);

  const [shown, setShown] = useState(PAGE_SIZE);
  useEffect(() => setShown(PAGE_SIZE), [keyword, filter]);

  const params = { search: keyword.trim() || undefined };
  const { data: found = [], isLoading, isError, error } = useListSchools(params, {
    query: { queryKey: getListSchoolsQueryKey(params) },
  });
  const schools = filterSchools(found, filter);
  const levels = options(found, filter, "level");
  const filtered = Object.values(filter).some(Boolean);

  return (
    <PublicLayout>
      <PageHero
        containerClassName="container mx-auto px-4"
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Tuyển sinh", href: "/tuyen-sinh" }, { label: "Trường học" }]}
        eyebrow="Danh mục công khai"
        title="Trường học"
        description="Tìm trường theo tên, mã trường hoặc địa điểm. Thông tin hiển thị theo dữ liệu hiện có trong danh mục."
      >
        <form onSubmit={event => event.preventDefault()} className="flex max-w-2xl gap-2" role="search">
          <label className="relative flex-1">
            <span className="sr-only">Tên trường</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tên hoặc mã trường…" className={`${heroField} pl-9`} />
          </label>
          <button type="submit" className={heroButton}>Tìm kiếm</button>
        </form>
        <p className="mt-3 max-w-2xl text-xs leading-5 text-white/55">Việc xuất hiện trong danh mục không đồng nghĩa hồ sơ hoặc thông tin tuyển sinh đã được CareerConnect xác minh.</p>
      </PageHero>

      <div className="container mx-auto px-4 py-6 sm:py-10">
        <ScrollRow className="-mx-4 mb-4 gap-2 px-4 sm:mx-0 sm:px-0">
          {["", ...LEVELS].map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={filter.level === level}
              onClick={() => setFilter({ ...filter, level })}
              className={`min-h-11 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                filter.level === level
                  ? "bg-[#141d2f] text-white shadow-sm"
                  : "border border-[#dfe3ea] bg-white text-[#475467] hover:border-[#c51e4b] hover:text-[#bd1e46]"
              }`}
            >
              {level || "Tất cả"} ({(level ? levels.find((option) => option.value === level)?.count ?? 0 : levels.reduce((sum, option) => sum + option.count, 0)).toLocaleString("vi-VN")})
            </button>
          ))}
        </ScrollRow>
        <div className="mb-6 flex flex-wrap items-end gap-3">
          <SchoolFilterSelects schools={found} filter={filter} onChange={setFilter} />
          {filtered && <Button variant="ghost" className="h-11 text-[#bd1e46]" onClick={() => setFilter(NO_FILTER)}>Xóa bộ lọc</Button>}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-96 bg-slate-100 animate-pulse rounded-2xl" />)}
          </div>
        ) : isError ? (
          <div role="alert" className="rounded-2xl border border-[#e6e8ed] bg-[#ffffff] py-16 text-center text-[#94553e]">
            <p className="font-semibold">Không thể tải danh sách trường.</p>
            <p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <p className="text-sm text-slate-500">
                <span className="font-semibold text-[#141d2f]">{schools.length}</span> kết quả trong danh mục
              </p>
              <p className="mt-1 text-xs text-[#7b847b]">Dữ liệu danh mục có thể chưa được xác minh.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {schools.slice(0, shown).map((school, i) => (
                <Link key={school.id} href={`/truong-hoc/${school.id}`} className="group block">
                  <div className="overflow-hidden rounded-2xl border border-[#e6e8ed] bg-[#ffffff] transition-all duration-300 hover:border-[#a9c0b0] hover:shadow-lg flex flex-col h-full">
                    {/* Header gradient */}
                    <div className={`h-2 ${i % 2 === 0 ? "bg-[#6e9a86]" : "bg-[#c47c5b]"}`} />
                    <div className="p-4 sm:p-5 flex-1 flex flex-col">
                      <div className="flex items-start gap-3 sm:gap-4 mb-3 sm:mb-4">
                        <BrandAvatar name={school.name} src={school.logo} kind="school" className="h-14 w-14" />
                        <div className="flex-1 min-w-0">
                          <h3 className="mb-1 line-clamp-2 text-sm font-bold leading-snug text-[#141d2f] transition-colors group-hover:text-[#c51e4b]">{school.name}</h3>
                          <div className="flex items-center gap-1 text-xs text-[#667085]">
                            <MapPin className="w-3 h-3" />{school.province}{school.code && <span className="ml-1">· Mã {school.code}</span>}
                          </div>
                        </div>
                      </div>

                      <SchoolCover name={school.name} src={school.coverImage} className="mb-3 aspect-[21/9] sm:mb-4 sm:aspect-[16/9]" />

                      {school.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 sm:line-clamp-3 mb-3 sm:mb-4 leading-relaxed">{school.description}</p>
                      )}

                      <div className="mt-auto grid grid-cols-2 gap-3 mb-4">
                        <div className="rounded-xl border border-[#e6e8ed] bg-[#f6f7f9] p-2 sm:p-3 text-center">
                          <p className="text-lg font-bold text-[#141d2f]">{school.studentCount == null ? "—" : school.studentCount.toLocaleString("vi-VN")}</p>
                          <p className="text-xs text-[#667085]">{school.studentCount == null ? "Chưa công khai" : "Sinh viên · theo dữ liệu"}</p>
                        </div>
                        <div className="rounded-xl border border-[#e6e8ed] bg-[#f6f7f9] p-2 sm:p-3 text-center">
                          <p className="line-clamp-2 text-sm font-bold text-[#bd1e46]">{school.type || "—"}</p>
                          <p className="text-xs text-[#667085]">Loại trường</p>
                        </div>
                      </div>

                      <Button variant="outline" className="w-full border-[#e6e8ed] text-[#bd1e46] transition-colors group-hover:border-[#c51e4b] group-hover:bg-[#fdf0f3] text-sm">
                        Xem chi tiết <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {schools.length > shown && (
              <div className="mt-8 text-center">
                <Button variant="outline" size="lg" onClick={() => setShown((value) => value + PAGE_SIZE)} className="min-h-11 min-w-48 rounded-xl border-[#bd1e46] text-[#bd1e46] hover:bg-[#fdf0f3] hover:text-[#bd1e46]" data-testid="button-more-schools">
                  Xem thêm trường
                </Button>
                <p className="mt-2 text-xs text-slate-500">Đang hiển thị {shown} / {schools.length} trường</p>
              </div>
            )}

            {schools.length === 0 && (
              <div className="rounded-2xl border border-[#e6e8ed] bg-[#ffffff] py-24 text-center">
                <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Không tìm thấy trường phù hợp.</p>
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
