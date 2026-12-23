import { useState } from "react";
import { Link } from "wouter";
import { Search } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMeta, useTalentSearch, type Level } from "../api";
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
      <form className="mb-4 grid gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_180px_180px_auto]" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(draft); }}>
        <input className={inputClass} placeholder="Chức danh, VD: kế toán trưởng" value={draft.q} maxLength={80} onChange={(e) => setDraft({ ...draft, q: e.target.value })} aria-label="Chức danh" />
        <select className={inputClass} value={draft.provinceId} onChange={(e) => setDraft({ ...draft, provinceId: e.target.value })} aria-label="Tỉnh thành"><option value="">Toàn quốc</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select className={inputClass} value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value })} aria-label="Cấp bậc"><option value="">Mọi cấp bậc</option>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <Button type="submit"><Search className="mr-1.5 h-4 w-4" />Tìm</Button>
      </form>
      {result.isLoading ? <Spinner /> : result.isError ? <ErrorNote error={result.error} onRetry={() => result.refetch()} /> : !result.data?.items.length ? (
        <Empty title="Không tìm thấy ứng viên phù hợp" hint="Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc." />
      ) : (
        <ul className="space-y-3">
          {result.data.items.map((c) => (
            <li key={c.profileId} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdf0f3] text-sm font-bold text-[#bd1e46]">{initials(c.fullName)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900">{c.fullName}{c.jobSeekingStatus === "actively_looking" && <Badge className="ml-2 border-0 bg-emerald-100 text-emerald-800">Đang tìm việc</Badge>}{c.appliedToCompany && <Badge variant="outline" className="ml-2">Đã ứng tuyển công ty bạn</Badge>}</p>
                <p className="text-sm text-slate-600">{c.headline ?? "Chưa có chức danh"} · {c.yearsExperience} năm KN{c.currentLevel ? ` · ${LEVEL_LABEL[c.currentLevel]}` : ""}{c.provinceName ? ` · ${c.provinceName}` : ""}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">{c.skills.slice(0, 8).map((s) => <Badge key={s} variant="secondary" className="font-normal">{s}</Badge>)}</div>
                <p className="mt-1 text-xs text-slate-400">Cập nhật {timeAgo(c.updatedAt)}</p>
              </div>
              {c.appliedToCompany && <Button asChild variant="outline" size="sm"><Link href="/employer/applications">Xem hồ sơ</Link></Button>}
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || result.data?.items.length === 20) && (
        <div className="mt-4 flex justify-center gap-3 text-sm"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span className="self-center">Trang {page}</span><Button variant="outline" size="sm" disabled={(result.data?.items.length ?? 0) < 20} onClick={() => setPage(page + 1)}>Sau</Button></div>
      )}
    </div>
  );
}
