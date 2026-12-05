import assert from "node:assert/strict";
import test from "node:test";
import { careerLibraryArticles } from "../../data/career-library.ts";
import type { DesignContentRecord } from "@/lib/design-content";
import { projectCareerLibraryArticles } from "./projection.ts";

function publishedArticle(overrides: Partial<DesignContentRecord> = {}): DesignContentRecord {
  return {
    id: "cms-article-1", kind: "career-path", title: "Ấn bản CMS", summary: "Tóm tắt biên tập",
    body: "Nội dung bản CMS", status: "published", schoolId: undefined, schoolName: undefined, year: undefined,
    sourceUrl: "", tags: ["cms"], metadata: {
      contentType: "article", careerSection: "self", libraryId: careerLibraryArticles[0].metadata.libraryId,
    },
    createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", version: 1,
    reviewStatus: "approved", verificationStatus: "unverified", origin: "shared",
    ...overrides,
  };
}

test("approved shared edition replaces its reference across the common projection", () => {
  const records = [publishedArticle()];
  const projected = projectCareerLibraryArticles(records);
  const matched = projected.find(item => item.id === `cms-${records[0].id}`);
  assert.equal(projected.length, 30);
  assert.equal(matched?.title, "Ấn bản CMS");
  assert.equal("edition" in (matched ?? {}), true);
});

test("new and general-section articles appear in their section without live industry filters", () => {
  const generalEdition = publishedArticle({ metadata: {
    contentType: "article", careerSection: "opportunity", libraryId: "new-opportunity-guide", industrySlug: "general",
  } });
  const projected = projectCareerLibraryArticles([generalEdition]);
  const newArticle = projected.find(item => item.metadata.libraryId === "new-opportunity-guide");
  assert.equal(projected.length, 31);
  assert.equal(newArticle?.section, "opportunity");
  assert.equal(newArticle?.title, "Ấn bản CMS");
});

test("withdrawn edition falls back to the immutable curated reference", () => {
  const original = careerLibraryArticles[0];
  const projected = projectCareerLibraryArticles([]);
  assert.equal(projected.find(item => item.id === original.id), original);
});

test("local previews, drafts, and pending CMS submissions cannot replace references", () => {
  const local = publishedArticle({ origin: "preview" });
  const draft = publishedArticle({ status: "draft" });
  const pending = publishedArticle({ reviewStatus: "pending" });
  const projected = projectCareerLibraryArticles([local, draft, pending]);
  assert.equal(projected.length, 30);
  assert.equal(projected[0], careerLibraryArticles[0]);
});