import assert from "node:assert/strict";
import test from "node:test";
import {
  isSchoolAdminFeatureVisible,
  isSchoolAdminNavItemActive,
  nextSchoolAdminMenuOpen,
  schoolAdminPageForPath,
  SCHOOL_ADMIN_FEATURE_ROUTES,
  SCHOOL_ADMIN_PAGE_ROUTES,
  SCHOOL_ADMIN_ROUTES,
  SCHOOL_ADMIN_ROUTE_REDIRECTS,
} from "./school-admin-navigation.ts";

test("school portal route registry keeps page paths unique and connected to pages", () => {
  const paths = SCHOOL_ADMIN_PAGE_ROUTES.map(route => route.path);
  assert.equal(new Set(paths).size, paths.length);
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.dashboard), "dashboard");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.educationPrograms), "educationPrograms");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.educationCatalog), "educationCatalog");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.admissionScores), "admissionScores");
  assert.equal(schoolAdminPageForPath("/school-admin/not-a-route"), null);

  for (const route of SCHOOL_ADMIN_PAGE_ROUTES) {
    assert.equal(schoolAdminPageForPath(route.path), route.page);
  }
});

test("legacy education paths redirect to a page with a selected navigation item", () => {
  assert.deepEqual(
    SCHOOL_ADMIN_ROUTE_REDIRECTS.map(route => [route.path, route.to]),
    [
      [SCHOOL_ADMIN_ROUTES.educationRoot, SCHOOL_ADMIN_ROUTES.educationUnits],
      [SCHOOL_ADMIN_ROUTES.educationWorkflow, SCHOOL_ADMIN_ROUTES.educationUnits],
      [SCHOOL_ADMIN_ROUTES.educationGovernance, SCHOOL_ADMIN_ROUTES.educationUnits],
    ],
  );
  for (const route of SCHOOL_ADMIN_ROUTE_REDIRECTS) {
    assert.equal(schoolAdminPageForPath(route.path), "educationUnits");
    assert.equal(isSchoolAdminNavItemActive(route.path, SCHOOL_ADMIN_ROUTES.educationUnits, true), true);
  }
});

test("the current route highlights its own menu item, including the catalog alias", () => {
  assert.equal(isSchoolAdminNavItemActive(SCHOOL_ADMIN_ROUTES.students, SCHOOL_ADMIN_ROUTES.students, true), true);
  assert.equal(isSchoolAdminNavItemActive(SCHOOL_ADMIN_ROUTES.students, SCHOOL_ADMIN_ROUTES.dashboard, true), false);
  assert.equal(isSchoolAdminNavItemActive(SCHOOL_ADMIN_ROUTES.educationCatalog, SCHOOL_ADMIN_ROUTES.educationPrograms, true), true);
  assert.equal(isSchoolAdminNavItemActive(`${SCHOOL_ADMIN_ROUTES.educationClasses}/42`, SCHOOL_ADMIN_ROUTES.educationClasses), true);
});

test("school navigation and direct routes honor persisted optional-module flags", () => {
  assert.deepEqual(SCHOOL_ADMIN_FEATURE_ROUTES.incomingTours, {
    path: SCHOOL_ADMIN_ROUTES.incomingTours,
    feature: "companyTourVisible",
    fallback: SCHOOL_ADMIN_ROUTES.dashboard,
  });
  assert.deepEqual(SCHOOL_ADMIN_FEATURE_ROUTES.socialConnections, {
    path: SCHOOL_ADMIN_ROUTES.socialConnections,
    feature: "socialMarketingVisible",
    fallback: SCHOOL_ADMIN_ROUTES.dashboard,
  });
  assert.equal(isSchoolAdminFeatureVisible("companyTourVisible", { companyTourVisible: true }), true);
  assert.equal(isSchoolAdminFeatureVisible("companyTourVisible", { companyTourVisible: false }), false);
  assert.equal(isSchoolAdminFeatureVisible("socialMarketingVisible", undefined), false);
  assert.equal(isSchoolAdminFeatureVisible(undefined, undefined), true);
});

test("mobile navigation supports toggle, Escape, and route-selection close actions", () => {
  assert.equal(nextSchoolAdminMenuOpen(false, "toggle"), true);
  assert.equal(nextSchoolAdminMenuOpen(true, "toggle"), false);
  assert.equal(nextSchoolAdminMenuOpen(false, "open"), true);
  assert.equal(nextSchoolAdminMenuOpen(true, "escape"), false);
  assert.equal(nextSchoolAdminMenuOpen(true, "navigate"), false);
  assert.equal(nextSchoolAdminMenuOpen(false, "close"), false);
});

test("admissions consolidation pages are registered: inquiry queue and student account activation", () => {
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.admissionInquiries), "admissionInquiries");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.studentAccounts), "studentAccounts");
});

test("the analytics page is registered", () => {
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.analytics), "analytics");
});

test("the notification bell opens a registered page", () => {
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.notifications), "notifications");
});

test("internship pages are registered: terms, approval queue and the placements list", () => {
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.internshipTerms), "internshipTerms");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.internshipQueue), "internshipQueue");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.internships), "internships");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.internshipGrades), "internshipGrades");
  assert.equal(schoolAdminPageForPath(SCHOOL_ADMIN_ROUTES.internshipAllocation), "internshipAllocation");
});
