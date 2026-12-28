import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import PortalPreview from "./pages/PortalPreview";
import AdmissionsDemoPage from "./pages/admissions-demo/AdmissionsDemoPage";
import { isAdmissionsDemoPath } from "./pages/admissions-demo/paths";
import { useAdmissionsDemoMode } from "./lib/admissions-demo-mode";
import {
  FindMajors, ProgramsCatalog, AdmissionMethods, AdmissionCombinations, AdmissionQuotas,
  AdmissionCalendar, Scholarships, ScoreConversion, AdmissionNews,
} from "./pages/admissions-discovery";
import {
  SelfDiscoveryPage, IndustryExplorePage, MajorChoicePage, CareerPathPage, OpportunitySearchPage,
} from "./pages/career-discovery";
import CompareSchools from "./pages/explore-tools/CompareSchools";
import CompareMajorsPage, { CompareProgramsPage } from "./pages/explore-tools/ComparePrograms";
import SchoolMap from "./pages/explore-tools/SchoolMap";
import AdminAdmissionsDiscovery from "./pages/super-admin/AdmissionsWorkspace/AdmissionsWorkspace";
import AdminCareerDiscovery from "./pages/super-admin/CareerWorkspace/CareerWorkspace";
import Career360Page from "./pages/career-360";
import CareerLibraryPage from "./pages/career-library/CareerLibraryPage";
import AdminExploreTools from "./pages/super-admin/ExploreWorkspace/ExploreWorkspace";
import { useEffect, useState, type ComponentType } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { viVN } from "@clerk/localizations";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import NotFound from "@/pages/not-found";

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

import Home from "./pages/Home";
import PublicSearchPage from "./pages/PublicSearchPage";
import SavedItemsPage from "./pages/SavedItemsPage";
import JobSearchPage from "./recruitment/JobSearchPage";
import JobPostingPage from "./recruitment/JobPostingPage";
import Companies from "./pages/Companies";
import Schools from "./pages/Schools";
import CareerFairs from "./pages/CareerFairs";
import Admissions from "./pages/Admissions";
import AdmissionDetail from "./pages/AdmissionDetail";
import CareerFairDetail from "./pages/CareerFairDetail";
import CompanyTour from "./pages/CompanyTour";
import LearningHub from "./pages/LearningHub";
import AiEngine from "./pages/AiEngine";

import GraduationInternship from "./pages/GraduationInternship";
import SchoolDetail from "./pages/SchoolDetail";

import Login from "./pages/Login";
import { AuthCompletePage, SignInPage, SignUpPage } from "./pages/Auth";

import SuperAdminDashboard from "./pages/super-admin/Dashboard";
import SuperAdminUsers from "./pages/super-admin/Users";
import SuperAdminSchools from "./pages/super-admin/Schools";
import SuperAdminCompanies from "./pages/super-admin/Companies";
import SuperAdminPayments from "./pages/super-admin/Payments";
import SuperAdminPermissions from "./pages/super-admin/Permissions";
import SuperAdminLogs from "./pages/super-admin/Logs";
import SuperAdminSystem from "./pages/super-admin/System";
import AdminAnalytics, { AdminCompanyAnalytics, AdminSchoolAnalytics } from "./recruitment/analytics/AdminAnalytics";
import EmployerAnalytics from "./recruitment/analytics/EmployerAnalytics";
import SchoolAnalytics, { SchoolPostingAnalytics } from "./recruitment/analytics/SchoolAnalytics";
import { useJobTracking, useVisit } from "./recruitment/tracking";
import SuperAdminCampusEngagement from "./pages/super-admin/CampusEngagement";
import SuperAdminInternshipExchange from "./pages/super-admin/InternshipExchange";
import SuperAdminRecruitmentSettings from "./pages/super-admin/RecruitmentSettings";
import SuperAdminRecruitmentCategories from "./pages/super-admin/RecruitmentCategories";
import SuperAdminContentSettings from "./pages/super-admin/ContentSettings";
import WebsitePages from "./pages/super-admin/WebsiteManagement/WebsitePages";
import WebsitePage from "./pages/WebsitePage";
import SuperAdminEmailTemplates from "./pages/super-admin/EmailTemplates";
import SuperAdminMedia from "./pages/super-admin/Media";
import SuperAdminJobCrawler from "./pages/super-admin/JobCrawler";
import SuperAdminProvinces from "./pages/super-admin/Provinces";
import EmployerJobForm from "./recruitment/employer/JobForm";

// Legacy backward-compat pages (still used on /ung-vien/* and /sinh-vien/*)
import InternshipRequests from "./recruitment/candidate/InternshipRequests";
import InternshipListing from "./recruitment/candidate/InternshipListing";
import StudentsForInternship from "./recruitment/StudentsForInternship";
import EmployerInternshipStudents from "./recruitment/employer/InternshipStudents";
import StudentInternships from "./recruitment/candidate/StudentInternships";
import InternshipConfirmationPage from "./recruitment/InternshipConfirmationPage";
import EmployerInterns from "./recruitment/employer/Interns";
import SchoolInternshipTerms from "./pages/school-admin/InternshipTerms";
import SchoolInternshipQueue from "./pages/school-admin/InternshipQueue";
import SchoolInternshipGrades from "./pages/school-admin/InternshipGrades";
import SchoolInternshipAllocation from "./pages/school-admin/InternshipAllocation";
import InternshipEvaluationPage from "./recruitment/InternshipEvaluationPage";
import InternshipDocumentPage from "./recruitment/InternshipDocumentPage";

// Student Portal (/student/*)
import StudentCompanyTour from "./pages/student/CompanyTour";
import StudentCareerFair from "./pages/student/CareerFair";
import StudentAICoach from "./pages/student/AICoach";
import StudentLearningHub from "./pages/student/LearningHub";
import CandidateAchievements from "./recruitment/candidate/Achievements";
import CompanyPage from "./recruitment/CompanyPage";
import SalaryPage from "./recruitment/SalaryPage";
import FacebookSharing from "./recruitment/admin/FacebookSharing";
import MatchingMetrics from "./recruitment/admin/MatchingMetrics";
import RecruitmentModeration from "./recruitment/admin/Moderation";
import AdmissionScoreReview from "./recruitment/admin/AdmissionScoreReview";
import EmployerCompanySettings from "./recruitment/employer/CompanySettings";
import SchoolJobs, { SchoolJobApplications, SchoolJobForm } from "./recruitment/school/SchoolJobs";

// Candidate Portal (/candidate/*)
import CandidateDashboard from "./recruitment/candidate/Dashboard";
import CandidateProfile from "./recruitment/candidate/Profile";
import CandidateCVPortfolio from "./recruitment/candidate/Resumes";
import CandidateProfileViews from "./recruitment/candidate/ProfileViews";
import CandidateSavedJobs from "./recruitment/candidate/SavedJobs";
import CandidateAppliedJobs from "./recruitment/candidate/AppliedJobs";
import CandidateInterviews from "./recruitment/candidate/Interviews";
import CandidateJobAlerts from "./recruitment/candidate/JobAlerts";
import CandidateNotifications from "./recruitment/candidate/Notifications";
import CandidateAdmissionInquiries from "./recruitment/candidate/AdmissionInquiries";

import SchoolAdminDashboard from "./pages/school-admin/Dashboard";
import SchoolPortalPreview from "./pages/school-admin/SchoolPortalPreview";
import {
  schoolPortalPreviewId,
  schoolPreviewDetailEndpoint,
} from "./lib/school-portal-preview";
import SchoolAdminStudents from "./pages/school-admin/Students";
import SchoolAdminInternships from "./pages/school-admin/Internships";
import SchoolAdminCompanies from "./pages/school-admin/Companies";
import SchoolNotifications from "./pages/school-admin/Notifications";
import SchoolAdminReports from "./pages/school-admin/Reports";
import SchoolAdminAdmissions from "./pages/school-admin/Admissions";
import SchoolAdminAdmissionScores from "./pages/school-admin/AdmissionScores";
import SchoolAdmissionInquiries from "./pages/school-admin/AdmissionInquiries";
import SchoolStudentAccounts from "./pages/school-admin/StudentAccounts";
import SchoolAdminEducationCatalog from "./pages/school-admin/EducationCatalog";
import SchoolAdmissionNews from "./pages/school-admin/SchoolAdmissionNews";
import { FloorScores, CutoffScores } from "./pages/AdmissionScores";
import CompareAdmissionScores from "./pages/CompareAdmissionScores";
import SchoolAdminSettings from "./pages/school-admin/Settings";
import SchoolAdminIncomingTours from "./pages/school-admin/IncomingTours";
import SchoolEducationVerification from "./pages/school-admin/EducationVerification";
import SchoolCareerOutcomes from "./pages/school-admin/CareerOutcomes";

import EmployerOverview from "./recruitment/employer/Overview";
import EmployerJobs from "./recruitment/employer/Jobs";
import EmployerEvents, { EmployerEventForm } from "./recruitment/employer/Events";
import SchoolEvents, { SchoolEventForm } from "./recruitment/school/SchoolEvents";
import EventsPage from "./recruitment/EventsPage";
import EventPage from "./recruitment/EventPage";
import { AdminEvents, AdminOrganizationActivity, AdminPostings } from "./recruitment/admin/Activity";
import EmployerApplications from "./recruitment/employer/Applications";
import EmployerCandidates from "./recruitment/employer/Candidates";
import EmployerTeam, { EmployerNotifications } from "./recruitment/employer/Team";
import EmployerSupport from "./recruitment/employer/Support";
import EmployerBilling from "./pages/employer/Billing";
import EmployerCampusTours from "./pages/employer/CampusTours";
import EmployerSocialConnections from "./pages/employer/SocialConnections";
import SchoolAdminSocialConnections from "./pages/school-admin/SocialConnections";
import SchoolAdminDataConnections from "./pages/school-admin/DataConnections";
import TrainingManagement from "./pages/school-admin/TrainingManagement";
import SuperAdminSocialMarketing from "./pages/super-admin/SocialMarketing";

import { HooksCatcher } from "./components/HooksCatcher";
import RouteMetadata from "./components/seo/RouteMetadata";
import { BlogHome, BlogCategoryPage, BlogPostPage } from "./pages/blog/BlogPages";
import { EmployerLanding, SchoolLanding } from "./pages/partners/PartnerLanding";
import SalaryCalculatorPage from "./pages/tools/SalaryCalculator";
import BhxhCalculatorPage from "./pages/tools/BhxhCalculator";
import { PersonalityHubPage, QuizPage } from "./pages/tools/QuizPages";
import { CareerCompassPage, ToolsHubPage } from "./pages/tools/CompassAndHub";
import { SavingsPlanPage, TaxSettlementPage, UnemploymentCalculatorPage } from "./pages/tools/FinanceTools";
import { InterviewQuestionsPage } from "./pages/tools/InterviewQuestions";
import { ContactPage, FaqPage, InfoArticlePage } from "./pages/info/InfoPages";
import { useSiteFeatures, type SiteFeatures } from "./hooks/use-site-features";
import {
  isSchoolAdminPortalPath,
  SCHOOL_ADMIN_FEATURE_ROUTES,
  SCHOOL_ADMIN_PAGE_ROUTES,
  SCHOOL_ADMIN_ROUTE_REDIRECTS,
  type SchoolAdminPageId,
} from "./components/layout/school-admin-navigation";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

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
    return <><HooksCatcher /><AdmissionsDemoPage key={location} /></>;
  }
  const schoolPreviewId = schoolPortalPreviewId(import.meta.env.DEV, location, window.location.search);
  if (schoolPreviewId !== null) {
    return <><HooksCatcher /><SchoolPortalPreviewRoute key={schoolPreviewId} /></>;
  }
  return (
    <>
      <HooksCatcher />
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
    </>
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
              <Router />
            </WouterRouter>
          </AuthProvider>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

export default App;
