import { useState } from "react";
import { Link, useSearch } from "wouter";
import { Search } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCandidateActions, useEmployerActions, useEmployerPostings, useMeta, useNotificationPreferences, useRecommendedCandidates, useTalentSearch, type Level, type RecommendedCandidate, type TalentCandidate } from "../api";
import { MatchNote } from "../MatchNote";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, LEVEL_LABEL, PageTitle, Spinner, initials, inputClass, timeAgo } from "../shared";
import { canReview, useCompany } from "./company";

export default function EmployerCandidates() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

function Content() {
  const company = useCompany();
  const { data: meta } = useMeta();
  const [draft, setDraft] = useState({ q: "", provinceId: "", level: "" });
  const [query, setQuery] = useState(draft);
  const [page, setPage] = useState(1);
  const allowed = company.status === "active" && canReview(company.role);
  const result = useTalentSearch(company.companyId, { q: query.q.trim() || undefined, provinceId: Number(query.provinceId) || undefined, level: (query.level || undefined) as Level | undefined, page }, allowed);

  if (company.status !== "active") return <Empty title="Tính năng mở sau khi doanh nghiệp được xác minh" hint="Để bảo vệ ứng viên, chỉ doanh nghiệp đã xác minh mã số thuế mới tìm được hồ sơ." />;
  if (!canReview(company.role)) return <Empty title="Bạn không có quyền tìm ứng viên" hint="Cần quyền Quản lý tuyển dụng trở lên." />;

  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Tìm ứng viên" subtitle="Chỉ hiển thị ứng viên cho phép nhà tuyển dụng tìm thấy. Thông tin liên hệ mở khi ứng viên ứng tuyển vào tin của bạn." />
      <Recommended companyId={company.companyId} />
      <h2 className="mb-2 font-bold text-slate-900">Tìm theo chức danh</h2>
      <form className="mb-4 grid gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto]" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(draft); }}>
        <input className={inputClass} placeholder="Chức danh, VD: kế toán trưởng" value={draft.q} maxLength={80} onChange={(e) => setDraft({ ...draft, q: e.target.value })} aria-label="Chức danh" />
        <select className={inputClass} value={draft.provinceId} onChange={(e) => setDraft({ ...draft, provinceId: e.target.value })} aria-label="Tỉnh thành"><option value="">Toàn quốc</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select className={inputClass} value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value })} aria-label="Cấp bậc"><option value="">Mọi cấp bậc</option>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <Button type="submit"><Search className="mr-1.5 h-4 w-4" />Tìm</Button>
      </form>
      {result.isLoading ? <Spinner /> : result.isError ? <ErrorNote error={result.error} onRetry={() => result.refetch()} /> : !result.data?.items.length ? (
        <Empty title="Không tìm thấy ứng viên phù hợp" hint="Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc." />
      ) : (
        <ul className="space-y-3">
          {result.data.items.map((c) => <CandidateRow key={c.profileId} c={c} />)}
        </ul>
      )}
      {(page > 1 || result.data?.items.length === 20) && (
        <div className="mt-4 flex justify-center gap-3 text-sm"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span className="self-center">Trang {page}</span><Button variant="outline" size="sm" disabled={(result.data?.items.length ?? 0) < 20} onClick={() => setPage(page + 1)}>Sau</Button></div>
      )}
    </div>
  );
}

function CandidateRow({ c, action }: { c: TalentCandidate | RecommendedCandidate; action?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdf0f3] text-sm font-bold text-[#bd1e46]">{initials(c.fullName)}</span>
      <div className="min-w-[200px] flex-1">
        <p className="font-bold text-slate-900">{c.fullName}{c.jobSeekingStatus === "actively_looking" && <Badge className="ml-2 border-0 bg-emerald-100 text-emerald-800">Đang tìm việc</Badge>}{c.appliedToCompany && <Badge variant="outline" className="ml-2">Đã ứng tuyển công ty bạn</Badge>}</p>
        <p className="text-sm text-slate-600">{c.headline ?? "Chưa có chức danh"} · {c.yearsExperience} năm KN{c.currentLevel ? ` · ${LEVEL_LABEL[c.currentLevel]}` : ""}{c.provinceName ? ` · ${c.provinceName}` : ""}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">{c.skills.slice(0, 8).map((s) => <Badge key={s} variant="secondary" className="font-normal">{s}</Badge>)}</div>
        {"tier" in c && <MatchNote match={c} />}
        <p className="mt-1 text-xs text-slate-400">Cập nhật {timeAgo(c.updatedAt)}</p>
      </div>
      <div className="ml-auto flex shrink-0 flex-col items-end gap-2">
        {c.appliedToCompany && <Button asChild variant="outline" size="sm"><Link href="/employer/applications">Xem hồ sơ</Link></Button>}
        {action}
      </div>
    </li>
  );
}

/** Candidates whose profile and wishes fit one live job posting, best first. Opened from the daily digest with ?tin=<publicId>. */
function Recommended({ companyId }: { companyId: number }) {
  const fromLink = new URLSearchParams(useSearch()).get("tin");
  const postings = useEmployerPostings(companyId, { status: "published", kind: "job" });
  const live = postings.data?.items ?? [];
  const [picked, setPicked] = useState<string | null>(fromLink);
  const publicId = picked ?? live[0]?.publicId ?? null;
  const result = useRecommendedCandidates(publicId);
  const prefs = useNotificationPreferences();
  const actions = useCandidateActions();
  const employer = useEmployerActions(companyId);
  const { toast } = useToast();
  const invite = (c: RecommendedCandidate) => employer.inviteToApply.mutate({ publicId: publicId!, profileId: c.profileId }, {
    onSuccess: () => toast({ title: `Đã mời ${c.fullName} ứng tuyển`, description: "Ứng viên nhận thông báo kèm đường dẫn tới tin. Thông tin liên hệ mở khi họ ứng tuyển." }),
    onError: (e) => toast({ title: "Chưa gửi được lời mời", description: e instanceof Error ? e.message : undefined, variant: "destructive" }),
  });
  const INVITATION_LABEL = { sent: "Đã mời, chờ trả lời", applied: "Đã ứng tuyển theo lời mời", declined: "Ứng viên không quan tâm" } as const;
  if (postings.isLoading) return <Spinner />;
  if (!live.length && !fromLink) return null;
  return (
    <section className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="font-bold text-slate-900">Ứng viên gợi ý cho tin</h2>
        <select className={`${inputClass} max-w-xs`} value={publicId ?? ""} onChange={(e) => setPicked(e.target.value)} aria-label="Tin tuyển dụng">
          {publicId && !live.some((p) => p.publicId === publicId) && <option value={publicId}>{result.data?.posting.title ?? "Tin đã chọn"}</option>}
          {live.map((p) => <option key={p.publicId} value={p.publicId}>{p.title}</option>)}
        </select>
      </div>
      <p className="mb-3 text-xs text-slate-500">Xét cả hai chiều: ứng viên đáp ứng yêu cầu của tin, và tin hợp với nơi làm, mức lương, vị trí ứng viên mong muốn. Thông tin liên hệ chỉ mở khi ứng viên ứng tuyển.</p>
      {result.isLoading ? <Spinner /> : result.isError ? <ErrorNote error={result.error} onRetry={() => result.refetch()} /> : !result.data?.items.length ? (
        <Empty title="Chưa có ứng viên phù hợp với tin này" hint="Thêm kỹ năng yêu cầu hoặc mức lương rõ ràng giúp gợi ý chính xác hơn." />
      ) : (
        <ul className="space-y-3">{result.data.items.slice(0, 10).map((c) => (
          <CandidateRow key={c.profileId} c={c} action={c.invitation ? <span className="text-xs text-slate-500">{INVITATION_LABEL[c.invitation]}</span>
            : !c.appliedToCompany && <Button size="sm" disabled={employer.inviteToApply.isPending} onClick={() => invite(c)}>Mời ứng tuyển</Button>} />
        ))}</ul>
      )}
      {prefs.data && (
        <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={prefs.data.candidateMatches === "daily"} disabled={actions.saveNotificationPreferences.isPending}
            onChange={(e) => actions.saveNotificationPreferences.mutate({ ...prefs.data!, candidateMatches: e.target.checked ? "daily" : "off" })} />
          Mỗi ngày báo cho tôi khi có hồ sơ mới rất phù hợp với tin đang đăng
        </label>
      )}
    </section>
  );
}
