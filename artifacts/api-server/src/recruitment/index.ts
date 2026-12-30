import { Router } from "express";
import { analyticsEventRoutes } from "./analytics-events";
import { visitRoutes } from "./analytics-recording";
import { pageViewRoutes } from "./analytics-tracking";
import { adminAnalyticsRoutes, companyAnalyticsRoutes, schoolAnalyticsRoutes } from "./analytics-routes";
import { adminAccountRoutes, adminAuditRoutes, adminSystemRoutes } from "./admin-account-routes";
import { adminActivityRoutes } from "./admin-activity-routes";
import { adminRecruitmentRoutes } from "./admin-routes";
import { applicationMeRoutes, applicationOwnerRoutes } from "./application-routes";
import { eventManagementRoutes, eventPublicRoutes } from "./event-routes";
import { employerRoutes } from "./employer-routes";
import { jobInvitationEmployerRoutes, jobInvitationMeRoutes } from "./job-invitation-routes";
import { recruitmentErrorHandler } from "./http";
import { clerkIdentityResolver, createAuth, type IdentityResolver } from "./identity";
import { imageRoutes } from "./image-routes";
import { meRoutes } from "./me-routes";
import { publicRoutes } from "./public-routes";
import { engagementMeRoutes, engagementPublicRoutes } from "./engagement-routes";
import { schoolAccessAdminRoutes, schoolAccessMeRoutes } from "./school-access-routes";
import { postingReportAdminRoutes, postingReportRoutes } from "./report-routes";
import { schoolRoutes } from "./school-routes";
import { internshipConfirmationRoutes, internshipEmployerRoutes, internshipMeRoutes, internshipSchoolRoutes } from "./internship-routes";
import { internshipOpsEmployerRoutes, internshipOpsMeRoutes, internshipOpsPublicRoutes, internshipOpsSchoolRoutes } from "./internship-ops-routes";
import { internshipRequestEmployerRoutes, internshipRequestMeRoutes, internshipRequestPublicRoutes } from "./internship-request-routes";
import { internshipListingAdminRoutes, internshipListingEmployerRoutes, internshipListingMeRoutes, internshipListingPublicRoutes, internshipListingSchoolRoutes } from "./internship-listing-routes";
import { socialPublicRoutes } from "./social-routes";
import { admissionsEditorRoutes } from "./admissions-editor-routes";
import { graduateOutcomeRoutes } from "./analytics-outcomes";
import { admissionsReviewRoutes } from "./admissions-review-routes";
import { admissionsPublicRoutes, admissionsSchoolRoutes } from "./admissions-routes";

/**
 * Recruitment API v2.
 *   /v2/...                  public catalogue + signed-in candidate features (ownership enforced per handler)
 *   /v2/employer/...         company-scoped; every handler checks company membership
 *   /company/analytics/...   reports of the signed-in person's company (/school/analytics: of their school); /admin/analytics/... reports of the whole platform
 *   /admin/recruitment/...   platform moderation (guarded by the global /admin policy)
 * `resolveIdentity` is injectable so integration tests do not need a live identity provider.
 */
export function createRecruitmentRouter(resolveIdentity: IdentityResolver = clerkIdentityResolver): Router {
  const auth = createAuth(resolveIdentity);
  const router = Router();
  router.use("/company/analytics", companyAnalyticsRoutes(auth));
  router.use("/school/analytics", schoolAnalyticsRoutes(auth));
  router.use("/admin/analytics", adminAnalyticsRoutes(auth));
  router.use("/v2/employer", employerRoutes(auth));
  router.use("/v2/employer", applicationOwnerRoutes(auth));
  router.use("/v2/employer", jobInvitationEmployerRoutes(auth));
  router.use("/v2/employer", internshipEmployerRoutes(auth));
  router.use("/v2/employer", internshipOpsEmployerRoutes(auth));
  router.use("/v2/employer", internshipRequestEmployerRoutes(auth));
  router.use("/v2/employer", internshipListingEmployerRoutes(auth));
  router.use("/v2/school", schoolRoutes(auth));
  router.use("/v2/school", graduateOutcomeRoutes(auth));
  router.use("/v2/school", internshipSchoolRoutes(auth));
  router.use("/v2/school", internshipOpsSchoolRoutes(auth));
  router.use("/v2/school", internshipListingSchoolRoutes(auth));
  router.use("/v2/school", admissionsSchoolRoutes(auth));
  router.use("/v2/school", admissionsEditorRoutes(auth));
  router.use("/v2/event-management", eventManagementRoutes(auth));
  router.use("/v2", eventPublicRoutes(auth));
  router.use("/v2", imageRoutes(auth));
  router.use("/v2", admissionsPublicRoutes(auth));
  router.use("/v2", internshipConfirmationRoutes());
  router.use("/v2", internshipOpsPublicRoutes(auth));
  router.use("/v2", internshipOpsMeRoutes(auth));
  router.use("/v2", internshipMeRoutes(auth));
  router.use("/v2", internshipRequestPublicRoutes());
  router.use("/v2", internshipRequestMeRoutes(auth));
  router.use("/v2", internshipListingPublicRoutes());
  router.use("/v2", internshipListingMeRoutes(auth));
  router.use("/v2", jobInvitationMeRoutes(auth));
  router.use("/v2", analyticsEventRoutes(auth));
  router.use("/v2", pageViewRoutes(auth));
  router.use("/v2", visitRoutes(auth));
  router.use("/v2", postingReportRoutes(auth));
  router.use("/v2", applicationMeRoutes(auth));
  router.use("/v2", publicRoutes(auth));
  router.use("/v2", engagementPublicRoutes(auth));
  router.use("/v2", socialPublicRoutes());
  const me = meRoutes(auth);
  me.use(engagementMeRoutes()); // shares the sign-in requirement and write limit of the /me router
  me.use(schoolAccessMeRoutes());
  router.use("/v2", me);
  router.use("/admin/recruitment/admission-scores", admissionsReviewRoutes(auth));
  router.use("/admin/recruitment/school-access", schoolAccessAdminRoutes(auth));
  router.use("/admin/recruitment/internship-exchange", internshipListingAdminRoutes());
  router.use("/admin/recruitment/reports", postingReportAdminRoutes(auth));
  router.use("/admin/recruitment/accounts", adminAccountRoutes(auth));
  router.use("/admin/recruitment/audit", adminAuditRoutes());
  router.use("/admin/recruitment/system", adminSystemRoutes());
  router.use("/admin/recruitment/activity", adminActivityRoutes());
  router.use("/admin/recruitment", adminRecruitmentRoutes());
  router.use(recruitmentErrorHandler);
  return router;
}
