import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Check, X } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { adminApi, useInvalidate, useModerationActions, useModerationQueue, useRemoveSampleData, useSampleData, useSchoolAccessQueue, type ModerationQueue, type SchoolAccessQueueItem } from "../api";
import { Empty, ErrorNote, LEVEL_LABEL, PageTitle, Spinner, formatSalary, inputClass, timeAgo } from "../shared";
import { REPORT_REASON } from "../workflows";

const REASONS = ["Thiếu mức lương hoặc địa chỉ làm việc", "Mô tả công việc chưa rõ ràng", "Nội dung trùng lặp với tin khác", "Có dấu hiệu thu phí hoặc đặt cọc ứng viên", "Tiêu đề không đúng với nội dung"];
const TABS: [Tab, string][] = [["postings", "Tin tuyển dụng"], ["reports", "Tin bị báo cáo"], ["schools", "Tài khoản nhà trường"], ["reviews", "Đánh giá công ty"], ["salaries", "Báo cáo lương"]];
type Tab = "postings" | "reports" | "schools" | "reviews" | "salaries";

/** Queue of user-generated content waiting for a person to approve it before it becomes public. */
export default function RecruitmentModeration() {
  const queue = useModerationQueue();
  const schools = useSchoolAccessQueue();
  const reports = useReportQueue();
  const [tab, setTab] = useState<Tab>(() => { const wanted = new URLSearchParams(window.location.search).get("tab"); return TABS.find(([key]) => key === wanted)?.[0] ?? "postings"; });
  const counts = { postings: queue.data?.postings.length ?? 0, reports: reports.data?.length ?? 0, schools: schools.data?.length ?? 0, reviews: queue.data?.reviews.length ?? 0, salaries: queue.data?.salaries.length ?? 0 };
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-5xl">
        <PageTitle title="Duyệt nội dung tuyển dụng" subtitle="Tin của doanh nghiệp, trường chưa xác minh và nội dung do cộng đồng gửi chỉ hiển thị sau khi được duyệt."
          actions={<Button asChild variant="outline" size="sm"><Link href="/super-admin/companies">Duyệt hồ sơ doanh nghiệp</Link></Button>} />
        <SampleDataCard />
        <div className="mb-4 flex flex-wrap gap-2" role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium ${tab === key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
              {label} <span className="ml-1 opacity-70">{counts[key]}</span>
            </button>
          ))}
        </div>
        {tab === "reports" ? (reports.isLoading ? <Spinner /> : reports.isError ? <ErrorNote error={reports.error} onRetry={() => reports.refetch()} /> : <Reports items={reports.data!} />)
          : tab === "schools" ? (schools.isLoading ? <Spinner /> : schools.isError ? <ErrorNote error={schools.error} onRetry={() => schools.refetch()} /> : <SchoolAccounts items={schools.data!} />)
          : queue.isLoading ? <Spinner /> : queue.isError ? <ErrorNote error={queue.error} onRetry={() => queue.refetch()} />
          : tab === "postings" ? <Postings items={queue.data!.postings} />
          : tab === "reviews" ? <Reviews items={queue.data!.reviews} />
          : <Salaries items={queue.data!.salaries} />}
      </div>
    </SuperAdminLayout>
  );
}

type ReportCard = { publicId: string; slug: string; kind: string; title: string; status: string; companyName: string | null; companyStatus: string | null; schoolName: string | null; reports: { id: number; reason: string; detail: string | null; createdAt: string; reporterName: string | null; reporterEmail: string | null }[] };
const useReportQueue = () => useQuery({ queryKey: ["v2", "moderation", "reports"], queryFn: () => adminApi<ReportCard[]>("/reports"), retry: false });

/** Postings that signed-in people reported. One card per posting, whoever reported it is never shown to the owner. */
function Reports({ items }: { items: ReportCard[] }) {
  const invalidate = useInvalidate();
  const { toast } = useToast();
  const [removing, setRemoving] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const act = useMutation({
    mutationFn: (v: { publicId: string; action: "dismiss" | "take_down"; note?: string }) => adminApi(`/reports/${v.publicId}/decision`, { action: v.action, note: v.note }),
    onSuccess: (_r, v) => { invalidate("moderation"); setRemoving(null); setNote(""); toast({ title: v.action === "dismiss" ? "Đã giữ tin và đóng báo cáo" : "Đã gỡ tin và báo cho người đăng" }); },
    onError: (e) => toast({ title: "Không lưu được quyết định", description: e.message, variant: "destructive" }),
  });
  if (!items.length) return <Empty title="Không có tin nào bị báo cáo" hint="Người dùng đăng nhập có thể báo tin đáng ngờ ngay trên trang tin." />;
  return (
    <ul className="space-y-3">
      {items.map((p) => (
        <li key={p.publicId} className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <a href={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/${p.kind === "internship" ? "thuc-tap" : "viec-lam"}/${p.slug}`} target="_blank" rel="noopener" className="font-bold text-slate-900 underline-offset-2 hover:underline">{p.title}</a>
              <p className="text-sm text-slate-600">{p.schoolName ? `Trường: ${p.schoolName}` : p.companyName} · {p.reports.length} người báo cáo{p.status !== "published" && " · tin hiện không hiển thị"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ publicId: p.publicId, action: "dismiss" })}>Tin hợp lệ</Button>
              <Button size="sm" variant="outline" className="text-red-600" onClick={() => { setRemoving(p.publicId); setNote(""); }}>Gỡ tin</Button>
            </div>
          </div>
          <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm">
            {p.reports.map((r) => <li key={r.id}><span className="font-semibold text-slate-900">{REPORT_REASON[r.reason] ?? r.reason}</span><span className="text-xs text-slate-500"> · {r.reporterName ?? "Tài khoản đã xóa"}{r.reporterEmail && ` (${r.reporterEmail})`} · {timeAgo(r.createdAt)}</span>{r.detail && <p className="whitespace-pre-line break-words text-slate-700">{r.detail}</p>}</li>)}
          </ul>
          {removing === p.publicId && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <label className="text-sm font-medium text-slate-900">Lý do gỡ (người đăng sẽ đọc được)<textarea rows={2} maxLength={1000} className={`${inputClass} mt-1.5`} value={note} onChange={(e) => setNote(e.target.value)} /></label>
              <div className="mt-2 flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => setRemoving(null)}>Hủy</Button>
                <Button size="sm" variant="destructive" disabled={note.trim().length < 5 || act.isPending} onClick={() => act.mutate({ publicId: p.publicId, action: "take_down", note: note.trim() })}>Xác nhận gỡ tin</Button></div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Fictional postings that fill a new site. Hidden once there are none left. */
function SampleDataCard() {
  const sample = useSampleData();
  const remove = useRemoveSampleData();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);
  if (!sample.data || (!sample.data.companies && !sample.data.internshipSamples)) return null;
  const { postings, companies, internshipSamples } = sample.data;
  const what = [companies ? `${postings} tin mẫu của ${companies} doanh nghiệp giả định` : "", internshipSamples ? "nội dung minh họa ở sàn thực tập" : ""].filter(Boolean).join(" và ");
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" data-testid="sample-data-card">
      <p className="min-w-0 flex-1">
        <strong>Đang hiển thị {what}.</strong>{" "}
        {confirming ? "Gỡ rồi thì không nạp lại được từ trang này." : "Phần này không nhận hồ sơ, lời mời và không tính vào số liệu. Hãy gỡ khi đã có đủ nội dung thật."}
      </p>
      {confirming
        ? <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>Hủy</Button>
            <Button size="sm" variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(undefined, {
              onSuccess: (r) => toast({ title: r.postings ? `Đã gỡ ${r.postings} tin mẫu` : "Đã gỡ nội dung mẫu" }),
              onError: (e) => toast({ title: "Chưa gỡ được nội dung mẫu", description: e.message, variant: "destructive" }),
            })}>Gỡ toàn bộ</Button>
          </div>
        : <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>Gỡ nội dung mẫu</Button>}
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
            <div className="flex max-w-full flex-wrap gap-2 sm:shrink-0">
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

/** People asking to manage a school. Approving gives full control of that school's data, so the reviewer sees who and which e-mail. */
function SchoolAccounts({ items }: { items: SchoolAccessQueueItem[] }) {
  const actions = useModerationActions();
  const { toast } = useToast();
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [note, setNote] = useState("");
  if (!items.length) return <Empty title="Không có tài khoản nhà trường nào chờ duyệt" />;
  const decide = (id: number, decision: "approved" | "rejected", reason?: string) => actions.decideSchoolAccess.mutate({ id, decision, note: reason }, {
    onSuccess: () => { toast({ title: decision === "approved" ? "Đã cấp quyền quản trị trường" : "Đã từ chối và báo cho người gửi" }); setRejecting(null); setNote(""); },
    onError: (e) => toast({ title: "Không lưu được quyết định", description: e.message, variant: "destructive" }),
  });
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4" data-testid="school-access-item">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-900">{item.schoolName}</p>
              <p className="text-sm text-slate-600">{item.fullName} · {item.position}</p>
              <p className="break-all text-sm text-slate-600">{item.email} · {item.phone}</p>
              <p className="text-xs text-slate-500">Gửi {timeAgo(item.createdAt)}{item.schoolWebsite && <> · Website trường: {item.schoolWebsite}</>}</p>
              {item.note && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{item.note}</p>}
              {(item.logo || item.coverImage) && (
                <div className="mt-2 flex flex-wrap items-end gap-3 text-xs text-slate-500">
                  {([["Logo gửi kèm", item.logo, item.schoolLogo, "h-14 w-14 object-contain"], ["Ảnh trường gửi kèm", item.coverImage, item.schoolCoverImage, "h-14 w-28 object-cover"]] as const).map(([label, src, current, look]) => src && (
                    <figure key={label}><img src={src} alt={label} className={`${look} rounded-lg border border-slate-200 bg-white`} /><figcaption className="mt-1">{label}{current && " (không dùng, trường đã có ảnh)"}</figcaption></figure>
                  ))}
                </div>
              )}
              <p className="mt-2 text-xs text-amber-700">Người được duyệt sẽ sửa được mọi dữ liệu của trường này. Nên kiểm tra email có đúng tên miền của trường.</p>
            </div>
            <div className="flex max-w-full flex-wrap gap-2 sm:shrink-0">
              <Button size="sm" disabled={actions.decideSchoolAccess.isPending} onClick={() => decide(item.id, "approved")}><Check className="mr-1 h-4 w-4" />Cấp quyền</Button>
              <Button size="sm" variant="outline" className="text-red-600" onClick={() => { setRejecting(item.id); setNote(""); }}><X className="mr-1 h-4 w-4" />Từ chối</Button>
            </div>
          </div>
          {rejecting === item.id && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <textarea rows={2} maxLength={1000} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Lý do từ chối" placeholder="Lý do từ chối (người gửi sẽ đọc được)" />
              <div className="mt-2 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setRejecting(null)}>Hủy</Button>
                <Button size="sm" variant="destructive" disabled={note.trim().length < 5 || actions.decideSchoolAccess.isPending} onClick={() => decide(item.id, "rejected", note.trim())}>Xác nhận từ chối</Button>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
