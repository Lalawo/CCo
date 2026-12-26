export const SCHOOL_ADMIN_ROUTES = {
  dashboard: "/school-admin",
  students: "/school-admin/students",
  internships: "/school-admin/internships",
  internshipTerms: "/school-admin/internship-terms",
  internshipQueue: "/school-admin/internship-queue",
  internshipAllocation: "/school-admin/internship-allocation",
  internshipGrades: "/school-admin/internship-grades",
  companies: "/school-admin/companies",
  analytics: "/school-admin/analytics",
  reports: "/school-admin/reports",
  notifications: "/school-admin/notifications",
  admissions: "/school-admin/admissions",
  admissionNews: "/school-admin/admission-news",
  admissionInquiries: "/school-admin/admission-inquiries",
  studentAccounts: "/school-admin/student-accounts",
  educationRoot: "/school-admin/education",
  educationUnits: "/school-admin/education/units",
  educationPrograms: "/school-admin/education/programs",
  educationCatalog: "/school-admin/education/catalog",
  educationCohorts: "/school-admin/education/cohorts",
  educationClasses: "/school-admin/education/classes",
  educationStudents: "/school-admin/education/students",
  educationWorkflow: "/school-admin/education/workflow",
  educationGovernance: "/school-admin/education/governance",
  admissionScores: "/school-admin/admission-scores",
  jobs: "/school-admin/jobs",
  events: "/school-admin/events",
  incomingTours: "/school-admin/incoming-tours",
  settings: "/school-admin/settings",
  socialConnections: "/school-admin/social-connections",
  dataConnections: "/school-admin/data-connections",
  jobApplications: "/school-admin/job-applications",
  educationVerification: "/school-admin/education-verification",
  careerOutcomes: "/school-admin/career-outcomes",
} as const;

export const SCHOOL_ADMIN_PAGE_ROUTES = [
  { path: SCHOOL_ADMIN_ROUTES.dashboard, page: "dashboard" },
  { path: SCHOOL_ADMIN_ROUTES.students, page: "students" },
  { path: SCHOOL_ADMIN_ROUTES.internships, page: "internships" },
  { path: SCHOOL_ADMIN_ROUTES.internshipTerms, page: "internshipTerms" },
  { path: SCHOOL_ADMIN_ROUTES.internshipQueue, page: "internshipQueue" },
  { path: SCHOOL_ADMIN_ROUTES.internshipAllocation, page: "internshipAllocation" },
  { path: SCHOOL_ADMIN_ROUTES.internshipGrades, page: "internshipGrades" },
  { path: SCHOOL_ADMIN_ROUTES.companies, page: "companies" },
  { path: SCHOOL_ADMIN_ROUTES.analytics, page: "analytics" },
  { path: SCHOOL_ADMIN_ROUTES.reports, page: "reports" },
  { path: SCHOOL_ADMIN_ROUTES.notifications, page: "notifications" },
  { path: SCHOOL_ADMIN_ROUTES.admissions, page: "admissions" },
  { path: SCHOOL_ADMIN_ROUTES.admissionNews, page: "admissionNews" },
  { path: SCHOOL_ADMIN_ROUTES.admissionInquiries, page: "admissionInquiries" },
  { path: SCHOOL_ADMIN_ROUTES.studentAccounts, page: "studentAccounts" },
  { path: SCHOOL_ADMIN_ROUTES.educationUnits, page: "educationUnits" },
  { path: SCHOOL_ADMIN_ROUTES.educationPrograms, page: "educationPrograms" },
  { path: SCHOOL_ADMIN_ROUTES.educationCatalog, page: "educationCatalog" },
  { path: SCHOOL_ADMIN_ROUTES.educationCohorts, page: "educationCohorts" },
  { path: SCHOOL_ADMIN_ROUTES.educationClasses, page: "educationClasses" },
  { path: SCHOOL_ADMIN_ROUTES.educationStudents, page: "educationStudents" },
  { path: SCHOOL_ADMIN_ROUTES.admissionScores, page: "admissionScores" },
  { path: SCHOOL_ADMIN_ROUTES.jobs, page: "jobs" },
  { path: SCHOOL_ADMIN_ROUTES.events, page: "events" },
  { path: SCHOOL_ADMIN_ROUTES.incomingTours, page: "incomingTours" },
  { path: SCHOOL_ADMIN_ROUTES.settings, page: "settings" },
  { path: SCHOOL_ADMIN_ROUTES.socialConnections, page: "socialConnections" },
  { path: SCHOOL_ADMIN_ROUTES.dataConnections, page: "dataConnections" },
  { path: SCHOOL_ADMIN_ROUTES.educationVerification, page: "educationVerification" },
  { path: SCHOOL_ADMIN_ROUTES.careerOutcomes, page: "careerOutcomes" },
] as const;

export type SchoolAdminPageId = (typeof SCHOOL_ADMIN_PAGE_ROUTES)[number]["page"];
export type SchoolAdminFeatureKey =
  | "companyTourVisible"
  | "careerFairVisible"
  | "developmentVisible"
  | "socialMarketingVisible";
export type SchoolAdminNavFeature = "companyTourVisible" | "socialMarketingVisible";

export const SCHOOL_ADMIN_ROUTE_REDIRECTS = [
  { path: SCHOOL_ADMIN_ROUTES.educationRoot, to: SCHOOL_ADMIN_ROUTES.educationUnits },
  { path: SCHOOL_ADMIN_ROUTES.educationWorkflow, to: SCHOOL_ADMIN_ROUTES.educationUnits },
  { path: SCHOOL_ADMIN_ROUTES.educationGovernance, to: SCHOOL_ADMIN_ROUTES.educationUnits },
] as const;

export const SCHOOL_ADMIN_FEATURE_ROUTES = {
  incomingTours: {
    path: SCHOOL_ADMIN_ROUTES.incomingTours,
    feature: "companyTourVisible",
    fallback: SCHOOL_ADMIN_ROUTES.dashboard,
  },
  socialConnections: {
    path: SCHOOL_ADMIN_ROUTES.socialConnections,
    feature: "socialMarketingVisible",
    fallback: SCHOOL_ADMIN_ROUTES.dashboard,
  },
} as const;

const SCHOOL_ADMIN_NAV_ALIASES: Record<string, string> = {
  [SCHOOL_ADMIN_ROUTES.educationCatalog]: SCHOOL_ADMIN_ROUTES.educationPrograms,
  [SCHOOL_ADMIN_ROUTES.educationWorkflow]: SCHOOL_ADMIN_ROUTES.educationUnits,
  [SCHOOL_ADMIN_ROUTES.educationGovernance]: SCHOOL_ADMIN_ROUTES.educationUnits,
  [SCHOOL_ADMIN_ROUTES.educationRoot]: SCHOOL_ADMIN_ROUTES.educationUnits,
};

export function schoolAdminPageForPath(pathname: string): SchoolAdminPageId | null {
  const directRoute = SCHOOL_ADMIN_PAGE_ROUTES.find(route => route.path === pathname);
  if (directRoute) return directRoute.page;
  const redirect = SCHOOL_ADMIN_ROUTE_REDIRECTS.find(route => route.path === pathname);
  if (!redirect) return null;
  return SCHOOL_ADMIN_PAGE_ROUTES.find(route => route.path === redirect.to)?.page ?? null;
}

export function isSchoolAdminNavItemActive(
  location: string,
  href: string,
  exact = false,
): boolean {
  const canonicalLocation = SCHOOL_ADMIN_NAV_ALIASES[location] ?? location;
  return exact
    ? canonicalLocation === href
    : canonicalLocation === href || canonicalLocation.startsWith(`${href}/`);
}

export function isSchoolAdminFeatureVisible(
  feature: SchoolAdminFeatureKey | undefined,
  features?: Partial<Record<SchoolAdminFeatureKey, boolean>>,
): boolean {
  return feature === undefined || features?.[feature] === true;
}

export function isSchoolAdminPortalPath(pathname: string): boolean {
  return pathname === SCHOOL_ADMIN_ROUTES.dashboard || pathname.startsWith(`${SCHOOL_ADMIN_ROUTES.dashboard}/`);
}

export function nextSchoolAdminMenuOpen(
  isOpen: boolean,
  action: "toggle" | "open" | "close" | "escape" | "navigate",
): boolean {
  if (action === "open") return true;
  if (action === "toggle") return !isOpen;
  return false;
}
