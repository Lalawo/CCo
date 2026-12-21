import { Link, useSearch } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { Provenance, StatusPill, fmtScore } from "@/components/public/ScoreRecord";
import { useCompareScores } from "@/hooks/use-admission-scores";

export default function CompareAdmissionScores() {
  const ids = (new URLSearchParams(useSearch()).get("ids") ?? "").split(",").filter(Boolean);
  const valid = ids.length >= 2 && ids.length <= 4;
  const q = useCompareScores(ids);
  const rows = q.data?.data ?? [];
  const err = q.error as (Error & { status?: number }) | null;
  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <Link href={`/diem-chuan?sel=${encodeURIComponent(ids.join(","))}`} className="text-xs font-semibold text-[#005aff]">Quay lại danh sách điểm chuẩn</Link>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#172235]">So sánh điểm chuẩn</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#6f7889]">Chỉ so sánh các bản ghi cùng phương thức, cơ sở điểm và thang điểm do API xác nhận. Không quy đổi, không xếp hạng.</p>
        {!valid && <div className="mt-6 rounded-lg border border-dashed border-[#d9dde5] p-8 text-center text-sm text-[#6f7889]">Cần chọn từ 2 đến 4 bản ghi. <Link href="/diem-chuan" className="font-semibold text-[#005aff] underline">Chọn bản ghi</Link></div>}
        {valid && q.isLoading && <div className="mt-6 h-48 animate-pulse rounded-lg bg-[#f1f2f5]" />}
        {valid && q.isError && <div role="alert" className="mt-6 rounded-lg border border-[#c3d3f1] bg-[#fdf3f5] p-5 text-sm text-[#003699]">{err?.status === 400 || err?.status === 422 ? "Các bản ghi này không tương thích để so sánh: " : "Không thể tải so sánh: "}{err?.message} {err?.status !== 400 && err?.status !== 422 && <button className="ml-2 font-semibold underline" onClick={() => q.refetch()}>Thử lại</button>}</div>}
        {valid && q.isSuccess && rows.length === 0 && <p className="mt-6 text-sm text-[#6f7889]">Không có bản ghi công khai nào cho các mã đã chọn.</p>}
        {rows.length > 0 && (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {rows.map((r) => (
              <article key={r.id} className="rounded-lg border border-[#e6e8ed] bg-white p-4">
                <p className="text-xs text-[#6f7889]">{r.schoolName || `Trường ${r.schoolId}`} · {r.admissionYear}</p>
                <h2 className="mt-1 font-display text-sm font-bold">{r.programName || "Chưa gắn chương trình"}</h2>
                <p className="mt-3 font-display text-2xl font-bold text-[#005aff]">{fmtScore(r)}</p>
                <StatusPill s={r.status} />
                <p className="mt-2 text-[11px] text-[#6f7889]">{r.methodLabel || r.methodCode}{r.combinationCode ? ` · ${r.combinationCode}` : ""}<br />Cơ sở: {r.scoringBasis}</p>
                <Provenance r={r} />
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
