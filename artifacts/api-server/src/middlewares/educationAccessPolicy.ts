export interface EducationMembershipGrant {
  schoolId: number;
  role: string;
}

export function educationMembershipAllows(
  memberships: readonly EducationMembershipGrant[],
  schoolId: number,
  allowedRoles: readonly string[],
): string | null {
  const match = memberships.find(row =>
    allowedRoles.includes(row.role) &&
    (row.schoolId === schoolId || row.role === "SUPER_ADMIN" || row.role === "SYSTEM_ADMIN")
  );
  return match?.role ?? null;
}