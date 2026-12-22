import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { applyTestimonialEdit, canApproveTestimonial } from "./super-admin/WebsiteManagement/testimonial-utils.ts";
import {
  DEFAULT_HOME_CONTENT,
  getApprovedHomeTestimonials,
  getHomepageHeroContent,
  getHomeAudienceFeatures,
  getHomeHeroSlides,
  HOME_AUDIENCES,
  HOME_HERO_SLIDE_MS,
} from "./home-content.ts";

test("homepage audience cards hide Company Tour and Learning Hub until their shared flags are enabled", () => {
  const studentDefaults = getHomeAudienceFeatures("student", {});
  assert.equal(studentDefaults.length, 4);
  assert.equal(studentDefaults.some(feature => feature.title === "Company Tour"), false);
  assert.equal(studentDefaults.some(feature => feature.title === "Learning Hub"), false);

  const studentWithModules = getHomeAudienceFeatures("student", {
    companyTourVisible: true,
    developmentVisible: true,
  });
  assert.equal(studentWithModules.some(feature => feature.title === "Company Tour"), true);
  assert.equal(studentWithModules.some(feature => feature.title === "Learning Hub"), true);

  const employerDefaults = getHomeAudienceFeatures("employer", {});
  assert.equal(employerDefaults.some(feature => feature.title === "Campus Engagement"), false);
  const employerWithTour = getHomeAudienceFeatures("employer", { companyTourVisible: true });
  assert.equal(employerWithTour.some(feature => feature.title === "Campus Engagement"), true);

  const schoolDefaults = getHomeAudienceFeatures("school", {});
  assert.equal(schoolDefaults.some(feature => feature.title === "Incoming Tours"), false);
  const schoolWithTour = getHomeAudienceFeatures("school", { companyTourVisible: true });
  assert.equal(schoolWithTour.some(feature => feature.title === "Incoming Tours"), true);
});

test("homepage audience tabs link to registration and keep the reference heading", () => {
  assert.equal(HOME_AUDIENCES.student.heading, "Bắt đầu sự nghiệp đúng hướng");
  assert.equal(HOME_AUDIENCES.employer.heading, "Tuyển đúng người, đúng thời điểm");
  assert.equal(HOME_AUDIENCES.school.heading, "Nâng tỷ lệ việc làm cho sinh viên");
  assert.equal(HOME_AUDIENCES.student.href, "/sign-up");
  assert.equal(HOME_AUDIENCES.employer.href, "/sign-up");
  assert.equal(HOME_AUDIENCES.school.href, "/sign-up");
});

test("homepage testimonials exclude drafts, hidden entries, and blank quotes", () => {
  const stories = getApprovedHomeTestimonials([
    { id: "approved", quote: "A real quote", name: "Consenting person", role: "", status: "approved" },
    { id: "draft", quote: "Not public", name: "Draft person", role: "", status: "draft" },
    { id: "hidden", quote: "Withdrawn", name: "Hidden person", role: "", status: "hidden" },
    { id: "blank", quote: " ", name: "No quote", role: "", status: "approved" },
  ]);
  assert.deepEqual(stories.map((story) => story.id), ["approved"]);
  assert.deepEqual(getApprovedHomeTestimonials(undefined), []);
});

test("homepage reads published testimonials and hides the section until approved stories exist", () => {
  const source = readFileSync(new URL("./Home.tsx", import.meta.url), "utf8");
  assert.match(source, /useGetPublishedWebsite/);
  assert.match(source, /getHomepageHeroContent/);
  assert.match(source, /link-home-search-suggestion-/);
  assert.match(source, /getApprovedHomeTestimonials\(testimonials\)/);
  assert.match(source, /if \(!stories\.length\) return null;/);
  assert.doesNotMatch(source, /Company Tour 2026|Thực tập FPT|AI Engineer|Data Analyst/);
  assert.doesNotMatch(source, /Nguyễn Minh Anh|Võ Thị Thu Hà|PGS\\.TS\\. Phạm Minh Tuấn/);
});

test("homepage hero uses safe defaults and displays saved copy and search terms", () => {
  assert.deepEqual(getHomepageHeroContent(undefined), DEFAULT_HOME_CONTENT);
  assert.deepEqual(getHomepageHeroContent({
    title: "Thông điệp mới",
    accent: "Cụm nhấn mạnh",
    subtitle: "Mô tả mới",
    searchSuggestions: ["Thực tập AI", " ", "Phân tích dữ liệu"],
  }), {
    title: "Thông điệp mới",
    accent: "Cụm nhấn mạnh",
    subtitle: "Mô tả mới",
    searchSuggestions: ["Thực tập AI", "Phân tích dữ liệu"],
  });
  assert.deepEqual(getHomepageHeroContent({ searchSuggestions: [] }).searchSuggestions, []);
});

test("Super Admin can edit, approve, and hide testimonials with recorded permission", () => {
  const source = readFileSync(
    new URL("./super-admin/WebsiteManagement/WebsiteSettings.tsx", import.meta.url),
    "utf8",
  );
  for (const marker of [
    'id: "testimonials"',
    "button-add-testimonial",
    "button-edit-testimonial-",
    "button-approve-testimonial-",
    "button-hide-testimonial-",
    "input-testimonial-source",
    "toggle-testimonial-consent",
    "select-testimonial-status",
    "input-home-search-suggestion-",
    "button-add-home-search-suggestion",
    "button-remove-home-search-suggestion-",
    "preview-home-search-suggestions",
  ]) assert.ok(source.includes(marker), `Missing testimonial management control: ${marker}`);
  assert.match(source, /canApproveTestimonial/);
});

test("editing public testimonial text clears its prior consent and approval", () => {
  const approved = {
    id: "approved", quote: "Original quote", name: "Consenting person", role: "Student",
    source: "verified source", consentConfirmed: true, status: "approved" as const,
  };
  const edited = applyTestimonialEdit(approved, { quote: "Changed quote" });
  assert.equal(edited.status, "draft");
  assert.equal(edited.source, "");
  assert.equal(edited.consentConfirmed, false);
  assert.equal(canApproveTestimonial(edited), false);

  const reconsented = applyTestimonialEdit(edited, { source: "updated source", consentConfirmed: true });
  assert.equal(canApproveTestimonial(reconsented), true);
});

test("hero slider opens with the saved copy and every slide links to a real route", () => {
  const hero = getHomepageHeroContent({ title: "Tiêu đề đã lưu", accent: "Nhấn mạnh", subtitle: "Mô tả" });
  const slides = getHomeHeroSlides(hero);
  assert.ok(slides.length >= 4, "the hero should rotate through several slides");
  assert.equal(slides[0].title, "Tiêu đề đã lưu");
  assert.equal(slides[0].accent, "Nhấn mạnh");
  assert.equal(new Set(slides.map((slide) => slide.id)).size, slides.length);
  assert.ok(HOME_HERO_SLIDE_MS >= 5000, "slides need time to be read");

  const router = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
  for (const slide of slides) {
    for (const link of [slide.primary, slide.secondary].filter(Boolean)) {
      const path = link!.href.split("?")[0];
      assert.ok(router.includes(`path="${path}"`) || router.includes(`path="${path}/*?"`), `${slide.id}: ${path} is not a route`);
    }
  }
});

test("hero slider can be paused and respects reduced motion", () => {
  const source = readFileSync(new URL("./Home.tsx", import.meta.url), "utf8");
  assert.match(source, /aria-roledescription="carousel"/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /button-home-hero-toggle/);
  assert.match(source, /inert=\{!active\}/);
});

test("each hero slide has a picture, and saved pictures replace the defaults only when they are safe", () => {
  const hero = getHomepageHeroContent(undefined);
  const defaults = getHomeHeroSlides(hero);
  for (const slide of defaults) {
    assert.match(slide.image, /hero\/[a-z]+\.webp$/);
    assert.ok(existsSync(new URL(`../../public/hero/${slide.id}.webp`, import.meta.url)), `${slide.id}.webp is missing`);
  }
  const custom = getHomeHeroSlides(hero, ["https://cdn.example.vn/a.jpg", "", "javascript:alert(1)", "data:image/png;base64,iVBORw0KGgo="]);
  assert.equal(custom[0].image, "https://cdn.example.vn/a.jpg");
  assert.equal(custom[1].image, defaults[1].image);
  assert.equal(custom[2].image, defaults[2].image);
  assert.equal(custom[3].image, "data:image/png;base64,iVBORw0KGgo=");
  assert.equal(custom[4].image, defaults[4].image);
});

test("Website Management tells admins the picture size, format and layout before they upload", () => {
  const source = readFileSync(new URL("./super-admin/WebsiteManagement/HeroImagesEditor.tsx", import.meta.url), "utf8");
  assert.match(source, /1600 × 900 px/);
  assert.match(source, /JPG, PNG hoặc WebP/);
  assert.match(source, /10 MB/);
  assert.match(source, /text-home-hero-image-info-/);
  assert.match(source, /heroImageWarnings/);
});

test("promo banners link to real routes and stop moving for reduced motion", async () => {
  const { PROMO_BANNERS } = await import("../data/promo-banners.ts");
  const router = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
  for (const banner of Object.values(PROMO_BANNERS)) {
    const path = banner.cta.href.split("?")[0];
    const routes = [...router.matchAll(/path="([^"]+)"/g)].map((match) => new RegExp(`^${match[1].replace(/:[a-zA-Z]+/g, "[^/]+")}$`));
    assert.ok(routes.some((route) => route.test(path)), `${banner.id}: ${path} is not a route`);
    assert.ok(banner.rotating.length >= 2, `${banner.id} needs words to rotate`);
  }
  const css = readFileSync(new URL("../components/public/PromoBanner.css", import.meta.url), "utf8");
  assert.match(css, /\.cc-promo, \.cc-promo-word, \.cc-promo-orb, \.cc-promo-cta::after \{ animation: none; \}/);
  const component = readFileSync(new URL("../components/public/PromoBanner.tsx", import.meta.url), "utf8");
  assert.match(component, /prefers-reduced-motion: reduce/);
});
