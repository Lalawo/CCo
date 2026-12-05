import assert from "node:assert/strict";
import test from "node:test";
import {
  CAREER_SECTIONS,
  careerLibraryArticles,
  getCareerLibraryArticle,
  type CareerSection,
} from "./career-library.ts";

const sectionPaths: Record<CareerSection, string> = {
  self: "/dinh-huong/ban-than",
  industry: "/dinh-huong/nganh-nghe",
  major: "/dinh-huong/chon-nganh",
  roadmap: "/dinh-huong/lo-trinh",
  opportunity: "/dinh-huong/co-hoi",
};

test("exports five career sections and exactly six original articles in each section", () => {
  assert.deepEqual(CAREER_SECTIONS.map(({ id }) => id), ["self", "industry", "major", "roadmap", "opportunity"]);
  assert.equal(CAREER_SECTIONS.length, 5);
  for (const section of CAREER_SECTIONS) {
    assert.equal(section.path, sectionPaths[section.id]);
    assert.ok(section.label.trim());
    assert.ok(section.description.trim());
  }

  assert.equal(careerLibraryArticles.length, 30);
  const ids = new Set(careerLibraryArticles.map(({ id }) => id));
  const slugs = new Set(careerLibraryArticles.map(({ slug }) => slug));
  assert.equal(ids.size, 30);
  assert.equal(slugs.size, 30);

  for (const section of CAREER_SECTIONS) {
    const articles = careerLibraryArticles.filter((article) => article.section === section.id);
    assert.equal(articles.length, 6, `${section.id} should have six articles`);
    for (const [index, article] of articles.entries()) {
      assert.equal(article.id, `career-${section.id}-${String(index + 1).padStart(2, "0")}`);
      assert.equal(getCareerLibraryArticle(article.slug), article);
    }
  }
  assert.equal(getCareerLibraryArticle("not-a-career-article"), undefined);
});

test("articles have substantive plaintext bodies and complete compatible metadata", () => {
  for (const article of careerLibraryArticles) {
    assert.match(article.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(article.title.trim());
    assert.ok(article.summary.trim());
    assert.ok(article.body.length >= 1000, `${article.slug} body should be at least 1000 characters`);
    assert.doesNotMatch(article.body, /<\/?[a-z][^>]*>/i);
    assert.match(article.body, /THỰC HÀNH|BÀI TẬP/i);
    assert.match(article.body, /CHECKLIST/i);
    assert.match(article.body, /GIỚI HẠN/i);
    assert.match(article.body, /BƯỚC TIẾP THEO/i);
    assert.ok(article.audience.trim());
    assert.ok(article.readingMinutes > 0);
    assert.ok(article.tags.length > 0);
    assert.ok(article.tags.every((tag) => tag.trim()));
    assert.equal(article.sourceUrl, "");

    assert.equal(article.metadata.libraryId, article.id);
    assert.equal(article.metadata.careerSection, article.section);
    assert.equal(article.metadata.audience, article.audience);
    assert.equal(article.metadata.readingMinutes, String(article.readingMinutes));
    assert.equal(article.metadata.contentType, "article");

    if (article.section === "self") {
      assert.equal(article.kind, "self-discovery");
      assert.match(article.metadata.category, /^[RIASEC]$/);
    } else if (article.section === "industry") {
      assert.equal(article.kind, "industry-guide");
      assert.equal(article.metadata.industrySlug, "general");
    } else if (article.section === "major") {
      assert.equal(article.kind, "major-guide");
      assert.ok(article.metadata.programCode);
    } else {
      assert.equal(article.kind, "career-path");
      assert.equal(article.metadata.industrySlug, "general");
      const steps = JSON.parse(article.metadata.steps) as unknown;
      assert.ok(Array.isArray(steps));
      assert.ok(steps.length >= 2);
      assert.ok(steps.every((step) => typeof step === "string" && step.trim().length > 0 && step.length <= 1000));
      assert.ok(article.metadata.steps.length <= 1000);
    }
  }
});

test("the complete library is recursively immutable", () => {
  const assertDeeplyFrozen = (value: unknown, seen = new Set<object>()) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    assert.ok(Object.isFrozen(value));
    for (const child of Object.values(value as Record<string, unknown>)) assertDeeplyFrozen(child, seen);
  };

  assertDeeplyFrozen(CAREER_SECTIONS);
  assertDeeplyFrozen(careerLibraryArticles);
});