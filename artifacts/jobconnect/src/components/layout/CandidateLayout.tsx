import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useClerk } from "@clerk/react";
import {
  LayoutDashboard, User, FileText, Eye, Bookmark, Briefcase, Calendar, Bell, BellRing, Search, Trophy, Wallet,
  GraduationCap, Camera, CalendarDays, BookOpen, Bot, Flame, Compass, Brain, Handshake, Calculator, MessageCircleQuestion, Send,
} from "lucide-react";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { REFERRAL_STORAGE_KEY, api, useMyApplications, useMyInterviews, useSession } from "@/recruitment/api";
import { isChosen, useMyRequests } from "@/recruitment/internship-requests";
import { DemoNotice, RequireSignIn, initials } from "@/recruitment/shared";
import PortalShell, { type PortalNavGroup, type PortalNavItem } from "./PortalShell";

type Features = { companyTour: boolean; careerFair: boolean; development: boolean };
type Counts = { activeApplications: number; pendingInterviews: number; offers: number; internshipReplies?: number };

/**
 * Menu of the job-seeker workspaces, ordered by the job to be done:
 * prepare the profile → find openings → follow applications → grow. See docs/thiet-ke-portal-theo-vai-tro.md §2–3.
 */
export function candidateNav(student: boolean, features: Features, counts: Counts): PortalNavGroup[] {
  const base = student ? "/student" : "/candidate";
  const groups: PortalNavGroup[] = [
    { label: "Tổng quan", items: [
      { href: base, label: "Bảng điều khiển", icon: LayoutDashboard, exact: true, keywords: "trang chính việc cần làm" },
    ]},
    { label: student ? "Hồ sơ sinh viên" : "Hồ sơ của tôi", items: [
      { href: `${base}/profile`, label: student ? "Hồ sơ & học vấn" : "Hồ sơ cá nhân", icon: User, keywords: "kỹ năng kinh nghiệm học vấn xác thực trường" },
      { href: `${base}/cv`, label: "CV của tôi", icon: FileText, keywords: "resume tạo cv" },
      { href: `${base}/profile-views`, label: "Nhà tuyển dụng đã xem", icon: Eye },
    ]},
    { label: student ? "Thực tập & việc đầu tiên" : "Tìm việc", items: [
      ...(student ? [
        { href: "/student/internships", label: "Thực tập của tôi", icon: Handshake, keywords: "đăng ký thực tập tốt nghiệp học phần nơi thực tập trường duyệt" },
        { href: "/student/internship-listing", label: "Đơn xin thực tập", icon: FileText, keywords: "đăng đơn cv nguyện vọng thực tập doanh nghiệp xem lời mời" },
        { href: "/student/internship-requests", label: "Đề nghị và lời mời", icon: Send, badge: counts.internshipReplies || undefined, keywords: "liên hệ doanh nghiệp gửi thư đồ án tốt nghiệp nhắn tin" },
        { href: "/thuc-tap", label: "Tin thực tập", icon: GraduationCap, external: true },
        { href: "/viec-lam?cap-bac=intern,fresher", label: "Việc cho sinh viên", icon: Search, external: true },
      ] as PortalNavItem[] : [
        { href: "/viec-lam", label: "Tìm việc làm", icon: Search, external: true },
      ] as PortalNavItem[]),
      { href: `${base}/saved-jobs`, label: "Việc đã lưu", icon: Bookmark },
      { href: `${base}/job-alerts`, label: "Thông báo việc làm", icon: BellRing, keywords: "alert email" },
    ]},
    { label: "Ứng tuyển", items: [
      { href: `${base}/applied-jobs`, label: "Đơn ứng tuyển", icon: Briefcase, badge: counts.activeApplications || undefined },
      { href: `${base}/interviews`, label: "Lịch phỏng vấn", icon: Calendar, badge: counts.pendingInterviews || undefined },
      ...([{ href: `${base}/offers`, label: "Lời mời nhận việc", icon: Handshake, badge: counts.offers || undefined, keywords: "offer" }]),
    ]},
    { label: student ? "Định hướng & phát triển" : "Phát triển sự nghiệp", items: [
      { href: `${base}/achievements`, label: "Thành tích & mời bạn", icon: Trophy, keywords: "huy hiệu streak giới thiệu" },
      ...(student ? [
        { href: "/cong-cu/trac-nghiem-tinh-cach", label: "Trắc nghiệm tính cách", icon: Brain, external: true, keywords: "mbti holland" },
        { href: "/cong-cu/la-ban-huong-nghiep", label: "La bàn hướng nghiệp", icon: Compass, external: true },
      ] : [
        { href: "/cong-cu/tinh-luong-gross-net", label: "Tính lương Gross – Net", icon: Calculator, external: true },
      ]),
      { href: "/luong", label: "Tra cứu lương", icon: Wallet, external: true },
      { href: `${base}/admission-inquiries`, label: "Tư vấn của tôi", icon: MessageCircleQuestion, keywords: "tuyển sinh hỏi đáp trường trả lời" },
    ]},
  ];
  if (student) {
    const campus: PortalNavItem[] = [
      { href: "/student/company-tour", label: "Company Tour", icon: Camera, hidden: !features.companyTour },
      { href: "/student/career-fair", label: "Ngày hội việc làm", icon: CalendarDays, hidden: !features.careerFair },
      { href: "/student/learning", label: "Learning Hub", icon: BookOpen, hidden: !features.development },
      { href: "/student/ai-coach", label: "AI Career Coach", icon: Bot, hidden: !features.development },
    ];
    groups.push({ label: "Hoạt động", items: campus });
  }
  return groups;
}

export default function CandidateLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { me } = useSession();
  const { signOut } = useClerk();
  const student = location.startsWith("/student");
  const base = student ? "/student" : "/candidate";
  const { data: siteFeatures } = useSiteFeatures();
  const applications = useMyApplications();
  const interviews = useMyInterviews();
  const requests = useMyRequests(student);
  const counts: Counts = {
    activeApplications: (applications.data ?? []).filter((a) => !["rejected", "withdrawn", "hired"].includes(a.stage)).length,
    pendingInterviews: (interviews.data ?? []).filter((i) => i.status === "scheduled" && !i.candidateConfirmedAt && new Date(i.scheduledStart) > new Date()).length,
    offers: (applications.data ?? []).filter((a) => a.stage === "offer").length,
    // What waits on the student: invitations, unread replies, and companies that said yes but have not been chosen yet.
    internshipReplies: (requests.data?.items ?? []).filter((r) => r.unread > 0 || r.status === "invited" || (r.status === "accepted" && !isChosen(r))).length,
  };
  const groups = candidateNav(student, {
    companyTour: siteFeatures?.companyTourVisible === true,
    careerFair: siteFeatures?.careerFairVisible === true,
    development: siteFeatures?.developmentVisible === true,
  }, counts);

  // Attach a remembered invite code once the person has an account. The API accepts it once, in the first week.
  const signedInId = me?.user.publicId;
  useEffect(() => {
    if (!signedInId) return;
    let code: string | null = null;
    try { code = window.localStorage.getItem(REFERRAL_STORAGE_KEY); window.localStorage.removeItem(REFERRAL_STORAGE_KEY); } catch { return; }
    if (code) void api("/me/referral/claim", { method: "POST", body: { code } }).catch(() => undefined);
  }, [signedInId]);

  const name = me?.user.fullName ?? "Tài khoản";
  const completeness = me?.profile?.completeness ?? 0;
  const unread = me?.unreadNotifications ?? 0;

  return (
    <PortalShell
      portal={student ? "student" : "candidate"}
      groups={groups}
      identity={{
        title: name,
        subtitle: me?.profile?.headline ?? me?.user.email ?? (student ? "Sinh viên" : "Ứng viên"),
        initials: initials(name),
        href: `${base}/profile`,
        extra: me && (
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Hồ sơ hoàn thiện</span>
              <span className="font-bold text-white">{completeness}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#bd1e46] to-[#ff8a5b]" style={{ width: `${completeness}%` }} /></div>
            {(me.streakDays ?? 0) >= 2 && <Link href={`${base}/achievements`} className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-orange-300"><Flame className="h-3 w-3" />Chuỗi {me.streakDays} ngày hoạt động</Link>}
          </div>
        ),
      }}
      primaryAction={student ? { label: "Tìm thực tập", href: "/thuc-tap", icon: GraduationCap } : { label: "Tìm việc phù hợp", href: "/viec-lam", icon: Search }}
      mobileTabs={[
        { href: base, label: "Tổng quan", icon: LayoutDashboard, exact: true },
        { href: student ? "/thuc-tap" : "/viec-lam", label: student ? "Thực tập" : "Việc làm", icon: Search },
        { href: `${base}/applied-jobs`, label: "Đơn", icon: Briefcase, badge: counts.activeApplications },
        { href: `${base}/interviews`, label: "Lịch PV", icon: Calendar, badge: counts.pendingInterviews },
        { href: `${base}/profile`, label: "Hồ sơ", icon: User },
      ]}
      notifications={{ href: `${base}/notifications`, unread }}
      footerLinks={[{ href: `${base}/notifications`, label: "Thông báo", icon: Bell, badge: unread || undefined }]}
      user={me ? { name, detail: student ? "Sinh viên" : "Ứng viên" } : undefined}
      onSignOut={me ? () => void signOut({ redirectUrl: "/" }) : undefined}
    >
      <RequireSignIn><DemoNotice />{children}</RequireSignIn>
    </PortalShell>
  );
}
