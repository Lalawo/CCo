import { Link } from "wouter";
import { CalendarCheck, MapPin, Phone, Video } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCandidateActions, useMyInterviews, type MyInterview } from "../api";
import { Empty, ErrorNote, PageTitle, Spinner, formatDateTime, usePortalHref } from "../shared";

const MODE = { video: ["Trực tuyến", Video], phone: ["Điện thoại", Phone], onsite: ["Trực tiếp", MapPin] } as const;

export default function CandidateInterviews() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const ph = usePortalHref();
  const interviews = useMyInterviews();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const now = Date.now();
  const upcoming = (interviews.data ?? []).filter((i) => i.status === "scheduled" && new Date(i.scheduledEnd).getTime() >= now).reverse();
  const past = (interviews.data ?? []).filter((i) => !(i.status === "scheduled" && new Date(i.scheduledEnd).getTime() >= now));

  const card = (i: MyInterview, isUpcoming: boolean) => {
    const [label, Icon] = MODE[i.mode];
    const isLink = /^https?:\/\//.test(i.locationOrLink ?? "");
    return (
      <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-bold text-slate-900">{i.postingTitle}</p>
            <p className="text-sm text-slate-600">{i.companyName}</p>
          </div>
          {i.status !== "scheduled" ? <Badge variant="secondary">{i.status === "completed" ? "Đã phỏng vấn" : i.status === "cancelled" ? "Đã hủy" : "Vắng mặt"}</Badge>
            : i.candidateConfirmedAt ? <Badge className="border-0 bg-emerald-100 text-emerald-800">Bạn đã xác nhận</Badge>
            : isUpcoming ? <Badge className="border-0 bg-amber-100 text-amber-800">Chờ bạn xác nhận</Badge> : null}
        </div>
        <p className="mt-2 text-sm font-semibold text-violet-700">{formatDateTime(i.scheduledStart)} – {new Date(i.scheduledEnd).toLocaleTimeString("vi-VN", { timeStyle: "short" })}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Icon className="h-4 w-4" />{label}{i.locationOrLink && !isLink ? ` · ${i.locationOrLink}` : ""}</p>
        {i.note && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">{i.note}</p>}
        {isUpcoming && (
          <div className="mt-3 flex flex-wrap gap-2">
            {!i.candidateConfirmedAt && <Button size="sm" disabled={actions.confirmInterview.isPending} onClick={() => actions.confirmInterview.mutate(i.id, { onSuccess: () => toast({ title: "Đã xác nhận tham gia phỏng vấn" }), onError: (e) => toast({ title: "Không xác nhận được", description: e.message, variant: "destructive" }) })}><CalendarCheck className="mr-1.5 h-4 w-4" />Xác nhận tham gia</Button>}
            {isLink && <Button asChild size="sm" variant="outline"><a href={i.locationOrLink!} target="_blank" rel="noopener noreferrer">Mở liên kết phỏng vấn</a></Button>}
            <Button asChild size="sm" variant="ghost"><Link href={ph(`/candidate/applied-jobs?application=${i.applicationPublicId}`)}>Xem đơn ứng tuyển</Link></Button>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Lịch phỏng vấn" subtitle="Lịch do nhà tuyển dụng đặt cho các đơn ứng tuyển của bạn." />
      {interviews.isLoading ? <Spinner /> : interviews.isError ? <ErrorNote error={interviews.error} onRetry={() => interviews.refetch()} /> : !interviews.data?.length ? (
        <Empty title="Chưa có lịch phỏng vấn" hint="Khi nhà tuyển dụng mời phỏng vấn, lịch sẽ xuất hiện tại đây và trong mục Thông báo." action={<Button asChild size="sm" variant="outline"><Link href={ph("/candidate/applied-jobs")}>Xem đơn đã nộp</Link></Button>} />
      ) : (
        <div className="space-y-6">
          <section><h2 className="mb-2 font-bold text-slate-900">Sắp tới ({upcoming.length})</h2>{upcoming.length ? <ul className="space-y-3">{upcoming.map((i) => card(i, true))}</ul> : <p className="text-sm text-slate-500">Không có lịch sắp tới.</p>}</section>
          {past.length > 0 && <section><h2 className="mb-2 font-bold text-slate-900">Đã qua ({past.length})</h2><ul className="space-y-3 opacity-80">{past.map((i) => card(i, false))}</ul></section>}
        </div>
      )}
    </div>
  );
}
