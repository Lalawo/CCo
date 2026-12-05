import { admissionsDemoUniversities } from "@/data/admissions-demo";

export type ReviewState = "pending" | "approved" | "changes" | "rejected";
export type SchoolWorkspace = {
  review: ReviewState;
  published: boolean;
  followUp: "none" | "contact" | "complete";
  note: string;
  title: string;
  summary: string;
  edited: boolean;
  updatedAt: string | null;
};
export type AdmissionsWorkspaceState = { schools: Record<string, SchoolWorkspace> };

export const initialAdmissionsWorkspaceState = (): AdmissionsWorkspaceState => ({
  schools: Object.fromEntries(admissionsDemoUniversities.map((school) => [school.id, {
    review: "pending" as const,
    published: false,
    followUp: "none" as const,
    note: "",
    title: school.news.title,
    summary: school.news.summary,
    edited: false,
    updatedAt: null,
  }])),
});

export function isAdmissionsWorkspaceState(value: unknown): value is AdmissionsWorkspaceState {
  if (!value || typeof value !== "object" || !("schools" in value)) return false;
  const schools = (value as { schools?: unknown }).schools;
  if (!schools || typeof schools !== "object" || Array.isArray(schools)) return false;
  const records = schools as Record<string, unknown>;
  const fixtureIds = new Set(admissionsDemoUniversities.map((school) => school.id));
  return Object.keys(records).length === fixtureIds.size &&
    [...fixtureIds].every((id) => {
      const row = records[id] as Partial<SchoolWorkspace> | undefined;
      return !!row && ["pending", "approved", "changes", "rejected"].includes(row.review ?? "") &&
        typeof row.published === "boolean" && ["none", "contact", "complete"].includes(row.followUp ?? "") &&
        typeof row.note === "string" && row.note.length <= 2000 &&
        typeof row.title === "string" && row.title.length <= 300 &&
        typeof row.summary === "string" && row.summary.length <= 1000 &&
        typeof row.edited === "boolean" &&
        (row.updatedAt === null || (typeof row.updatedAt === "string" && !Number.isNaN(Date.parse(row.updatedAt))));
    });
}

export function workspaceMetrics(state: AdmissionsWorkspaceState) {
  const rows = Object.values(state.schools);
  const pending = rows.filter((row) => row.review === "pending").length;
  const approved = rows.filter((row) => row.review === "approved").length;
  const published = rows.filter((row) => row.published).length;
  const needsFollowUp = rows.filter((row) => row.followUp === "contact").length;
  const complete = rows.filter((row) => row.followUp === "complete").length;
  const ready = rows.filter((row) => row.review === "approved" && !row.published).length;
  return {
    total: rows.length,
    pending,
    approved,
    published,
    needsFollowUp,
    complete,
    ready,
    reviewed: rows.length - pending,
    reviewRate: rows.length ? Math.round(((rows.length - pending) / rows.length) * 100) : 0,
  };
}

export type WorkspaceFilter = "all" | ReviewState | "published" | "follow-up";
export function selectSchools(query: string, filter: WorkspaceFilter, state: AdmissionsWorkspaceState) {
  const term = query.trim().toLocaleLowerCase("vi");
  return admissionsDemoUniversities.filter((school) => {
    const row = state.schools[school.id];
    const matchesQuery = !term || [school.name, school.province, school.region, school.shortCode, row.title]
      .some((value) => value.toLocaleLowerCase("vi").includes(term));
    const matchesFilter = filter === "all" || filter === "published" ? (filter === "all" || row.published)
      : filter === "follow-up" ? row.followUp === "contact"
        : row.review === filter;
    return matchesQuery && matchesFilter;
  });
}

export function reviewWorkspaceRow(row: SchoolWorkspace, decision: ReviewState, now = new Date().toISOString()): SchoolWorkspace {
  return { ...row, review: decision, published: decision === "approved" ? row.published : false, updatedAt: now };
}

export function toggleWorkspacePublication(row: SchoolWorkspace, now = new Date().toISOString()): SchoolWorkspace {
  return row.review === "approved" ? { ...row, published: !row.published, updatedAt: now } : row;
}

export function editWorkspaceRow(row: SchoolWorkspace, changes: Pick<SchoolWorkspace, "title" | "summary">, now = new Date().toISOString()): SchoolWorkspace {
  return { ...row, ...changes, review: "pending", published: false, edited: true, updatedAt: now };
}

export function paginate<T>(rows: readonly T[], page: number, pageSize = 10) {
  const maxPage = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(maxPage, Math.max(1, Math.floor(page)));
  return { rows: rows.slice((safePage - 1) * pageSize, safePage * pageSize), page: safePage, pages: maxPage };
}