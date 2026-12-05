export function canQuerySchoolDashboard(isSchoolAccessSuccessful: boolean, schoolId: unknown): boolean {
  return isSchoolAccessSuccessful
    && typeof schoolId === "number"
    && Number.isSafeInteger(schoolId)
    && schoolId > 0;
}
