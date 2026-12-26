import { useState } from "react";
import { Link } from "wouter";
import { BellRing, CalendarRange, ListChecks, RefreshCw } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, ErrorNote, PageTitle, Spinner } from "@/recruitment/shared";
import { useSchoolInternshipActions, useSchoolPlacements, useSchoolTerms, type PlacementView, type SchoolPlacement } from "@/recruitment/internships";
import { SampleSchool } from "@/recruitment/internship-samples";
import { useRemindUnplaced, useUnplaced } from "@/recruitment/internship-listings";
import { ROUTE_LABEL, formatDay } from "@/recruitment/internships";
import { ConfirmationLinkNote, ReasonPrompt, SchoolPlacementCard, TabBar, TermFilter, useQueryParam } from "./internship-shared";

type PlacedView = Exclude<PlacementView, "queue" | "all">;
type View = PlacedView | "unplaced";
const EMPTY: Record<PlacedView, string> = {
  waiting_company: "Không có thỏa thuận nào đang chờ doanh nghiệp xác nhận.",
  current: "Chưa có sinh viên nào đang thực tập theo thỏa thuận đã xác nhận.",
  closed: "Chưa có thỏa thuận nào kết thúc, bị từ chối hoặc bị hủy.",
};

/** Theo dõi thực tập (F-TR4): thỏa thuận chờ doanh nghiệp, đang thực tập, đã đóng. */
export default function SchoolInternshipsPage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const [view, setView] = useQueryParam("view", "current");
  const [term, setTerm] = useQueryParam("term", "");
  const terms = useSchoolTerms(schoolId);
  const placements = useSchoolPlacements(schoolId, { view: view === "unplaced" ? "current" : view as PlacedView, term: term || undefined });
  const unplaced = useUnplaced(schoolId);
  const [link, setLink] = useState<{ url: string; delivery: "sent" | "not_configured" | "failed" | null } | null>(null);

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để theo dõi thực tập" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;

  const counts = placements.data?.counts ?? {};
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Sinh viên thực tập" subtitle="Mỗi thỏa thuận có đủ ba bên: sinh viên đăng ký, trường duyệt, doanh nghiệp xác nhận."
        actions={<div className="flex flex-wrap gap-2">
          <TermFilter schoolId={schoolId} value={term} onChange={setTerm} />
          <Button variant="outline" asChild><Link href="/school-admin/internship-queue"><ListChecks className="mr-1.5 h-4 w-4" />Hàng chờ duyệt{counts.queue ? ` (${counts.queue})` : ""}</Link></Button>
          <Button variant="outline" asChild><Link href="/school-admin/internship-terms"><CalendarRange className="mr-1.5 h-4 w-4" />Đợt thực tập</Link></Button>
        </div>} />
      <TabBar<View> value={view as View} onChange={setView} tabs={[
        { key: "unplaced", label: "Chưa có nơi thực tập", count: unplaced.data?.length },
        { key: "waiting_company", label: "Chờ doanh nghiệp xác nhận", count: counts.waiting_company },
        { key: "current", label: "Đã xác nhận, đang thực tập", count: counts.current },
        { key: "closed", label: "Đã đóng", count: counts.closed },
      ]} />
      {link && <ConfirmationLinkNote url={link.url} delivery={link.delivery} onClose={() => setLink(null)} />}
      {view === "unplaced" ? <Unplaced schoolId={schoolId} termName={term ? terms.data?.find((t) => t.publicId === term)?.name : undefined} /> : placements.isLoading ? <Spinner /> : placements.isError ? <ErrorNote error={placements.error} onRetry={() => placements.refetch()} /> : !placements.data?.items.length ? (
        <Empty title={EMPTY[view as PlacedView] ?? "Không có dữ liệu"} hint={term ? "Thử bỏ lọc theo đợt." : undefined} />
      ) : (
        <ul className="space-y-3">{placements.data.items.map((p) => <Row key={p.publicId} schoolId={schoolId} placement={p} onLink={setLink} />)}</ul>
      )}
      {terms.data?.length === 0 && <SampleSchool />}
    </div>
  );
}

function Row({ schoolId, placement: p, onLink }: { schoolId: number; placement: SchoolPlacement; onLink: (l: { url: string; delivery: "sent" | "not_configured" | "failed" | null }) => void }) {
  const actions = useSchoolInternshipActions(schoolId);
  const { toast } = useToast();
  const [cancelling, setCancelling] = useState(false);
  const waitingCompany = p.status === "pending" && p.schoolDecision === "approved" && p.companyDecision === "pending";
  const cancellable = p.status === "pending" || p.status === "confirmed";
  if (!waitingCompany && !cancellable) return <SchoolPlacementCard placement={p} />;
  return (
    <SchoolPlacementCard placement={p} actions={cancelling ? (
      <ReasonPrompt label="Lý do hủy (sinh viên và doanh nghiệp sẽ thấy)" confirmLabel="Hủy thỏa thuận" busy={actions.cancelPlacement.isPending} onCancel={() => setCancelling(false)}
        onConfirm={(reason) => actions.cancelPlacement.mutate({ publicId: p.publicId, reason }, {
          onSuccess: () => toast({ title: "Đã hủy thỏa thuận", description: "Sinh viên trở lại trạng thái đủ điều kiện, có thể khai nơi khác." }),
          onError: (e) => toast({ title: "Không hủy được", description: e.message, variant: "destructive" }),
        })} />
    ) : (
      <>
        {cancellable && <Button size="sm" variant="ghost" className="text-red-700" onClick={() => setCancelling(true)}>Hủy thỏa thuận</Button>}
        {waitingCompany && (
          <Button size="sm" variant="outline" disabled={actions.newLink.isPending} onClick={() => actions.newLink.mutate(p.publicId, {
            onSuccess: (r) => onLink({ url: r.confirmationUrl, delivery: r.emailDelivery }),
            onError: (e) => toast({ title: "Không tạo được link", description: e.message, variant: "destructive" }),
          })}><RefreshCw className="mr-1 h-3.5 w-3.5" />Gửi lại link xác nhận</Button>
        )}
      </>
    )} />
  );
}

/** INT-24: ai đã đăng ký đợt mà chưa có nơi, đã chủ động đến đâu, và nút nhắc. */
function Unplaced({ schoolId, termName }: { schoolId: number; termName?: string }) {
  const list = useUnplaced(schoolId);
  const remind = useRemindUnplaced(schoolId);
  const { toast } = useToast();
  const [picked, setPicked] = useState<string[]>([]);
  if (list.isLoading) return <Spinner />;
  if (list.isError) return <ErrorNote error={list.error} onRetry={() => list.refetch()} />;
  const rows = (list.data ?? []).filter((r) => !termName || r.termName === termName);
  if (!rows.length) return <Empty title="Mọi sinh viên đã đăng ký đều có nơi thực tập" hint={termName ? "Thử bỏ lọc theo đợt." : "Danh sách này gồm sinh viên đã đăng ký đợt đang mở nhưng chưa có thỏa thuận."} />;
  const idle = rows.filter((r) => !r.listingOpen && !r.contacted && !r.reminded);
  const chosen = picked.filter((id) => rows.some((r) => r.publicId === id && !r.reminded));
  const toggle = (id: string) => setPicked((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#475467]">{rows.length} sinh viên chưa có nơi, trong đó {rows.filter((r) => !r.listingOpen && !r.contacted).length} bạn chưa đăng đơn và chưa liên hệ doanh nghiệp nào.</p>
        <div className="flex flex-wrap gap-2">
          {idle.length > 0 && <Button size="sm" variant="outline" onClick={() => setPicked(idle.map((r) => r.publicId))}>Chọn {idle.length} bạn chưa bắt đầu</Button>}
          <Button size="sm" disabled={!chosen.length || remind.isPending} onClick={() => remind.mutate(chosen, {
            onSuccess: (r) => { setPicked([]); toast({ title: `Đã nhắc ${r.reminded} sinh viên`, description: "Các bạn nhận thông báo kèm đường dẫn đăng đơn xin thực tập." }); },
            onError: (e) => toast({ title: "Chưa nhắc được", description: e.message, variant: "destructive" }),
          })}><BellRing className="mr-1.5 h-4 w-4" />Nhắc {chosen.length || ""} sinh viên</Button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-[#e6e8ed] bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-[#f8f9fb] text-xs text-[#667085]"><tr><th className="w-10 p-3"><span className="sr-only">Chọn</span></th><th className="p-3">Sinh viên</th><th className="p-3">Đợt</th><th className="p-3">Hướng tìm nơi</th><th className="p-3">Đơn xin thực tập</th><th className="p-3">Doanh nghiệp đã liên hệ</th></tr></thead>
          <tbody className="divide-y divide-[#eef0f3]">{rows.map((r) => (
            <tr key={r.publicId}>
              <td className="p-3"><input type="checkbox" aria-label={`Chọn ${r.fullName}`} disabled={r.reminded} checked={chosen.includes(r.publicId)} onChange={() => toggle(r.publicId)} /></td>
              <td className="p-3"><p className="font-semibold text-[#141d2f]">{r.fullName}</p><p className="text-xs text-[#667085]">{[r.studentCode, r.major].filter(Boolean).join(" · ")}</p></td>
              <td className="p-3">{r.termName}<p className="text-xs text-[#667085]">Bắt đầu {formatDay(r.termStart)}</p></td>
              <td className="p-3">{ROUTE_LABEL[r.route]}</td>
              <td className="p-3">{r.listingOpen ? <span className="text-emerald-700">Đang hiển thị</span> : r.reminded ? "Đã nhắc trong 7 ngày" : "Chưa đăng"}</td>
              <td className="p-3">{r.contacted || "Chưa"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-[#667085]">Mỗi sinh viên được nhắc tối đa một lần trong 7 ngày. Nhà trường không xem nội dung CV hay tin nhắn với doanh nghiệp.</p>
    </div>
  );
}
