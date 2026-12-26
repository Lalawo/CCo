import { useParams } from "wouter";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { useCompany } from "../employer/company";
import CompanyReport from "./CompanyReport";

function Content() {
  const { companyId, role } = useCompany();
  const { jobId } = useParams<{ jobId?: string }>();
  return <CompanyReport key={`${companyId}:${jobId ?? ""}`} source={{ root: "/company/analytics", companyId, jobId }} base="/employer/analytics" role={role} back={jobId ? { href: "/employer/analytics?muc=tin", label: "Tất cả tin" } : undefined} />;
}
export default function EmployerAnalytics() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}
