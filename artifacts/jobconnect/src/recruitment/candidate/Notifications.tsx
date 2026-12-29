import { Link } from "wouter";
import { Bell, CheckCheck } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { useCandidateActions, useNotificationPreferences, useNotifications, type NotificationPreferences } from "../api";
import { ImportantEmailSetting } from "../workflows";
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
        <Empty title="Chưa có thông báo" hint="Cập nhật mới sẽ hiển thị tại đây." />
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {notifications.data.map((n) => {
            const body = (
              <div className={`flex gap-3 p-4 ${n.readAt ? "" : "bg-[#fdf5f7]"}`}>
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${n.readAt ? "bg-slate-100 text-slate-400" : "bg-[#fbdbe3] text-[#bd1e46]"}`}><Bell className="h-4 w-4" /></span>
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

const JOB_MATCH_LABEL: Record<NotificationPreferences["jobMatches"], string> = {
  instant: "Báo ngay khi có tin rất phù hợp (tối đa 3 lần mỗi ngày)",
  daily: "Gom lại, báo một lần mỗi ngày",
  off: "Không báo",
};

/** Lets a job seeker choose how often new well-matched postings reach them. */
export function MatchNotificationSettings() {
  const prefs = useNotificationPreferences();
  const actions = useCandidateActions();
  if (!prefs.data) return null;
  const save = (patch: Partial<NotificationPreferences>) => actions.saveNotificationPreferences.mutate({ ...prefs.data!, ...patch });
  return (
    <section className="mx-auto mt-6 max-w-3xl rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="font-bold text-slate-900">Báo việc làm phù hợp</h2>
      <p className="mb-3 text-xs text-slate-500">Khi có tin tuyển dụng rất hợp với hồ sơ và mong muốn của bạn, chúng tôi sẽ báo cho bạn. Không gửi email từ 21 giờ đến 7 giờ sáng. Nếu bạn bỏ qua nhiều thông báo liên tiếp, chúng tôi tự chuyển sang báo gộp mỗi ngày cho tới khi bạn mở lại.</p>
      <fieldset className="space-y-1.5 text-sm" disabled={actions.saveNotificationPreferences.isPending}>
        {(Object.keys(JOB_MATCH_LABEL) as NotificationPreferences["jobMatches"][]).map((k) => (
          <label key={k} className="flex items-center gap-2"><input type="radio" name="jobMatches" checked={prefs.data!.jobMatches === k} onChange={() => save({ jobMatches: k })} />{JOB_MATCH_LABEL[k]}</label>
        ))}
        <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={prefs.data.jobMatchEmail} disabled={prefs.data.jobMatches === "off"} onChange={(e) => save({ jobMatchEmail: e.target.checked })} />Gửi thêm email tóm tắt mỗi ngày</label>
      </fieldset>
    </section>
  );
}

export default function CandidateNotifications() {
  return <CandidateLayout><NotificationList /><ImportantEmailSetting audience="candidate" /><MatchNotificationSettings /></CandidateLayout>;
}
