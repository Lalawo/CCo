import { useClerk } from "@clerk/react";
import type { ReactNode } from "react";
import BrandAvatar from "@/components/public/BrandAvatar";
import { Link, useLocation } from "wouter";
import { Bookmark, Building2, Clock, GraduationCap, Loader2, LogIn, MapPin, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { EmploymentType, Level, PostingStatus, PostingSummary, ApplicationStatus, Stage, WorkMode } from "./api";
import { useSession } from "./api";

export const LEVEL_LABEL: Record<Level, string> = { intern: "Thực tập sinh", fresher: "Mới tốt nghiệp", junior: "Nhân viên", middle: "Chuyên viên", senior: "Chuyên viên cao cấp", lead: "Trưởng nhóm", manager: "Quản lý", director: "Giám đốc" };
export const WORK_MODE_LABEL: Record<WorkMode, string> = { onsite: "Tại văn phòng", hybrid: "Linh hoạt (hybrid)", remote: "Từ xa" };
export const EMPLOYMENT_LABEL: Record<EmploymentType, string> = { full_time: "Toàn thời gian", part_time: "Bán thời gian", contract: "Hợp đồng", freelance: "Freelance", internship: "Thực tập", seasonal: "Thời vụ" };
export const STAGE_LABEL: Record<Stage, string> = { new: "Mới nộp", screening: "Đang xem xét", interview: "Phỏng vấn", offer: "Đề nghị", hired: "Trúng tuyển", rejected: "Không phù hợp", withdrawn: "Đã rút đơn" };
export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  applied: "Đã nộp hồ sơ", under_review: "Đang xem hồ sơ", qualified: "CV đạt yêu cầu", shortlisted: "Qua vòng lọc", interview_invited: "Đã mời phỏng vấn", interview_scheduled: "Đã đặt lịch phỏng vấn",
  interviewed: "Đã phỏng vấn", interview_passed: "Đạt phỏng vấn", interview_failed: "Không đạt phỏng vấn", offer_sent: "Đã gửi offer", offer_accepted: "Đã nhận offer", offer_declined: "Từ chối offer",
  hired: "Được tuyển", started: "Đã đi làm", probation_passed: "Hoàn thành thử việc", probation_failed: "Không đạt thử việc", rejected: "Không phù hợp", withdrawn: "Đã rút hồ sơ",
};
export const STAGE_STYLE: Record<Stage, string> = { new: "bg-blue-50 text-blue-700 border-blue-200", screening: "bg-amber-50 text-amber-700 border-amber-200", interview: "bg-violet-50 text-violet-700 border-violet-200", offer: "bg-emerald-50 text-emerald-700 border-emerald-200", hired: "bg-emerald-600 text-white border-emerald-600", rejected: "bg-slate-100 text-slate-600 border-slate-200", withdrawn: "bg-slate-100 text-slate-500 border-slate-200" };
export const POSTING_STATUS_LABEL: Record<PostingStatus, string> = { draft: "Bản nháp", pending_review: "Chờ duyệt", published: "Đang hiển thị", paused: "Tạm ẩn", closed: "Đã đóng", expired: "Hết hạn", rejected: "Bị từ chối" };
export const POSTING_STATUS_STYLE: Record<PostingStatus, string> = { draft: "bg-slate-100 text-slate-600", pending_review: "bg-amber-50 text-amber-700", published: "bg-emerald-50 text-emerald-700", paused: "bg-orange-50 text-orange-700", closed: "bg-slate-100 text-slate-500", expired: "bg-slate-100 text-slate-500", rejected: "bg-red-50 text-red-700" };

const million = (value: number) => `${(value / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}`;
export function formatSalary(p: { salaryMin: number | null; salaryMax: number | null; salaryNegotiable?: boolean }): string {
  if (p.salaryMin && p.salaryMax) return p.salaryMin === p.salaryMax ? `${million(p.salaryMin)} triệu` : `${million(p.salaryMin)} – ${million(p.salaryMax)} triệu`;
  if (p.salaryMin) return `Từ ${million(p.salaryMin)} triệu`;
  if (p.salaryMax) return `Đến ${million(p.salaryMax)} triệu`;
  return "Thỏa thuận";
}
export const formatDate = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("vi-VN") : "—");
export const formatDateTime = (iso: string) => new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  if (days < 30) return `${days} ngày trước`;
  return formatDate(iso);
}
export const postingHref = (p: { kind: string; slug: string }) => `/${p.kind === "internship" ? "thuc-tap" : "viec-lam"}/${p.slug}`;
export const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map((w) => w[0]?.toUpperCase() ?? "").join("");

export function Spinner({ label = "Đang tải…" }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status"><Loader2 className="h-4 w-4 animate-spin" />{label}</div>;
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
      {error instanceof Error ? error.message : "Không tải được dữ liệu."}
      {onRetry && <Button variant="outline" size="sm" className="ml-3" onClick={onRetry}>Thử lại</Button>}
    </div>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <p className="font-semibold text-slate-800">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Logo({ src, name, school }: { src: string | null; name: string; school?: boolean }) {
  return <BrandAvatar name={name} src={src} kind={school ? "school" : "company"} className="h-12 w-12" />;
}

export function StageBadge({ stage }: { stage: Stage }) {
  return <Badge variant="outline" className={`${STAGE_STYLE[stage]} font-medium`}>{STAGE_LABEL[stage]}</Badge>;
}

/** Marks a posting that is past its deadline and takes no more applications. */
export function ExpiredBadge() {
  return <Badge className="shrink-0 border-0 bg-slate-600 text-white">Đã hết hạn</Badge>;
}

/** Shown on every page of a fictional company or posting. */
export function SampleNotice({ children }: { children: ReactNode }) {
  return <p role="note" data-testid="sample-notice" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900">{children}</p>;
}

export function PostingCard({ posting, saved, onToggleSave, footer }: {
  posting: Omit<PostingSummary, "skills"> & { skills?: PostingSummary["skills"] }; saved?: boolean; onToggleSave?: () => void; footer?: ReactNode;
}) {
  const owner = posting.companyName ?? posting.schoolName ?? "Đơn vị tuyển dụng";
  return (
    <article data-job-id={posting.publicId} data-expired={posting.expired || undefined} className={`cc-card cc-card-hover group relative overflow-hidden p-5 ${posting.expired ? "!bg-slate-50" : ""} ${posting.featured ? "!border-amber-300 ring-1 ring-amber-100" : ""}`}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-gradient-to-b from-[#bd1e46] via-[#ff7a59] to-[#ffa93e] transition-transform duration-500 group-hover:scale-y-100" />
      <div className="flex gap-3">
        <div className={posting.expired ? "opacity-50 grayscale" : ""}><Logo src={posting.companyLogo ?? posting.schoolLogo} name={owner} school={!posting.companyName} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link href={postingHref(posting)} className={`line-clamp-2 font-bold hover:text-[#bd1e49] ${posting.expired ? "text-slate-500" : "text-slate-900"}`}>{posting.title}</Link>
            {onToggleSave && (
              <button type="button" onClick={onToggleSave} aria-pressed={saved} aria-label={saved ? "Bỏ lưu việc làm" : "Lưu việc làm"}
                className={`shrink-0 rounded-lg p-1.5 transition-colors ${saved ? "text-[#bd1e49]" : "text-slate-400 hover:text-slate-700"}`}>
                <Bookmark className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
              </button>
            )}
          </div>
          {posting.companyId
            ? <Link href={`/doanh-nghiep/${posting.companyId}`} className="text-sm text-slate-600 hover:underline">{owner}</Link>
            : <span className="text-sm text-slate-600">{owner}</span>}
          <div className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 ${posting.expired ? "opacity-60 grayscale" : ""}`}>
            <span className="flex items-center gap-1 font-semibold text-[#bd1e49]"><Wallet className="h-3.5 w-3.5" />{formatSalary(posting)}</span>
            {posting.provinceName && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{posting.provinceName}</span>}
            {posting.level && <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{LEVEL_LABEL[posting.level]}</span>}
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{timeAgo(posting.publishedAt)}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {posting.expired && <ExpiredBadge />}
            {posting.featured && <Badge className="border-0 bg-amber-100 text-amber-800">Nổi bật</Badge>}
            {posting.workMode !== "onsite" && <Badge variant="outline">{WORK_MODE_LABEL[posting.workMode]}</Badge>}
            {posting.kind === "internship" && <Badge variant="outline">{posting.internshipTrack === "graduation_project" ? "Thực tập tốt nghiệp" : "Thực tập"}</Badge>}
            {posting.skills?.slice(0, 5).map((s) => <Badge key={s.id} variant="secondary" className="font-normal">{s.name}</Badge>)}
          </div>
          {footer}
        </div>
      </div>
    </article>
  );
}

/** Wraps private screens: shows a sign-in prompt instead of demo data when there is no session. */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, isLoading, error } = useSession();
  const [location] = useLocation();
  if (!isLoaded || (isSignedIn && isLoading)) return <Spinner />;
  if (!isSignedIn) {
    return (
      <Empty title="Bạn cần đăng nhập để dùng chức năng này" hint="Dữ liệu ứng tuyển, hồ sơ và tin tuyển dụng chỉ hiển thị cho đúng chủ tài khoản."
        action={<div className="flex justify-center gap-2">
          <Button asChild><Link href={`/sign-in?redirect_url=${encodeURIComponent(location)}`}><LogIn className="mr-1.5 h-4 w-4" />Đăng nhập</Link></Button>
          <Button asChild variant="outline"><Link href="/sign-up">Tạo tài khoản</Link></Button>
        </div>} />
    );
  }
  if (error) return <SessionProblem error={error} />;
  return <>{children}</>;
}
/** A locked account, or one the server cannot open, still needs a way to ask for help and to leave. */
export function SessionProblem({ error }: { error: unknown }) {
  const { signOut } = useClerk();
  return (
    <div className="mx-auto max-w-xl space-y-3">
      <ErrorNote error={error} />
      <div className="flex flex-wrap gap-2"><Button asChild size="sm" variant="outline"><Link href="/lien-he">Liên hệ C-Co</Link></Button><Button size="sm" variant="outline" onClick={() => void signOut({ redirectUrl: "/" })}>Đăng xuất</Button></div>
    </div>
  );
}

export function Field({ label, hint, error, children, required }: { label: string; hint?: string; error?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}{required && <span className="text-red-500"> *</span>}</span>
      {children}
      {error ? <span data-field-error className="mt-1 block text-xs text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

/** Đưa người dùng tới ô sai đầu tiên sau khi biểu mẫu vẽ lại phần báo lỗi. */
export const scrollToFirstError = () => requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector("[data-field-error]")?.scrollIntoView({ block: "center", behavior: "smooth" })));

export const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#bd1e49] focus:ring-2 focus:ring-[#bd1e49]/20";


/**
 * Students and candidates share the same job-seeking screens under two separate portals.
 * Maps a "/candidate/..." link to the portal the person is in (or belongs to, on public pages).
 */
export function usePortalHref(): (href: string) => string {
  const [location] = useLocation();
  const { me } = useSession();
  const student = location.startsWith("/student") || (!location.startsWith("/candidate") && me?.user.accountType === "student");
  return (href) => (student ? href.replace(/^\/candidate(?=\/|\?|$)/, "/student") : href);
}


/** Screens that still show sample content. Listed here so every one of them carries the same visible label. */
export const DEMO_PATHS = [
  "/super-admin/campus-engagement", "/super-admin/social-marketing",
  "/employer/campus-tours", "/employer/social-connections",
  "/student/company-tour", "/student/career-fair", "/student/learning", "/student/ai-coach",
];

export function DemoNotice({ path }: { path?: string }) {
  const [location] = useLocation();
  const current = path ?? location;
  if (!DEMO_PATHS.some((p) => current === p || current.startsWith(`${p}/`))) return null;
  return (
    <div role="note" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
      <strong>Màn hình minh họa.</strong> Tên, số liệu và trạng thái ở đây là dữ liệu mẫu để xem trước giao diện; thao tác trên trang này chưa được lưu.
    </div>
  );
}
