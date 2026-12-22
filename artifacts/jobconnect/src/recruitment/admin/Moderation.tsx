import { useState } from "react";
import { Link } from "wouter";
import { Check, X } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useModerationActions, useModerationQueue, useRemoveSampleData, useSampleData, type ModerationQueue } from "../api";
import { Empty, ErrorNote, LEVEL_LABEL, PageTitle, Spinner, formatSalary, inputClass, timeAgo } from "../shared";

const REASONS = ["Thiếu mức lương hoặc địa chỉ làm việc", "Mô tả công việc chưa rõ ràng", "Nội dung trùng lặp với tin khác", "Có dấu hiệu thu phí hoặc đặt cọc ứng viên", "Tiêu đề không đúng với nội dung"];
type Tab = "postings" | "reviews" | "salaries";

/** Queue of user-generated content waiting for a person to approve it before it becomes public. */
export default function RecruitmentModeration() {
  const queue = useModerationQueue();
  const [tab, setTab] = useState<Tab>("postings");
  const counts = { postings: queue.data?.postings.length ?? 0, reviews: queue.data?.reviews.length ?? 0, salaries: queue.data?.salaries.length ?? 0 };
  const tabs: [Tab, string][] = [["postings", "Tin tuyển dụng"], ["reviews", "Đánh giá công ty"], ["salaries", "Báo cáo lương"]];
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-5xl">
        <PageTitle title="Duyệt nội dung tuyển dụng" subtitle="Tin của doanh nghiệp, trường chưa xác minh và nội dung do cộng đồng gửi chỉ hiển thị sau khi được duyệt."
          actions={<Button asChild variant="outline" size="sm"><Link href="/super-admin/companies">Duyệt hồ sơ doanh nghiệp</Link></Button>} />
        <SampleDataCard />
        <div className="mb-4 flex flex-wrap gap-2" role="tablist">
          {tabs.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium ${tab === key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
              {label} <span className="ml-1 opacity-70">{counts[key]}</span>
            </button>
          ))}
        </div>
        {queue.isLoading ? <Spinner /> : queue.isError ? <ErrorNote error={queue.error} onRetry={() => queue.refetch()} />
          : tab === "postings" ? <Postings items={queue.data!.postings} />
          : tab === "reviews" ? <Reviews items={queue.data!.reviews} />
          : <Salaries items={queue.data!.salaries} />}
      </div>
    </SuperAdminLayout>
  );
}

/** Fictional postings that fill a new site. Hidden once there are none left. */
function SampleDataCard() {
  const sample = useSampleData();
  const remove = useRemoveSampleData();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  if (!sample.data?.companies) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" data-testid="sample-data-card">
      <p className="min-w-0 flex-1">
        <strong>Đang hiển thị {sample.data.postings} tin mẫu của {sample.data.companies} doanh nghiệp giả định.</strong>{" "}
        {confirming ? "Gỡ rồi thì không nạp lại được từ trang này." : "Các tin này không nhận hồ sơ. Hãy gỡ khi đã có đủ tin thật."}
      </p>
      {confirming
        ? <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>Hủy</Button>
            <Button size="sm" variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(undefined, {
              onSuccess: (r) => toast({ title: `Đã gỡ ${r.postings} tin mẫu` }),
              onError: (e) => toast({ title: "Chưa gỡ được tin mẫu", description: e.message, variant: "destructive" }),
            })}>Gỡ toàn bộ</Button>
          </div>
        : <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>Gỡ tin mẫu</Button>}
    </div>
  );
}

function Postings({ items }: { items: ModerationQueue["postings"] }) {
  const actions = useModerationActions();
  const { toast } = useToast();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  if (!items.length) return <Empty title="Không có tin nào chờ duyệt" />;
  const decide = (publicId: string, decision: "approved" | "rejected", reason?: string) =>
    actions.decidePosting.mutate({ publicId, decision, note: reason }, {
      onSuccess: () => { toast({ title: decision === "approved" ? "Đã duyệt và hiển thị tin" : "Đã từ chối và báo cho người đăng" }); setRejecting(null); setNote(""); },
      onError: (e) => toast({ title: "Không lưu được quyết định", description: e.message, variant: "destructive" }),
    });
  return (
    <ul className="space-y-3">
      {items.map((p) => (
        <li key={p.publicId} className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-900">{p.title} <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">{p.kind === "internship" ? "Thực tập" : "Việc làm"}</span></p>
              <p className="text-sm text-slate-600">
                {p.schoolName ? `Trường: ${p.schoolName}` : <>{p.companyName} · MST {p.companyTaxCode ?? "chưa có"} · <span className={p.companyStatus === "active" ? "text-emerald-700" : "text-amber-700"}>{p.companyStatus === "active" ? "Doanh nghiệp đã xác minh" : "Doanh nghiệp chưa xác minh"}</span></>}
              </p>
              <p className="text-xs text-slate-500">Gửi {timeAgo(p.updatedAt)} · {formatSalary(p)}</p>
              {p.moderationNote && <p className="mt-1 text-xs text-amber-700">Gửi lại sau khi bị từ chối: {p.moderationNote}</p>}
            </div>
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="outline" onClick={() => setOpen(open === p.publicId ? null : p.publicId)}>{open === p.publicId ? "Thu gọn" : "Xem nội dung"}</Button>
              <Button size="sm" disabled={actions.decidePosting.isPending} onClick={() => decide(p.publicId, "approved")}><Check className="mr-1 h-4 w-4" />Duyệt</Button>
              <Button size="sm" variant="outline" className="text-red-600" onClick={() => { setRejecting(p.publicId); setNote(""); }}><X className="mr-1 h-4 w-4" />Từ chối</Button>
            </div>
          </div>
          {open === p.publicId && (
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-700">
              {[["Mô tả", p.description], ["Yêu cầu", p.requirements], ["Quyền lợi", p.benefits]].map(([label, body]) => body ? <div key={label}><p className="font-semibold text-slate-900">{label}</p><p className="whitespace-pre-line">{body}</p></div> : null)}
            </div>
          )}
          {rejecting === p.publicId && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <p className="mb-1.5 text-sm font-medium text-slate-900">Lý do từ chối (người đăng sẽ đọc được)</p>
              <div className="mb-2 flex flex-wrap gap-1.5">{REASONS.map((r) => <button key={r} type="button" onClick={() => setNote(r)} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50">{r}</button>)}</div>
              <textarea rows={2} maxLength={1000} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Lý do từ chối" />
              <div className="mt-2 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setRejecting(null)}>Hủy</Button>
                <Button size="sm" variant="destructive" disabled={note.trim().length < 5 || actions.decidePosting.isPending} onClick={() => decide(p.publicId, "rejected", note.trim())}>Xác nhận từ chối</Button>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Reviews({ items }: { items: ModerationQueue["reviews"] }) {
  const actions = useModerationActions();
  const { toast } = useToast();
  if (!items.length) return <Empty title="Không có đánh giá nào chờ duyệt" />;
  const decide = (id: number, decision: "approved" | "rejected") => actions.decideReview.mutate({ id, decision }, { onSuccess: () => toast({ title: decision === "approved" ? "Đã duyệt đánh giá" : "Đã từ chối đánh giá" }), onError: (e) => toast({ title: "Không lưu được", description: e.message, variant: "destructive" }) });
  return (
    <ul className="space-y-3">
      {items.map((r) => (
        <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="font-bold text-slate-900">{r.companyName} · {r.ratingOverall}/5 <span className="ml-1 text-xs font-normal text-slate-500">{timeAgo(r.createdAt)}</span></p>
            <div className="flex gap-2"><Button size="sm" onClick={() => decide(r.id, "approved")}>Duyệt</Button><Button size="sm" variant="outline" className="text-red-600" onClick={() => decide(r.id, "rejected")}>Từ chối</Button></div>
          </div>
          <p className="mt-2 text-sm text-slate-700"><span className="font-semibold text-emerald-700">Điểm tốt: </span>{r.pros}</p>
          <p className="mt-1 text-sm text-slate-700"><span className="font-semibold text-red-700">Cần cải thiện: </span>{r.cons}</p>
        </li>
      ))}
    </ul>
  );
}

function Salaries({ items }: { items: ModerationQueue["salaries"] }) {
  const actions = useModerationActions();
  const { toast } = useToast();
  if (!items.length) return <Empty title="Không có báo cáo lương nào chờ duyệt" />;
  const decide = (id: number, decision: "approved" | "rejected") => actions.decideSalary.mutate({ id, decision }, { onSuccess: () => toast({ title: decision === "approved" ? "Đã duyệt" : "Đã từ chối" }), onError: (e) => toast({ title: "Không lưu được", description: e.message, variant: "destructive" }) });
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-2.5">Chức danh</th><th className="px-3 py-2.5">Cấp bậc</th><th className="px-3 py-2.5">Kinh nghiệm</th><th className="px-3 py-2.5">Lương tháng</th><th className="px-4 py-2.5 text-right">Quyết định</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((s) => (
            <tr key={s.id}>
              <td className="px-4 py-2.5 font-medium text-slate-900">{s.jobTitle}</td><td className="px-3 py-2.5">{LEVEL_LABEL[s.level]}</td>
              <td className="px-3 py-2.5">{s.yearsExperience != null ? `${s.yearsExperience} năm` : "Không rõ"}</td>
              <td className="px-3 py-2.5">{formatSalary({ salaryMin: s.monthlyGross, salaryMax: s.monthlyGross })}</td>
              <td className="px-4 py-2.5 text-right"><Button size="sm" className="mr-1.5" onClick={() => decide(s.id, "approved")}>Duyệt</Button><Button size="sm" variant="outline" className="text-red-600" onClick={() => decide(s.id, "rejected")}>Từ chối</Button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
