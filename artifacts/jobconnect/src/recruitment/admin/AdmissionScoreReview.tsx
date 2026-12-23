import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { viDate } from "@/components/admissions/AdmissionCycleView";
import { adminApi } from "../api";
import { Empty, ErrorNote, inputClass, PageTitle, Spinner, timeAgo } from "../shared";

type Item = {
  id: string; revision: string; schoolId: number; schoolName: string; schoolWebsite: string | null; programCode: string; programName: string; admissionYear: number; scoreType: "FLOOR" | "CUTOFF"; methodCode: string; methodLabel: string;
  combinationCode: string | null; scaleMaximum: number; score: number; scoringBasis: string; sourceUrl: string; sourceTitle: string; sourceDate: string; sourceExcerpt: string; hostname: string; hostStatus: string; updatedAt: string;
};

/** ADS-20: mỗi thẻ là một bảng điểm của một trường theo cùng thông báo; người duyệt mở thông báo, đối chiếu rồi duyệt cả bảng. */
export default function AdmissionScoreReview() {
  const queue = useQuery({ queryKey: ["v2", "moderation", "scores"], queryFn: () => adminApi<Item[]>("/admission-scores"), retry: false });
  const tables = new Map<string, Item[]>();
  for (const s of queue.data ?? []) {
    const key = [s.schoolId, s.sourceUrl, s.admissionYear, s.scoreType, s.methodCode].join("|");
    tables.set(key, [...(tables.get(key) ?? []), s]);
  }
  const groups = [...tables.entries()];
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-4xl">
        <PageTitle title="Duyệt điểm tuyển sinh" subtitle="Mở thông báo gốc, đối chiếu từng điểm rồi duyệt cả bảng. Điểm chỉ hiện công khai sau bước này." />
        {queue.isLoading ? <Spinner /> : !queue.data ? <ErrorNote error={queue.error} onRetry={() => void queue.refetch()} /> : !groups.length
          ? <Empty title="Không có điểm chờ duyệt" hint="Điểm trường nhập kèm đủ thông báo gốc sẽ hiện ở đây." />
          : <div className="space-y-4">{groups.map(([key, items]) => <ReviewCard key={key} items={items} />)}</div>}
      </div>
    </SuperAdminLayout>
  );
}

function ReviewCard({ items }: { items: Item[] }) {
  const s = items[0]!;
  const client = useQueryClient();
  const { toast } = useToast();
  const [checked, setChecked] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const review = useMutation({
    mutationFn: (decision: "approve" | "return") => adminApi<{ reviewed: number }>("/admission-scores/review", { schoolId: s.schoolId, decision, note: note ?? undefined, items: items.map(({ id, revision }) => ({ id, revision })) }),
    onSuccess: (r, decision) => { toast({ title: decision === "approve" ? `Đã công khai ${r.reviewed} điểm` : "Đã trả lại cho trường" }); void client.invalidateQueries({ queryKey: ["v2", "moderation"] }); },
    onError: (e) => { toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }); void client.invalidateQueries({ queryKey: ["v2", "moderation"] }); },
  });
  return (
    <article className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-bold text-[#141d2f]">{s.schoolName}</h2><p className="text-sm text-[#667085]">{s.scoreType === "FLOOR" ? "Điểm sàn" : "Điểm chuẩn"} {s.admissionYear} · {s.methodCode} · {s.methodLabel} · thang {s.scaleMaximum.toLocaleString("vi-VN")}</p></div><span className="text-xs text-[#667085]">{timeAgo(s.updatedAt)}</span></div>
      <div className="mt-3 rounded-xl bg-[#f8f9fb] p-4 text-sm">
        <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-[#bd1e46] hover:underline">{s.sourceTitle}<ExternalLink className="h-3.5 w-3.5" /></a>
        <p className="text-xs text-[#667085]">{s.hostname}, ngày {viDate(s.sourceDate)}</p>
        <blockquote className="mt-2 border-l-2 border-[#d9dde5] pl-3 text-[#475467]">{s.sourceExcerpt}</blockquote>
        {s.hostStatus !== "active" && <p className="mt-2 text-amber-800">Trang {s.hostname} chưa từng được duyệt cho trường này.{s.schoolWebsite ? ` Website trường khai: ${s.schoolWebsite}.` : ""} Duyệt bảng này cũng là xác nhận trang thuộc trường.</p>}
      </div>
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">{items.map((i) => <li key={i.id} className="flex justify-between gap-3 border-b border-[#eef0f3] py-2 text-sm"><span>{i.programName}<span className="block text-xs text-[#667085]">{i.programCode}{i.combinationCode ? ` · ${i.combinationCode}` : ""}</span></span><strong className="tabular-nums">{i.score.toLocaleString("vi-VN")}</strong></li>)}</ul>
      {note != null && <textarea aria-label="Lý do trả lại" rows={2} className={`${inputClass} mt-3`} placeholder="Ví dụ: Điểm ngành Luật khác với thông báo" value={note} onChange={(e) => setNote(e.target.value)} />}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="mr-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />Tôi đã mở thông báo và đối chiếu {items.length} điểm</label>
        <Button variant="outline" disabled={review.isPending || (note != null && note.trim().length < 5)} onClick={() => (note == null ? setNote("") : review.mutate("return"))}>{note == null ? "Trả lại" : "Gửi trả lại"}</Button>
        <Button className="bg-[#bd1e46] text-white hover:bg-[#a3193c]" disabled={!checked || review.isPending} onClick={() => review.mutate("approve")}>Duyệt công khai</Button>
      </div>
    </article>
  );
}
