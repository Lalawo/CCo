import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth as useClerkAuth } from "@clerk/react";
import { HUTECH_SCHOOL_ID } from "@/data/hutech-admissions";
import {
  educationJson,
  useEducationOverview,
  useEducationPrograms,
  useEducationUnits,
} from "@/hooks/use-education-catalog";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import TrainingAddForm, { type TrainingFormValues, type TrainingOption } from "./TrainingAddForm";
import TrainingManagementView, { type SectionKey } from "./TrainingManagementView";

type Cohort = { id: string; cohortCode: string; name: string; admissionYear: number; programId: string };
type ClassRecord = { id: string; classCode: string; className: string; cohortId: string; status: string };
type Student = { id: number; fullName: string; studentCode: string; major: string };
type Enrollment = { enrollment: { id: string; enrollmentCode: string; studentId: number | null } };
type DisplayRow = { id: string; title: string; subtitle?: string; meta?: string; preview?: boolean };
type Drafts = Record<SectionKey, DisplayRow[]>;

const basePath = "/school-admin/education";
const sectionKeys: SectionKey[] = ["units", "programs", "cohorts", "classes", "students"];
const emptyDrafts = (): Drafts => ({ units: [], programs: [], cohorts: [], classes: [], students: [] });
const sessionDrafts = new Map<string, Drafts>();
const trim = (value: string) => value.trim();
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Không thể hoàn tất yêu cầu. Vui lòng thử lại.";

function useProtectedList<T>(schoolId: number, section: string, enabled: boolean) {
  return useQuery({
    queryKey: ["education", schoolId, "training", section],
    queryFn: () => educationJson<T>(`/schools/${schoolId}/${section}`),
    enabled,
  });
}

function currentSection(path: string): SectionKey {
  const value = path.split("?")[0].split("/").at(-1);
  return sectionKeys.find(key => key === value) ?? "units";
}

export default function TrainingManagement() {
  const [location, navigate] = useLocation();
  const activeSection = currentSection(location);
  const access = useSchoolAdminSchool();
  const { userId } = useClerkAuth();
  const checkingAccess = !access.isAuthLoaded || (access.isSignedIn && access.isPending);
  const schoolId = access.schoolId || HUTECH_SCHOOL_ID;
  const isAssigned = !!access.schoolId;
  const draftKey = isAssigned ? `${userId}:${schoolId}` : "guest-preview";
  const roles = access.roles;
  const isAdmin = roles.some(role => ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(role));
  const isAcademic = isAdmin || roles.includes("ACADEMIC_OFFICER");
  const isAdmissions = isAdmin || roles.includes("ADMISSION_OFFICER");
  const writable: Record<SectionKey, boolean> = {
    units: isAssigned && isAdmin,
    programs: isAssigned && isAdmin,
    cohorts: isAssigned && isAcademic,
    classes: isAssigned && isAcademic,
    students: isAssigned && isAdmissions,
  };
  const [drafts, setDrafts] = useState<Drafts>(() => sessionDrafts.get(draftKey) ?? emptyDrafts());
  const [openSection, setOpenSection] = useState<SectionKey | null>(() => new URLSearchParams(window.location.search).has("add") ? activeSection : null);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const queryClient = useQueryClient();

  const overview = useEducationOverview(schoolId);
  const units = useEducationUnits(schoolId);
  const programs = useEducationPrograms(schoolId);
  const protectedEnabled = isAssigned && !checkingAccess;
  const cohorts = useProtectedList<Cohort[]>(schoolId, "cohorts", protectedEnabled);
  const classes = useProtectedList<ClassRecord[]>(schoolId, "classes", protectedEnabled);
  const students = useProtectedList<Student[]>(schoolId, "students", protectedEnabled);
  const enrollments = useProtectedList<Enrollment[]>(schoolId, "enrollments", protectedEnabled && writable.students);

  const create = useMutation({
    mutationFn: ({ path, body }: { path: string; body: Record<string, unknown> }) =>
      educationJson<unknown>(`/schools/${schoolId}${path}`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["education", schoolId] }),
  });

  useEffect(() => {
    setOpenSection(new URLSearchParams(window.location.search).has("add") ? activeSection : null);
    setFormError("");
  }, [location, activeSection]);

  useEffect(() => {
    setDrafts(sessionDrafts.get(draftKey) ?? emptyDrafts());
  }, [draftKey]);

  const openAdd = (key: SectionKey) => {
    setFormError("");
    setNotice("");
    if (key !== activeSection) navigate(`${basePath}/${key}?add=1`);
    else setOpenSection(key);
  };
  const closeAdd = () => {
    setOpenSection(null);
    setFormError("");
    if (window.location.search) navigate(`${basePath}/${activeSection}`, { replace: true });
  };

  const unitOptions: TrainingOption[] = [
    ...(units.data ?? []).map(row => ({ value: row.id, label: `${row.unitCode} · ${row.unitName}` })),
    ...(!writable.programs ? drafts.units.map(row => ({ value: row.id, label: `${row.subtitle} · ${row.title} (bản nháp)` })) : []),
  ];
  const programOptions: TrainingOption[] = [
    ...(programs.data ?? []).filter(row => row.hierarchyLevel >= 4).map(row => ({ value: row.id, label: `${row.programCode} · ${row.programName} · v${row.programVersion}` })),
    ...(!writable.cohorts ? drafts.programs.map(row => ({ value: row.id, label: `${row.subtitle} · ${row.title} (bản nháp)` })) : []),
  ];
  const cohortOptions: TrainingOption[] = [
    ...(cohorts.data ?? []).map(row => ({ value: row.id, label: `${row.cohortCode} · ${row.name}` })),
    ...(!writable.classes ? drafts.cohorts.map(row => ({ value: row.id, label: `${row.subtitle} · ${row.title} (bản nháp)` })) : []),
  ];
  const enrollmentOptions: TrainingOption[] = (enrollments.data ?? [])
    .filter(row => !row.enrollment.studentId)
    .map(row => ({ value: row.enrollment.id, label: row.enrollment.enrollmentCode }));

  const save = async (values: TrainingFormValues) => {
    if (!openSection) return;
    const section = openSection;
    setFormError("");
    const details: Record<SectionKey, { path: string; body: Record<string, unknown>; row: DisplayRow }> = {
      units: {
        path: "/units",
        body: {
          unitCode: trim(values.unitCode), unitName: trim(values.unitName), unitType: values.unitType,
          status: "active", sourceReference: null, verificationStatus: "unverified",
          effectiveFrom: null, effectiveTo: null,
        },
        row: { id: "", title: trim(values.unitName), subtitle: trim(values.unitCode), meta: values.unitType },
      },
      programs: {
        path: "/programs",
        body: {
          programCode: trim(values.programCode),
          programName: trim(values.programName),
          degreeLevel: values.degreeLevel,
          fieldCode: trim(values.fieldCode) || null,
          fieldName: trim(values.fieldName) || null,
          ...(values.unitId ? { unitId: values.unitId } : {}),
        },
        row: { id: "", title: trim(values.programName), subtitle: trim(values.programCode), meta: values.degreeLevel },
      },
      cohorts: {
        path: "/cohorts",
        body: { cohortCode: trim(values.cohortCode), name: trim(values.cohortName), admissionYear: Number(values.admissionYear), programId: values.programId },
        row: { id: "", title: trim(values.cohortName), subtitle: trim(values.cohortCode), meta: values.admissionYear },
      },
      classes: {
        path: "/classes",
        body: { classCode: trim(values.classCode), className: trim(values.className), cohortId: values.cohortId },
        row: { id: "", title: trim(values.className), subtitle: trim(values.classCode) },
      },
      students: {
        path: `/enrollments/${values.enrollmentId}/create-student`,
        body: { studentCode: trim(values.studentCode), email: trim(values.email), major: trim(values.major) },
        row: { id: "", title: trim(values.studentCode), subtitle: trim(values.major) },
      },
    };
    const detail = details[section];
    if (!writable[section]) {
      const id = `draft-${crypto.randomUUID()}`;
      setDrafts(previous => {
        const next = { ...previous, [section]: [...previous[section], { ...detail.row, id, preview: true }] };
        sessionDrafts.set(draftKey, next);
        return next;
      });
      setNotice("Đã thêm bản nháp vào phiên xem thử. Không có dữ liệu thật nào được ghi; tải lại trang sẽ xóa bản nháp.");
      closeAdd();
      return;
    }
    try {
      await create.mutateAsync({ path: detail.path, body: detail.body });
      setNotice("Đã lưu bản ghi vào trường và làm mới danh sách.");
      closeAdd();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  };

  const liveRows: Record<SectionKey, DisplayRow[]> = {
    units: (units.data ?? []).map(row => ({ id: row.id, title: row.unitName, subtitle: row.unitCode, meta: row.unitType })),
    programs: (programs.data ?? []).map(row => ({ id: row.id, title: row.programName, subtitle: row.programCode, meta: row.degreeLevel })),
    cohorts: (cohorts.data ?? []).map(row => ({ id: row.id, title: row.name, subtitle: row.cohortCode, meta: String(row.admissionYear) })),
    classes: (classes.data ?? []).map(row => ({ id: row.id, title: row.className, subtitle: row.classCode, meta: row.status })),
    students: (students.data ?? []).map(row => ({ id: String(row.id), title: row.fullName || row.studentCode, subtitle: `${row.studentCode} · ${row.major}` })),
  };
  const activeQuery = { units, programs, cohorts, classes, students }[activeSection];
  const queryError = overview.error || activeQuery.error;
  const schoolName = access.school?.name ?? overview.data?.school.name ?? "Trường HUTECH";

  return <TrainingManagementView
    schoolName={schoolName}
    preview={!isAssigned}
    activeSection={activeSection}
    onSectionChange={key => navigate(`${basePath}/${key}`)}
    rows={[...liveRows[activeSection], ...drafts[activeSection]]}
    loading={checkingAccess || overview.isLoading || activeQuery.isLoading}
    error={queryError ? errorMessage(queryError) : undefined}
    onRetry={() => { overview.refetch(); activeQuery.refetch(); }}
    onAdd={openAdd}
    notice={notice || undefined}
    emptyMessage={!isAssigned && ["cohorts", "classes", "students"].includes(activeSection)
      ? "Hồ sơ thật chỉ hiển thị cho tài khoản trường được cấp quyền. Bạn có thể thêm bản nháp để xem thử trong phiên này."
      : undefined}
    addForm={openSection === activeSection ? <TrainingAddForm
      key={activeSection}
      section={activeSection}
      draftMode={!writable[activeSection]}
      units={unitOptions}
      programs={programOptions}
      cohorts={cohortOptions}
      enrollments={enrollmentOptions}
      pending={create.isPending}
      error={formError}
      onSave={save}
      onCancel={closeAdd}
    /> : undefined}
  />;
}