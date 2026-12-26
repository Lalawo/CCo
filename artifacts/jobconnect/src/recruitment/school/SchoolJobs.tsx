import type { ReactNode } from "react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useOwnerPostings } from "../api";
import { Empty, Spinner } from "../shared";
import { ApplicationInbox } from "../employer/Applications";
import { PostingForm } from "../employer/JobForm";
import { PostingList } from "../employer/Jobs";
import { OwnerProvider, type PostingOwner } from "../employer/company";

/**
 * School portal screens for postings the school owns. They reuse the employer list, form and
 * application inbox; the API checks the SCHOOL_ADMIN membership on every call.
 */
export function SchoolOwner({ children }: { children: ReactNode }) {
  const { schoolId, school, isLoading } = useSchoolAdminSchool();
  // The list response carries the verification state; it is cached and shared with the list screen.
  const probe = useOwnerPostings({ type: "school", id: schoolId }, {});
  if (isLoading) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" hint="Liên hệ CareerConnect để được cấp quyền quản trị trường." />;
  const verified = (probe.data as { school?: { verified: boolean } } | undefined)?.school?.verified ?? false;
  const owner: PostingOwner = {
    type: "school", id: schoolId, name: school?.name ?? "Nhà trường", verified, blocked: false,
    canRecruit: true, canReview: true, base: "/school-admin", Layout: null,
  };
  return <OwnerProvider value={owner}>{children}</OwnerProvider>;
}

export default function SchoolJobs() {
  return <SchoolAdminLayout><SchoolOwner><PostingList /></SchoolOwner></SchoolAdminLayout>;
}
export function SchoolJobForm() {
  return <SchoolAdminLayout><SchoolOwner><PostingForm /></SchoolOwner></SchoolAdminLayout>;
}
export function SchoolJobApplications() {
  return <SchoolAdminLayout><SchoolOwner><ApplicationInbox /></SchoolOwner></SchoolAdminLayout>;
}
