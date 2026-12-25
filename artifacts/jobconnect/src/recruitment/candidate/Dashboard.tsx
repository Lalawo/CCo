import { Link } from "wouter";
import { ArrowRight, Bookmark, Briefcase, Calendar, Eye, Award, Flame } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MatchNote } from "../MatchNote";
import { useCandidateActions, useJobInvitations, useMyApplications, useMyInterviews, useProfileViews, useRecommended, useSavedIds, useSession, useAchievements } from "../api";
import { Empty, PostingCard, Spinner, StageBadge, formatDateTime, postingHref, timeAgo, usePortalHref } from "../shared";

export default function CandidateDashboard() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const ph = usePortalHref();
  const student = ph("/candidate") === "/student";
  const { me } = useSession();
  const applications = useMyApplications();
  const interviews = useMyInterviews();
  const saved = useSavedIds();
  const views = useProfileViews();
  const recommended = useRecommended();
  const upcoming = (interviews.data ?? []).filter((i) => i.status === "scheduled" && new Date(i.scheduledStart) > new Date()).reverse();
  const active = (applications.data ?? []).filter((a) => !["rejected", "withdrawn", "hired"].includes(a.stage));
  const completeness = me?.profile?.completeness ?? 0;

  const stats: [string, number | undefined, typeof Briefcase, string][] = [
    ["Đơn đang xử lý", applications.data ? active.length : undefined, Briefcase, ph("/candidate/applied-jobs")],
    ["Lịch phỏng vấn sắp tới", interviews.data ? upcoming.length : undefined, Calendar, ph("/candidate/interviews")],
    ["Việc làm đã lưu", saved.data?.length, Bookmark, ph("/candidate/saved-jobs")],
    ["NTD xem hồ sơ (90 ngày)", views.data?.reduce((sum, v) => sum + v.views, 0), Eye, ph("/candidate/profile-views")],
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-[#0b1220] p-6 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#bd1e46]/40 blur-3xl" />
        <h1 className="relative font-display text-2xl font-bold tracking-tight">Xin chào, {me?.user.fullName}</h1>
        <p className="relative mt-1 max-w-2xl text-sm text-slate-300">
          {completeness < 70 ? `Hồ sơ của bạn mới hoàn thiện ${completeness}%. Hồ sơ đầy đủ giúp nhà tuyển dụng tìm thấy bạn và nhận gợi ý việc làm chính xác hơn.` : "Hồ sơ của bạn đã sẵn sàng. Chúc bạn tìm được công việc phù hợp."}
        </p>
        <div className="relative mt-4 flex flex-wrap gap-2">
          {completeness < 70 && <Button asChild variant="secondary" size="sm"><Link href={ph("/candidate/profile")}>Hoàn thiện hồ sơ</Link></Button>}
          {student
            ? <Button asChild variant="secondary" size="sm"><Link href="/student/internship-listing">Đăng đơn xin thực tập</Link></Button>
            : <Button asChild variant="secondary" size="sm"><Link href="/viec-lam">Tìm việc làm</Link></Button>}
          <Button asChild size="sm" className="bg-white/15 hover:bg-white/25"><Link href={ph("/candidate/cv")}>Quản lý CV</Link></Button>
        </div>
      </section>

      <NextStep />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, Icon, href]) => (
          <Link key={label} href={href} className="rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md">
            <Icon className="h-5 w-5 text-[#bd1e46]" />
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{value ?? "–"}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Đơn ứng tuyển gần đây</h2>
            <Link href={ph("/candidate/applied-jobs")} className="flex items-center gap-1 text-xs font-semibold text-[#bd1e46] hover:underline">Xem tất cả<ArrowRight className="h-3 w-3" /></Link>
          </div>
          {applications.isLoading ? <Spinner /> : !applications.data?.length ? (
            <Empty title="Bạn chưa ứng tuyển vị trí nào" action={<Button asChild size="sm"><Link href={student ? "/thuc-tap" : "/viec-lam"}>{student ? "Xem tin thực tập" : "Khám phá việc làm"}</Link></Button>} />
          ) : (
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {applications.data.slice(0, 5).map((a) => (
                <li key={a.publicId} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <Link href={postingHref({ kind: a.postingKind, slug: a.postingSlug })} className="block truncate text-sm font-semibold text-slate-900 hover:underline">{a.postingTitle}</Link>
                    <p className="truncate text-xs text-slate-500">{a.companyName ?? a.schoolName} · {timeAgo(a.appliedAt)}{a.employerViewedAt ? " · NTD đã xem" : ""}</p>
                  </div>
                  <StageBadge stage={a.stage} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Lịch phỏng vấn sắp tới</h2>
            <Link href={ph("/candidate/interviews")} className="flex items-center gap-1 text-xs font-semibold text-[#bd1e46] hover:underline">Xem lịch<ArrowRight className="h-3 w-3" /></Link>
          </div>
          {interviews.isLoading ? <Spinner /> : upcoming.length === 0 ? <Empty title="Chưa có lịch phỏng vấn" hint="Khi nhà tuyển dụng đặt lịch, bạn sẽ nhận thông báo tại đây." /> : (
            <ul className="space-y-2">
              {upcoming.slice(0, 4).map((i) => (
                <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-3">
                  <p className="text-sm font-semibold text-slate-900">{i.postingTitle}</p>
                  <p className="text-xs text-slate-500">{i.companyName}</p>
                  <p className="mt-1 text-sm text-violet-700">{formatDateTime(i.scheduledStart)} {i.candidateConfirmedAt ? <Badge variant="secondary" className="ml-1">Đã xác nhận</Badge> : <Badge className="ml-1 border-0 bg-amber-100 text-amber-800">Chờ bạn xác nhận</Badge>}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Invitations />

      <section>
        <h2 className="mb-1 font-bold text-slate-900">Việc làm gợi ý cho bạn</h2>
        <p className="mb-3 text-xs text-slate-500">Gợi ý xét cả hai chiều: bạn có đáp ứng yêu cầu của tin không, và tin có hợp với nơi làm, mức lương, vị trí bạn mong muốn không. Tin rất phù hợp sẽ được báo cho bạn ngay.</p>
        {recommended.isLoading ? <Spinner /> : recommended.data?.reason === "no_skills" ? (
          <Empty title="Thêm kỹ năng để nhận gợi ý" hint="Hãy khai báo ít nhất 3 kỹ năng và vị trí mong muốn trong hồ sơ." action={<Button asChild size="sm"><Link href={ph("/candidate/profile")}>Cập nhật kỹ năng</Link></Button>} />
        ) : !recommended.data?.items.length ? <Empty title="Chưa có tin hợp với hồ sơ của bạn" action={<Button asChild size="sm" variant="outline"><Link href={student ? "/thuc-tap" : "/viec-lam"}>{student ? "Xem tất cả tin thực tập" : "Xem tất cả việc làm"}</Link></Button>} /> : (
          <div className="grid gap-3 lg:grid-cols-2">
            {recommended.data.items.slice(0, 6).map((p) => (
              <PostingCard key={p.publicId} posting={p} footer={<MatchNote match={p} />} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


/** The single most useful thing to do next, taken from the profile checklist, plus the activity streak. */
function NextStep() {
  const ph = usePortalHref();
  const { data } = useAchievements();
  if (!data) return null;
  const next = data.steps.find((step) => !step.done);
  const earned = data.badges.filter((b) => b.earned).length;
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-orange-700"><Flame className="h-4 w-4" />Chuỗi {data.streakDays} ngày</p>
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Award className="h-4 w-4" />{earned}/{data.badges.length} huy hiệu</p>
      <p className="min-w-0 basis-full text-sm text-slate-600 sm:basis-0 sm:flex-1">{next ? <>Bước tiếp theo cho hồ sơ: <strong className="text-slate-900">{next.label}</strong></> : "Hồ sơ đã đủ thông tin. Hãy bật thông báo việc làm để không bỏ lỡ tin mới."}</p>
      <Button asChild size="sm" variant="outline"><Link href={ph(next ? "/candidate/profile" : "/candidate/job-alerts")}>{next ? "Làm ngay" : "Tạo thông báo"}</Link></Button>
      <Link href={ph("/candidate/achievements")} className="text-sm font-semibold text-[#bd1e46] hover:underline">Xem thành tích</Link>
    </section>
  );
}

/** Employers who found the profile a strong fit and asked the candidate to apply. */
function Invitations() {
  const ph = usePortalHref();
  const invitations = useJobInvitations();
  const actions = useCandidateActions();
  const open = (invitations.data ?? []).filter((i) => i.status === "sent" && i.posting.open);
  if (!open.length) return null;
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <h2 className="mb-1 font-bold text-slate-900">Nhà tuyển dụng mời bạn ứng tuyển</h2>
      <p className="mb-3 text-xs text-slate-600">Các doanh nghiệp này thấy hồ sơ của bạn rất phù hợp. Họ chỉ thấy thông tin liên hệ khi bạn ứng tuyển.</p>
      <ul className="space-y-2">
        {open.map((i) => (
          <li key={i.publicId} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">{i.posting.title}</p>
              <p className="text-sm text-slate-600">{i.posting.companyName ?? "Doanh nghiệp"} · {timeAgo(i.createdAt)}</p>
              {i.message && <p className="mt-1 text-sm italic text-slate-600">“{i.message}”</p>}
            </div>
            <Button asChild size="sm"><Link href={ph(i.posting.path)}>Xem tin và ứng tuyển</Link></Button>
            <Button size="sm" variant="ghost" disabled={actions.declineInvitation.isPending} onClick={() => actions.declineInvitation.mutate(i.publicId)}>Không quan tâm</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
