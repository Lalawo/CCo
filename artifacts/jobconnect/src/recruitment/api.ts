/**
 * Typed client for the recruitment API v2 (/api/v2/...).
 * Session cookies carry the identity; the server decides ownership — never send a user/company id "as me".
 */
import { useAuth as useClerkAuth } from "@clerk/react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { visitHeader } from "./visit";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const base = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/v2`;

/** An invite link (?ref=CODE) is remembered until the invited person has an account to attach it to. */
export const REFERRAL_STORAGE_KEY = "cc_ref";
try {
  const ref = new URLSearchParams(window.location.search).get("ref");
  if (ref && /^[A-Za-z2-9]{8}$/.test(ref)) window.localStorage.setItem(REFERRAL_STORAGE_KEY, ref.toUpperCase());
} catch { /* storage unavailable: the code can still be typed in by hand */ }

export async function api<T>(path: string, init?: { method?: string; body?: unknown; headers?: Record<string, string> }): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    method: init?.method ?? "GET",
    credentials: "same-origin",
    headers: { ...visitHeader(), ...init?.headers, ...(init?.body === undefined ? {} : { "Content-Type": "application/json" }) },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ApiError(response.status, payload.error || `Yêu cầu thất bại (${response.status})`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export function toQuery(params: Record<string, string | number | undefined | null | (string | number)[]>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null || value === "" || (Array.isArray(value) && value.length === 0)) continue;
    search.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

// ── Types ────────────────────────────────────────────────────────────────────
export type Level = "intern" | "fresher" | "junior" | "middle" | "senior" | "lead" | "manager" | "director";
export type WorkMode = "onsite" | "hybrid" | "remote";
export type EmploymentType = "full_time" | "part_time" | "contract" | "freelance" | "internship" | "seasonal";
export type Kind = "job" | "internship";
export type Stage = "new" | "screening" | "interview" | "offer" | "hired" | "rejected" | "withdrawn";
/** Detailed state of an application inside its stage. */
export type ApplicationStatus = "applied" | "under_review" | "qualified" | "shortlisted" | "interview_invited" | "interview_scheduled" | "interviewed" | "interview_passed" | "interview_failed"
  | "offer_sent" | "offer_accepted" | "offer_declined" | "hired" | "started" | "probation_passed" | "probation_failed" | "rejected" | "withdrawn";
export type PostingStatus = "draft" | "pending_review" | "published" | "paused" | "closed" | "expired" | "rejected";
export type Skill = { id: number; name: string };
export const BENEFIT_CODES = ["award", "bonus", "canteen", "health_check", "childcare", "phone", "leave", "team_activity", "training", "transport", "laptop", "library", "travel", "gift", "other"] as const;
export type BenefitCode = (typeof BENEFIT_CODES)[number];
export type JobFunction = { id: number; label: string; slug: string; count: number };
export type JobFunctionGroup = JobFunction & { children: JobFunction[] };

export type Meta = {
  provinces: { id: number; code: string; name: string; slug: string; region: string }[];
  industries: { id: number; label: string; slug: string }[];
};

export type PostingSummary = {
  publicId: string; slug: string; kind: Kind; internshipTrack: "employment" | "graduation_project" | null; title: string;
  companyId: number | null; companyName: string | null; companyLogo: string | null;
  schoolId: number | null; schoolName: string | null; schoolLogo: string | null;
  provinceId: number | null; provinceName: string | null; industryId: number | null; industryName: string | null;
  level: Level | null; employmentType: EmploymentType; workMode: WorkMode;
  salaryMin: number | null; salaryMax: number | null; salaryNegotiable: boolean;
  minYearsExperience: number | null; durationWeeks: number | null;
  publishedAt: string | null; expiresAt: string | null; expired: boolean; featured: boolean; applyCount: number; skills: Skill[];
  jobFunctionId: number | null; benefitCodes: BenefitCode[];
  /** Fictional posting shown while the site is new; it cannot receive applications. */
  isSample: boolean;
};

export type PostingDetail = PostingSummary & {
  address: string | null; headcount: number | null; description: string; requirements: string; benefits: string | null; jobFunctionName: string | null;
  viewCount: number; source: string; sourceUrl: string | null;
  companyDescription: string | null; companySize: string | null; companyWebsite: string | null; companyVerified: boolean | null;
  similar: Omit<PostingSummary, "skills">[];
  viewer: { saved: boolean; application: { stage: Stage; publicId: string } | null } | null;
} & Partial<Omit<InternshipPostingFields, "mentor"> & { mentorName: string | null; mentorTitle: string | null }>;

export type SearchResult = { items: PostingSummary[]; total: number; totalIsCapped: boolean; page: number; pageSize: number };

export type SearchParams = {
  q?: string; kind?: Kind; internshipTrack?: string; provinceIds?: number[]; industryIds?: number[]; functionIds?: number[]; benefits?: BenefitCode[]; levels?: Level[];
  workModes?: WorkMode[]; employmentTypes?: EmploymentType[]; salaryMin?: number; maxExperience?: number;
  postedWithinDays?: number; companyId?: number; sort?: "relevance" | "newest" | "salary_desc"; page?: number; pageSize?: number;
};

export type Me = {
  user: { publicId: string; email: string; fullName: string; avatarUrl: string | null; phone: string | null; accountType: string | null };
  profile: { id: number; completeness: number; headline: string | null } | null;
  companies: { companyId: number; name: string; logo: string | null; status: string; role: string }[];
  unreadNotifications: number; streakDays: number; isPlatformAdmin: boolean;
};

export type Experience = { id?: number; companyName: string; title: string; startDate: string; endDate?: string | null; description?: string | null };
export type Education = { id?: number; schoolId?: number | null; schoolName: string; major?: string | null; degree?: string | null; gpa?: number | null; gpaScale?: 4 | 10 | null; startYear?: number | null; endYear?: number | null; verifiedBySchool?: boolean;
  verificationStatus?: "unverified" | "verified" | "rejected"; verificationNote?: string | null };
export type FullProfile = {
  user: { fullName: string; email: string; phone: string | null; avatarUrl: string | null };
  profile: null | {
    headline: string | null; summary: string | null; dateOfBirth: string | null; provinceId: number | null; yearsExperience: number;
    currentLevel: Level | null; expectedSalaryMin: number | null; expectedSalaryMax: number | null; desiredTitles: string[];
    desiredProvinceIds: number[]; desiredIndustryIds: number[]; jobSeekingStatus: "actively_looking" | "open" | "not_looking";
    visibility: "public" | "employers_only" | "hidden"; completeness: number;
  };
  experiences: Experience[]; educations: Education[]; skills: Skill[];
};
export type ProfileInput = {
  fullName: string; phone?: string | null; headline?: string | null; summary?: string | null; dateOfBirth?: string | null; provinceId?: number | null;
  yearsExperience: number; currentLevel?: Level | null; expectedSalaryMin?: number | null; expectedSalaryMax?: number | null;
  desiredTitles: string[]; desiredProvinceIds: number[]; desiredIndustryIds: number[]; jobSeekingStatus: string; visibility: string;
  experiences: Experience[]; educations: Education[]; skills: (number | string)[];
};

export type CvFile = { name: string; size: number; contentType: string };
export type Resume = { id: number; title: string; template: string; data: Record<string, unknown>; isDefault: boolean; updatedAt: string; /** Set for an uploaded PDF or Word file. */ fileId: string | null; file: CvFile | null };
export type MyApplication = {
  publicId: string; stage: Stage; status: ApplicationStatus; appliedAt: string; updatedAt: string; employerViewedAt: string | null;
  postingPublicId: string; postingSlug: string; postingTitle: string; postingKind: Kind; postingStatus: PostingStatus;
  companyId: number | null; companyName: string | null; companyLogo: string | null; schoolName: string | null; provinceName: string | null; unreadMessages: number;
};
export type ApplicationEvent = { id?: number; eventType: string; fromStage: Stage | null; toStage: Stage | null; note: string | null; isPrivate?: boolean; createdAt: string; actorName?: string | null };
export type Interview = { id: number; mode: "onsite" | "video" | "phone"; scheduledStart: string; scheduledEnd: string; locationOrLink: string | null; note: string | null; status: string; candidateConfirmedAt: string | null;
  candidateResponse: "confirmed" | "reschedule" | "declined" | null; candidateNote: string | null; cancelReason: string | null };
export type ApplicationMessage = { id: number; side: "candidate" | "employer"; body: string; readAt: string | null; createdAt: string; senderName: string | null };
export type MyInterview = Interview & { applicationPublicId: string; postingTitle: string; companyName: string | null };
export type MyApplicationDetail = { publicId: string; stage: Stage; status: ApplicationStatus; appliedAt: string; coverLetter: string | null; employerViewedAt: string | null; postingTitle: string; postingSlug: string; postingKind: Kind; cvFileId: string | null; resumeTitle: string | null; events: ApplicationEvent[]; interviews: Interview[]; /** Points the candidate gave after the result. */ satisfaction: number | null };
export type Notification = { id: number; type: string; title: string; body: string | null; link: string | null; readAt: string | null; createdAt: string };
export type JobAlert = { id: number; name: string; frequency: "instant" | "daily" | "weekly"; active: boolean; criteria: { q?: string; kind?: Kind; provinceId?: number; industryId?: number; level?: Level; workMode?: WorkMode; salaryMin?: number }; createdAt: string };
/** How well a posting and a profile fit each other, both ways. "strong" is the only tier that is pushed to people. */
export type MatchTier = "strong" | "good" | "possible";
export type MatchInfo = { tier: MatchTier; reasons: string[]; gaps: string[]; matchedSkills: string[]; missingSkills: string[] };
export type Recommended = { reason: "no_skills" | "no_match" | "match"; items: (PostingSummary & MatchInfo)[] };
export type NotificationPreferences = { jobMatches: "instant" | "daily" | "off"; jobMatchEmail: boolean; candidateMatches: "daily" | "off"; /** E-mail about interviews, messages, results and approvals. */ importantEmail: boolean };
export type InvitationStatus = "sent" | "applied" | "declined";
export type RecommendedCandidate = TalentCandidate & MatchInfo & { invitation: InvitationStatus | null };
export type JobInvitation = {
  publicId: string; status: InvitationStatus; message: string | null; createdAt: string;
  posting: { publicId: string; slug: string; kind: Kind; title: string; companyName: string | null; companyLogo: string | null; path: string; open: boolean };
};
export type MatchMetrics = {
  days: number; pushes: { candidate: number; employer: number }; instant: { sent: number; read: number }; actedWithin7d: number;
  applications: { fromPush: number; fromPushScreened: number; organic: number; organicScreened: number };
  invitations: { sent: number; applied: number; declined: number };
  annoyance: { turnedOff: number; withPreferences: number; slowedDown: number };
  coverage: { newPostings: number; withStrongCandidate: number }; enoughData: boolean;
};
export type ProfileView = { companyId: number; companyName: string; companyLogo: string | null; views: number; lastViewedAt: string };

export type EmployerOverview = {
  company: { id: number; name: string; status: string; role: string };
  postings: { status: PostingStatus; n: number; views: number }[]; stages: { stage: Stage; n: number }[];
  applications30d: number; unviewed: number; avgDaysToHire: number | null;
};
export type EmployerPosting = {
  publicId: string; slug: string; kind: Kind; internshipTrack: string | null; title: string; status: PostingStatus; provinceName: string | null;
  industryName: string | null; level: Level | null; salaryMin: number | null; salaryMax: number | null; publishedAt: string | null;
  expiresAt: string | null; viewCount: number; applyCount: number; createdAt: string; newApplications: number; moderationNote: string | null;
};
export type PostingInput = {
  /** Companies only; reports can be filtered by it. */
  department?: string | null;
  kind: Kind; internshipTrack?: string | null; title: string; industryId?: number | null; jobFunctionId?: number | null; benefitCodes?: BenefitCode[]; provinceId?: number | null; address?: string | null;
  level?: Level | null; employmentType: EmploymentType; workMode: WorkMode; headcount?: number | null; salaryMin?: number | null; salaryMax?: number | null;
  salaryNegotiable: boolean; minYearsExperience?: number | null; durationWeeks?: number | null; description: string; requirements: string;
  benefits?: string | null; expiresAt?: string | null; skills: (number | string)[];
  /** Nice-to-have skills; `skills` holds the required ones. */
  preferredSkills?: (number | string)[];
} & InternshipPostingFields;
/** Internship details (INT-11): required to publish an internship. */
export type InternshipPostingFields = {
  internshipStartDate?: string | null; internshipEndDate?: string | null; startFlexible?: boolean; minWeeks?: number | null;
  workSchedule?: "full_time" | "part_time" | null; daysPerWeek?: number | null; acceptedMajors?: string[]; acceptedStudyYears?: number[];
  acceptedInternshipTypes?: ("course" | "graduation" | "employment")[];
  mentor?: { name: string; title?: string | null; email: string; phone?: string | null } | null;
  signsSchoolForms?: boolean | null; usesSchoolEvaluation?: boolean | null; supportsThesis?: "yes" | "no" | "negotiable" | null;
  requiresNda?: boolean; perks?: string[]; conversionPossible?: "yes" | "maybe" | "no" | null; selectionSteps?: string[];
};
export type EmployerPostingDetail = Omit<PostingInput, "skills" | "preferredSkills"> & { publicId: string; slug: string; status: PostingStatus; skills: (Skill & { required?: boolean })[]; moderationNote: string | null };
/** Who a posting belongs to. The API re-checks the caller's rights on every request. */
export type OwnerRef = { type: "company" | "school"; id: number };
const ownerPath = (o: OwnerRef) => (o.type === "school" ? `/school/${o.id}` : `/employer/companies/${o.id}`);
export type CompanyProfile = {
  id: number; name: string; taxCode: string | null; industry: string; subIndustry: string | null; province: string; address: string | null; website: string | null;
  logo: string | null; coverImage: string | null; description: string; size: string; establishedYear: string | null; contactName: string | null;
  contactPhone: string | null; contactEmail: string | null; status: string; reviewDecision: string | null; reviewNote: string | null; reviewedAt: string | null;
  role: string; followers: number; reviews: number;
};
export type CompanyProfileInput = Omit<CompanyProfile, "id" | "taxCode" | "status" | "reviewDecision" | "reviewNote" | "reviewedAt" | "role" | "followers" | "reviews">;
export type PublicCompany = {
  id: number; name: string; industry: string; province: string; address: string | null; website: string | null; logo: string | null; coverImage: string | null;
  description: string; size: string; establishedYear: string | null; verified: boolean; isSample: boolean; openPostings: number; followers: number;
  reviewCount: number; reviewAverage: number | null; responseRate: { percent: number; sample: number; windowDays: number } | null;
  viewer: { following: boolean; reviewStatus: "pending" | "approved" | "rejected" | null } | null;
};
export type SalaryInsight = { minSample: number; levels: { level: Level; sample: number; p25: number; median: number; p75: number }[] };
export type Achievements = {
  streakDays: number; bestStreakDays: number; completeness: number; steps: { key: string; label: string; done: boolean }[];
  badges: { key: string; title: string; description: string; earned: boolean; current: number; target: number }[];
};
export type Referral = { code: string | null; invited: number; canClaim: boolean };
export type FollowedCompany = { id: number; name: string; logo: string | null; industry: string; province: string };
export type ModerationQueue = {
  postings: { publicId: string; title: string; kind: Kind; companyId: number | null; companyName: string | null; companyStatus: string | null; companyTaxCode: string | null; schoolName: string | null; createdAt: string; updatedAt: string; description: string; requirements: string; benefits: string | null; salaryMin: number | null; salaryMax: number | null; salaryNegotiable: boolean; moderationNote: string | null }[];
  reviews: { id: number; companyName: string; ratingOverall: number; pros: string; cons: string; createdAt: string }[];
  salaries: { id: number; jobTitle: string; level: Level; monthlyGross: number; yearsExperience: number | null; createdAt: string }[];
};
export type EmployerApplication = {
  publicId: string; stage: Stage; rating: number | null; appliedAt: string; employerViewedAt: string | null; postingPublicId: string; postingTitle: string;
  candidateName: string; candidateAvatar: string | null; headline: string | null; yearsExperience: number; provinceName: string | null;
  status: ApplicationStatus; hasCvFile: boolean; unreadMessages: number;
};
export type EmployerApplicationDetail = {
  publicId: string; stage: Stage; status: ApplicationStatus; contactedAt: string | null; rating: number | null; rejectionReason: string | null; coverLetter: string | null; resumeSnapshot: Record<string, any> | null; hasCvFile: boolean;
  appliedAt: string; postingTitle: string; postingPublicId: string;
  candidate: { fullName: string; email: string; phone: string | null; avatarUrl: string | null; headline: string | null; summary: string | null; yearsExperience: number; currentLevel: Level | null; provinceName: string | null };
  skills: Skill[]; experiences: Experience[]; educations: Education[]; events: ApplicationEvent[]; interviews: Interview[];
  /** Present when the applicant registered a school internship term (internship postings only). */
  internship: ApplicantInternshipContext | null; /** Points the company gave after this hire. */ satisfaction: number | null;
};
export type ApplicantInternshipContext = {
  termName: string; termKind: "course" | "graduation"; startDate: string; endDate: string; minWeeks: number; schoolName: string;
  contactName: string | null; contactEmail: string | null; contactPhone: string | null; availableFrom: string; availableTo: string;
  workSchedule: "full_time" | "part_time"; daysPerWeek: number | null; remoteOk: boolean; shareGpa: boolean; status: string;
  studentMajor: string | null; academicYearNo: number | null; gpa: string | null; provinces: string[];
};
export type TalentCandidate = { profileId: number; fullName: string; avatarUrl: string | null; headline: string | null; yearsExperience: number; currentLevel: Level | null; provinceName: string | null; jobSeekingStatus: string; updatedAt: string; appliedToCompany: boolean; skills: string[] };
export type Member = { id: number; role: string; status: string; createdAt: string; fullName: string; email: string; avatarUrl: string | null; joined: boolean; /** Reports are limited to these departments; empty means the whole company. */ departmentIds: number[] };
export type ReviewList = { summary: { count: number; average: number | null; recommendPercent: number | null }; items: { id: number; employmentStatus: string; jobTitle: string | null; ratingOverall: number; pros: string; cons: string; recommend: boolean | null; createdAt: string }[] };

// ── Session ──────────────────────────────────────────────────────────────────
export function useSession() {
  const { isLoaded, userId } = useClerkAuth();
  const query = useQuery({ queryKey: ["v2", "me", userId], queryFn: () => api<Me>("/me"), enabled: isLoaded && !!userId, retry: false, staleTime: 30_000 });
  return { isLoaded, isSignedIn: !!userId, me: query.data, isLoading: !isLoaded || (!!userId && query.isLoading), error: query.error };
}

export function useInvalidate() {
  const client = useQueryClient();
  return (...keys: string[]) => Promise.all(keys.map((key) => client.invalidateQueries({ queryKey: ["v2", key] })));
}

// ── Public ───────────────────────────────────────────────────────────────────
export const useMeta = () => useQuery({ queryKey: ["v2", "meta"], queryFn: () => api<Meta>("/meta"), staleTime: 3_600_000 });
export const useJobFunctions = (kind?: Kind) =>
  useQuery({ queryKey: ["v2", "job-functions", kind ?? "all"], queryFn: () => api<{ groups: JobFunctionGroup[] }>(`/job-functions${toQuery({ kind })}`), staleTime: 300_000 });
/** `asked`: a person is searching, as opposed to a page that lists postings. Only then does it count as what people look for. */
export const useJobSearch = (params: SearchParams, asked = false) =>
  useQuery({ queryKey: ["v2", "postings", params], queryFn: () => api<SearchResult>(`/job-postings${toQuery(params)}`, asked ? { headers: { "X-CC-Search": "1" } } : undefined), placeholderData: keepPreviousData });
export const useSuggest = (q: string) =>
  useQuery({ queryKey: ["v2", "suggest", q], queryFn: () => api<{ titles: string[]; companies: { id: number; name: string; logo: string | null }[] }>(`/job-postings/suggest${toQuery({ q })}`), enabled: q.trim().length >= 2, staleTime: 300_000 });
export const usePosting = (ref: string) => {
  const { userId } = useClerkAuth();
  return useQuery({ queryKey: ["v2", "posting", ref, userId ?? null], queryFn: () => api<PostingDetail>(`/job-postings/${encodeURIComponent(ref)}`), enabled: !!ref, retry: false });
};
export const useSkillSearch = (q: string) => useQuery({ queryKey: ["v2", "skills", q], queryFn: () => api<Skill[]>(`/skills${toQuery({ q })}`), staleTime: 300_000 });
export const usePublicCompany = (companyId: number) => {
  const { userId } = useClerkAuth();
  return useQuery({ queryKey: ["v2", "company", companyId, userId ?? null], queryFn: () => api<PublicCompany>(`/companies/${companyId}/profile`), enabled: companyId > 0, retry: false });
};
export const useSalaryInsight = (params: { title: string; provinceId?: number; level?: Level }) =>
  useQuery({ queryKey: ["v2", "salaries", params], queryFn: () => api<SalaryInsight>(`/salaries${toQuery(params)}`), enabled: params.title.trim().length >= 2, staleTime: 300_000 });
export const useCompanyReviews = (companyId: number) => useQuery({ queryKey: ["v2", "reviews", companyId], queryFn: () => api<ReviewList>(`/companies/${companyId}/reviews`), enabled: companyId > 0 });

// ── Candidate ────────────────────────────────────────────────────────────────
export const useAuthed = <T,>(key: unknown[], path: string, enabled = true) => {
  const { isLoaded, userId } = useClerkAuth();
  return useQuery({ queryKey: ["v2", ...key, userId], queryFn: () => api<T>(path), enabled: enabled && isLoaded && !!userId, retry: false });
};
export const useProfile = () => useAuthed<FullProfile>(["profile"], "/me/profile");
export const useResumes = () => useAuthed<Resume[]>(["resumes"], "/me/resumes");
export const useMyApplications = () => useAuthed<MyApplication[]>(["applications"], "/me/applications");
export const useMyApplication = (publicId: string | null) => useAuthed<MyApplicationDetail>(["applications", publicId], `/me/applications/${publicId}`, !!publicId);
export const useMyInterviews = () => useAuthed<MyInterview[]>(["interviews"], "/me/interviews");
export const useSavedJobs = () => useAuthed<PostingSummary[]>(["saved"], "/me/saved-jobs");
export const useSavedIds = () => useAuthed<string[]>(["saved", "ids"], "/me/saved-jobs/ids");
export const useJobAlerts = () => useAuthed<JobAlert[]>(["alerts"], "/me/job-alerts");
export const useNotifications = () => useAuthed<Notification[]>(["notifications"], "/me/notifications");
export const useRecommended = () => useAuthed<Recommended>(["recommended"], "/me/recommended-jobs");
export const useNotificationPreferences = () => useAuthed<NotificationPreferences>(["notification-preferences"], "/me/notification-preferences");
export const useJobInvitations = () => useAuthed<JobInvitation[]>(["job-invitations"], "/me/job-invitations");
export const useProfileViews = () => useAuthed<ProfileView[]>(["profile-views"], "/me/profile-views");

export const useAchievements = () => useAuthed<Achievements>(["achievements"], "/me/achievements");
export const useReferral = () => useAuthed<Referral>(["referral"], "/me/referral");
export const useFollowedCompanies = () => useAuthed<FollowedCompany[]>(["followed"], "/me/followed-companies");
export const useReviewableCompanies = () => useAuthed<{ id: number; name: string }[]>(["reviewable"], "/me/reviewable-companies");

export function useCandidateActions() {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>, ...keys: string[]) => useMutation({ mutationFn: fn, onSuccess: () => invalidate(...keys) });
  return {
    onboard: m((accountType: "student" | "candidate" | "employer") => api("/me/onboarding", { method: "POST", body: { accountType } }), "me"),
    saveProfile: m((body: ProfileInput) => api<FullProfile>("/me/profile", { method: "PUT", body }), "profile", "me", "recommended"),
    createResume: m((body: { title: string; template: string; data: Record<string, unknown> }) => api("/me/resumes", { method: "POST", body }), "resumes"),
    updateResume: m((v: { id: number; title: string; template: string; data: Record<string, unknown> }) => api(`/me/resumes/${v.id}`, { method: "PUT", body: { title: v.title, template: v.template, data: v.data } }), "resumes"),
    deleteResume: m((id: number) => api(`/me/resumes/${id}`, { method: "DELETE" }), "resumes"),
    setDefaultResume: m((id: number) => api(`/me/resumes/${id}/default`, { method: "POST" }), "resumes"),
    apply: m((v: { publicId: string; resumeId?: number | null; coverLetter?: string | null; source?: string }) => api(`/job-postings/${v.publicId}/apply`, { method: "POST", body: { resumeId: v.resumeId ?? null, coverLetter: v.coverLetter || null, source: v.source } }), "applications", "posting", "recommended", "postings", "job-invitations"),
    withdraw: m((publicId: string) => api(`/me/applications/${publicId}/withdraw`, { method: "POST" }), "applications", "posting"),
    answerOffer: m((v: { publicId: string; accept: boolean }) => api(`/me/applications/${v.publicId}/offer`, { method: "POST", body: { accept: v.accept } }), "applications"),
    rateApplication: m((v: { publicId: string; score: number; comment: string | null }) => api(`/me/applications/${v.publicId}/satisfaction`, { method: "POST", body: { score: v.score, comment: v.comment } }), "applications"),
    toggleSaved: m((v: { publicId: string; saved: boolean }) => api(`/me/saved-jobs/${v.publicId}`, { method: v.saved ? "PUT" : "DELETE" }), "saved", "posting"),
    createAlert: m((body: Omit<JobAlert, "id" | "createdAt">) => api("/me/job-alerts", { method: "POST", body }), "alerts"),
    updateAlert: m((v: { id: number; active: boolean }) => api(`/me/job-alerts/${v.id}`, { method: "PATCH", body: { active: v.active } }), "alerts"),
    deleteAlert: m((id: number) => api(`/me/job-alerts/${id}`, { method: "DELETE" }), "alerts"),
    saveNotificationPreferences: m((body: NotificationPreferences) => api<NotificationPreferences>("/me/notification-preferences", { method: "PUT", body }), "notification-preferences"),
    declineInvitation: m((publicId: string) => api(`/me/job-invitations/${publicId}/decline`, { method: "POST" }), "job-invitations"),
    readNotifications: m((ids?: number[]) => api("/me/notifications/read", { method: "POST", body: ids ? { ids } : {} }), "notifications", "me"),
    answerInterview: m((v: { id: number; answer: "confirmed" | "reschedule" | "declined"; note?: string | null }) => api(`/me/interviews/${v.id}/answer`, { method: "POST", body: { answer: v.answer, note: v.note ?? null } }), "interviews", "applications"),
    review: m((v: { companyId: number; body: Record<string, unknown> }) => api(`/companies/${v.companyId}/reviews`, { method: "POST", body: v.body }), "reviews", "company", "reviewable"),
    follow: m((v: { companyId: number; following: boolean }) => api(`/me/followed-companies/${v.companyId}`, { method: v.following ? "PUT" : "DELETE" }), "company", "followed", "achievements"),
    reportSalary: m((body: Record<string, unknown>) => api("/salary-reports", { method: "POST", body }), "achievements"),
    claimReferral: m((code: string) => api<{ inviterName: string }>("/me/referral/claim", { method: "POST", body: { code } }), "referral"),
  };
}

// ── Employer ─────────────────────────────────────────────────────────────────
export const useEmployerOverview = (companyId: number) => useAuthed<EmployerOverview>(["employer", "overview", companyId], `/employer/companies/${companyId}/overview`, companyId > 0);
export const useEmployerPostings = (companyId: number, params: { status?: string; kind?: Kind; q?: string; page?: number }) =>
  useAuthed<{ items: EmployerPosting[]; total: number; page: number; pageSize: number }>(["employer", "postings", companyId, params], `/employer/companies/${companyId}/job-postings${toQuery(params)}`, companyId > 0);
export const useOwnerPostings = (owner: OwnerRef, params: { status?: string; kind?: Kind; q?: string; page?: number; pageSize?: number }) =>
  useAuthed<{ items: EmployerPosting[]; total: number; page: number; pageSize: number }>(["employer", "postings", owner.type, owner.id, params], `${ownerPath(owner)}/job-postings${toQuery(params)}`, owner.id > 0);
export const useOwnerApplications = (owner: OwnerRef, params: { posting?: string; stage?: Stage; q?: string; page?: number; pageSize?: number }) =>
  useAuthed<{ items: EmployerApplication[]; stageCounts: Partial<Record<Stage, number>>; pageSize: number }>(["employer", "applications", owner.type, owner.id, params], `${ownerPath(owner)}/applications${toQuery(params)}`, owner.id > 0);
export const useCompanyProfile = (companyId: number) => useAuthed<CompanyProfile>(["employer", "company", companyId], `/employer/companies/${companyId}`, companyId > 0);
export const useMySchools = () => useAuthed<{ schoolId: number; name: string; logo: string | null; verified: boolean }[]>(["employer", "my-schools"], "/school/mine");
export const useEmployerPosting = (publicId: string | null) => useAuthed<EmployerPostingDetail>(["employer", "posting", publicId], `/employer/job-postings/${publicId}`, !!publicId);
export const useEmployerApplications = (companyId: number, params: { posting?: string; stage?: Stage; page?: number; pageSize?: number }) =>
  useAuthed<{ items: EmployerApplication[]; stageCounts: Partial<Record<Stage, number>> }>(["employer", "applications", companyId, params], `/employer/companies/${companyId}/applications${toQuery(params)}`, companyId > 0);
export const useEmployerApplication = (publicId: string | null) => useAuthed<EmployerApplicationDetail>(["employer", "application", publicId], `/employer/applications/${publicId}`, !!publicId);
export const useTalentSearch = (companyId: number, params: { q?: string; provinceId?: number; level?: Level; page?: number }, enabled: boolean) =>
  useAuthed<{ items: TalentCandidate[]; page: number }>(["employer", "talent", companyId, params], `/employer/companies/${companyId}/candidates${toQuery(params)}`, companyId > 0 && enabled);
export const useRecommendedCandidates = (publicId: string | null) =>
  useAuthed<{ posting: { publicId: string; title: string }; items: RecommendedCandidate[] }>(["employer", "recommended-candidates", publicId], `/employer/job-postings/${publicId}/recommended-candidates`, !!publicId);
export const useMembers = (companyId: number) => useAuthed<Member[]>(["employer", "members", companyId], `/employer/companies/${companyId}/members`, companyId > 0);

export const useDepartments = (companyId: number) => useAuthed<{ id: number; name: string }[]>(["employer", "departments", companyId], `/employer/companies/${companyId}/departments`, companyId > 0);

export function useEmployerActions(companyId: number, owner: OwnerRef = { type: "company", id: companyId }) {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>, ...keys: string[]) => useMutation({ mutationFn: fn, onSuccess: () => invalidate(...keys) });
  return {
    registerCompany: m((body: Record<string, unknown>) => api<{ id: number }>("/employer/companies", { method: "POST", body }), "me"),
    createPosting: m((body: PostingInput) => api<{ publicId: string }>(`${ownerPath(owner)}/job-postings`, { method: "POST", body }), "employer"),
    saveCompany: m((body: CompanyProfileInput) => api<CompanyProfile & { resubmitted: boolean }>(`/employer/companies/${companyId}`, { method: "PUT", body }), "employer", "me", "company"),
    updatePosting: m((v: { publicId: string; body: PostingInput }) => api<{ publicId: string }>(`/employer/job-postings/${v.publicId}`, { method: "PUT", body: v.body }), "employer"),
    setPostingStatus: m((v: { publicId: string; status: "published" | "paused" | "closed" | "draft" }) => api<{ status: PostingStatus }>(`/employer/job-postings/${v.publicId}/status`, { method: "POST", body: { status: v.status } }), "employer", "postings"),
    deletePosting: m((publicId: string) => api(`/employer/job-postings/${publicId}`, { method: "DELETE" }), "employer", "postings"),
    updateApplication: m((v: { publicId: string; stage?: Stage; status?: ApplicationStatus; occurredOn?: string; contacted?: true; rating?: number | null; rejectionReason?: string | null; messageToCandidate?: string | null }) => { const { publicId, ...body } = v; return api(`/employer/applications/${publicId}`, { method: "PATCH", body }); }, "employer"),
    rateHire: m((v: { publicId: string; score: number; comment: string | null }) => api(`/employer/applications/${v.publicId}/satisfaction`, { method: "POST", body: { score: v.score, comment: v.comment } }), "employer"),
    addNote: m((v: { publicId: string; note: string }) => api(`/employer/applications/${v.publicId}/notes`, { method: "POST", body: { note: v.note } }), "employer"),
    scheduleInterview: m((v: { publicId: string; body: Record<string, unknown> }) => api(`/employer/applications/${v.publicId}/interviews`, { method: "POST", body: v.body }), "employer"),
    moveInterview: m((v: { publicId: string; id: number; body: Record<string, unknown> }) => api(`/employer/applications/${v.publicId}/interviews/${v.id}`, { method: "PUT", body: v.body }), "employer"),
    closeInterview: m((v: { publicId: string; id: number; status: "cancelled" | "completed" | "no_show"; reason?: string }) => api(`/employer/applications/${v.publicId}/interviews/${v.id}/close`, { method: "POST", body: { status: v.status, reason: v.reason ?? null } }), "employer"),
    invite: m((body: { email: string; fullName: string; role: string }) => api(`/employer/companies/${companyId}/members`, { method: "POST", body }), "employer"),
    setMemberDepartments: m((v: { id: number; departmentIds: number[] }) => api(`/employer/companies/${companyId}/members/${v.id}/departments`, { method: "PUT", body: { departmentIds: v.departmentIds } }), "employer"),
    removeMember: m((id: number) => api(`/employer/companies/${companyId}/members/${id}`, { method: "DELETE" }), "employer"),
    inviteToApply: m((v: { publicId: string; profileId: number; message?: string | null }) => api(`/employer/job-postings/${v.publicId}/invitations`, { method: "POST", body: { profileId: v.profileId, message: v.message ?? null } }), "employer"),
  };
}


// ── School accounts asking to manage their school ─────────────────────────────
export type SchoolAccess = {
  hasAccess: boolean;
  request: { id: number; schoolId: number; schoolName: string; position: string; status: "pending" | "approved" | "rejected"; decisionNote: string | null; createdAt: string } | null;
};
export const useSchoolAccess = (enabled: boolean) => useAuthed<SchoolAccess>(["school-access"], "/me/school-access", enabled);
export function useRequestSchoolAccess() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: { schoolId: number; position: string; phone: string; note: string | null; logo: string | null; coverImage: string | null }) => api<{ id: number }>("/me/school-access", { method: "POST", body }),
    onSuccess: () => invalidate("school-access"),
  });
}
export type SchoolAccessQueueItem = {
  id: number; schoolId: number; schoolName: string; schoolWebsite: string | null; fullName: string; email: string;
  position: string; phone: string; note: string | null; createdAt: string;
  logo: string | null; coverImage: string | null; schoolLogo: string | null; schoolCoverImage: string | null;
};
export const useSchoolAccessQueue = () =>
  useQuery({ queryKey: ["v2", "moderation", "school-access"], queryFn: () => adminApi<SchoolAccessQueueItem[]>("/school-access"), retry: false });

// ── Platform moderation (/api/admin/recruitment, guarded by the admin API policy) ──
const adminBase = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/admin/recruitment`;
export async function adminApi<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${adminBase}${path}`, {
    method: body === undefined ? "GET" : "POST", credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ApiError(response.status, payload.error || `Yêu cầu thất bại (${response.status})`);
  }
  return (await response.json()) as T;
}
export const useMatchMetrics = (days: number) => useQuery({ queryKey: ["v2", "match-metrics", days], queryFn: () => adminApi<MatchMetrics>(`/matching?days=${days}`), retry: false });
export const useModerationQueue = () => useQuery({ queryKey: ["v2", "moderation"], queryFn: () => adminApi<ModerationQueue>("/moderation"), retry: false });
export type SampleData = { companies: number; postings: number; internshipSamples: boolean };
export const useSampleData = () => useQuery({ queryKey: ["v2", "sample-data"], queryFn: () => adminApi<SampleData>("/sample-data"), retry: false });
export function useRemoveSampleData() {
  const client = useQueryClient();
  return useMutation({ mutationFn: () => adminApi<Omit<SampleData, "internshipSamples">>("/sample-data/remove", {}), onSuccess: () => client.invalidateQueries() });
}
export function useModerationActions() {
  const invalidate = useInvalidate();
  const m = <V,>(fn: (v: V) => Promise<unknown>) => useMutation({ mutationFn: fn, onSuccess: () => invalidate("moderation") });
  return {
    decidePosting: m((v: { publicId: string; decision: "approved" | "rejected"; note?: string }) => adminApi(`/job-postings/${v.publicId}/decision`, { decision: v.decision, note: v.note })),
    decideReview: m((v: { id: number; decision: "approved" | "rejected" }) => adminApi(`/company-reviews/${v.id}/decision`, { decision: v.decision })),
    decideSchoolAccess: m((v: { id: number; decision: "approved" | "rejected"; note?: string }) => adminApi(`/school-access/${v.id}/decision`, { decision: v.decision, note: v.note })),
    decideSalary: m((v: { id: number; decision: "approved" | "rejected" }) => adminApi(`/salary-reports/${v.id}/decision`, { decision: v.decision })),
  };
}

// ── Portal workflows (0007): platform overview, school education verification and career outcomes ──
export type AdminOverview = {
  totals: Record<
    | "pending_postings" | "pending_reports" | "pending_events" | "pending_companies" | "pending_reviews" | "pending_salaries" | "pending_school_access" | "pending_scores" | "live_postings" | "new_postings_7d"
    | "applications_total" | "applications_7d" | "hires_total" | "unanswered_7d" | "users_total" | "users_7d"
    | "candidates_total" | "companies_active" | "verified_educations" | "expiring_7d", number>;
  daily: { day: string; applications: number; postings: number }[];
  slowResponders: { companyId: number; name: string; waiting: number }[];
};
export const useAdminOverview = (enabled = true) =>
  useQuery({ queryKey: ["v2", "moderation", "overview"], queryFn: () => adminApi<AdminOverview>("/overview"), retry: false, enabled, staleTime: 60_000 });

export type VerificationStatus = "unverified" | "verified" | "rejected";
export type EducationVerification = {
  id: number; schoolName: string; major: string | null; degree: string | null; gpa: number | null; gpaScale: number | null;
  startYear: number | null; endYear: number | null; status: VerificationStatus; note: string | null; decidedAt: string | null;
  candidateName: string; candidateEmail: string; headline: string | null;
};
export const useEducationVerifications = (schoolId: number, params: { status: VerificationStatus; q?: string; page?: number }) =>
  useAuthed<{ items: EducationVerification[]; counts: Record<VerificationStatus, number>; page: number; pageSize: number }>(
    ["school", "verifications", schoolId, params], `/school/${schoolId}/education-verifications${toQuery(params)}`, schoolId > 0);
export function useVerificationActions(schoolId: number) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: number; decision: "verified" | "rejected"; note?: string }) =>
      api(`/school/${schoolId}/education-verifications/${v.id}`, { method: "POST", body: { decision: v.decision, note: v.note } }),
    onSuccess: () => invalidate("school"),
  });
}
export type CareerOutcomes = {
  summary: { students: number; verified: number; active_seekers: number; applied: number; interviewing: number; offered: number; hired: number };
  stageCounts: Partial<Record<Stage, number>>;
  byGraduationYear: { year: number; students: number; hired: number }[];
  topEmployers: { companyId: number; name: string; applications: number; hired: number }[];
};
export const useCareerOutcomes = (schoolId: number) =>
  useAuthed<CareerOutcomes>(["school", "outcomes", schoolId], `/school/${schoolId}/career-outcomes`, schoolId > 0);

// ── Sinh viên và doanh nghiệp đối tác của trường (dữ liệu thật) ───────────────
export type StudentState = "all" | "interning" | "completed" | "hired" | "none";
export type SchoolStudentRow = {
  id: number; studentCode: string; fullName: string; email: string; major: string; gpa: string | null; graduationYear: number | null; activated: boolean;
  internshipCompany: string | null; internshipPosition: string | null; internshipStatus: "pending" | "confirmed" | "grading" | "completed" | null;
  startDate: string | null; endDate: string | null; hiredCompany: string | null; hiredTitle: string | null;
};
export const useSchoolStudents = (schoolId: number, params: { state: StudentState; q?: string; page: number }) =>
  useAuthed<{ items: SchoolStudentRow[]; total: number; counts: Record<StudentState, number>; page: number; pageSize: number }>(
    ["school", "students", schoolId, params], `/school/${schoolId}/students-overview${toQuery(params)}`, schoolId > 0);
export type SchoolPartner = {
  companyId: number | null; name: string; industry: string | null; verified: boolean; pending: number; current: number; completed: number; openSlots: number;
  contactName: string | null; contactEmail: string | null; contactPhone: string | null; lastActivityAt: string;
};
export const useSchoolPartners = (schoolId: number) =>
  useAuthed<{ items: SchoolPartner[] }>(["school", "partners", schoolId], `/school/${schoolId}/partners`, schoolId > 0);
