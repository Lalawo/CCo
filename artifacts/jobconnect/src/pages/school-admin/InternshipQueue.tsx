import { useState } from "react";
import { Check, X } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, ErrorNote, PageTitle, Spinner } from "@/recruitment/shared";
import {
  REGISTRATION_STATUS_LABEL, ROUTE_LABEL, SCHEDULE_LABEL, formatDay, useSchoolInternshipActions, useSchoolPlacements, useSchoolRegistrations,
  type RegistrationStatus, type SchoolPlacement, type SchoolRegistration,
} from "@/recruitment/internships";
import { ConfirmationLinkNote, ReasonPrompt, SchoolPlacementCard, TabBar, TermFilter, useQueryParam } from "./internship-shared";

/** Hàng chờ duyệt (F-TR2, F-TR3): nơi thực tập sinh viên khai cần trường duyệt, và đăng ký cần cán bộ kiểm tra điều kiện. */
export default function InternshipQueuePage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

type Tab = "placements" | "registrations";

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const [tab, setTab] = useQueryParam("tab", "placements");
  const [term, setTerm] = useQueryParam("term", "");
  const placements = useSchoolPlacements(schoolId, { view: "queue", term: term || undefined });
  const registrations = useSchoolRegistrations(schoolId, { status: "submitted", term: term || undefined });
  const [link, setLink] = useState<{ url: string; delivery: "sent" | "not_configured" | "failed" | null } | null>(null);

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để duyệt thực tập" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Hàng chờ duyệt thực tập" subtitle="Duyệt nơi thực tập sinh viên khai và kiểm tra điều kiện các đăng ký hệ thống chưa tự xác định được."
        actions={<TermFilter schoolId={schoolId} value={term} onChange={setTerm} />} />
      <TabBar<Tab> value={tab as Tab} onChange={setTab} tabs={[
        { key: "placements", label: "Nơi thực tập chờ duyệt", count: placements.data?.counts.queue ?? placements.data?.items.length },
        { key: "registrations", label: "Đăng ký chờ kiểm tra điều kiện", count: registrations.data?.counts.submitted ?? registrations.data?.items.length },
      ]} />
      {link && <ConfirmationLinkNote url={link.url} delivery={link.delivery} onClose={() => setLink(null)} />}
      {tab === "registrations" ? (
        registrations.isLoading ? <Spinner /> : registrations.isError ? <ErrorNote error={registrations.error} onRetry={() => registrations.refetch()} /> : !registrations.data?.items.length ? (
          <Empty title="Không có đăng ký nào chờ kiểm tra" hint="Đăng ký đủ dữ liệu được hệ thống tự xác định điều kiện. Chỉ trường hợp thiếu tín chỉ, điểm hoặc thông tin lớp mới vào đây." />
        ) : <ul className="space-y-3">{registrations.data.items.map((r) => <RegistrationRow key={r.publicId} schoolId={schoolId} registration={r} />)}</ul>
      ) : (
        placements.isLoading ? <Spinner /> : placements.isError ? <ErrorNote error={placements.error} onRetry={() => placements.refetch()} /> : !placements.data?.items.length ? (
          <Empty title="Không có nơi thực tập nào chờ duyệt" hint="Khi sinh viên khai nơi tự liên hệ, hoặc doanh nghiệp chọn sinh viên qua tin thực tập, thỏa thuận sẽ xuất hiện ở đây." />
        ) : <ul className="space-y-3">{placements.data.items.map((p) => <QueuedPlacement key={p.publicId} schoolId={schoolId} placement={p} onLink={setLink} />)}</ul>
      )}
    </div>
  );
}

function QueuedPlacement({ schoolId, placement, onLink }: { schoolId: number; placement: SchoolPlacement; onLink: (l: { url: string; delivery: "sent" | "not_configured" | "failed" | null }) => void }) {
  const actions = useSchoolInternshipActions(schoolId);
  const { toast } = useToast();
  const [rejecting, setRejecting] = useState(false);
  const decide = (decision: "approved" | "rejected", note?: string) => actions.decidePlacement.mutate({ publicId: placement.publicId, decision, note: note || null }, {
    onSuccess: (r) => {
      toast({ title: decision === "approved" ? "Đã duyệt nơi thực tập" : "Đã từ chối", description: decision === "approved" ? (r.status === "confirmed" ? "Doanh nghiệp đã nhận từ trước, thỏa thuận có hiệu lực." : "Đã gửi đề nghị xác nhận cho doanh nghiệp.") : "Sinh viên nhận được lý do." });
      if (r.confirmationUrl) onLink({ url: r.confirmationUrl, delivery: r.emailDelivery });
    },
    onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
  });
  return (
    <SchoolPlacementCard placement={placement} actions={rejecting ? (
      <ReasonPrompt label="Lý do không duyệt (sinh viên sẽ thấy)" confirmLabel="Từ chối" busy={actions.decidePlacement.isPending} onCancel={() => setRejecting(false)} onConfirm={(note) => decide("rejected", note)} />
    ) : (
      <>
        <Button size="sm" variant="outline" onClick={() => setRejecting(true)}><X className="mr-1 h-3.5 w-3.5" />Không duyệt</Button>
        <Button size="sm" disabled={actions.decidePlacement.isPending} onClick={() => decide("approved")}><Check className="mr-1 h-3.5 w-3.5" />Duyệt{placement.companyDecision === "confirmed" ? "" : " và gửi doanh nghiệp xác nhận"}</Button>
      </>
    )} />
  );
}

function RegistrationRow({ schoolId, registration: r }: { schoolId: number; registration: SchoolRegistration }) {
  const actions = useSchoolInternshipActions(schoolId);
  const { toast } = useToast();
  const [rejecting, setRejecting] = useState(false);
  const decide = (decision: "eligible" | "ineligible", note?: string) => actions.decideEligibility.mutate({ publicId: r.publicId, decision, note: note || null }, {
    onSuccess: () => toast({ title: REGISTRATION_STATUS_LABEL[decision as RegistrationStatus], description: r.fullName }),
    onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
  });
  const facts: [string, string][] = [
    ["Đợt", r.termName], ["Hình thức", ROUTE_LABEL[r.route]], ["Có thể thực tập", `${formatDay(r.availableFrom)} – ${formatDay(r.availableTo)}`],
    ["Lịch", `${SCHEDULE_LABEL[r.workSchedule]}${r.daysPerWeek ? `, ${r.daysPerWeek} buổi/tuần` : ""}`],
    ["Tín chỉ tích lũy", r.creditsEarned != null ? String(r.creditsEarned) : "Chưa có dữ liệu"], ["Điểm TB", r.gpa ?? "Chưa có dữ liệu"],
    ["Khu vực mong muốn", r.provinces.length ? r.provinces.join(", ") : "Không chọn"], ["Liên hệ", [r.email, r.phone].filter(Boolean).join(" · ")],
  ];
  return (
    <li className="rounded-2xl border border-[#e6e8ed] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold text-[#141d2f]">{r.fullName} <span className="font-normal text-[#667085]">· {r.studentCode ?? "chưa có MSSV"}{r.major ? ` · ${r.major}` : ""}</span></p>
        <span className="text-xs text-[#667085]">Nộp {formatDay(r.submittedAt)}</span>
      </div>
      {r.eligibilityNote && <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">Hệ thống ghi chú: {r.eligibilityNote}</p>}
      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-4">
        {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-[#667085]">{k}</dt><dd className="font-medium text-[#141d2f]">{v}</dd></div>)}
      </dl>
      {r.note && <p className="mt-2 text-sm text-[#344054]"><span className="text-xs text-[#667085]">Sinh viên ghi chú: </span>{r.note}</p>}
      <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-[#eef0f3] pt-3">
        {rejecting ? (
          <ReasonPrompt label="Vì sao chưa đủ điều kiện (sinh viên sẽ thấy)" confirmLabel="Xác nhận chưa đủ" busy={actions.decideEligibility.isPending} onCancel={() => setRejecting(false)} onConfirm={(note) => decide("ineligible", note)} />
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={() => setRejecting(true)}>Chưa đủ điều kiện</Button>
            <Button size="sm" disabled={actions.decideEligibility.isPending} onClick={() => decide("eligible")}><Check className="mr-1 h-3.5 w-3.5" />Đủ điều kiện</Button>
          </>
        )}
      </div>
    </li>
  );
}
