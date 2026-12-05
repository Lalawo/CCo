export const SCHOOL_STAFF_ROLE_CODES = [
  "SCHOOL_ADMIN",
  "ADMISSION_OFFICER",
  "ACADEMIC_OFFICER",
  "FINANCE_OFFICER",
  "VIEWER",
] as const;

export const SCHOOL_STAFF_MANAGER_ROLE_CODES = [
  "SCHOOL_ADMIN",
  "SYSTEM_ADMIN",
  "SUPER_ADMIN",
] as const;

export type SchoolStaffRole = (typeof SCHOOL_STAFF_ROLE_CODES)[number];

export function isSchoolStaffRole(value: unknown): value is SchoolStaffRole {
  return typeof value === "string" && SCHOOL_STAFF_ROLE_CODES.includes(value as SchoolStaffRole);
}

export function wouldRemoveLastSchoolAdmin(
  currentRoles: readonly string[],
  nextRole: string | null,
  schoolAdminCount: number,
): boolean {
  return currentRoles.includes("SCHOOL_ADMIN")
    && nextRole !== "SCHOOL_ADMIN"
    && schoolAdminCount <= 1;
}
