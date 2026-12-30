/** Các đơn hàng C-Co đã ghi cho công ty. Website chưa thu tiền trực tuyến nên không có nút thanh toán (ENG-12). */
import { Link } from "wouter";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { ORDER_STATUS, PRODUCT, type Order } from "@/recruitment/analytics/customer-data";
import { day, today, useReport, vnd } from "@/recruitment/analytics/data";
import { Empty, ErrorNote, PageTitle, Spinner } from "@/recruitment/shared";
import { useCompany } from "@/recruitment/employer/company";

export default function EmployerBilling() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}
function Content() {
  const { companyId } = useCompany();
  const orders = useReport<{ items: Omit<Order, "note" | "company_id" | "company_name">[] }>({ root: "/company/analytics", companyId }, "orders", {});
  const now = today();
  const items = orders.data?.items ?? [];
  const active = items.filter((o) => o.status === "paid" && o.starts_on <= now && o.ends_on >= now);
  const left = (o: { ends_on: string }) => Math.round((Date.parse(o.ends_on) - Date.parse(now)) / 86_400_000);
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Gói dịch vụ" subtitle="Gói đang dùng và các đơn hàng của công ty với C-Co." actions={<Button asChild size="sm"><Link href="/employer/support">Mua hoặc gia hạn</Link></Button>} />
      {orders.isLoading ? <Spinner /> : orders.isError ? <ErrorNote error={orders.error} onRetry={() => orders.refetch()} /> : <>
        <h2 className="mb-2 font-bold text-slate-900">Đang có hiệu lực</h2>
        {active.length ? <ul className="mb-6 grid gap-3 sm:grid-cols-2">{active.map((o) => (
          <li key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-lg font-bold text-slate-900">{o.plan_name}</p><p className="text-sm text-slate-600">{PRODUCT[o.product]} · {day(o.starts_on)} đến {day(o.ends_on)}</p>
            <p className={`mt-1 text-sm font-semibold ${left(o) <= 14 ? "text-amber-700" : "text-emerald-700"}`}>{left(o) === 0 ? "Hết hạn hôm nay" : `Còn ${left(o)} ngày`}</p></li>
        ))}</ul> : <p className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">Công ty chưa có gói trả phí nào đang hiệu lực. Đăng tin và quản lý ứng viên cơ bản vẫn dùng bình thường.</p>}
        <h2 className="mb-2 font-bold text-slate-900">Lịch sử đơn hàng</h2>
        {!items.length ? <Empty title="Chưa có đơn hàng" hint="Đơn hàng xuất hiện ở đây sau khi C-Co ghi nhận. Cần tư vấn gói, hãy gửi yêu cầu ở mục Hỗ trợ." /> :
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm">{items.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4">
              <span><span className="block font-semibold text-slate-900">{o.plan_name}</span><span className="text-slate-500">{PRODUCT[o.product]} · đặt {day(o.ordered_on)} · dùng {day(o.starts_on)} đến {day(o.ends_on)}</span></span>
              <span className="sm:text-right"><span className="block font-semibold tabular-nums text-slate-900">{vnd(o.amount)}</span><span className={o.status === "pending" ? "text-amber-700" : "text-slate-500"}>{ORDER_STATUS[o.status]}{o.paid_on && ` ${day(o.paid_on)}`}{o.refunded > 0 && ` · đã hoàn ${vnd(o.refunded)}`}</span></span>
            </li>))}</ul>}
      </>}
    </div>
  );
}
