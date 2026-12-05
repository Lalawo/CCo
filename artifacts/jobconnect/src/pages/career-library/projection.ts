import { careerLibraryArticles, type CareerLibraryArticle, type CareerSection } from "../../data/career-library.ts";
import type { DesignContentRecord } from "@/lib/design-content";

export type CareerLibraryEdition = CareerLibraryArticle & {
  edition: true;
  originalReference?: CareerLibraryArticle;
};
export type ProjectedCareerArticle = CareerLibraryArticle & {
  edition?: true;
  originalReference?: CareerLibraryArticle;
};

const sections = new Set<CareerSection>(["self", "industry", "major", "roadmap", "opportunity"]);
const kindBySection: Record<CareerSection, CareerLibraryArticle["kind"]> = {
  self: "self-discovery",
  industry: "industry-guide",
  major: "major-guide",
  roadmap: "career-path",
  opportunity: "career-path",
};

export function isApprovedSharedCareerArticle(record: DesignContentRecord): boolean {
  return record.origin === "shared" &&
    record.status === "published" &&
    record.reviewStatus === "approved" &&
    record.metadata.contentType === "article" &&
    sections.has(record.metadata.careerSection as CareerSection);
}

function safeSlug(value: string) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || "bai-viet";
}

export function projectCareerLibraryArticles(
  records: readonly DesignContentRecord[],
  references: readonly CareerLibraryArticle[] = careerLibraryArticles,
): ProjectedCareerArticle[] {
  const editions = records.filter(isApprovedSharedCareerArticle).map(record => {
    const section = record.metadata.careerSection as CareerSection;
    const libraryId = record.metadata.libraryId?.trim() || record.id;
    const original = references.find(item =>
      item.metadata.libraryId === libraryId || item.id === libraryId || item.slug === libraryId
    );
    const minutes = Number(record.metadata.readingMinutes);
    const slug = original?.slug || safeSlug(record.metadata.slug?.trim() || libraryId);
    const article: CareerLibraryEdition = {
      id: `cms-${record.id}`,
      slug,
      title: record.title,
      summary: record.summary,
      body: record.body,
      section,
      audience: record.metadata.audience || original?.audience || "Người đang tìm hiểu",
      readingMinutes: Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : original?.readingMinutes || 5,
      tags: record.tags,
      kind: kindBySection[section],
      metadata: { ...record.metadata, libraryId, careerSection: section, contentType: "article" },
      sourceUrl: record.sourceUrl,
      edition: true,
      originalReference: original,
    };
    return article;
  });
  const byLibraryId = new Map(editions.map(article => [article.metadata.libraryId, article]));
  const projectedReferences = references.map(reference =>
    byLibraryId.get(reference.metadata.libraryId) || byLibraryId.get(reference.id) || byLibraryId.get(reference.slug) || reference
  );
  const knownIds = new Set(references.flatMap(reference => [reference.metadata.libraryId, reference.id, reference.slug]));
  const newArticles = editions.filter(article => !knownIds.has(article.metadata.libraryId));
  return [...projectedReferences, ...newArticles];
}