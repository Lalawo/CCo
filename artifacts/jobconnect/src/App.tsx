import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { isAdmissionsDemoPath } from "./pages/admissions-demo/paths";
import { useAdmissionsDemoMode } from "./lib/admissions-demo-mode";
import { Suspense, useEffect, useState, type ComponentType } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { viVN } from "@clerk/localizations";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";

const careerConnectLocalization = {
  ...viVN,
  signIn: {
    ...viVN.signIn,
    start: {
      ...viVN.signIn?.start,
      title: "Đăng nhập vào CareerConnect.vn",
    },
  },
  signUp: {
    ...viVN.signUp,
    start: {
      ...viVN.signUp?.start,
      title: "Đăng ký CareerConnect.vn",
    },
  },
};

import { useJobTracking, useVisit } from "./recruitment/tracking";
import {
  schoolPortalPreviewId,
  schoolPreviewDetailEndpoint,
} from "./lib/school-portal-preview";
import RouteMetadata from "./components/seo/RouteMetadata";
import PageBoundary from "./components/PageBoundary";
import { lazyPage, preloadWhenIdle } from "./lib/lazy-page";
import { useSiteFeatures, type SiteFeatures } from "./hooks/use-site-features";
import {
  isSchoolAdminPortalPath,
  SCHOOL_ADMIN_FEATURE_ROUTES,
  SCHOOL_ADMIN_PAGE_ROUTES,
  SCHOOL_ADMIN_ROUTE_REDIRECTS,
  type SchoolAdminPageId,
} from "./components/layout/school-admin-navigation";

// Each page is its own file, downloaded when it is first opened (see lib/lazy-page).
const PortalPreview = lazyPage(() => import("./pages/PortalPreview"));
const AdmissionsDemoPage = lazyPage(() => import("./pages/admissions-demo/AdmissionsDemoPage"));
const FindMajors = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.FindMajors })));
const ProgramsCatalog = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.ProgramsCatalog })));
const AdmissionMethods = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.AdmissionMethods })));
const AdmissionCombinations = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.AdmissionCombinations })));
const AdmissionQuotas = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.AdmissionQuotas })));
const AdmissionCalendar = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.AdmissionCalendar })));
const Scholarships = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.Scholarships })));
const ScoreConversion = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.ScoreConversion })));
const AdmissionNews = lazyPage(() => import("./pages/admissions-discovery").then((m) => ({ default: m.AdmissionNews })));
const SelfDiscoveryPage = lazyPage(() => import("./pages/career-discovery").then((m) => ({ default: m.SelfDiscoveryPage })));
const IndustryExplorePage = lazyPage(() => import("./pages/career-discovery").then((m) => ({ default: m.IndustryExplorePage })));
const MajorChoicePage = lazyPage(() => import("./pages/career-discovery").then((m) => ({ default: m.MajorChoicePage })));
const CareerPathPage = lazyPage(() => import("./pages/career-discovery").then((m) => ({ default: m.CareerPathPage })));
const OpportunitySearchPage = lazyPage(() => import("./pages/career-discovery").then((m) => ({ default: m.OpportunitySearchPage })));
const CompareSchools = lazyPage(() => import("./pages/explore-tools/CompareSchools"));
const CompareMajorsPage = lazyPage(() => import("./pages/explore-tools/ComparePrograms"));
const CompareProgramsPage = lazyPage(() => import("./pages/explore-tools/ComparePrograms").then((m) => ({ default: m.CompareProgramsPage })));
const SchoolMap = lazyPage(() => import("./pages/explore-tools/SchoolMap"));
const AdminAdmissionsDiscovery = lazyPage(() => import("./pages/super-admin/AdmissionsWorkspace/AdmissionsWorkspace"));
const AdminCareerDiscovery = lazyPage(() => import("./pages/super-admin/CareerWorkspace/CareerWorkspace"));
const Career360Page = lazyPage(() => import("./pages/career-360"));
const CareerLibraryPage = lazyPage(() => import("./pages/career-library/CareerLibraryPage"));
const AdminExploreTools = lazyPage(() => import("./pages/super-admin/ExploreWorkspace/ExploreWorkspace"));
const NotFound = lazyPage(() => import("@/pages/not-found"));
const Home = lazyPage(() => import("./pages/Home"));
const PublicSearchPage = lazyPage(() => import("./pages/PublicSearchPage"));
const SavedItemsPage = lazyPage(() => import("./pages/SavedItemsPage"));
const JobSearchPage = lazyPage(() => import("./recruitment/JobSearchPage"));
const JobPostingPage = lazyPage(() => import("./recruitment/JobPostingPage"));
const Companies = lazyPage(() => import("./pages/Companies"));
const Schools = lazyPage(() => import("./pages/Schools"));
const CareerFairs = lazyPage(() => import("./pages/CareerFairs"));
const Admissions = lazyPage(() => import("./pages/Admissions"));
const AdmissionDetail = lazyPage(() => import("./pages/AdmissionDetail"));
const CareerFairDetail = lazyPage(() => import("./pages/CareerFairDetail"));
const CompanyTour = lazyPage(() => import("./pages/CompanyTour"));
const LearningHub = lazyPage(() => import("./pages/LearningHub"));
const AiEngine = lazyPage(() => import("./pages/AiEngine"));
const GraduationInternship = lazyPage(() => import("./pages/GraduationInternship"));
const SchoolDetail = lazyPage(() => import("./pages/SchoolDetail"));
const Login = lazyPage(() => import("./pages/Login"));
const AuthCompletePage = lazyPage(() => import("./pages/Auth").then((m) => ({ default: m.AuthCompletePage })));
const SignInPage = lazyPage(() => import("./pages/Auth").then((m) => ({ default: m.SignInPage })));
const SignUpPage = lazyPage(() => import("./pages/Auth").then((m) => ({ default: m.SignUpPage })));
const SuperAdminDashboard = lazyPage(() => import("./pages/super-admin/Dashboard"));
const SuperAdminUsers = lazyPage(() => import("./pages/super-admin/Users"));
const SuperAdminSchools = lazyPage(() => import("./pages/super-admin/Schools"));
const SuperAdminCompanies = lazyPage(() => import("./pages/super-admin/Companies"));
const SuperAdminPayments = lazyPage(() => import("./pages/super-admin/Payments"));
const SuperAdminPermissions = lazyPage(() => import("./pages/super-admin/Permissions"));
const SuperAdminLogs = lazyPage(() => import("./pages/super-admin/Logs"));
const SuperAdminSystem = lazyPage(() => import("./pages/super-admin/System"));
const AdminAnalytics = lazyPage(() => import("./recruitment/analytics/AdminAnalytics"));
const AdminCompanyAnalytics = lazyPage(() => import("./recruitment/analytics/AdminAnalytics").then((m) => ({ default: m.AdminCompanyAnalytics })));
const AdminSchoolAnalytics = lazyPage(() => import("./recruitment/analytics/AdminAnalytics").then((m) => ({ default: m.AdminSchoolAnalytics })));
const EmployerAnalytics = lazyPage(() => import("./recruitment/analytics/EmployerAnalytics"));
const SchoolAnalytics = lazyPage(() => import("./recruitment/analytics/SchoolAnalytics"));
const SchoolPostingAnalytics = lazyPage(() => import("./recruitment/analytics/SchoolAnalytics").then((m) => ({ default: m.SchoolPostingAnalytics })));
const SuperAdminCampusEngagement = lazyPage(() => import("./pages/super-admin/CampusEngagement"));
const SuperAdminInternshipExchange = lazyPage(() => import("./pages/super-admin/InternshipExchange"));
const SuperAdminRecruitmentSettings = lazyPage(() => import("./pages/super-admin/RecruitmentSettings"));
const SuperAdminRecruitmentCategories = lazyPage(() => import("./pages/super-admin/RecruitmentCategories"));
const SuperAdminContentSettings = lazyPage(() => import("./pages/super-admin/ContentSettings"));
const WebsitePages = lazyPage(() => import("./pages/super-admin/WebsiteManagement/WebsitePages"));
const WebsitePage = lazyPage(() => import("./pages/WebsitePage"));
const SuperAdminEmailTemplates = lazyPage(() => import("./pages/super-admin/EmailTemplates"));
const SuperAdminMedia = lazyPage(() => import("./pages/super-admin/Media"));
const SuperAdminJobCrawler = lazyPage(() => import("./pages/super-admin/JobCrawler"));
const SuperAdminProvinces = lazyPage(() => import("./pages/super-admin/Provinces"));
const EmployerJobForm = lazyPage(() => import("./recruitment/employer/JobForm"));
const InternshipRequests = lazyPage(() => import("./recruitment/candidate/InternshipRequests"));
const InternshipListing = lazyPage(() => import("./recruitment/candidate/InternshipListing"));
const StudentsForInternship = lazyPage(() => import("./recruitment/StudentsForInternship"));
const EmployerInternshipStudents = lazyPage(() => import("./recruitment/employer/InternshipStudents"));
const StudentInternships = lazyPage(() => import("./recruitment/candidate/StudentInternships"));
const InternshipConfirmationPage = lazyPage(() => import("./recruitment/InternshipConfirmationPage"));
const EmployerInterns = lazyPage(() => import("./recruitment/employer/Interns"));
const SchoolInternshipTerms = lazyPage(() => import("./pages/school-admin/InternshipTerms"));
const SchoolInternshipQueue = lazyPage(() => import("./pages/school-admin/InternshipQueue"));
const SchoolInternshipGrades = lazyPage(() => import("./pages/school-admin/InternshipGrades"));
const SchoolInternshipAllocation = lazyPage(() => import("./pages/school-admin/InternshipAllocation"));
const InternshipEvaluationPage = lazyPage(() => import("./recruitment/InternshipEvaluationPage"));
const InternshipDocumentPage = lazyPage(() => import("./recruitment/InternshipDocumentPage"));
const StudentCompanyTour = lazyPage(() => import("./pages/student/CompanyTour"));
const StudentCareerFair = lazyPage(() => import("./pages/student/CareerFair"));
const StudentAICoach = lazyPage(() => import("./pages/student/AICoach"));
const StudentLearningHub = lazyPage(() => import("./pages/student/LearningHub"));
const CandidateAchievements = lazyPage(() => import("./recruitment/candidate/Achievements"));
const CompanyPage = lazyPage(() => import("./recruitment/CompanyPage"));
const SalaryPage = lazyPage(() => import("./recruitment/SalaryPage"));
const FacebookSharing = lazyPage(() => import("./recruitment/admin/FacebookSharing"));
const MatchingMetrics = lazyPage(() => import("./recruitment/admin/MatchingMetrics"));
const RecruitmentModeration = lazyPage(() => import("./recruitment/admin/Moderation"));
const AdmissionScoreReview = lazyPage(() => import("./recruitment/admin/AdmissionScoreReview"));
const EmployerCompanySettings = lazyPage(() => import("./recruitment/employer/CompanySettings"));
const SchoolJobs = lazyPage(() => import("./recruitment/school/SchoolJobs"));
const SchoolJobApplications = lazyPage(() => import("./recruitment/school/SchoolJobs").then((m) => ({ default: m.SchoolJobApplications })));
const SchoolJobForm = lazyPage(() => import("./recruitment/school/SchoolJobs").then((m) => ({ default: m.SchoolJobForm })));
const CandidateDashboard = lazyPage(() => import("./recruitment/candidate/Dashboard"));
const CandidateProfile = lazyPage(() => import("./recruitment/candidate/Profile"));
const CandidateCVPortfolio = lazyPage(() => import("./recruitment/candidate/Resumes"));
const CandidateProfileViews = lazyPage(() => import("./recruitment/candidate/ProfileViews"));
const CandidateSavedJobs = lazyPage(() => import("./recruitment/candidate/SavedJobs"));
const CandidateAppliedJobs = lazyPage(() => import("./recruitment/candidate/AppliedJobs"));
const CandidateInterviews = lazyPage(() => import("./recruitment/candidate/Interviews"));
const CandidateJobAlerts = lazyPage(() => import("./recruitment/candidate/JobAlerts"));
const CandidateNotifications = lazyPage(() => import("./recruitment/candidate/Notifications"));
const CandidateAdmissionInquiries = lazyPage(() => import("./recruitment/candidate/AdmissionInquiries"));
const SchoolAdminDashboard = lazyPage(() => import("./pages/school-admin/Dashboard"));
const SchoolPortalPreview = lazyPage(() => import("./pages/school-admin/SchoolPortalPreview"));
const SchoolAdminStudents = lazyPage(() => import("./pages/school-admin/Students"));
const SchoolAdminInternships = lazyPage(() => import("./pages/school-admin/Internships"));
const SchoolAdminCompanies = lazyPage(() => import("./pages/school-admin/Companies"));
const SchoolNotifications = lazyPage(() => import("./pages/school-admin/Notifications"));
const SchoolAdminReports = lazyPage(() => import("./pages/school-admin/Reports"));
const SchoolAdminAdmissions = lazyPage(() => import("./pages/school-admin/Admissions"));
const SchoolAdminAdmissionScores = lazyPage(() => import("./pages/school-admin/AdmissionScores"));
const SchoolAdmissionInquiries = lazyPage(() => import("./pages/school-admin/AdmissionInquiries"));
const SchoolStudentAccounts = lazyPage(() => import("./pages/school-admin/StudentAccounts"));
const SchoolAdminEducationCatalog = lazyPage(() => import("./pages/school-admin/EducationCatalog"));
const SchoolAdmissionNews = lazyPage(() => import("./pages/school-admin/SchoolAdmissionNews"));
const FloorScores = lazyPage(() => import("./pages/AdmissionScores").then((m) => ({ default: m.FloorScores })));
const CutoffScores = lazyPage(() => import("./pages/AdmissionScores").then((m) => ({ default: m.CutoffScores })));
const CompareAdmissionScores = lazyPage(() => import("./pages/CompareAdmissionScores"));
const SchoolAdminSettings = lazyPage(() => import("./pages/school-admin/Settings"));
const SchoolAdminIncomingTours = lazyPage(() => import("./pages/school-admin/IncomingTours"));
const SchoolEducationVerification = lazyPage(() => import("./pages/school-admin/EducationVerification"));
const SchoolCareerOutcomes = lazyPage(() => import("./pages/school-admin/CareerOutcomes"));
const EmployerOverview = lazyPage(() => import("./recruitment/employer/Overview"));
const EmployerJobs = lazyPage(() => import("./recruitment/employer/Jobs"));
const EmployerEvents = lazyPage(() => import("./recruitment/employer/Events"));
const EmployerEventForm = lazyPage(() => import("./recruitment/employer/Events").then((m) => ({ default: m.EmployerEventForm })));
const SchoolEvents = lazyPage(() => import("./recruitment/school/SchoolEvents"));
const SchoolEventForm = lazyPage(() => import("./recruitment/school/SchoolEvents").then((m) => ({ default: m.SchoolEventForm })));
const EventsPage = lazyPage(() => import("./recruitment/EventsPage"));
const EventPage = lazyPage(() => import("./recruitment/EventPage"));
const AdminEvents = lazyPage(() => import("./recruitment/admin/Activity").then((m) => ({ default: m.AdminEvents })));
const AdminOrganizationActivity = lazyPage(() => import("./recruitment/admin/Activity").then((m) => ({ default: m.AdminOrganizationActivity })));
const AdminPostings = lazyPage(() => import("./recruitment/admin/Activity").then((m) => ({ default: m.AdminPostings })));
const EmployerApplications = lazyPage(() => import("./recruitment/employer/Applications"));
const EmployerCandidates = lazyPage(() => import("./recruitment/employer/Candidates"));
const EmployerTeam = lazyPage(() => import("./recruitment/employer/Team"));
const EmployerNotifications = lazyPage(() => import("./recruitment/employer/Team").then((m) => ({ default: m.EmployerNotifications })));
const EmployerSupport = lazyPage(() => import("./recruitment/employer/Support"));
const EmployerBilling = lazyPage(() => import("./pages/employer/Billing"));
const EmployerCampusTours = lazyPage(() => import("./pages/employer/CampusTours"));
const EmployerSocialConnections = lazyPage(() => import("./pages/employer/SocialConnections"));
const SchoolAdminSocialConnections = lazyPage(() => import("./pages/school-admin/SocialConnections"));
const SchoolAdminDataConnections = lazyPage(() => import("./pages/school-admin/DataConnections"));
const TrainingManagement = lazyPage(() => import("./pages/school-admin/TrainingManagement"));
const SuperAdminSocialMarketing = lazyPage(() => import("./pages/super-admin/SocialMarketing"));
const BlogHome = lazyPage(() => import("./pages/blog/BlogPages").then((m) => ({ default: m.BlogHome })));
const BlogCategoryPage = lazyPage(() => import("./pages/blog/BlogPages").then((m) => ({ default: m.BlogCategoryPage })));
const BlogPostPage = lazyPage(() => import("./pages/blog/BlogPages").then((m) => ({ default: m.BlogPostPage })));
const EmployerLanding = lazyPage(() => import("./pages/partners/PartnerLanding").then((m) => ({ default: m.EmployerLanding })));
const SchoolLanding = lazyPage(() => import("./pages/partners/PartnerLanding").then((m) => ({ default: m.SchoolLanding })));
const SalaryCalculatorPage = lazyPage(() => import("./pages/tools/SalaryCalculator"));
const BhxhCalculatorPage = lazyPage(() => import("./pages/tools/BhxhCalculator"));
const PersonalityHubPage = lazyPage(() => import("./pages/tools/QuizPages").then((m) => ({ default: m.PersonalityHubPage })));
const QuizPage = lazyPage(() => import("./pages/tools/QuizPages").then((m) => ({ default: m.QuizPage })));
const CareerCompassPage = lazyPage(() => import("./pages/tools/CompassAndHub").then((m) => ({ default: m.CareerCompassPage })));
const ToolsHubPage = lazyPage(() => import("./pages/tools/CompassAndHub").then((m) => ({ default: m.ToolsHubPage })));
const SavingsPlanPage = lazyPage(() => import("./pages/tools/FinanceTools").then((m) => ({ default: m.SavingsPlanPage })));
const TaxSettlementPage = lazyPage(() => import("./pages/tools/FinanceTools").then((m) => ({ default: m.TaxSettlementPage })));
const UnemploymentCalculatorPage = lazyPage(() => import("./pages/tools/FinanceTools").then((m) => ({ default: m.UnemploymentCalculatorPage })));
const InterviewQuestionsPage = lazyPage(() => import("./pages/tools/InterviewQuestions").then((m) => ({ default: m.InterviewQuestionsPage })));
const ContactPage = lazyPage(() => import("./pages/info/InfoPages").then((m) => ({ default: m.ContactPage })));
const FaqPage = lazyPage(() => import("./pages/info/InfoPages").then((m) => ({ default: m.FaqPage })));
const InfoArticlePage = lazyPage(() => import("./pages/info/InfoPages").then((m) => ({ default: m.InfoArticlePage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

// The pages visitors open most, fetched in the background once the first page has settled.
preloadWhenIdle([Home, JobSearchPage, JobPostingPage, Companies, CompanyPage, Schools, SchoolDetail]);

function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Đang tải trang">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#f3d3dc] border-t-[#bd1e46]" />
    </div>
  );
}

function FeatureRoute({ feature, component: Component, fallback }: { feature: keyof SiteFeatures; component: ComponentType; fallback: string }) {
  const { data: siteFeatures, isLoading } = useSiteFeatures();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isLoading && siteFeatures?.[feature] !== true) {
      navigate(fallback);
    }
  }, [fallback, feature, isLoading, navigate, siteFeatures?.[feature]]);

  if (isLoading || siteFeatures?.[feature] !== true) return null;
  return <Component />;
}

function SchoolPortalPreviewRoute() {
  const schoolId = Number(new URLSearchParams(window.location.search).get("previewSchoolId"));
  const [schoolName, setSchoolName] = useState(`Trường #${schoolId}`);

  useEffect(() => {
    let active = true;
    fetch(schoolPreviewDetailEndpoint(schoolId))
      .then(async response => {
        if (!response.ok) throw new Error("Không tải được tên trường.");
        return response.json() as Promise<{ name?: string }>;
      })
      .then(school => { if (active && school.name) setSchoolName(school.name); })
      .catch(() => { if (active) setSchoolName(`Trường #${schoolId}`); });
    return () => { active = false; };
  }, [schoolId]);

  return <SchoolPortalPreview schoolName={schoolName} />;
}

const GatedPublicCompanyTour = () => <FeatureRoute feature="companyTourVisible" component={CompanyTour} fallback="/" />;
const GatedStudentCompanyTour = () => <FeatureRoute feature="companyTourVisible" component={StudentCompanyTour} fallback="/student" />;
const GatedEmployerCampusTours = () => <FeatureRoute feature="companyTourVisible" component={EmployerCampusTours} fallback="/employer" />;
const GatedSuperAdminCampusEngagement = () => <FeatureRoute feature="companyTourVisible" component={SuperAdminCampusEngagement} fallback="/super-admin" />;
const GatedSchoolAdminIncomingTours = () => (
  <FeatureRoute
    feature={SCHOOL_ADMIN_FEATURE_ROUTES.incomingTours.feature}
    component={SchoolAdminIncomingTours}
    fallback={SCHOOL_ADMIN_FEATURE_ROUTES.incomingTours.fallback}
  />
);
const GatedPublicCareerFairs = () => <FeatureRoute feature="careerFairVisible" component={CareerFairs} fallback="/" />;
const GatedPublicCareerFairDetail = () => <FeatureRoute feature="careerFairVisible" component={CareerFairDetail} fallback="/" />;
const GatedStudentCareerFair = () => <FeatureRoute feature="careerFairVisible" component={StudentCareerFair} fallback="/student" />;
const GatedLearningHub = () => <FeatureRoute feature="developmentVisible" component={LearningHub} fallback="/" />;
const GatedAiEngine = () => <FeatureRoute feature="developmentVisible" component={AiEngine} fallback="/" />;
const GatedStudentAICoach = () => <FeatureRoute feature="developmentVisible" component={StudentAICoach} fallback="/student" />;
const GatedStudentLearningHub = () => <FeatureRoute feature="developmentVisible" component={StudentLearningHub} fallback="/student" />;
const GatedEmployerSocialConnections = () => <FeatureRoute feature="socialMarketingVisible" component={EmployerSocialConnections} fallback="/employer" />;
const GatedSchoolAdminSocialConnections = () => (
  <FeatureRoute
    feature={SCHOOL_ADMIN_FEATURE_ROUTES.socialConnections.feature}
    component={SchoolAdminSocialConnections}
    fallback={SCHOOL_ADMIN_FEATURE_ROUTES.socialConnections.fallback}
  />
);
const GatedSuperAdminSocialMarketing = () => <FeatureRoute feature="socialMarketingVisible" component={SuperAdminSocialMarketing} fallback="/super-admin/content-settings" />;

const schoolAdminRouteComponents: Record<SchoolAdminPageId, ComponentType> = {
  dashboard: SchoolAdminDashboard,
  students: SchoolAdminStudents,
  internships: SchoolAdminInternships,
  internshipTerms: SchoolInternshipTerms,
  internshipQueue: SchoolInternshipQueue,
  internshipGrades: SchoolInternshipGrades,
  internshipAllocation: SchoolInternshipAllocation,
  companies: SchoolAdminCompanies,
  analytics: SchoolAnalytics,
  reports: SchoolAdminReports,
  notifications: SchoolNotifications,
  admissions: SchoolAdminAdmissions,
  admissionNews: SchoolAdmissionNews,
  educationUnits: TrainingManagement,
  educationPrograms: SchoolAdminEducationCatalog,
  educationCatalog: SchoolAdminEducationCatalog,
  educationCohorts: TrainingManagement,
  educationClasses: TrainingManagement,
  educationStudents: TrainingManagement,
  admissionScores: SchoolAdminAdmissionScores,
  admissionInquiries: SchoolAdmissionInquiries,
  studentAccounts: SchoolStudentAccounts,
  jobs: SchoolJobs,
  events: SchoolEvents,
  incomingTours: GatedSchoolAdminIncomingTours,
  settings: SchoolAdminSettings,
  socialConnections: GatedSchoolAdminSocialConnections,
  dataConnections: SchoolAdminDataConnections,
  educationVerification: SchoolEducationVerification,
  careerOutcomes: SchoolCareerOutcomes,
};

function Router() {
  const [location] = useLocation();
  useVisit();
  useJobTracking();
  const admissionsDemo = useAdmissionsDemoMode(location);
  if (admissionsDemo && isAdmissionsDemoPath(location)) {
    return <AdmissionsDemoPage key={location} />;
  }
  const schoolPreviewId = schoolPortalPreviewId(import.meta.env.DEV, location, window.location.search);
  if (schoolPreviewId !== null) {
    return <SchoolPortalPreviewRoute key={schoolPreviewId} />;
  }
  return (
    <Switch>
      {/* Auth */}
      <Route path="/login"><Redirect to="/sign-in" /></Route>
      <Route path="/demo-login" component={Login} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/auth/complete" component={AuthCompletePage} />

      {/* Public pages */}
      {import.meta.env.DEV && <Route path="/portal-preview" component={PortalPreview} />}
      <Route path="/" component={Home} />
      <Route path="/search" component={PublicSearchPage} />
      <Route path="/nha-tuyen-dung" component={EmployerLanding} />
      <Route path="/nha-truong" component={SchoolLanding} />
      <Route path="/blog" component={BlogHome} />
      <Route path="/blog/chuyen-muc/:category" component={BlogCategoryPage} />
      <Route path="/blog/chuyen-muc/:category/:sub" component={BlogCategoryPage} />
      <Route path="/blog/:slug" component={BlogPostPage} />
      <Route path="/cong-cu" component={ToolsHubPage} />
      <Route path="/cong-cu/tinh-luong-gross-net" component={SalaryCalculatorPage} />
      <Route path="/cong-cu/tinh-bhxh-mot-lan" component={BhxhCalculatorPage} />
      <Route path="/cong-cu/tinh-tro-cap-that-nghiep" component={UnemploymentCalculatorPage} />
      <Route path="/cong-cu/tinh-thue-tncn" component={TaxSettlementPage} />
      <Route path="/cong-cu/ke-hoach-tiet-kiem" component={SavingsPlanPage} />
      <Route path="/cong-cu/cau-hoi-phong-van" component={InterviewQuestionsPage} />
      <Route path="/cong-cu/la-ban-huong-nghiep" component={CareerCompassPage} />
      <Route path="/cong-cu/trac-nghiem-tinh-cach" component={PersonalityHubPage} />
      <Route path="/cong-cu/trac-nghiem/:slug" component={QuizPage} />
      <Route path="/saved" component={SavedItemsPage} />
      {/* Discovery tools precede /tuyen-sinh/:id so static destinations stay reachable. */}
      <Route path="/nganh-hoc" component={FindMajors} />
      <Route path="/chuong-trinh" component={ProgramsCatalog} />
      <Route path="/tuyen-sinh/phuong-thuc" component={AdmissionMethods} />
      <Route path="/tuyen-sinh/to-hop" component={AdmissionCombinations} />
      <Route path="/tuyen-sinh/chi-tieu" component={AdmissionQuotas} />
      <Route path="/tuyen-sinh/lich" component={AdmissionCalendar} />
      <Route path="/hoc-bong" component={Scholarships} />
      <Route path="/quy-doi-diem" component={ScoreConversion} />
      <Route path="/tin-tuyen-sinh" component={AdmissionNews} />
      <Route path="/dinh-huong/thu-vien" component={CareerLibraryPage} />
      <Route path="/dinh-huong/thu-vien/:slug" component={CareerLibraryPage} />
      <Route path="/dinh-huong/ban-do-360" component={Career360Page} />
      <Route path="/dinh-huong/ban-than" component={SelfDiscoveryPage} />
      <Route path="/dinh-huong/nganh-nghe" component={IndustryExplorePage} />
      <Route path="/dinh-huong/chon-nganh" component={MajorChoicePage} />
      <Route path="/dinh-huong/lo-trinh" component={CareerPathPage} />
      <Route path="/dinh-huong/co-hoi" component={OpportunitySearchPage} />
      <Route path="/so-sanh/truong-hoc" component={CompareSchools} />
      <Route path="/so-sanh/nganh" component={CompareMajorsPage} />
      <Route path="/so-sanh/chuong-trinh" component={CompareProgramsPage} />
      <Route path="/ban-do" component={SchoolMap} />
      <Route path="/diem-san" component={FloorScores} />
      <Route path="/diem-chuan" component={CutoffScores} />
      <Route path="/so-sanh/diem-chuan" component={CompareAdmissionScores} />
      <Route path="/viec-lam">{() => <JobSearchPage kind="job" />}</Route>
      <Route path="/viec-lam/:id">{() => <JobPostingPage kind="job" />}</Route>

      {/* Legacy backward compat routes */}
      <Route path="/ung-vien">{() => <Redirect to="/candidate" />}</Route>
      <Route path="/ung-vien/don-ung-tuyen">{() => <Redirect to="/candidate/applied-jobs" />}</Route>
      <Route path="/ung-vien/thuc-tap">{() => <Redirect to="/thuc-tap" />}</Route>
      <Route path="/sinh-vien/thuc-tap-tot-nghiep">{() => <Redirect to="/student/internships" />}</Route>

      {/* ── STUDENT PORTAL (/student/*) ── */}
      {/* Job-seeking screens are shared with the candidate portal; the layout switches to student navigation by URL. */}
      <Route path="/student" component={CandidateDashboard} />
      <Route path="/student/profile" component={CandidateProfile} />
      <Route path="/student/cv" component={CandidateCVPortfolio} />
      <Route path="/student/achievements" component={CandidateAchievements} />
      <Route path="/student/saved-jobs" component={CandidateSavedJobs} />
      <Route path="/student/applied-jobs">{() => <CandidateAppliedJobs />}</Route>
      <Route path="/student/offers">{() => <CandidateAppliedJobs initialTab="offer" />}</Route>
      <Route path="/student/interviews" component={CandidateInterviews} />
      <Route path="/student/job-alerts" component={CandidateJobAlerts} />
      <Route path="/student/profile-views" component={CandidateProfileViews} />
      <Route path="/student/internships" component={StudentInternships} />
      <Route path="/student/internship-listing" component={InternshipListing} />
      <Route path="/student/internship-requests" component={InternshipRequests} />
      <Route path="/student/company-tour" component={GatedStudentCompanyTour} />
      <Route path="/student/career-fair" component={GatedStudentCareerFair} />
      <Route path="/student/jobs">{() => <Redirect to="/viec-lam?cap-bac=intern,fresher" />}</Route>
      <Route path="/student/ai-coach" component={GatedStudentAICoach} />
      <Route path="/student/learning" component={GatedStudentLearningHub} />
      <Route path="/student/notifications" component={CandidateNotifications} />
      <Route path="/student/settings">{() => <Redirect to="/student/profile" />}</Route>

      {/* ── CANDIDATE PORTAL (/candidate/*) ── */}
      <Route path="/candidate" component={CandidateDashboard} />
      <Route path="/candidate/profile" component={CandidateProfile} />
      <Route path="/candidate/cv" component={CandidateCVPortfolio} />
      <Route path="/candidate/profile-views" component={CandidateProfileViews} />
      <Route path="/candidate/saved-jobs" component={CandidateSavedJobs} />
      <Route path="/candidate/applied-jobs">{() => <CandidateAppliedJobs />}</Route>
      <Route path="/candidate/interviews" component={CandidateInterviews} />
      <Route path="/candidate/offers">{() => <CandidateAppliedJobs initialTab="offer" />}</Route>
      <Route path="/candidate/job-alerts" component={CandidateJobAlerts} />
      <Route path="/candidate/achievements" component={CandidateAchievements} />
      <Route path="/candidate/notifications" component={CandidateNotifications} />
      <Route path="/candidate/admission-inquiries" component={CandidateAdmissionInquiries} />
      <Route path="/student/admission-inquiries" component={CandidateAdmissionInquiries} />
      <Route path="/candidate/settings">{() => <Redirect to="/candidate/profile" />}</Route>

      {/* Public listing pages */}
      <Route path="/thuc-tap">{() => <JobSearchPage kind="internship" />}</Route>
      <Route path="/thuc-tap/tot-nghiep" component={GraduationInternship} />
      <Route path="/thuc-tap/sinh-vien" component={StudentsForInternship} />
      <Route path="/xac-nhan-thuc-tap/:token" component={InternshipConfirmationPage} />
      <Route path="/danh-gia-thuc-tap/:token" component={InternshipEvaluationPage} />
      <Route path="/thuc-tap/giay-to/:publicId" component={InternshipDocumentPage} />
      <Route path="/thuc-tap/:id">{() => <JobPostingPage kind="internship" />}</Route>
      <Route path="/doanh-nghiep" component={Companies} />
      <Route path="/doanh-nghiep/:id" component={CompanyPage} />
      <Route path="/luong" component={SalaryPage} />
      <Route path="/truong-hoc" component={Schools} />
      <Route path="/truong-hoc/:id" component={SchoolDetail} />
      <Route path="/su-kien" component={EventsPage} />
      <Route path="/su-kien/:slug" component={EventPage} />
      <Route path="/career-fair" component={GatedPublicCareerFairs} />
      <Route path="/career-fair/:id" component={GatedPublicCareerFairDetail} />
      <Route path="/tuyen-sinh" component={Admissions} />
      <Route path="/tuyen-sinh/:id" component={AdmissionDetail} />
      <Route path="/tham-quan" component={GatedPublicCompanyTour} />
      <Route path="/dang-tin">{() => <Redirect to="/employer/jobs/create" />}</Route>
      <Route path="/hoc-tap" component={GatedLearningHub} />
      <Route path="/ai" component={GatedAiEngine} />

      {/* Employer Admin portal */}
      <Route path="/employer" component={EmployerOverview} />
      <Route path="/employer/jobs/create" component={EmployerJobForm} />
      <Route path="/employer/jobs/:publicId/edit" component={EmployerJobForm} />
      <Route path="/employer/jobs">{() => <EmployerJobs kind="job" />}</Route>
      <Route path="/employer/events" component={EmployerEvents} />
      <Route path="/employer/events/create" component={EmployerEventForm} />
      <Route path="/employer/events/:publicId/edit" component={EmployerEventForm} />
      <Route path="/employer/applications" component={EmployerApplications} />
      <Route path="/employer/candidates" component={EmployerCandidates} />
      <Route path="/employer/internships">{() => <EmployerJobs kind="internship" />}</Route>
      <Route path="/employer/internship-students" component={EmployerInternshipStudents} />
      <Route path="/employer/interns" component={EmployerInterns} />
      <Route path="/employer/notifications" component={EmployerNotifications} />
      <Route path="/employer/analytics" component={EmployerAnalytics} />
      <Route path="/employer/analytics/jobs/:jobId" component={EmployerAnalytics} />
      <Route path="/employer/campus-tours" component={GatedEmployerCampusTours} />
      <Route path="/employer/team" component={EmployerTeam} />
      <Route path="/employer/settings" component={EmployerCompanySettings} />
      <Route path="/employer/support" component={EmployerSupport} />
      <Route path="/employer/billing" component={EmployerBilling} />
      <Route path="/employer/social-connections" component={GatedEmployerSocialConnections} />

      {/* Super Admin portal */}
      <Route path="/super-admin" component={SuperAdminDashboard} />
      <Route path="/super-admin/admission-scores" component={AdmissionScoreReview} />
      <Route path="/super-admin/recruitment-moderation" component={RecruitmentModeration} />
      <Route path="/super-admin/facebook" component={FacebookSharing} />
      <Route path="/super-admin/matching" component={MatchingMetrics} />
      <Route path="/school-admin/analytics/jobs/:jobId?" component={SchoolPostingAnalytics} />
      <Route path="/school-admin/jobs/create" component={SchoolJobForm} />
      <Route path="/school-admin/jobs/:publicId/edit" component={SchoolJobForm} />
      <Route path="/school-admin/events/create" component={SchoolEventForm} />
      <Route path="/school-admin/events/:publicId/edit" component={SchoolEventForm} />
      <Route path="/school-admin/job-applications" component={SchoolJobApplications} />
      <Route path="/super-admin/admissions-discovery" component={AdminAdmissionsDiscovery} />
      <Route path="/super-admin/career-discovery" component={AdminCareerDiscovery} />
      <Route path="/super-admin/explore-tools" component={AdminExploreTools} />
      <Route path="/super-admin/analytics" component={AdminAnalytics} />
      <Route path="/super-admin/analytics/companies/:companyId" component={AdminCompanyAnalytics} />
      <Route path="/super-admin/analytics/companies/:companyId/jobs/:jobId" component={AdminCompanyAnalytics} />
      <Route path="/super-admin/analytics/schools/:schoolId" component={AdminSchoolAnalytics} />
      <Route path="/super-admin/analytics/schools/:schoolId/jobs/:jobId?" component={AdminSchoolAnalytics} />
      <Route path="/super-admin/users" component={SuperAdminUsers} />
      <Route path="/super-admin/schools" component={SuperAdminSchools} />
      <Route path="/super-admin/companies" component={SuperAdminCompanies} />
      <Route path="/super-admin/campus-engagement" component={GatedSuperAdminCampusEngagement} />
      <Route path="/super-admin/internship-exchange" component={SuperAdminInternshipExchange} />
      <Route path="/super-admin/provinces" component={SuperAdminProvinces} />
      <Route path="/super-admin/recruitment-settings" component={SuperAdminRecruitmentSettings} />
      <Route path="/super-admin/recruitment-categories" component={SuperAdminRecruitmentCategories} />
      <Route path="/super-admin/content-settings" component={SuperAdminContentSettings} />
      <Route path="/super-admin/website-content" component={WebsitePages} />
      <Route path="/gioi-thieu">{() => <InfoArticlePage slug="gioi-thieu" />}</Route>
      <Route path="/lien-he" component={ContactPage} />
      <Route path="/hoi-dap" component={FaqPage} />
      <Route path="/tim-viec-an-toan">{() => <InfoArticlePage slug="tim-viec-an-toan" />}</Route>
      <Route path="/dieu-khoan-su-dung">{() => <InfoArticlePage slug="dieu-khoan-su-dung" />}</Route>
      <Route path="/chinh-sach-bao-mat">{() => <InfoArticlePage slug="chinh-sach-bao-mat" />}</Route>
      <Route path="/quy-che-hoat-dong">{() => <InfoArticlePage slug="quy-che-hoat-dong" />}</Route>
      <Route path="/trang/:slug">{params => <WebsitePage slug={params.slug} />}</Route>
      <Route path="/super-admin/email-templates" component={SuperAdminEmailTemplates} />
      <Route path="/super-admin/media" component={SuperAdminMedia} />
      <Route path="/super-admin/job-crawler" component={SuperAdminJobCrawler} />
      <Route path="/super-admin/content" component={AdminPostings} />
      <Route path="/super-admin/events" component={AdminEvents} />
      <Route path="/super-admin/activity" component={AdminOrganizationActivity} />
      <Route path="/super-admin/payments" component={SuperAdminPayments} />
      <Route path="/super-admin/permissions" component={SuperAdminPermissions} />
      <Route path="/super-admin/logs" component={SuperAdminLogs} />
      <Route path="/super-admin/system" component={SuperAdminSystem} />
      <Route path="/super-admin/social-marketing" component={GatedSuperAdminSocialMarketing} />

      {/* School Admin portal */}
      {SCHOOL_ADMIN_ROUTE_REDIRECTS.map(({ path, to }) => (
        <Route key={path} path={path}>
          <Redirect to={to} />
        </Route>
      ))}
      {SCHOOL_ADMIN_PAGE_ROUTES.map(({ path, page }) => (
        <Route key={path} path={path} component={schoolAdminRouteComponents[page]} />
      ))}

      <Route component={NotFound} />
    </Switch>
  );
}

// A single-container deployment injects these into index.html when the server starts, so one build
// works on any host. The Clerk publishable key is public by design. Build-time values stay the fallback.
const runtimeEnv: { clerkPublishableKey?: string; clerkProxyUrl?: string } =
  (window as unknown as { __CCO_ENV__?: Record<string, string> }).__CCO_ENV__ ?? {};

function App() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
  const configuredKey = runtimeEnv.clerkPublishableKey || import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
  const clerkProxyUrl = runtimeEnv.clerkProxyUrl || import.meta.env.VITE_CLERK_PROXY_URL;
  // The key names the Clerk host to load from, so it is used as configured. Deriving it from the page's
  // address is only right when Clerk is proxied through that address. Without any key the derived one keeps
  // the public pages working, and the sign-in page explains that sign-in is not set up.
  const clerkPubKey = configuredKey && !clerkProxyUrl
    ? configuredKey
    : publishableKeyFromHost(window.location.hostname, configuredKey);
  const stripBase = (path: string) =>
    basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
  const navigate = (path: string, replace = false) => {
    const target = `${basePath}${stripBase(path)}` || "/";
    window.history[replace ? "replaceState" : "pushState"]({}, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, true)}
      localization={careerConnectLocalization}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <WouterRouter base={basePath}>
              <RouteMetadata />
              <PageBoundary>
                <Suspense fallback={<PageLoading />}>
                  <Router />
                </Suspense>
              </PageBoundary>
            </WouterRouter>
          </AuthProvider>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

export default App;
