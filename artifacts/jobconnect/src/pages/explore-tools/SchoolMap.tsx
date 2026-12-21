import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useListSchools, getListSchoolsQueryKey } from "@workspace/api-client-react";
import { ExternalLink, MapPin, Navigation, Search } from "lucide-react";
import ExploreFrame from "./ExploreFrame";

type School = { id: number; code?: string | null; name: string; province?: string | null; address?: string | null; type?: string | null };
const MAP_SRC = "https://www.openstreetmap.org/export/embed.html?bbox=102.144%2C8.18%2C109.47%2C23.45&layer=mapnik";

export default function SchoolMap() {
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("Tất cả tỉnh / thành");
  const params = {};
  const { data = [], isLoading, isError, error, refetch } = useListSchools(params, { query: { queryKey: getListSchoolsQueryKey(params) } });
  const schools = data as School[];
  const provinces = useMemo(() => [...new Set(schools.map((school) => school.province).filter((value): value is string => !!value))].sort((a, b) => a.localeCompare(b, "vi")), [schools]);
  const filtered = schools.filter((school) =>
    (province === "Tất cả tỉnh / thành" || school.province === province) &&
    (!search || `${school.name} ${school.code ?? ""} ${school.address ?? ""} ${school.province ?? ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))),
  );

  return (
    <ExploreFrame tool="map" eyebrow="Định vị khu vực" title="Trường ở đâu trên bản đồ?"
      description="Dùng bản đồ nền OpenStreetMap để tham khảo địa lý, rồi lọc danh mục trường theo tỉnh/thành. Danh sách không có tọa độ trường đã xác minh nên không hiển thị ghim giả.">
      <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <section className="overflow-hidden rounded-2xl border border-[#dfe4eb] bg-white shadow-[0_10px_32px_-25px_rgba(23,34,53,.4)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7ebf0] px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f9edf0] text-[#ba1c36]"><MapPin className="h-4 w-4" /></span><div><h2 className="text-sm font-bold text-[#273348]">Bản đồ tham khảo · Việt Nam</h2><p className="text-[11px] text-[#818b99]">Không có điểm trường được đánh dấu</p></div></div>
            <a href="https://www.openstreetmap.org/#map=6/16.2/106.4" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe3e9] px-3 py-2 text-xs font-semibold text-[#4d596b] hover:border-[#ba1c36] hover:text-[#ba1c36]" data-testid="link-open-osm-map">Mở OpenStreetMap <ExternalLink className="h-3.5 w-3.5" /></a>
          </div>
          <div className="relative bg-[#e8edf0]">
            <iframe title="Bản đồ địa lý tham khảo của Việt Nam từ OpenStreetMap, không có ghim vị trí trường"
              src={MAP_SRC} className="block h-[370px] w-full border-0 sm:h-[480px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            <div className="pointer-events-none absolute bottom-3 left-3 max-w-[270px] rounded-lg border border-white/80 bg-white/95 px-3 py-2 text-[11px] leading-4 text-[#586273] shadow-sm">Bản đồ chỉ thể hiện địa lý nền. Vị trí trường cụ thể chưa được xác minh trong dữ liệu danh mục.</div>
          </div>
          <div className="border-t border-[#e7ebf0] px-4 py-3 text-xs text-[#818b99] sm:px-5">Bản đồ © OpenStreetMap contributors. Nếu bản nhúng không tải, dùng liên kết OpenStreetMap ở phía trên.</div>
        </section>
        <section className="rounded-2xl border border-[#dfe4eb] bg-white p-4 shadow-[0_10px_32px_-25px_rgba(23,34,53,.4)] sm:p-5">
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-lg font-bold text-[#172235]">Danh sách trường</h2><p className="mt-1 text-xs text-[#7c8694]">Lọc theo tỉnh/thành có thật trong danh mục.</p></div><span className="rounded-full bg-[#f2f4f7] px-2.5 py-1 text-xs font-bold text-[#596477]">{filtered.length}</span></div>
          <label className="relative mt-4 block"><Search className="absolute left-3 top-3 h-4 w-4 text-[#8993a0]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên hoặc địa chỉ" className="h-10 w-full rounded-lg border border-[#dfe3e9] bg-[#fbfcfd] pl-9 pr-3 text-sm outline-none focus:border-[#ba1c36]" data-testid="input-map-school-search" /></label>
          <label className="mt-2 block"><span className="sr-only">Chọn tỉnh thành</span><select value={province} onChange={(event) => setProvince(event.target.value)} className="h-10 w-full rounded-lg border border-[#dfe3e9] bg-white px-3 text-sm text-[#465164] outline-none focus:border-[#ba1c36]" data-testid="select-map-province"><option>Tất cả tỉnh / thành</option>{provinces.map((item) => <option key={item}>{item}</option>)}</select></label>
          {isLoading ? <div className="mt-4 space-y-2" aria-label="Đang tải danh sách trường">{[1, 2, 3, 4].map((n) => <div key={n} className="h-[75px] animate-pulse rounded-xl bg-[#f0f2f5]" />)}</div>
            : isError ? <div role="alert" className="mt-4 rounded-xl border border-[#efc6cd] bg-[#fff7f8] p-4 text-sm text-[#9d2c40]"><p className="font-semibold">Không tải được danh sách trường.</p><p className="mt-1 text-xs">{error instanceof Error ? error.message : "Vui lòng thử lại."}</p><button onClick={() => refetch()} className="mt-3 rounded-md border border-[#e6b3bd] px-3 py-1.5 text-xs font-bold" data-testid="button-retry-map-schools">Thử lại</button></div>
            : <div className="mt-3 max-h-[470px] space-y-2 overflow-y-auto pr-1">
              {filtered.map((school) => {
                const query = [school.name, school.address, school.province].filter(Boolean).join(", ");
                const searchUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(query)}`;
                return <article key={school.id} className="rounded-xl border border-[#e8ebf0] p-3.5 transition hover:border-[#cbd3df]" data-testid={`card-map-school-${school.id}`}>
                  <div className="flex items-start gap-3"><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f2f4f7] text-[#687487]"><Navigation className="h-4 w-4" /></span><div className="min-w-0 flex-1"><h3 className="text-sm font-bold leading-5 text-[#30394a]">{school.name}</h3><p className="mt-1 text-xs text-[#7a8492]">{school.code || "Chưa có mã"}{school.type ? ` · ${school.type}` : ""}</p><p className="mt-2 text-xs leading-5 text-[#626d7d]">{school.address || "Chưa có địa chỉ trong danh mục"}{school.province ? `${school.address ? " · " : ""}${school.province}` : ""}</p><div className="mt-3 flex flex-wrap gap-3"><Link href={`/truong-hoc/${school.id}`} className="text-xs font-semibold text-[#ba1c36] hover:underline" data-testid={`link-map-school-detail-${school.id}`}>Hồ sơ trường</Link><a href={searchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#536176] hover:text-[#ba1c36]" data-testid={`link-osm-school-search-${school.id}`}>Tìm địa chỉ trên OSM <ExternalLink className="h-3 w-3" /></a></div></div></div>
                </article>;
              })}
              {!filtered.length && <div className="rounded-xl border border-dashed border-[#dce1e8] px-4 py-10 text-center"><MapPin className="mx-auto h-6 w-6 text-[#a0a8b3]" /><p className="mt-2 text-sm font-semibold text-[#4c586a]">{schools.length ? "Không có trường khớp bộ lọc" : "Chưa có trường trong danh mục"}</p><p className="mt-1 text-xs text-[#828b99]">Thử xóa từ khóa hoặc chọn tỉnh/thành khác.</p></div>}
            </div>}
          <p className="mt-4 border-t border-[#edf0f3] pt-3 text-[11px] leading-5 text-[#8992a0]">Kết quả tìm trên OpenStreetMap là truy vấn địa chỉ bên ngoài, không phải vị trí đã xác minh bởi CareerConnect.</p>
        </section>
      </div>
    </ExploreFrame>
  );
}