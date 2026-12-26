import { useState } from "react";
import { Link, useSearch } from "wouter";
import { BarChart3, ExternalLink, Eye, Pencil, Plus, Users } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useEmployerActions, useOwnerPostings, type EmployerPosting, type Kind, type PostingStatus } from "../api";
import { Empty, ErrorNote, POSTING_STATUS_LABEL, POSTING_STATUS_STYLE, PageTitle, Spinner, formatDate, formatSalary, inputClass, postingHref } from "../shared";
import { usePostingOwner } from "./company";

const STATUSES: PostingStatus[] = ["published", "pending_review", "draft", "paused", "closed", "expired", "rejected"];

export default function EmployerJobs({ kind = "job" }: { kind?: Kind }) {
  return <EmployerAdminLayout><Content kind={kind} /></EmployerAdminLayout>;
}

/** Posting list for the current owner. `kind` undefined lists jobs and internships together (school portal). */
export function PostingList({ kind }: { kind?: Kind }) {
  return <Content kind={kind} />;
}

function Content({ kind }: { kind?: Kind }) {
  const owner = usePostingOwner();
  const initial = new URLSearchParams(useSearch()).get("status") ?? "";
  const [status, setStatus] = useState(initial);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const postings = useOwnerPostings(owner, { kind, status: status || undefined, q: owner.type === "company" ? q.trim() || undefined : undefined, page });
  const actions = useEmployerActions(owner.id, owner);
  const { toast } = useToast();
  const editable = owner.canRecruit && !owner.blocked;
  const noun = kind === "internship" ? "tin thực tập" : "tin tuyển dụng";
  const createHref = `${owner.base}/jobs/create${kind === "internship" ? "?kind=internship" : ""}`;

  function setPostingStatus(p: EmployerPosting, next: "published" | "paused" | "closed" | "draft") {
    actions.setPostingStatus.mutate({ publicId: p.publicId, status: next }, {
      onSuccess: (r) => toast({ title: r.status === "pending_review" ? "Tin đã gửi duyệt" : `Tin chuyển sang: ${POSTING_STATUS_LABEL[r.status]}`, description: r.status === "pending_review" ? "Tin sẽ hiển thị sau khi CareerConnect duyệt nội dung." : undefined }),
      onError: (e) => toast({ title: "Không đổi được trạng thái", description: e.message, variant: "destructive" }),
    });
  }
  function remove(p: EmployerPosting) {
    if (!window.confirm(`Xóa tin “${p.title}”? Hồ sơ đã nhận vẫn được giữ lại.`)) return;
    actions.deletePosting.mutate(p.publicId, { onSuccess: () => toast({ title: "Đã xóa tin" }), onError: (e) => toast({ title: "Không xóa được tin", description: e.message, variant: "destructive" }) });
  }

  const pageCount = Math.ceil((postings.data?.total ?? 0) / 20);
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title={kind === "internship" ? "Tin thực tập" : kind === "job" ? "Tin tuyển dụng" : "Tin tuyển dụng và thực tập"} subtitle={`${postings.data?.total ?? 0} ${noun}`}
        actions={editable ? <Button asChild size="sm"><Link href={createHref}><Plus className="mr-1 h-4 w-4" />Tạo {noun}</Link></Button> : undefined} />
      <div className="mb-4 flex flex-wrap gap-2">
        {owner.type === "company" && <input className={`${inputClass} max-w-xs`} placeholder="Tìm theo tiêu đề" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Tìm tin theo tiêu đề" />}
        <select className={`${inputClass} max-w-[200px]`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Lọc theo trạng thái">
          <option value="">Tất cả trạng thái</option>{STATUSES.map((s) => <option key={s} value={s}>{POSTING_STATUS_LABEL[s]}</option>)}
        </select>
      </div>

      {postings.isLoading ? <Spinner /> : postings.isError ? <ErrorNote error={postings.error} onRetry={() => postings.refetch()} /> : !postings.data?.items.length ? (
        <Empty title={`Chưa có ${noun} nào${status || q ? " khớp bộ lọc" : ""}`} hint={owner.blocked ? "Hồ sơ doanh nghiệp cần được cập nhật trước khi tạo tin." : "Tin được lưu nháp trước, bạn chủ động bấm Đăng khi sẵn sàng."}
          action={editable ? <Button asChild size="sm"><Link href={createHref}>Tạo {noun} đầu tiên</Link></Button> : undefined} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-2.5">Tin</th><th className="px-3 py-2.5">Trạng thái</th><th className="px-3 py-2.5">Hồ sơ</th><th className="px-3 py-2.5">Lượt xem</th><th className="px-3 py-2.5">Hạn nộp</th><th className="px-4 py-2.5 text-right">Thao tác</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {postings.data.items.map((p) => (
                <tr key={p.publicId} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-500">{[p.provinceName, p.industryName, formatSalary({ ...p, salaryNegotiable: false })].filter(Boolean).join(" · ")}</p>
                    <p className="text-xs text-slate-400">Tạo {formatDate(p.createdAt)}{p.publishedAt ? ` · Đăng ${formatDate(p.publishedAt)}` : ""}</p>
                  </td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${POSTING_STATUS_STYLE[p.status]}`}>{POSTING_STATUS_LABEL[p.status]}</span>{p.status === "rejected" && p.moderationNote && <p className="mt-1 max-w-[220px] text-xs text-red-700">Lý do: {p.moderationNote}</p>}{p.status === "pending_review" && <p className="mt-1 text-xs text-slate-500">Thường duyệt trong 1 ngày làm việc</p>}</td>
                  <td className="px-3 py-3"><Link href={`${owner.base}/${owner.type === "school" ? "job-applications" : "applications"}?posting=${p.publicId}`} className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"><Users className="h-3.5 w-3.5" />{p.applyCount}</Link>{p.newApplications > 0 && <span className="ml-1 rounded-full bg-red-100 px-1.5 text-xs font-semibold text-red-700">{p.newApplications} mới</span>}</td>
                  <td className="px-3 py-3 text-slate-600"><span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{p.viewCount}</span></td>
                  <td className="px-3 py-3 text-slate-600">{p.expiresAt ? formatDate(p.expiresAt) : "Đặt khi đăng"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {p.publishedAt && <Button asChild size="sm" variant="ghost"><Link href={`${owner.base}/analytics/jobs/${p.publicId}`}><BarChart3 className="mr-1 h-3.5 w-3.5" />Thống kê</Link></Button>}
                      {p.status === "published" && <Button asChild size="sm" variant="ghost"><Link href={postingHref(p)}><ExternalLink className="mr-1 h-3.5 w-3.5" />Xem</Link></Button>}
                      {editable && <>
                        <Button asChild size="sm" variant="outline"><Link href={`${owner.base}/jobs/${p.publicId}/edit`}><Pencil className="mr-1 h-3.5 w-3.5" />Sửa</Link></Button>
                        {["draft", "paused", "closed"].includes(p.status) && <Button size="sm" onClick={() => setPostingStatus(p, "published")}>Đăng</Button>}
                        {["expired", "rejected"].includes(p.status) && <Button asChild size="sm"><Link href={`${owner.base}/jobs/${p.publicId}/edit`}>{p.status === "expired" ? "Gia hạn" : "Sửa và gửi lại"}</Link></Button>}
                        {p.status === "published" && <Button size="sm" variant="outline" onClick={() => setPostingStatus(p, "paused")}>Tạm ẩn</Button>}
                        {["published", "paused"].includes(p.status) && <Button size="sm" variant="outline" onClick={() => setPostingStatus(p, "closed")}>Đóng</Button>}
                        {["pending_review", "rejected"].includes(p.status) && <Button size="sm" variant="outline" onClick={() => setPostingStatus(p, "draft")}>Về nháp</Button>}
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(p)}>Xóa</Button>
                      </>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pageCount > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page} / {pageCount}</span>
          <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Sau</Button>
        </div>
      )}
    </div>
  );
}
