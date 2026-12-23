import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { useEducationAccessGrants, useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { ErrorNote, PageTitle, Spinner } from "@/recruitment/shared";
import AdmissionScoreRecords from "./AdmissionScoreRecords";
import ScoreGrid from "./admission-workspace/ScoreGrid";

/** Trường nhập điểm theo bảng. Quản trị nền tảng giữ màn hình từng bản ghi, tên miền nguồn và nhật ký. */
export default function SchoolAdminAdmissionScores() {
  const access = useEducationAccessGrants();
  const school = useSchoolAdminSchool();
  if (access.data?.some((g) => g.role === "SYSTEM_ADMIN" || g.role === "SUPER_ADMIN")) return <AdmissionScoreRecords />;
  return (
    <SchoolAdminLayout>
      <PageTitle title="Điểm sàn và điểm chuẩn" subtitle="Nhập một lần cho mọi ngành. Điểm hiện công khai sau khi CareerConnect đối chiếu với thông báo của trường." />
      {school.isLoading || access.isLoading ? <Spinner /> : !school.schoolId ? <ErrorNote error={school.error ?? new Error("Tài khoản chưa được gắn với trường nào.")} onRetry={() => void school.refetch()} /> : <ScoreGrid schoolId={school.schoolId} />}
    </SchoolAdminLayout>
  );
}
