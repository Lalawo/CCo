import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ClerkFailed, ClerkLoading, SignIn, SignUp, useAuth as useClerkAuth, useUser } from "@clerk/react";
import { nextFromSearch, safeNext } from "@/lib/auth-gate";
import type { Me } from "@/recruitment/api";
import {
  isSignUpCompletion,
  trackEmployerRegistrationSubmitted,
} from "@/lib/analytics";
import {
  BriefcaseBusiness,
  AlertCircle,
  Check,
  GraduationCap,
  LockKeyhole,
  School,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";

type AccountType = "student" | "candidate" | "employer" | "school";

const accountOptions: Array<{
  value: AccountType;
  title: string;
  description: string;
  icon: typeof GraduationCap;
  accent: string;
}> = [
  {
    value: "student",
    title: "Sinh viên",
    description: "Tìm cơ hội thực tập, việc làm và xây hồ sơ đầu tiên.",
    icon: GraduationCap,
    accent: "from-[#d9f3f0] to-[#b8e7e1] text-[#126c68]",
  },
  {
    value: "candidate",
    title: "Ứng viên độc lập",
    description: "Kết nối với doanh nghiệp bằng kinh nghiệm của bạn.",
    icon: UserRound,
    accent: "from-[#fff0cf] to-[#f7dca5] text-[#99620c]",
  },
  {
    value: "employer",
    title: "Nhà tuyển dụng",
    description: "Thu hút đúng người cho đội ngũ đang phát triển.",
    icon: BriefcaseBusiness,
    accent: "from-[#e3e4fb] to-[#c8c9f0] text-[#4d4d9e]",
  },
  {
    value: "school",
    title: "Nhà trường",
    description: "Đồng hành cùng sinh viên trên hành trình nghề nghiệp.",
    icon: School,
    accent: "from-[#f9dfe2] to-[#efc2c9] text-[#a24757]",
  },
];

const basePath = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
const appPath = (path: string) => `${basePath}${path}` || path;
const signInPath = appPath("/sign-in");
const signUpPath = appPath("/sign-up");
const completePath = appPath("/auth/complete");
const signUpCompletePath = `${completePath}?flow=signup`;

const PROBLEM_TEXT: Record<string, string> = {
  missing_keys: "Máy chủ chưa có khóa Clerk (CLERK_PUBLISHABLE_KEY và CLERK_SECRET_KEY).",
  invalid_keys: "Khóa Clerk trên máy chủ không đúng định dạng.",
  keys_mismatch: "Hai khóa Clerk trên máy chủ không cùng một ứng dụng hoặc khác môi trường test và live.",
  wrong_domain: "Khóa Clerk loại live chỉ chạy trên tên miền đã khai báo trong Clerk, không chạy trên địa chỉ này. Dùng cặp khóa test hoặc gắn đúng tên miền.",
  clerk_unreachable: "Địa chỉ Clerk ghi trong khóa không trả lời. Kiểm tra lại khóa và các bản ghi DNS của Clerk.",
  secret_rejected: "Clerk từ chối CLERK_SECRET_KEY. Khóa này có thể đã bị đổi hoặc thu hồi.",
  sign_up_closed: "Ứng dụng Clerk đang tắt đăng ký công khai (chế độ Restricted hoặc Waitlist).",
};

/** Clerk draws nothing while it loads or when it cannot load, which looks like a dead page. Say what is happening, and why. */
function SignInServiceStatus({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [problems, setProblems] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    fetch(appPath("/api/auth/status"))
      .then((response) => (response.ok ? response.json() as Promise<{ problems?: string[] }> : null))
      .then((status) => { if (active) setProblems(status?.problems ?? []); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const reasons = problems.filter((p) => p in PROBLEM_TEXT && (p !== "sign_up_closed" || mode === "sign-up"));
  return (
    <>
      <ClerkLoading>
        <p className="mb-4 text-sm text-[#668087]" role="status">Đang tải biểu mẫu đăng nhập...</p>
      </ClerkLoading>
      <ClerkFailed>
        {!reasons.length && <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#efc2c9] bg-[#fff5f5] px-4 py-3 text-sm leading-6 text-[#a24757]" role="alert" data-testid="sign-in-unavailable">
          <AlertCircle size={17} className="mt-1 shrink-0" />
          <span>Chưa kết nối được dịch vụ đăng nhập. Vui lòng tải lại trang, hoặc thử mạng khác và tắt tiện ích chặn quảng cáo.</span>
        </div>}
      </ClerkFailed>
      {reasons.length > 0 && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#efc2c9] bg-[#fff5f5] px-4 py-3 text-sm leading-6 text-[#a24757]" role="alert" data-testid="sign-in-misconfigured">
          <AlertCircle size={17} className="mt-1 shrink-0" />
          <div>
            <p className="font-semibold">Đăng ký và đăng nhập đang tạm gián đoạn do cấu hình website.</p>
            <ul className="mt-1 list-disc pl-4">{reasons.map((p) => <li key={p}>{PROBLEM_TEXT[p]}</li>)}</ul>
          </div>
        </div>
      )}
    </>
  );
}

function AccountTypeGrid({ selected, disabled, onSelect }: { selected?: AccountType | null; disabled?: boolean; onSelect: (type: AccountType) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {accountOptions.map(({ value, title, description, icon: Icon, accent }) => (
        <button
          key={value}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(value)}
          className={`group relative flex min-h-[142px] flex-col items-start rounded-[20px] border p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#82bdb8] hover:shadow-[0_14px_28px_rgba(20,63,74,.09)] disabled:pointer-events-none disabled:opacity-60 ${
            selected === value ? "border-[#126c68] bg-[#f0f8f6] ring-2 ring-[#126c68]/15" : "border-[#dbe5e1] bg-[#fbfbf8]"
          }`}
          data-testid={`button-account-type-${value}`}
        >
          <span className={`mb-4 flex h-10 w-10 items-center justify-center rounded-[13px] bg-gradient-to-br ${accent} transition-transform duration-300 group-hover:scale-105`}>
            <Icon size={19} strokeWidth={2} />
          </span>
          <span className="font-display text-[16px] font-semibold tracking-[-0.02em] text-[#163b45]">{title}</span>
          <span className="mt-1 pr-3 text-[12px] leading-5 text-[#71858a]">{description}</span>
          {selected === value && <span className="absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full bg-[#126c68] text-white"><Check size={12} strokeWidth={3} /></span>}
        </button>
      ))}
    </div>
  );
}

function AuthShell({
  mode,
  children,
}: {
  mode: "sign-in" | "sign-up";
  children: React.ReactNode;
}) {
  const isSignIn = mode === "sign-in";

  return (
    <main className="auth-page min-h-[100dvh] overflow-hidden bg-[#f8f8f5] text-[#163b45]">
      <div className="auth-grid pointer-events-none fixed inset-0 opacity-60" aria-hidden="true" />
      <div className="relative mx-auto grid min-h-[100dvh] max-w-[1500px] lg:grid-cols-[minmax(360px,0.82fr)_minmax(560px,1.18fr)]">
        <aside className="auth-aside relative hidden overflow-hidden bg-[#143f4a] px-10 py-10 text-[#f7f5ec] lg:flex lg:flex-col lg:justify-between xl:px-16">
          <div className="auth-orbit absolute -left-44 top-24 h-[470px] w-[470px] rounded-full border border-[#82d2c8]/25" />
          <div className="auth-orbit auth-orbit-delay absolute -bottom-52 -right-48 h-[580px] w-[580px] rounded-full border border-[#e8bb67]/25" />
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-[#e8bb67] text-[#143f4a] shadow-[0_8px_20px_rgba(232,187,103,0.22)]">
              <BriefcaseBusiness size={21} strokeWidth={2.2} />
            </div>
            <span className="font-display text-[21px] font-bold tracking-[-0.04em]">
              CareerConnect<span className="text-[#e8bb67]">.vn</span>
            </span>
          </div>

          <div className="relative z-10 max-w-[430px] pb-10">
            <div className="mb-7 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#82d2c8]">
              <span className="h-px w-8 bg-[#82d2c8]" />
              Hành trình của bạn
            </div>
            <h1 className="font-display text-[clamp(42px,4.4vw,72px)] font-semibold leading-[0.98] tracking-[-0.065em]">
              Mở lối cho
              <br />
              <span className="text-[#e8bb67]">ngày mai.</span>
            </h1>
            <p className="mt-7 max-w-[350px] text-[15px] leading-7 text-[#d5e5e3]">
              Một tài khoản để bạn gặp đúng cơ hội, đúng người và đi xa hơn trong sự nghiệp.
            </p>
            <div className="mt-10 flex items-center gap-4 border-t border-white/15 pt-6 text-sm text-[#d5e5e3]">
              <div className="flex -space-x-2">
                {["L", "M", "T"].map((initial, index) => (
                  <span
                    key={initial}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#143f4a] text-[11px] font-bold ${
                      index === 0 ? "bg-[#f0c980] text-[#654617]" : index === 1 ? "bg-[#8bd2c8] text-[#174b4d]" : "bg-[#dd9fa8] text-[#6e3540]"
                    }`}
                  >
                    {initial}
                  </span>
                ))}
              </div>
              <span>Được tin chọn bởi cộng đồng nghề nghiệp Việt Nam</span>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-[11px] text-[#9ec2c0]">
            <span>© 2026 CareerConnect.vn</span>
            <span className="flex items-center gap-1.5"><ShieldCheck size={14} /> Bảo mật ưu tiên</span>
          </div>
        </aside>

        <section className="relative flex min-h-[100dvh] flex-col px-5 py-6 sm:px-10 sm:py-9 lg:px-14 xl:px-24">
          <header className="flex items-center justify-between gap-3 lg:justify-end">
            <Link href="/" className="group flex shrink-0 items-center gap-2.5 lg:hidden" data-testid="link-home-mobile">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#143f4a] text-[#e8bb67]">
                <BriefcaseBusiness size={17} />
              </span>
              <span className="font-display text-[18px] font-bold tracking-[-0.04em] text-[#143f4a]">
                CareerConnect<span className="text-[#b17c21]">.vn</span>
              </span>
            </Link>
            <div className="text-right text-sm text-[#668087]">
              {isSignIn ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
              <Link
                href={isSignIn ? signUpPath : signInPath}
                className="ml-1 inline-block whitespace-nowrap font-semibold text-[#126c68] transition-colors hover:text-[#b17c21]"
                data-testid={isSignIn ? "link-sign-up" : "link-sign-in"}
              >
                {isSignIn ? "Đăng ký" : "Đăng nhập"}
              </Link>
            </div>
          </header>

          <div className="auth-content flex flex-1 items-center justify-center py-10 lg:py-4">
            <div className={`w-full ${isSignIn ? "max-w-[430px]" : "max-w-[610px]"}`}>
              <div className="mb-8 lg:hidden">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#b17c21]">CareerConnect.vn</p>
                <h1 className="font-display text-4xl font-semibold tracking-[-0.055em] text-[#163b45]">
                  {isSignIn ? "Chào mừng bạn trở lại." : "Bắt đầu hành trình mới."}
                </h1>
              </div>
              <SignInServiceStatus mode={mode} />
              {children}
            </div>
          </div>

          <footer className="flex items-center justify-between pt-4 text-[11px] text-[#91a3a3]">
            <span>© CareerConnect.vn</span>
            <span className="flex items-center gap-1.5"><LockKeyhole size={12} /> Thông tin được bảo vệ</span>
          </footer>
        </section>
      </div>
      <style>{`
        .auth-grid {
          background-image: linear-gradient(rgba(20,63,74,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(20,63,74,.035) 1px, transparent 1px);
          background-size: 44px 44px;
          mask-image: linear-gradient(to bottom, black, transparent 78%);
        }
        .auth-orbit { animation: auth-float 15s ease-in-out infinite alternate; }
        .auth-orbit-delay { animation-delay: -5s; animation-duration: 19s; }
        .auth-content { animation: auth-rise .65s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes auth-float { from { transform: translate3d(0, 0, 0) rotate(0deg); } to { transform: translate3d(18px, -16px, 0) rotate(8deg); } }
        @keyframes auth-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .clerk-card { box-shadow: none !important; }
        .clerk-socialButtonsBlockButton { transition: transform .2s ease, border-color .2s ease, background-color .2s ease !important; }
        .clerk-socialButtonsBlockButton:hover { transform: translateY(-2px); }
        @media (prefers-reduced-motion: reduce) { .auth-orbit, .auth-content { animation: none; } }
      `}</style>
    </main>
  );
}

export function ClerkAppearance() {
  return {
    variables: {
      colorPrimary: "#126c68",
      colorForeground: "#163b45",
      colorMutedForeground: "#668087",
      colorBackground: "#fbfbf8",
      colorInput: "#ffffff",
      colorInputForeground: "#163b45",
      colorDanger: "#a24757",
      colorNeutral: "#d9e4e1",
      borderRadius: "14px",
      fontFamily: "Inter, sans-serif",
    },
    elements: {
      rootBox: "w-full",
      cardBox: "w-full overflow-hidden rounded-[22px] border border-[#d9e4e1] bg-[#fbfbf8] shadow-[0_18px_48px_rgba(20,63,74,.12)]",
      card: "clerk-card w-full !bg-transparent p-0 !shadow-none",
      footer: "!bg-transparent !shadow-none",
      footerAction: "!bg-transparent",
      headerTitle: "font-display text-[30px] font-semibold tracking-[-0.05em] text-[#163b45]",
      headerSubtitle: "text-[14px] leading-6 text-[#668087]",
      socialButtonsBlockButton: "h-12 border-[#d9e4e1] bg-[#fbfbf8] text-[#163b45] shadow-none",
      socialButtonsBlockButtonText: "font-medium text-[#163b45]",
      formFieldLabel: "text-[13px] font-semibold text-[#365962]",
      formFieldInput: "h-12 border-[#d9e4e1] bg-[#fbfbf8] shadow-none focus:border-[#126c68] focus:ring-[#126c68]/15",
      formButtonPrimary: "h-12 bg-[#126c68] text-[14px] font-semibold shadow-[0_8px_18px_rgba(18,108,104,.16)] transition-all hover:-translate-y-0.5 hover:bg-[#0d5c59]",
      footerActionLink: "font-semibold text-[#126c68] hover:text-[#b17c21]",
      footerActionText: "text-[#668087]",
      dividerLine: "bg-[#d9e4e1]",
      dividerText: "text-[#91a3a3]",
      identityPreviewEditButton: "text-[#126c68]",
      alert: "rounded-xl border border-[#efc2c9] bg-[#fff5f5] text-[#a24757]",
      alertText: "text-[#a24757]",
    },
  };
}

const nextFromLocation = () => nextFromSearch(window.location.search, window.location.origin);
const withNext = (url: string, next: string | null) => (next ? `${url}${url.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}` : url);

export function SignInPage() {
  const next = useMemo(nextFromLocation, []);
  return (
    <AuthShell mode="sign-in">
      <SignIn
        routing="path"
        path={signInPath}
        signUpUrl={withNext(signUpPath, next)}
        forceRedirectUrl={withNext(completePath, next)}
        signUpForceRedirectUrl={withNext(signUpCompletePath, next)}
        appearance={ClerkAppearance()}
      />
    </AuthShell>
  );
}

const isAccountType = (value: unknown): value is AccountType => accountOptions.some((option) => option.value === value);

export function SignUpPage() {
  const [, navigate] = useLocation();
  const { isLoaded, isSignedIn } = useClerkAuth();
  const [accountType, setAccountType] = useState<AccountType | null>(() => {
    const type = new URLSearchParams(window.location.search).get("type");
    return isAccountType(type) ? type : null;
  });
  // Coming back from Google, or reloading while waiting for the e-mail code, opens a Clerk step such as
  // /sign-up/sso-callback. The role was already sent to Clerk, so the form must continue instead of asking again.
  const [resumingStep, setResumingStep] = useState(() => window.location.pathname.startsWith(`${signUpPath}/`));
  const next = useMemo(nextFromLocation, []);
  const [schools, setSchools] = useState<Array<{ id: number; name: string; province: string }>>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const appearance = useMemo(() => ClerkAppearance(), []);

  // Someone who is already signed in has nothing to register: finish their account instead.
  const checkedSession = useRef(false);
  useEffect(() => {
    if (!isLoaded || checkedSession.current) return;
    checkedSession.current = true;
    if (isSignedIn && !resumingStep) window.location.replace(withNext(completePath, next));
  }, [isLoaded, isSignedIn, next, resumingStep]);

  useEffect(() => {
    if (!import.meta.env.DEV || accountType !== "school") return;
    let active = true;
    setSchoolsLoading(true);
    setSchoolsError("");
    fetch("/api/schools")
      .then(async response => {
        if (!response.ok) throw new Error("Không tải được danh sách trường.");
        return response.json() as Promise<Array<{ id: number; name: string; province?: string | null }>>;
      })
      .then(rows => {
        if (!active) return;
        setSchools(rows.filter(row => Number.isSafeInteger(row.id) && row.name).map(row => ({
          id: row.id,
          name: row.name,
          province: row.province || "Chưa cập nhật tỉnh/thành",
        })));
      })
      .catch(error => {
        if (active) setSchoolsError(error instanceof Error ? error.message : "Không tải được danh sách trường.");
      })
      .finally(() => {
        if (active) setSchoolsLoading(false);
      });
    return () => { active = false; };
  }, [accountType]);

  return (
    <AuthShell mode="sign-up">
      {!accountType && !resumingStep ? (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="mb-7">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#b17c21]">Bước 01 / 02</p>
            <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.055em] text-[#163b45] sm:text-[38px]">
              Bạn đang tìm điều gì?
            </h1>
            <p className="mt-3 max-w-[470px] text-[14px] leading-6 text-[#668087]">
              Chọn một vai trò để CareerConnect cá nhân hóa trải nghiệm dành riêng cho bạn.
            </p>
          </div>
          <AccountTypeGrid onSelect={(type) => { setAccountType(type); setSchoolId(""); }} />
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#e8dfc8] bg-[#fffaf0] px-4 py-3 text-[12px] leading-5 text-[#806629]">
            <UsersRound size={15} className="mt-0.5 shrink-0 text-[#b17c21]" />
            <span>Bạn có thể cập nhật thông tin hồ sơ chi tiết sau khi tạo tài khoản.</span>
          </div>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-right-2 duration-500">
          <button
            type="button"
            onClick={() => { setAccountType(null); setResumingStep(false); navigate("/sign-up"); }}
            className="mb-6 flex items-center gap-1.5 text-[12px] font-semibold text-[#668087] transition-colors hover:text-[#126c68]"
            data-testid="button-change-account-type"
          >
            ← Chọn lại vai trò
          </button>
          {import.meta.env.DEV && accountType === "school" && (
            <div className="mb-5 rounded-2xl border border-[#e8dfc8] bg-[#fffaf0] p-4">
              <label className="block text-sm font-semibold text-[#365962]" htmlFor="dev-school-select">
                Chọn trường để tự duyệt tài khoản development
              </label>
              <p className="mt-1 text-xs leading-5 text-[#806629]">
                Chỉ cấp quyền cho tài khoản đã đăng nhập và trường đã chọn. Tính năng này không hoạt động trên production.
              </p>
              <select
                id="dev-school-select"
                value={schoolId}
                onChange={event => setSchoolId(event.target.value)}
                disabled={schoolsLoading || schools.length === 0}
                className="mt-3 h-11 w-full rounded-xl border border-[#d9e4e1] bg-white px-3 text-sm text-[#163b45] outline-none focus:border-[#126c68]"
              >
                <option value="">{schoolsLoading ? "Đang tải danh sách trường..." : "Chọn trường"}</option>
                {schools.map(school => <option key={school.id} value={school.id}>{school.name} · {school.province}</option>)}
              </select>
              {schoolsError && <p className="mt-2 text-sm text-[#a24757]" role="alert">{schoolsError}</p>}
              {!schoolsLoading && !schoolsError && schools.length === 0 && <p className="mt-2 text-sm text-[#a24757]">Chưa có trường trong danh sách để duyệt.</p>}
            </div>
          )}
          {(!import.meta.env.DEV || accountType !== "school" || schoolId) ? (
            <SignUp
              routing="path"
              path={signUpPath}
              signInUrl={signInPath}
              unsafeMetadata={accountType ? {
                accountType,
                ...(import.meta.env.DEV && accountType === "school" ? { schoolId: Number(schoolId) } : {}),
              } : undefined}
              forceRedirectUrl={withNext(signUpCompletePath, next)}
              signInForceRedirectUrl={withNext(completePath, next)}
              appearance={appearance}
            />
          ) : (
            <div className="rounded-[22px] border border-[#dbe5e1] bg-[#fbfbf8] p-6 text-sm text-[#668087]">
              Chọn trường để tiếp tục đăng ký tài khoản nhà trường.
            </div>
          )}
        </div>
      )}
    </AuthShell>
  );
}

const ACCOUNT_DESTINATIONS: Record<AccountType, string> = {
  student: "/student",
  candidate: "/candidate",
  employer: "/employer",
  school: "/school-admin",
};

export function AuthCompletePage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { getToken } = useClerkAuth();
  const [completionError, setCompletionError] = useState("");
  const [isApprovingSchool, setIsApprovingSchool] = useState(false);
  const [needsSchoolSelection, setNeedsSchoolSelection] = useState(false);
  const [availableSchools, setAvailableSchools] = useState<Array<{ id: number; name: string; province: string }>>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  const [schoolChoice, setSchoolChoice] = useState("");
  const [selectedSchoolId, setSelectedSchoolId] = useState(0);
  const completionAttemptedFor = useRef("");
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [needsAccountType, setNeedsAccountType] = useState(false);
  const [savingAccountType, setSavingAccountType] = useState(false);

  useEffect(() => {
    const accountType = user?.unsafeMetadata.accountType;
    const metadataSchoolId = Number(user?.unsafeMetadata.schoolId);
    if (
      !import.meta.env.DEV || !isLoaded || !isSignedIn || !user ||
      accountType !== "school" ||
      Number.isSafeInteger(metadataSchoolId) && metadataSchoolId > 0
    ) return;
    let active = true;
    setSchoolsLoading(true);
    fetch("/api/schools")
      .then(async response => {
        if (!response.ok) throw new Error("Không tải được danh sách trường.");
        return response.json() as Promise<Array<{ id: number; name: string; province?: string | null }>>;
      })
      .then(rows => {
        if (active) setAvailableSchools(rows.filter(row => Number.isSafeInteger(row.id) && row.name).map(row => ({
          id: row.id,
          name: row.name,
          province: row.province || "Chưa cập nhật tỉnh/thành",
        })));
      })
      .catch(error => {
        if (active) setCompletionError(error instanceof Error ? error.message : "Không tải được danh sách trường.");
      })
      .finally(() => { if (active) setSchoolsLoading(false); });
    return () => { active = false; };
  }, [isLoaded, isSignedIn, user]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !user) {
      window.location.replace(signInPath);
      return;
    }

    const isSignUpFlow = isSignUpCompletion(window.location.search);
    const metadataSchoolId = Number(user.unsafeMetadata.schoolId);
    const schoolIdToApprove = Number.isSafeInteger(metadataSchoolId) && metadataSchoolId > 0
      ? metadataSchoolId
      : selectedSchoolId;
    const chosenType = isAccountType(user.unsafeMetadata.accountType) ? user.unsafeMetadata.accountType : null;
    if (import.meta.env.DEV && chosenType === "school" && schoolIdToApprove < 1) {
      setNeedsSchoolSelection(true);
      return;
    }
    const attempt = `${user.id}:${chosenType ?? ""}`;
    if (completionAttemptedFor.current === attempt) return;
    completionAttemptedFor.current = attempt;

    const complete = async () => {
      const token = await getToken();
      const authorization: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await fetch(appPath("/api/v2/me"), { credentials: "same-origin", headers: authorization }).catch(() => null);
      const body = await response?.json().catch(() => null) as (Partial<Me> & { error?: string }) | null | undefined;
      // The provider accepted the sign-in but this website did not: opening a portal would only show empty screens.
      if (!response?.ok) {
        setCompletionError(response?.status === 401
          ? "Website chưa xác nhận được phiên đăng nhập của bạn. Vui lòng thử lại; nếu vẫn lỗi, quản trị viên cần kiểm tra khóa Clerk trên máy chủ."
          : body?.error ?? "Không kết nối được máy chủ. Vui lòng thử lại.");
        return;
      }
      const me = body as Me;
      const next = safeNext(new URLSearchParams(window.location.search).get("next"));
      // Whether someone runs the platform is decided by the server, never by what the browser stored.
      const typedAccount = chosenType ?? (isAccountType(me.user.accountType) ? me.user.accountType : me.companies.length ? "employer" : null);
      if (!typedAccount && !me.isPlatformAdmin) {
        setNeedsAccountType(true);
        return;
      }
      let approvedSchool: { schoolId: number; schoolName: string } | null = null;
      if (import.meta.env.DEV && typedAccount === "school") {
        setIsApprovingSchool(true);
        try {
          const response = await fetch("/api/education/me/dev-school-approval", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json",
              ...authorization,
            },
            body: JSON.stringify({ schoolId: schoolIdToApprove }),
          });
          const body = await response.json().catch(() => ({}));
          if (
            !response.ok || body.approved !== true ||
            !Number.isSafeInteger(body.schoolId) || typeof body.schoolName !== "string"
          ) {
            throw new Error(typeof body.error === "string" ? body.error : "Không thể tự duyệt tài khoản trường.");
          }
          approvedSchool = { schoolId: body.schoolId, schoolName: body.schoolName };
          setNeedsSchoolSelection(false);
        } catch (error) {
          setCompletionError(error instanceof Error ? error.message : "Không thể tự duyệt tài khoản trường.");
          return;
        } finally {
          setIsApprovingSchool(false);
        }
      }
      const role = me.isPlatformAdmin
        ? "SUPER_ADMIN"
        : typedAccount === "student"
        ? "STUDENT"
        : typedAccount === "candidate"
          ? "CANDIDATE"
          : typedAccount === "employer"
            ? "EMPLOYER_ADMIN"
            : "SCHOOL_ADMIN";
      const email = user.primaryEmailAddress?.emailAddress ?? "";
      const fullName = user.fullName || email.split("@")[0] || "Thành viên CareerConnect";
      const authUser = {
        id: user.id,
        email,
        fullName,
        avatar: user.imageUrl || null,
        role,
        tenantType: me.isPlatformAdmin ? "PLATFORM" : typedAccount === "employer" ? "COMPANY" : typedAccount === "school" ? "SCHOOL" : null,
        tenantId: approvedSchool ? String(approvedSchool.schoolId) : null,
        tenantName: approvedSchool?.schoolName ?? null,
        permissions: [],
        ...(typedAccount === "student" || typedAccount === "candidate"
          ? { profileType: typedAccount }
          : {}),
      };
      localStorage.setItem("jc_auth_user", JSON.stringify(authUser));
      if (typedAccount === "employer" && isSignUpFlow) {
        trackEmployerRegistrationSubmitted();
      }
      if (typedAccount && typedAccount !== "school" && !me.user.accountType) {
        await fetch(appPath("/api/v2/me/onboarding"), {
          method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", ...authorization }, body: JSON.stringify({ accountType: typedAccount }),
        }).catch(() => undefined);
      }
      window.location.replace(appPath(next ?? (me.isPlatformAdmin || !typedAccount ? "/super-admin" : ACCOUNT_DESTINATIONS[typedAccount])));
    };
    void complete();
  }, [getToken, isLoaded, isSignedIn, retryAttempt, selectedSchoolId, user]);

  const chooseAccountType = async (accountType: AccountType) => {
    if (!user) return;
    setSavingAccountType(true);
    try {
      await user.update({ unsafeMetadata: { ...user.unsafeMetadata, accountType } });
      setNeedsAccountType(false);
    } catch {
      setCompletionError("Chưa lưu được vai trò. Vui lòng thử lại.");
    } finally {
      setSavingAccountType(false);
    }
  };

  return (
    <AuthShell mode="sign-in">
      <div className="rounded-[22px] border border-[#dbe5e1] bg-[#fbfbf8] p-8 text-center">
        {needsSchoolSelection && !completionError ? (
          <>
            <School className="mx-auto h-9 w-9 text-[#126c68]" />
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#163b45]">Chọn trường để hoàn tất quyền truy cập</h1>
            <p className="mt-2 text-sm leading-6 text-[#668087]">
              Tài khoản Clerk đã đăng nhập. Trong development, chọn một trường để tự duyệt membership; dữ liệu trường vẫn được bảo vệ bằng phiên đăng nhập này.
            </p>
            <select
              value={schoolChoice}
              onChange={event => setSchoolChoice(event.target.value)}
              disabled={schoolsLoading || availableSchools.length === 0}
              className="mt-5 h-11 w-full rounded-xl border border-[#d9e4e1] bg-white px-3 text-sm text-[#163b45]"
            >
              <option value="">{schoolsLoading ? "Đang tải danh sách trường..." : "Chọn trường"}</option>
              {availableSchools.map(school => <option key={school.id} value={school.id}>{school.name} · {school.province}</option>)}
            </select>
            {availableSchools.length === 0 && !schoolsLoading && <p className="mt-2 text-sm text-[#a24757]">Chưa có trường trong danh sách để duyệt.</p>}
            <button
              type="button"
              disabled={!schoolChoice || schoolsLoading}
              onClick={() => { setCompletionError(""); setNeedsSchoolSelection(false); setSelectedSchoolId(Number(schoolChoice)); }}
              className="mt-5 rounded-xl bg-[#126c68] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Duyệt tài khoản và vào portal
            </button>
          </>
        ) : completionError ? (
          <>
            <AlertCircle className="mx-auto h-9 w-9 text-[#a24757]" />
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#163b45]">Chưa thể hoàn tất tài khoản</h1>
            <p className="mt-2 text-sm leading-6 text-[#668087]" role="alert">{completionError}</p>
            <button type="button" onClick={() => { setCompletionError(""); completionAttemptedFor.current = ""; setNeedsAccountType(false); setRetryAttempt(value => value + 1); }} className="mt-5 rounded-xl bg-[#126c68] px-4 py-2.5 text-sm font-semibold text-white">
              Thử lại
            </button>
          </>
        ) : needsAccountType ? (
          <div data-testid="choose-account-type">
            <h1 className="font-display text-2xl font-semibold text-[#163b45]">Bạn dùng CareerConnect với vai trò nào?</h1>
            <p className="mb-6 mt-2 text-sm leading-6 text-[#668087]">Bạn đã đăng nhập. Chọn một vai trò để vào đúng không gian làm việc.</p>
            <AccountTypeGrid disabled={savingAccountType} onSelect={(type) => { void chooseAccountType(type); }} />
          </div>
        ) : (
          <>
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#b8d8d4] border-t-[#126c68]" />
            <h1 className="mt-5 font-display text-2xl font-semibold text-[#163b45]">{isApprovingSchool ? "Đang duyệt tài khoản trường" : "Đang hoàn tất tài khoản"}</h1>
            <p className="mt-2 text-sm text-[#668087]">{isApprovingSchool ? "Đang cấp quyền development cho đúng trường đã chọn." : "CareerConnect đang đưa bạn đến không gian phù hợp."}</p>
          </>
        )}
      </div>
    </AuthShell>
  );
}

export default SignInPage;