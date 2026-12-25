import { Link } from "wouter";
import { Briefcase, Eye, FileText, Plus, Timer, UserPlus } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { useEmployerApplications, useEmployerOverview, type Stage } from "../api";
import { Empty, ErrorNote, PageTitle, STAGE_LABEL, Spinner, StageBadge, initials, timeAgo } from "../shared";
import { useListings } from "../internship-listings";
import { SampleBadge } from "../internship-samples";
import { canRecruit, useCompany } from "./company";

const FUNNEL: Stage[] = ["new", "screening", "interview", "offer", "hired"];

export default function EmployerOverview() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

function Content() {
  const company = useCompany();
  const overview = useEmployerOverview(company.companyId);
  const recent = useEmployerApplications(company.companyId, { pageSize: 6 });
  if (overview.isLoading) return <Spinner />;
  if (overview.isError || !overview.data) return <ErrorNote error={overview.error} onRetry={() => overview.refetch()} />;
  const data = overview.data;
  const count = (status: string) => data.postings.find((p) => p.status === status)?.n ?? 0;
  const views = data.postings.reduce((sum, p) => sum + p.views, 0);
  const stage = (s: Stage) => data.stages.find((x) => x.stage === s)?.n ?? 0;
  const totalApplications = data.stages.reduce((sum, s) => sum + s.n, 0);
  const max = Math.max(1, ...FUNNEL.map(stage));

  const cards: [string, string | number, typeof Briefcase, string][] = [
    ["Tin đang hiển thị", count("published"), Briefcase, "/employer/jobs?status=published"],
    ["Hồ sơ mới chưa xem", data.unviewed, UserPlus, "/employer/applications?stage=new"],
    ["Hồ sơ nhận trong 30 ngày", data.applications30d, FileText, "/employer/applications"],
    ["Lượt xem tin", views.toLocaleString("vi-VN"), Eye, "/employer/jobs"],
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title={company.name} subtitle="Số liệu lấy trực tiếp từ tin tuyển dụng và hồ sơ của doanh nghiệp."
        actions={canRecruit(company.role) ? <Button asChild size="sm"><Link href="/employer/jobs/create"><Plus className="mr-1 h-4 w-4" />Đăng tin tuyển dụng</Link></Button> : undefined} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value, Icon, href]) => (
          <Link key={label} href={href} className="rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md">
            <Icon className="h-5 w-5 text-[#bd1e46]" /><p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p><p className="text-xs text-slate-500">{label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-slate-900">Phễu tuyển dụng</h2>
          <p className="mb-3 text-xs text-slate-500">{totalApplications} hồ sơ · {stage("rejected")} không phù hợp · {stage("withdrawn")} đã rút</p>
          {totalApplications === 0 ? <p className="text-sm text-slate-500">Chưa có hồ sơ ứng tuyển.</p> : (
            <ul className="space-y-2">
              {FUNNEL.map((s) => (
                <li key={s}>
                  <Link href={`/employer/applications?stage=${s}`} className="block">
                    <div className="mb-0.5 flex justify-between text-xs"><span className="font-medium text-slate-700">{STAGE_LABEL[s]}</span><span className="text-slate-500">{stage(s)}</span></div>
                    <div className="h-2.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#bd1e46]" style={{ width: `${(stage(s) / max) * 100}%` }} /></div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-sm text-slate-600"><Timer className="h-4 w-4" />Thời gian tuyển trung bình: <strong>{data.avgDaysToHire != null ? `${data.avgDaysToHire} ngày` : "chưa đủ dữ liệu"}</strong></p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-slate-900">Hồ sơ mới nhất</h2><Link href="/employer/applications" className="text-xs font-semibold text-[#bd1e46] hover:underline">Xem tất cả</Link></div>
          {recent.isLoading ? <Spinner /> : !recent.data?.items.length ? <Empty title="Chưa có hồ sơ" hint="Hồ sơ sẽ xuất hiện khi ứng viên nộp vào tin đang hiển thị." /> : (
            <ul className="divide-y divide-slate-100">
              {recent.data.items.map((a) => (
                <li key={a.publicId}>
                  <Link href={`/employer/applications?application=${a.publicId}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf0f3] text-xs font-bold text-[#bd1e46]">{initials(a.candidateName)}</span>
                    <span className="min-w-0 flex-1"><span className={`block truncate text-sm ${a.employerViewedAt ? "text-slate-800" : "font-bold text-slate-900"}`}>{a.candidateName}</span><span className="block truncate text-xs text-slate-500">{a.postingTitle} · {timeAgo(a.appliedAt)}</span></span>
                    <StageBadge stage={a.stage} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <InternshipStudents />

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold text-slate-900">Tin tuyển dụng theo trạng thái</h2>
        <div className="flex flex-wrap gap-2 text-sm">
          {([["draft", "Bản nháp"], ["pending_review", "Chờ duyệt"], ["published", "Đang hiển thị"], ["paused", "Tạm ẩn"], ["closed", "Đã đóng"]] as const).map(([status, label]) => (
            <Link key={status} href={`/employer/jobs?status=${status}`} className="rounded-xl border border-slate-200 px-4 py-2 hover:bg-slate-50"><strong className="text-slate-900">{count(status)}</strong> <span className="text-slate-600">{label}</span></Link>
          ))}
        </div>
      </section>
    </div>
  );
}

/** Đơn xin thực tập khớp nhu cầu của công ty, để người tuyển dụng gặp sinh viên ngay ở trang đầu (INT-20). */
function InternshipStudents() {
  const company = useCompany();
  const list = useListings(company.companyId, { view: "match" }, company.status === "active");
  if (!list.data?.counts.all && !list.data?.samples.length) return null;
  const { counts, items, samples } = list.data;
  const illustrated = !counts.all;
  const shown = illustrated ? samples : items;
  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-bold text-slate-900">Sinh viên đang tìm nơi thực tập {illustrated && <SampleBadge />}</h2><Link href="/employer/internship-students" className="shrink-0 text-xs font-semibold text-[#bd1e46] hover:underline">{illustrated ? "Mở danh sách" : `Xem tất cả (${counts.all})`}</Link></div>
      {illustrated && <p className="mb-3 text-sm text-slate-600">Chưa có đơn thật nào đang mở. Dưới đây là ví dụ do CareerConnect viết, xếp theo nhu cầu công ty đã khai.</p>}
      {!shown.length ? <p className="text-sm text-slate-600">Có {counts.all} đơn đang mở nhưng chưa đơn nào khớp nhu cầu công ty đã khai. <Link href="/employer/interns" className="font-semibold text-[#bd1e46] hover:underline">Ghi ngành công ty nhận</Link> để được gợi ý.</p> : (
        <ul className="grid gap-3 md:grid-cols-3">{shown.slice(0, 3).map((l) => (
          <li key={l.publicId}><Link href={illustrated ? "/employer/internship-students" : `/employer/internship-students?don=${l.publicId}`} className="block h-full rounded-xl border border-slate-200 p-3 hover:border-[#bd1e46]"><span className="block font-semibold text-slate-900">{l.position}</span><span className="block text-xs text-slate-500">{l.major}, {l.schoolName}</span><span className="mt-1 block text-xs text-emerald-700">{l.match.reasons[0] ?? ""}</span></Link></li>
        ))}</ul>
      )}
    </section>
  );
}
