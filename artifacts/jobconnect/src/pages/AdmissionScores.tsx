import { useMemo } from "react";
import { Link, useLocation, useSearch } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { Provenance, StatusPill, fmtScore } from "@/components/public/ScoreRecord";
import { useListSchools } from "@workspace/api-client-react";
import { usePublicScores, type ScoreType } from "@/hooks/use-admission-scores";

const FIELDS: [string, string, string][] = [
  ["schoolId", "Trường", "text"], ["search", "Tìm theo tên ngành / chương trình / trường", "text"],
  ["year", "Năm tuyển sinh", "number"], ["methodCode", "Mã phương thức (chữ hoa, ví dụ THPT)", "text"], ["combinationCode", "Tổ hợp", "text"],
];
const YEARS = [2026, 2025, 2024, 2023, 2022];

export default function AdmissionScores({ type }: { type: ScoreType }) {
  const [loc, navigate] = useLocation();
  const search = useSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const page = Math.max(1, Number(params.get("page")) || 1);
  const selected = (params.get("sel") ?? "").split(",").filter(Boolean);
  const num = (k: string) => (params.get(k) ? Number(params.get(k)) : undefined);
  const filters = { schoolId: num("schoolId"), year: num("year"), search: params.get("search") || undefined, methodCode: params.get("methodCode") || undefined, combinationCode: params.get("combinationCode") || undefined, type, page, limit: 20 };
  const q = usePublicScores(filters);
  const isFloor = type === "FLOOR";
  const schools = useListSchools();

  const setP = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(search);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!("page" in patch) && !("sel" in patch)) p.delete("page");
    navigate(`${loc}?${p.toString()}`, { replace: true });
  };
  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((s) => s !== id) : selected.length < 4 ? [...selected, id] : selected;
    setP({ sel: next.join(",") || undefined });
  };
  const totalPages = q.data ? Math.max(1, Math.ceil(q.data.total / q.data.limit)) : 1;
  const inp = "w-full rounded-md border border-[#dfe2e9] bg-white px-3 py-2 text-sm text-[#172235] focus:border-[#c51e4b] focus:outline-none";

  return (
    <PublicLayout>
      <section className="bg-[#0c142b] px-5 py-12 text-white sm:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#f2a6b8]">Bằng chứng tuyển sinh</p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">{isFloor ? "Điểm sàn" : "Điểm chuẩn"}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#b7bdcd]">Chỉ hiển thị bản ghi có nguồn chính thức. Nếu không có bản ghi, nghĩa là CareerConnect chưa có nguồn chính thức, không có nghĩa trường chưa công bố. Không quy đổi hay xếp hạng điểm.</p>
          <Link href="/cong-cu/kha-nang-dau-dai-hoc" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-white px-4 text-sm font-semibold text-[#0c142b]">Nhập điểm của em, xem khả năng đậu</Link>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
          {FIELDS.map(([k, label, t]) => (
            <label key={k} className="text-xs font-semibold text-[#39445a]">{label}
              {k === "schoolId" ? (
                <select className={`${inp} mt-1`} value={params.get("schoolId") ?? ""} onChange={(e) => setP({ schoolId: e.target.value || undefined })}>
                  <option value="">{schools.isLoading ? "Đang tải danh sách trường" : schools.isError ? "Không tải được danh sách trường" : "Tất cả trường"}</option>
                  {(schools.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              ) : k === "year" ? (
                <select className={`${inp} mt-1`} value={params.get("year") ?? ""} onChange={(e) => setP({ year: e.target.value || undefined })}>
                  <option value="">Tất cả năm</option>{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              ) : <input type={t} className={`${inp} mt-1`} defaultValue={params.get(k) ?? ""} key={`${k}-${params.get(k)}`} onBlur={(e) => e.target.value !== (params.get(k) ?? "") && setP({ [k]: e.target.value.trim() || undefined })} onKeyDown={(e) => e.key === "Enter" && setP({ [k]: e.currentTarget.value.trim() || undefined })} />}
            </label>
          ))}
        </form>
        {!isFloor && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e6e8ed] bg-[#f7f8fa] p-3 text-sm">
            <span>Đã chọn {selected.length}/4 bản ghi để so sánh (cần 2-4, cùng phương thức, cơ sở điểm và thang).</span>
            {selected.length >= 2
              ? <Link href={`/so-sanh/diem-chuan?ids=${selected.join(",")}`} className="rounded-md bg-[#c51e4b] px-4 py-2 font-semibold text-white">So sánh</Link>
              : <span className="rounded-md bg-[#e6e8ed] px-4 py-2 font-semibold text-[#8b94a3]">So sánh</span>}
          </div>
        )}
        <div className="mt-6 space-y-3" aria-live="polite">
          {q.isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-[#f1f2f5]" />)}
          {q.isError && <div role="alert" className="rounded-lg border border-[#f0c4cf] bg-[#fdf3f5] p-5 text-sm text-[#8e1a3b]">Không thể tải dữ liệu. {(q.error as Error).message} <button className="ml-2 font-semibold underline" onClick={() => q.refetch()}>Thử lại</button></div>}
          {q.data && q.data.data.length === 0 && <div className="rounded-lg border border-dashed border-[#d9dde5] p-8 text-center text-sm text-[#6f7889]">Chưa có nguồn chính thức nào trong cơ sở dữ liệu khớp bộ lọc này. Điều này không có nghĩa trường chưa công bố điểm; hãy kiểm tra trang tuyển sinh của trường.</div>}
          {q.data?.data.map((r) => (
            <article key={r.id} className="rounded-lg border border-[#e6e8ed] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#172235]">{r.programName || "Chưa gắn chương trình"}</h2>
                  <p className="text-xs text-[#6f7889]">{r.schoolName || `Trường ${r.schoolId}`} · Năm {r.admissionYear} · {r.methodLabel || r.methodCode}{r.combinationCode ? ` · Tổ hợp ${r.combinationCode}` : ""}</p>
                  <p className="text-[11px] text-[#8b94a3]">Cơ sở điểm: {r.scoringBasis} · Thang {Number(r.scaleMaximum)}</p>
                </div>
                <div className="text-right"><p className="font-display text-xl font-bold text-[#b21e45]">{fmtScore(r)}</p><StatusPill s={r.status} /></div>
              </div>
              <Provenance r={r} />
              {!isFloor && <label className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#39445a]"><input type="checkbox" checked={selected.includes(r.id)} disabled={!selected.includes(r.id) && selected.length >= 4} onChange={() => toggle(r.id)} />Chọn để so sánh</label>}
            </article>
          ))}
        </div>
        {q.data && q.data.total > 0 && (
          <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Phân trang">
            <button disabled={page <= 1} onClick={() => setP({ page: String(page - 1) })} className="rounded-md border border-[#dfe2e9] px-4 py-2 disabled:opacity-40">Trước</button>
            <span>Trang {page}/{totalPages} · {q.data.total.toLocaleString("vi-VN")} bản ghi</span>
            <button disabled={page >= totalPages} onClick={() => setP({ page: String(page + 1) })} className="rounded-md border border-[#dfe2e9] px-4 py-2 disabled:opacity-40">Sau</button>
          </nav>
        )}
      </div>
    </PublicLayout>
  );
}
export const FloorScores = () => <AdmissionScores type="FLOOR" />;
export const CutoffScores = () => <AdmissionScores type="CUTOFF" />;
