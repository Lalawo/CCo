/** Đơn hàng thật của nền tảng, dùng chung bảng với mục Doanh thu của thống kê (ADM-11). */
import { Link } from "wouter";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Orders } from "../analytics/customers";
import { FilterBar, useFilters } from "../analytics/parts";
import { PageTitle } from "../shared";

export default function AdminPayments() {
  return <SuperAdminLayout><Content /></SuperAdminLayout>;
}
function Content() {
  const state = useFilters();
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Đơn hàng" subtitle="C-Co chưa thu tiền trên website. Ghi đơn hàng khi khách chuyển khoản; doanh nghiệp thấy đơn của mình ở mục Gói dịch vụ."
        actions={<Button asChild size="sm" variant="outline"><Link href="/super-admin/analytics?muc=doanh-thu">Xem báo cáo doanh thu</Link></Button>} />
      <FilterBar state={state} bySource={false} />
      <Orders root={{ root: "/admin/analytics" }} filters={state.filters} />
    </div>
  );
}
