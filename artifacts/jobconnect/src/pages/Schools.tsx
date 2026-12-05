import { useState } from "react";
import { Link } from "wouter";
import { useListSchools, getListSchoolsQueryKey } from "@workspace/api-client-react";
import { GraduationCap, MapPin, Search, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import PublicLayout from "@/components/layout/PublicLayout";

const REGIONS = ["Tất cả", "Hà Nội", "TP.HCM", "Đà Nẵng", "Cần Thơ"];

function getInitialSearch() {
  const params = new URLSearchParams(window.location.search);
  return params.get("q")?.trim() || params.get("search")?.trim() || "";
}

export default function Schools() {
  const [keyword, setKeyword] = useState(getInitialSearch);
  const [activeRegion, setActiveRegion] = useState("Tất cả");

  const params = {
    search: keyword.trim() || undefined,
    province: activeRegion === "Tất cả" ? undefined : activeRegion,
  };
  const { data: schools = [], isLoading, isError, error } = useListSchools(params, {
    query: { queryKey: getListSchoolsQueryKey(params) },
  });

  return (
    <PublicLayout>
      {/* Hero */}
      <div className="bg-[#e9ede3] py-12 text-[#243d36]">
        <div className="container mx-auto px-4 text-center">
          <Badge className="mb-4 border-[#c9d5c7] bg-[#f5f6ef] text-[#486d60]">Danh mục công khai</Badge>
          <h1 className="mb-2 font-display text-4xl font-bold tracking-tight">Trường học</h1>
          <p className="mx-auto mb-8 max-w-2xl text-[#617168]">
            Tìm trường theo tên hoặc địa điểm. Thông tin hiển thị theo dữ liệu hiện có trong danh mục.
          </p>
          <form onSubmit={event => event.preventDefault()} className="mx-auto flex max-w-2xl items-center rounded-2xl border border-[#d9d6ca] bg-[#fbfaf6] p-2 shadow-[0_18px_45px_-30px_rgba(22,57,52,.42)]">
            <Search className="w-4 h-4 text-slate-400 ml-4 shrink-0" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tên trường..."
              className="w-full bg-transparent px-4 py-2.5 text-sm text-[#263e37] outline-none placeholder:text-[#92958c]"
            />
            <Button type="submit" className="shrink-0 rounded-xl bg-[#176b60] text-white hover:bg-[#12584f]">Tìm kiếm</Button>
          </form>
          <p className="mx-auto mt-4 max-w-2xl text-xs leading-5 text-[#758178]">
            Việc xuất hiện trong danh mục không đồng nghĩa hồ sơ hoặc thông tin tuyển sinh đã được CareerConnect xác minh.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        {/* Region filter */}
        <div className="flex gap-2 flex-wrap mb-8">
          {REGIONS.map((region) => (
            <button
              key={region}
              onClick={() => setActiveRegion(region)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeRegion === region
                  ? "bg-[#176b60] text-white shadow-sm"
                  : "border border-[#deddd3] bg-[#fbfaf6] text-[#617168] hover:border-[#8fb5a7] hover:text-[#176b60]"
              }`}
            >
              {region}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-2xl" />)}
          </div>
        ) : isError ? (
          <div role="alert" className="rounded-2xl border border-[#e4d9ce] bg-[#fbfaf6] py-16 text-center text-[#94553e]">
            <p className="font-semibold">Không thể tải danh sách trường.</p>
            <p className="text-sm mt-2">{error instanceof Error ? error.message : "Vui lòng thử lại sau."}</p>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <p className="text-sm text-slate-500">
                <span className="font-semibold text-[#293f38]">{schools.length}</span> kết quả trong danh mục
              </p>
              <p className="mt-1 text-xs text-[#7b847b]">Dữ liệu danh mục có thể chưa được xác minh.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {schools.map((school, i) => (
                <Link key={school.id} href={`/truong-hoc/${school.id}`} className="group block">
                  <div className="overflow-hidden rounded-2xl border border-[#e3e0d7] bg-[#fbfaf6] transition-all duration-300 hover:border-[#a9c0b0] hover:shadow-lg flex flex-col h-full">
                    {/* Header gradient */}
                    <div className={`h-2 ${i % 2 === 0 ? "bg-[#6e9a86]" : "bg-[#c47c5b]"}`} />
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#e8eee5]">
                          <GraduationCap className="h-7 w-7 text-[#397468]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="mb-1 line-clamp-2 text-sm font-bold leading-snug text-[#293f38] transition-colors group-hover:text-[#176b60]">{school.name}</h3>
                          <div className="flex items-center gap-1 text-xs text-[#758178]">
                            <MapPin className="w-3 h-3" />{school.province}
                          </div>
                        </div>
                      </div>

                      {school.description && (
                        <p className="text-xs text-slate-500 line-clamp-3 mb-4 leading-relaxed">{school.description}</p>
                      )}

                      <div className="mt-auto grid grid-cols-2 gap-3 mb-4">
                        <div className="rounded-xl border border-[#e3e0d7] bg-[#f2f0e8] p-3 text-center">
                          <p className="text-lg font-bold text-[#293f38]">{school.studentCount == null ? "—" : school.studentCount.toLocaleString("vi-VN")}</p>
                          <p className="text-xs text-[#758178]">{school.studentCount == null ? "Chưa công khai" : "Sinh viên · theo dữ liệu"}</p>
                        </div>
                        <div className="rounded-xl border border-[#e3e0d7] bg-[#f2f0e8] p-3 text-center">
                          <p className="line-clamp-2 text-sm font-bold text-[#397468]">{school.type || "—"}</p>
                          <p className="text-xs text-[#758178]">Loại trường</p>
                        </div>
                      </div>

                      <Button variant="outline" className="w-full border-[#d8ddd3] text-[#3b7568] transition-colors group-hover:border-[#176b60] group-hover:bg-[#edf2eb] text-sm">
                        Xem chi tiết <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {schools.length === 0 && (
              <div className="rounded-2xl border border-[#e3e0d7] bg-[#fbfaf6] py-24 text-center">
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
