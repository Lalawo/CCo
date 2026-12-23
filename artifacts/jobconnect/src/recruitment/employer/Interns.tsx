import { useState } from "react";
import { useSearch } from "wouter";
import { GraduationCap, Mail, Phone } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, PageTitle, Spinner } from "../shared";
import { CompanyDecisionForm, PhaseBadge, PlacementFacts, PlacementTracker } from "../internship-ui";
import { ROUTE_LABEL, TERM_KIND_LABEL, formatDay, weeksBetween, useCompanyInternshipActions, useCompanyPlacements, type CompanyPlacement } from "../internships";
import { canRecruit, canReview, useCompany } from "./company";
import { useCompanyRequests } from "../internship-requests";
import { CompanyInternshipRequests, CompanyRequestDetailView } from "./InternshipRequests";
import { InternWork } from "./InternWork";
import { InternshipOffers } from "./InternshipOffers";

type View = "students" | "requests" | "current" | "closed" | "offers";

/** Thực tập sinh (F-DN2): đề nghị tiếp nhận từ nhà trường, sinh viên đang thực tập, đã kết thúc. */
export default function EmployerInterns() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

function Content() {
  const company = useCompany();
  const openRequest = new URLSearchParams(useSearch()).get("de-nghi");
  const [view, setView] = useState<View>("students");
  const list = useCompanyPlacements(company.companyId, view === "offers" || view === "students" ? "requests" : view);
  const students = useCompanyRequests(company.companyId, "open").data?.counts.open ?? 0;
  const counts = list.data?.counts ?? {};
  const tabs: [View, string, number?][] = [["students", "Đề nghị từ sinh viên", students], ["requests", "Đề nghị từ nhà trường", counts.requests], ["current", "Đang và sắp thực tập", counts.current], ["closed", "Đã kết thúc", counts.closed], ["offers", "Chỉ tiêu theo đợt của trường"]];
  if (openRequest) return <CompanyRequestDetailView key={openRequest} publicId={openRequest} />;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Thực tập sinh" subtitle="Trả lời sinh viên xin thực tập, xác nhận với nhà trường và theo dõi các bạn đang thực tập." />
      <div role="tablist" className="mb-4 flex flex-wrap gap-1 border-b border-[#e6e8ed]">
        {tabs.map(([k, label, count]) => (
          <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)} className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${view === k ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#667085]"}`}>
            {label}{count ? <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{count}</span> : null}
          </button>
        ))}
      </div>
      {view === "students" ? <CompanyInternshipRequests /> : view === "offers" ? <InternshipOffers companyId={company.companyId} canEdit={canRecruit(company.role)} /> : list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        <Empty title={view === "requests" ? "Không có đề nghị nào từ nhà trường đang chờ" : view === "current" ? "Chưa có thực tập sinh" : "Chưa có thỏa thuận nào kết thúc"}
          hint={view === "requests" ? "Đề nghị cũng được gửi qua email cho người hướng dẫn sinh viên khai. Một trong hai cách xác nhận là đủ." : undefined} />
      ) : (
        <ul className="space-y-3">{list.data.items.map((p) => <InternCard key={p.publicId} placement={p} companyId={company.companyId} canAnswer={canRecruit(company.role)} canReview={canReview(company.role)} />)}</ul>
      )}
    </div>
  );
}

function InternCard({ placement: p, companyId, canAnswer, canReview: reviewer }: { placement: CompanyPlacement; companyId: number; canAnswer: boolean; canReview: boolean }) {
  const [open, setOpen] = useState(p.companyDecision === "pending" && p.status === "pending");
  const decide = useCompanyInternshipActions();
  const { toast } = useToast();
  const answerable = p.status === "pending" && p.companyDecision === "pending";
  return (
    <li className="rounded-2xl border border-[#e6e8ed] bg-white">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full flex-wrap items-start justify-between gap-3 p-4 text-left">
        <div className="min-w-0">
          <p className="font-semibold text-[#141d2f]">{p.fullName} <span className="font-normal text-[#667085]">· {p.schoolName}</span></p>
          <p className="text-sm text-[#344054]">{p.position}{p.major ? ` · ngành ${p.major}` : ""}{p.academicYearNo ? ` · năm ${p.academicYearNo}` : ""}</p>
          <p className="text-xs text-[#667085]">{TERM_KIND_LABEL[p.termKind]} · {p.termName} · {formatDay(p.startDate)} – {formatDay(p.endDate)} ({weeksBetween(p.startDate, p.endDate)} tuần, trường yêu cầu tối thiểu {p.termMinWeeks}) · {ROUTE_LABEL[p.route]}</p>
        </div>
        <PhaseBadge placement={p} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-[#eef0f3] p-4">
          <PlacementTracker placement={p} />
          <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
            <PlacementFacts placement={p}>
              {p.jobDescription && <div className="sm:col-span-2"><dt className="text-xs text-[#667085]">Mô tả công việc</dt><dd className="whitespace-pre-line">{p.jobDescription}</dd></div>}
              {p.companyNote && <div className="sm:col-span-2"><dt className="text-xs text-[#667085]">Ghi chú của công ty</dt><dd>{p.companyNote}</dd></div>}
            </PlacementFacts>
            <aside className="space-y-3 rounded-xl bg-[#f8f9fb] p-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-[#667085]">Sinh viên</p>
                <p className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{p.email}</p>
                {p.phone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{p.phone}</p>}
                <p className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" />Điểm TB: {p.shareGpa && p.gpa ? p.gpa : "sinh viên không chia sẻ"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-[#667085]">Đầu mối nhà trường</p>
                <p>{p.schoolContactName ?? p.schoolName}</p>
                {p.schoolContactEmail && <p className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{p.schoolContactEmail}</p>}
                {p.schoolContactPhone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{p.schoolContactPhone}</p>}
              </div>
            </aside>
          </div>
          {answerable && (canAnswer ? (
            <div className="border-t border-[#eef0f3] pt-4">
              <p className="mb-3 text-sm font-semibold text-[#141d2f]">Trả lời đề nghị tiếp nhận</p>
              <CompanyDecisionForm placement={p} busy={decide.isPending} onSubmit={(body) => decide.mutate({ publicId: p.publicId, body }, {
                onSuccess: () => toast({ title: body.decision === "confirmed" ? "Đã xác nhận tiếp nhận" : "Đã gửi từ chối", description: body.decision === "confirmed" && p.schoolDecision === "pending" ? "Đang chờ nhà trường duyệt." : undefined }),
                onError: (e) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" }),
              })} />
            </div>
          ) : <p className="border-t border-[#eef0f3] pt-3 text-sm text-[#667085]">Cần quyền Chuyên viên tuyển dụng trở lên để trả lời đề nghị.</p>)}
          {["confirmed", "grading", "completed"].includes(p.status) && <InternWork publicId={p.publicId} companyId={companyId} canReview={reviewer} />}
          {!answerable && <div className="flex justify-end"><Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Thu gọn</Button></div>}
        </div>
      )}
    </li>
  );
}
