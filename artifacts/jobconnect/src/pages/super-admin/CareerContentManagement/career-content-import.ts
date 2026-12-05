import type { CareerLibraryArticle } from "@/data/career-library";
import type { DesignContentInput } from "@/lib/design-content";

/**
 * Convert an original library article into an ordinary CMS draft.
 * major-guide is an existing CMS kind whose required programCode metadata is
 * self-contained and does not depend on a school or industry database row.
 */
export function careerArticleToDraft(article: CareerLibraryArticle): DesignContentInput {
  return {
    kind: article.kind,
    title: article.title,
    summary: article.summary,
    body: article.body,
    status: "draft",
    schoolId: undefined,
    year: undefined,
    sourceUrl: article.sourceUrl,
    tags: [...article.tags],
    metadata: {
      ...article.metadata,
    },
    origin: "shared",
  };
}