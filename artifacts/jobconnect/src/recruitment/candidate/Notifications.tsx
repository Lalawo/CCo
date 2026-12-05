import { Link } from "wouter";
import { Bell, CheckCheck } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { useCandidateActions, useNotifications } from "../api";
import { Empty, ErrorNote, PageTitle, Spinner, formatDateTime, usePortalHref } from "../shared";

export function NotificationList() {
  const ph = usePortalHref();
  const notifications = useNotifications();
  const actions = useCandidateActions();
  const unread = (notifications.data ?? []).filter((n) => !n.readAt).length;
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Thông báo" subtitle={unread ? `${unread} thông báo chưa đọc` : "Bạn đã đọc hết thông báo"}
        actions={unread > 0 ? <Button variant="outline" size="sm" onClick={() => actions.readNotifications.mutate(undefined)}><CheckCheck className="mr-1.5 h-4 w-4" />Đánh dấu đã đọc tất cả</Button> : undefined} />
      {notifications.isLoading ? <Spinner /> : notifications.isError ? <ErrorNote error={notifications.error} onRetry={() => notifications.refetch()} /> : !notifications.data?.length ? (
        <Empty title="Chưa có thông báo" hint="Cập nhật về đơn ứng tuyển và lịch phỏng vấn sẽ hiển thị tại đây." />
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {notifications.data.map((n) => {
            const body = (
              <div className={`flex gap-3 p-4 ${n.readAt ? "" : "bg-violet-50/60"}`}>
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${n.readAt ? "bg-slate-100 text-slate-400" : "bg-violet-100 text-violet-700"}`}><Bell className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${n.readAt ? "text-slate-700" : "font-semibold text-slate-900"}`}>{n.title}</p>
                  {n.body && <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>}
                  <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
                </div>
              </div>
            );
            const markRead = () => { if (!n.readAt) actions.readNotifications.mutate([n.id]); };
            return <li key={n.id}>{n.link ? <Link href={ph(n.link)} onClick={markRead} className="block hover:bg-slate-50">{body}</Link> : <button type="button" onClick={markRead} className="block w-full text-left">{body}</button>}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

export default function CandidateNotifications() {
  return <CandidateLayout><NotificationList /></CandidateLayout>;
}
