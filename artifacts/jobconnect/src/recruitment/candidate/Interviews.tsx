import { useState } from "react";
import { Link } from "wouter";
import { CalendarCheck, MapPin, Phone, Video } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCandidateActions, useMyInterviews, type MyInterview } from "../api";
import { Empty, ErrorNote, Field, PageTitle, Spinner, formatDateTime, inputClass, usePortalHref } from "../shared";

const MODE = { video: ["Trực tuyến", Video], phone: ["Điện thoại", Phone], onsite: ["Trực tiếp", MapPin] } as const;

export default function CandidateInterviews() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const ph = usePortalHref();
  const interviews = useMyInterviews();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [asking, setAsking] = useState<{ id: number; answer: "reschedule" | "declined"; note: string } | null>(null);
  const answer = (id: number, value: "confirmed" | "reschedule" | "declined", note?: string) => actions.answerInterview.mutate({ id, answer: value, note: note || null }, {
    onSuccess: () => { setAsking(null); toast({ title: { confirmed: "Đã xác nhận tham gia phỏng vấn", reschedule: "Đã gửi đề nghị đổi giờ", declined: "Đã báo bạn không tham gia" }[value], description: "Nhà tuyển dụng nhận được thông báo ngay." }); },
    onError: (e) => toast({ title: "Chưa gửi được câu trả lời", description: e.message, variant: "destructive" }),
  });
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
          {i.status !== "scheduled" ? <Badge variant="secondary">{i.status === "completed" ? "Đã phỏng vấn" : i.status === "cancelled" ? (i.candidateResponse === "declined" ? "Bạn không tham gia" : "Đã hủy") : "Vắng mặt"}</Badge>
            : i.candidateResponse === "confirmed" ? <Badge className="border-0 bg-emerald-100 text-emerald-800">Bạn đã xác nhận</Badge>
            : i.candidateResponse === "reschedule" ? <Badge className="border-0 bg-sky-100 text-sky-800">Đang chờ đổi giờ</Badge>
            : isUpcoming ? <Badge className="border-0 bg-amber-100 text-amber-800">Chờ bạn trả lời</Badge> : null}
        </div>
        <p className="mt-2 text-sm font-semibold text-violet-700">{formatDateTime(i.scheduledStart)} – {new Date(i.scheduledEnd).toLocaleTimeString("vi-VN", { timeStyle: "short" })}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><Icon className="h-4 w-4" />{label}{i.locationOrLink && !isLink ? ` · ${i.locationOrLink}` : ""}</p>
        {i.note && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">{i.note}</p>}
        {i.status === "cancelled" && i.cancelReason && i.candidateResponse !== "declined" && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">Lý do hủy: {i.cancelReason}</p>}
        {i.candidateNote && <p className="mt-2 text-sm text-slate-600">Bạn đã nhắn: “{i.candidateNote}”</p>}
        {isUpcoming && (
          <div className="mt-3 flex flex-wrap gap-2">
            {i.candidateResponse !== "confirmed" && <Button size="sm" disabled={actions.answerInterview.isPending} onClick={() => answer(i.id, "confirmed")}>Xác nhận tham gia</Button>}
            <Button size="sm" variant="outline" onClick={() => setAsking({ id: i.id, answer: "reschedule", note: "" })}>Xin đổi giờ</Button>
            <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setAsking({ id: i.id, answer: "declined", note: "" })}>Không tham gia</Button>
            {isLink && <Button asChild size="sm" variant="outline"><a href={i.locationOrLink!} target="_blank" rel="noopener noreferrer">Mở liên kết phỏng vấn</a></Button>}
            <Button asChild size="sm" variant="ghost"><Link href={ph(`/candidate/applied-jobs?application=${i.applicationPublicId}`)}>Xem đơn ứng tuyển</Link></Button>
          </div>
        )}
        {asking?.id === i.id && (
          <form className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3" onSubmit={(e) => { e.preventDefault(); answer(i.id, asking.answer, asking.note.trim()); }}>
            <Field label={asking.answer === "reschedule" ? "Bạn có thể tham gia vào lúc nào?" : "Lý do không tham gia (không bắt buộc)"} required={asking.answer === "reschedule"} hint={asking.answer === "reschedule" ? "Ví dụ: sau 14 giờ thứ Tư, hoặc cả ngày thứ Sáu." : "Lịch này sẽ được hủy. Đơn ứng tuyển của bạn vẫn còn."}>
              <textarea rows={2} maxLength={500} required={asking.answer === "reschedule"} className={inputClass} value={asking.note} onChange={(e) => setAsking({ ...asking, note: e.target.value })} />
            </Field>
            <div className="mt-2 flex gap-2"><Button type="submit" size="sm" disabled={actions.answerInterview.isPending}>{asking.answer === "reschedule" ? "Gửi đề nghị đổi giờ" : "Báo không tham gia"}</Button><Button type="button" size="sm" variant="ghost" onClick={() => setAsking(null)}>Bỏ qua</Button></div>
          </form>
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
