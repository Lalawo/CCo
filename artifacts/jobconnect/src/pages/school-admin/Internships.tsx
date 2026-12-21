import { useState } from "react";
import { Link } from "wouter";
import { CalendarRange, ListChecks, RefreshCw } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, ErrorNote, PageTitle, Spinner } from "@/recruitment/shared";
import { useSchoolInternshipActions, useSchoolPlacements, type PlacementView, type SchoolPlacement } from "@/recruitment/internships";
import { ConfirmationLinkNote, ReasonPrompt, SchoolPlacementCard, TabBar, TermFilter, useQueryParam } from "./internship-shared";

type View = Exclude<PlacementView, "queue" | "all">;
const EMPTY: Record<View, string> = {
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
  const placements = useSchoolPlacements(schoolId, { view: view as View, term: term || undefined });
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
        { key: "waiting_company", label: "Chờ doanh nghiệp xác nhận", count: counts.waiting_company },
        { key: "current", label: "Đã xác nhận, đang thực tập", count: counts.current },
        { key: "closed", label: "Đã đóng", count: counts.closed },
      ]} />
      {link && <ConfirmationLinkNote url={link.url} delivery={link.delivery} onClose={() => setLink(null)} />}
      {placements.isLoading ? <Spinner /> : placements.isError ? <ErrorNote error={placements.error} onRetry={() => placements.refetch()} /> : !placements.data?.items.length ? (
        <Empty title={EMPTY[view as View] ?? "Không có dữ liệu"} hint={term ? "Thử bỏ lọc theo đợt." : undefined} />
      ) : (
        <ul className="space-y-3">{placements.data.items.map((p) => <Row key={p.publicId} schoolId={schoolId} placement={p} onLink={setLink} />)}</ul>
      )}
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
