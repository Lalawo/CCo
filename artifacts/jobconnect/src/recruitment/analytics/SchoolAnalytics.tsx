import type { ReactNode } from "react";
import { useParams } from "wouter";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, Spinner } from "../shared";
import CompanyReport from "./CompanyReport";
import SchoolReport from "./SchoolReport";

const BASE = "/school-admin/analytics";
function WithSchool({ children }: { children: (school: { schoolId: number; name?: string; admissionsOnly: boolean }) => ReactNode }) {
  const { schoolId, school, roles, isSignedIn, isPending } = useSchoolAdminSchool();
  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để xem thống kê" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  return <>{children({ schoolId, name: school?.name, admissionsOnly: roles.length > 0 && !roles.some((r) => ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(r)) })}</>;
}

export default function SchoolAnalytics() {
  return <SchoolAdminLayout><WithSchool>{(s) => <SchoolReport key={s.schoolId} source={{ root: "/school/analytics", schoolId: s.schoolId }} name={s.name} admissionsOnly={s.admissionsOnly} base={BASE} />}</WithSchool></SchoolAdminLayout>;
}
/** The school's own postings, with the same reports a company has. */
export function SchoolPostingAnalytics() {
  const { jobId } = useParams<{ jobId?: string }>();
  return (
    <SchoolAdminLayout><WithSchool>{(s) => (
      <CompanyReport key={`${s.schoolId}:${jobId ?? ""}`} source={{ root: "/school/analytics/recruitment", schoolId: s.schoolId, jobId }} optionsRoot="/school/analytics" base={BASE} back={{ href: `${BASE}?muc=tin`, label: "Thống kê của trường" }} />
    )}</WithSchool></SchoolAdminLayout>
  );
}
