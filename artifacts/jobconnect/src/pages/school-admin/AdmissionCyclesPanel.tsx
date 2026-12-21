import { useState } from "react";
import { Link } from "wouter";
import { Link2, MessageCircleQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdmissionActions, useSchoolCycles, type LegacySeason, type SchoolCycle } from "@/recruitment/admissions";

const STATUS_LABEL: Record<string, string> = { draft: "Nháp", open: "Đang mở", published: "Đã công bố", active: "Đang mở", closed: "Đã đóng", archived: "Lưu trữ" };

/**
 * ADS-11: đợt tuyển sinh chuẩn (khai ở "Chương trình & đợt") cùng số liệu tính từ dữ liệu thật: chỉ tiêu, hồ sơ, trúng tuyển,
 * nhập học, câu hỏi tư vấn, điểm đã công bố. Mùa tuyển sinh cũ bên dưới chỉ để đọc và nối về đợt chuẩn.
 */
export default function AdmissionCyclesPanel({ schoolId }: { schoolId: number | null }) {
  const cycles = useSchoolCycles(schoolId);
  if (!schoolId || cycles.isLoading || cycles.isError || !cycles.data) return null;
  const { cycles: rows, legacySeasons } = cycles.data;
  const unlinked = legacySeasons.filter((s) => !s.admissionCycleId);
  return (
    <section className="mb-6 rounded-3xl border border-slate-200 bg-white p-5" data-testid="admission-cycles-panel">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-bold text-slate-800">Đợt tuyển sinh chuẩn</h2>
          <p className="text-xs text-slate-500">Số liệu tự tính từ hồ sơ, kết quả và nhập học, không cần nhập tay. Trang công khai của trường đọc từ đây.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/school-admin/admission-inquiries" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"><MessageCircleQuestion className="h-3.5 w-3.5" />Tư vấn tuyển sinh</Link>
          <Link href="/school-admin/education/catalog" className="inline-flex h-8 items-center rounded-md border border-violet-200 bg-violet-50 px-3 text-xs font-medium text-violet-800 hover:bg-violet-100">Khai đợt, phương thức, chỉ tiêu</Link>
        </div>
      </div>
      {!rows.length ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Trường chưa khai đợt tuyển sinh chuẩn. Khai ở "Chương trình & đợt" để trang công khai hiển thị dữ liệu thật thay cho bản minh họa.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b text-left text-xs text-slate-500">
              <th className="py-2 pr-3">Đợt</th><th className="px-2">Trạng thái</th><th className="px-2 text-right">Chỉ tiêu</th><th className="px-2 text-right">Hồ sơ</th>
              <th className="px-2 text-right">Trúng tuyển</th><th className="px-2 text-right">Nhập học</th><th className="px-2 text-right">Hỏi tư vấn</th><th className="pl-2 text-right">Điểm đã công bố</th>
            </tr></thead>
            <tbody>{rows.map((c) => <CycleRow key={c.id} cycle={c} />)}</tbody>
          </table>
        </div>
      )}
      {unlinked.length > 0 && rows.length > 0 && <LegacySeasons schoolId={schoolId} seasons={unlinked} cycles={rows} />}
    </section>
  );
}

function CycleRow({ cycle: c }: { cycle: SchoolCycle }) {
  const pct = (n: number) => (c.quota ? ` (${Math.round((n / c.quota) * 100)}%)` : "");
  return (
    <tr className="border-b last:border-0">
      <td className="py-2 pr-3"><p className="font-medium text-slate-800">{c.cycleName}</p><p className="text-xs text-slate-500">Năm {c.admissionYear} · {c.methods} phương thức</p></td>
      <td className="px-2"><span className={`rounded-full px-2 py-0.5 text-xs ${c.publishedAt || ["open", "published", "active"].includes(c.status) ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{c.publishedAt ? "Đã công bố" : STATUS_LABEL[c.status] ?? c.status}</span></td>
      <td className="px-2 text-right">{c.quota.toLocaleString("vi-VN")}</td>
      <td className="px-2 text-right">{c.applied.toLocaleString("vi-VN")}</td>
      <td className="px-2 text-right">{c.admitted.toLocaleString("vi-VN")}{pct(c.admitted)}</td>
      <td className="px-2 text-right">{c.enrolled.toLocaleString("vi-VN")}{pct(c.enrolled)}</td>
      <td className="px-2 text-right">{c.inquiries}</td>
      <td className="pl-2 text-right">{c.publishedScores}</td>
    </tr>
  );
}

function LegacySeasons({ schoolId, seasons, cycles }: { schoolId: number; seasons: LegacySeason[]; cycles: SchoolCycle[] }) {
  const { linkSeason } = useSchoolAdmissionActions(schoolId);
  const { toast } = useToast();
  const [choice, setChoice] = useState<Record<number, string>>({});
  return (
    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-950">Mùa tuyển sinh cũ chưa nối với đợt chuẩn</p>
      <p className="mb-3 text-xs text-amber-900">Mùa cũ vẫn xem được bên dưới. Nối về một đợt chuẩn để câu hỏi tư vấn và số liệu đi chung một chỗ.</p>
      <ul className="space-y-2">
        {seasons.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-[180px] font-medium text-slate-800">{s.name}</span>
            <select aria-label={`Đợt chuẩn cho ${s.name}`} className="h-8 rounded-md border bg-white px-2 text-sm" value={choice[s.id] ?? ""} onChange={(e) => setChoice({ ...choice, [s.id]: e.target.value })}>
              <option value="">Chọn đợt chuẩn…</option>
              {cycles.map((c) => <option key={c.id} value={c.id}>{c.cycleName} ({c.admissionYear})</option>)}
            </select>
            <Button size="sm" variant="outline" className="h-8 gap-1" disabled={!choice[s.id] || linkSeason.isPending}
              onClick={() => linkSeason.mutate({ seasonId: s.id, cycleId: choice[s.id]! }, {
                onSuccess: (r) => toast({ title: "Đã nối mùa tuyển sinh", description: r.inquiriesMoved ? `${r.inquiriesMoved} câu hỏi tư vấn chuyển sang đợt chuẩn.` : undefined }),
                onError: (e) => toast({ title: "Không nối được", description: (e as Error).message, variant: "destructive" }),
              })}><Link2 className="h-3.5 w-3.5" />Nối</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
