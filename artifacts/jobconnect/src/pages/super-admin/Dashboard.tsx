import { Link } from "wouter";
import { AlertTriangle, ArrowRight, BadgeCheck, Briefcase, Building2, CalendarDays, Clock, FileText, School, ShieldCheck, Star, Trophy, Users, Wallet } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { useGetDashboardStats } from "@workspace/api-client-react";
import { useAdminOverview } from "@/recruitment/api";
import { ErrorNote, Spinner } from "@/recruitment/shared";

/**
 * Trung tâm điều hành: what the platform operator must act on today, then how the marketplace is doing.
 * Every number comes from the database (GET /api/admin/recruitment/overview and /api/dashboard/stats); nothing is estimated.
 */
export default function SuperAdminDashboard() {
  return <SuperAdminLayout><Content /></SuperAdminLayout>;
}

const nf = new Intl.NumberFormat("vi-VN");

function Content() {
  const overview = useAdminOverview();
  const { data: platform } = useGetDashboardStats();
  if (overview.isLoading) return <Spinner />;
  if (overview.isError || !overview.data) {
    return <div className="mx-auto max-w-3xl"><ErrorNote error={overview.error} onRetry={() => overview.refetch()} /><p className="mt-3 text-sm text-[#667085]">Màn hình này cần tài khoản có vai trò quản trị nền tảng (SYSTEM_ADMIN hoặc SUPER_ADMIN).</p></div>;
  }
  const t = overview.data.totals;
  const queues: { label: string; n: number; href: string; icon: typeof ShieldCheck; hint: string }[] = [
    { label: "Tin chờ duyệt", n: t.pending_postings, href: "/super-admin/recruitment-moderation", icon: Briefcase, hint: "Tin của doanh nghiệp, trường chưa xác minh" },
    { label: "Tin bị báo cáo", n: t.pending_reports, href: "/super-admin/recruitment-moderation?tab=reports", icon: AlertTriangle, hint: "Người tìm việc báo tin đáng ngờ" },
    { label: "Sự kiện chờ duyệt", n: t.pending_events, href: "/super-admin/events?status=pending_review", icon: CalendarDays, hint: "Sự kiện của đơn vị chưa xác minh" },
    { label: "Doanh nghiệp chờ xác minh", n: t.pending_companies, href: "/super-admin/companies", icon: Building2, hint: "Đối chiếu mã số thuế, giấy phép" },
    { label: "Đánh giá công ty", n: t.pending_reviews, href: "/super-admin/recruitment-moderation?tab=reviews", icon: Star, hint: "Kiểm tra lời lẽ, thông tin cá nhân" },
    { label: "Báo cáo lương", n: t.pending_salaries, href: "/super-admin/recruitment-moderation?tab=salaries", icon: Wallet, hint: "Loại số liệu bất thường" },
  ];
  const kpis: [string, number, string, typeof Users][] = [
    ["Tin đang hiển thị", t.live_postings, `+${nf.format(t.new_postings_7d)} trong 7 ngày`, Briefcase],
    ["Lượt ứng tuyển", t.applications_total, `+${nf.format(t.applications_7d)} trong 7 ngày`, FileText],
    ["Trúng tuyển", t.hires_total, "Ghi nhận qua cổng nhà tuyển dụng", Trophy],
    ["Tài khoản", t.users_total, `+${nf.format(t.users_7d)} trong 7 ngày`, Users],
    ["Doanh nghiệp đã xác minh", t.companies_active, `${nf.format(platform?.totalCompanies ?? 0)} trong danh bạ`, Building2],
    ["Học vấn được trường xác nhận", t.verified_educations, `${nf.format(platform?.totalSchools ?? 0)} trường trong hệ thống`, School],
  ];
  const daily = overview.data.daily;
  const peak = Math.max(1, ...daily.map((d) => Math.max(d.applications, d.postings)));
  const queueTotal = queues.reduce((sum, q) => sum + q.n, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Trung tâm điều hành</h1>
          <p className="text-sm text-[#667085]">Việc cần xử lý hôm nay và sức khỏe của sàn tuyển dụng. Số liệu lấy trực tiếp từ cơ sở dữ liệu.</p>
        </div>
      </div>

      <section aria-labelledby="queues">
        <h2 id="queues" className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#667085]"><ShieldCheck className="h-4 w-4" />Hàng chờ ({queueTotal})</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {queues.map((q) => (
            <Link key={q.label} href={q.href} className={`group rounded-2xl border bg-white p-4 transition-shadow hover:shadow-md ${q.n > 0 ? "border-[#f3c4d1]" : "border-[#e6e8ed]"}`}>
              <div className="flex items-center justify-between"><q.icon className={`h-5 w-5 ${q.n > 0 ? "text-[#bd1e46]" : "text-slate-400"}`} /><ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-[#bd1e46]" /></div>
              <p className="mt-3 font-display text-3xl font-bold">{nf.format(q.n)}</p>
              <p className="text-sm font-semibold">{q.label}</p>
              <p className="text-xs text-[#667085]">{q.hint}</p>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="health" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <h2 id="health" className="sr-only">Chỉ số sàn tuyển dụng</h2>
        {kpis.map(([label, value, sub, Icon]) => (
          <div key={label} className="flex items-center gap-4 rounded-2xl border border-[#e6e8ed] bg-white p-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46]"><Icon className="h-5 w-5" /></span>
            <div><p className="font-display text-2xl font-bold leading-tight">{nf.format(value)}</p><p className="text-sm font-medium">{label}</p><p className="text-xs text-[#667085]">{sub}</p></div>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">14 ngày gần nhất</h2>
            <p className="flex gap-4 text-xs text-[#667085]"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#bd1e46]" />Lượt ứng tuyển</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#141d2f]/25" />Tin mới đăng</span></p>
          </div>
          <div className="flex h-44 items-end gap-0.5 sm:gap-1.5" role="img" aria-label="Biểu đồ lượt ứng tuyển và tin mới theo ngày">
            {daily.map((d) => (
              <div key={d.day} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${d.day}: ${d.applications} lượt ứng tuyển, ${d.postings} tin mới`}>
                <div className="flex h-36 w-full items-end justify-center gap-0.5">
                  <div className="w-1/2 rounded-t bg-[#bd1e46]" style={{ height: `${(d.applications / peak) * 100}%`, minHeight: d.applications ? 3 : 0 }} />
                  <div className="w-1/2 rounded-t bg-[#141d2f]/25" style={{ height: `${(d.postings / peak) * 100}%`, minHeight: d.postings ? 3 : 0 }} />
                </div>
                <span className="text-[10px] text-[#667085]">{d.day.slice(8, 10)}<span className="hidden sm:inline">/{d.day.slice(5, 7)}</span></span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
          <h2 className="mb-1 flex items-center gap-2 font-display text-lg font-bold"><AlertTriangle className="h-4 w-4 text-amber-500" />Chất lượng phản hồi</h2>
          <p className="mb-3 text-xs text-[#667085]">Ứng viên chờ hơn 7 ngày mà nhà tuyển dụng chưa mở hồ sơ. Đây là lý do số một khiến ứng viên rời bỏ sàn.</p>
          <p className="font-display text-3xl font-bold">{nf.format(t.unanswered_7d)}<span className="ml-1 text-sm font-medium text-[#667085]">hồ sơ</span></p>
          {overview.data.slowResponders.length > 0 ? (
            <ul className="mt-3 divide-y divide-[#eef0f3] text-sm">
              {overview.data.slowResponders.map((c) => (
                <li key={c.companyId} className="flex items-center justify-between py-2"><Link href={`/doanh-nghiep/${c.companyId}`} className="truncate font-medium hover:text-[#bd1e46]">{c.name}</Link><span className="shrink-0 text-[#667085]">{c.waiting} hồ sơ</span></li>
              ))}
            </ul>
          ) : <p className="mt-3 flex items-center gap-1.5 text-sm text-emerald-700"><BadgeCheck className="h-4 w-4" />Mọi doanh nghiệp đều phản hồi trong 7 ngày.</p>}
          <p className="mt-4 flex items-center gap-1.5 border-t border-[#eef0f3] pt-3 text-sm"><Clock className="h-4 w-4 text-[#667085]" /><strong>{nf.format(t.expiring_7d)}</strong>&nbsp;tin sẽ hết hạn trong 7 ngày</p>
        </section>
      </div>
    </div>
  );
}
