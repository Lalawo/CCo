import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useListCompanies } from "@workspace/api-client-react";
import {
  BadgeCheck, Bell, BellOff, Briefcase, Building2, CalendarDays, Check, ChevronDown, ExternalLink, Globe, Link2, MapPin, MessageSquareText,
  Navigation, Star, ThumbsUp, Users,
} from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CompanyCover, CompanyLogo } from "@/pages/Companies";
import { useCandidateActions, useCompanyReviews, useJobSearch, usePublicCompany, useSession } from "./api";
import { Empty, ErrorNote, Field, PostingCard, Spinner, formatDate, inputClass } from "./shared";

const STATUS_LABEL: Record<string, string> = { current: "Nhân viên hiện tại", former: "Nhân viên cũ", intern: "Thực tập sinh", interviewed: "Đã phỏng vấn" };

function Stars({ value, onChange, label }: { value: number; onChange?: (v: number) => void; label?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role={onChange ? "radiogroup" : "img"} aria-label={label ?? `${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) => onChange
        ? <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sao`} onClick={() => onChange(n)}><Star className={`h-6 w-6 ${n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} /></button>
        : <Star key={n} className={`h-4 w-4 ${n <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />)}
    </span>
  );
}

const SECTIONS = [
  { id: "viec-lam", label: "Việc làm" },
  { id: "gioi-thieu", label: "Giới thiệu" },
  { id: "van-phong", label: "Văn phòng" },
  { id: "danh-gia", label: "Đánh giá" },
] as const;
const JOBS_PREVIEW = 6;

function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string>(ids[0]);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-140px 0px -55% 0px" });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  });
  return active;
}

function websiteLabel(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

export default function CompanyPage() {
  const { id } = useParams<{ id: string }>();
  const companyId = /^\d+$/.test(id ?? "") ? Number(id) : 0;
  const company = usePublicCompany(companyId);
  const reviews = useCompanyReviews(companyId);
  const postings = useJobSearch({ companyId: companyId || undefined, pageSize: 20, sort: "newest" });
  const { isSignedIn } = useSession();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [location, navigate] = useLocation();
  const [writing, setWriting] = useState(false);
  const [showAllJobs, setShowAllJobs] = useState(false);
  const [copied, setCopied] = useState(false);
  const activeSection = useActiveSection(SECTIONS.map((s) => s.id));
  const industry = company.data?.industry;
  const related = useListCompanies(industry ? { industry, limit: 6 } : undefined, { query: { enabled: !!industry, queryKey: ["related-companies", industry] } });

  if (!companyId) return <PublicLayout><div className="container mx-auto px-4 py-16"><Empty title="Không tìm thấy doanh nghiệp" action={<Button asChild size="sm"><Link href="/doanh-nghiep">Xem danh sách doanh nghiệp</Link></Button>} /></div></PublicLayout>;
  if (company.isLoading) return <PublicLayout><div className="container mx-auto px-4 py-16"><Spinner /></div></PublicLayout>;
  if (company.isError || !company.data) return <PublicLayout><div className="container mx-auto px-4 py-16"><ErrorNote error={company.error} onRetry={() => company.refetch()} /><p className="mt-4 text-center"><Link href="/doanh-nghiep" className="text-sm font-semibold text-[#bd1e49] underline">Về danh sách doanh nghiệp</Link></p></div></PublicLayout>;
  const c = company.data;
  const signIn = () => navigate(`/sign-in?redirect_url=${encodeURIComponent(location)}`);
  const following = c.viewer?.following ?? false;
  const jobs = postings.data?.items ?? [];
  const visibleJobs = showAllJobs ? jobs : jobs.slice(0, JOBS_PREVIEW);
  const relatedCompanies = (related.data ?? []).filter((item) => item.id !== c.id).slice(0, 5);
  const pageUrl = typeof window !== "undefined" ? window.location.href : "";
  const mapQuery = encodeURIComponent([c.address, c.province].filter(Boolean).join(", ") || c.name);

  function toggleFollow() {
    if (!isSignedIn) return signIn();
    actions.follow.mutate({ companyId, following: !following }, {
      onSuccess: () => toast({ title: following ? "Đã bỏ theo dõi" : `Đang theo dõi ${c.name}`, description: following ? undefined : "Bạn sẽ nhận thông báo khi doanh nghiệp đăng tin mới." }),
      onError: (e) => toast({ title: "Không thực hiện được", description: e.message, variant: "destructive" }),
    });
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(pageUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { toast({ title: "Không sao chép được liên kết", variant: "destructive" }); }
  }
  const sectionCount: Record<string, number | undefined> = { "viec-lam": c.openPostings, "danh-gia": c.reviewCount };

  return (
    <PublicLayout>
      <div className="bg-slate-50 pb-16">
        <div className="container mx-auto max-w-6xl px-0 sm:px-4 sm:pt-5">
          <CompanyCover src={c.coverImage} className="h-44 sm:rounded-t-2xl md:h-64" />
          <header className="relative border-x border-b border-slate-200 bg-white px-4 pb-5 pt-14 sm:rounded-b-2xl sm:px-6 md:pt-5">
            <CompanyLogo src={c.logo} name={c.name} className="absolute -top-12 left-4 h-24 w-24 rounded-2xl border-4 border-white sm:left-6 md:h-28 md:w-28 md:-top-14" />
            <div className="flex flex-wrap items-start gap-4 md:pl-32">
              <div className="min-w-0 basis-full md:basis-0 md:flex-1">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#172235] md:text-3xl">{c.name}</h1>
                <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{c.province}</span>
                  <span className="inline-flex items-center gap-1.5"><Building2 className="h-4 w-4 text-slate-400" />{c.industry}</span>
                  {c.size && <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-slate-400" />{c.size} nhân sự</span>}
                  {c.verified && <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700"><BadgeCheck className="h-4 w-4" />Đã xác minh</span>}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right text-sm leading-tight"><p className="font-bold text-slate-900">{c.followers.toLocaleString("vi-VN")}</p><p className="text-slate-500">người theo dõi</p></div>
                <Button onClick={toggleFollow} variant={following ? "outline" : "default"} disabled={actions.follow.isPending} aria-pressed={following}
                  className={following ? "rounded-xl" : "rounded-xl bg-[#bd1e49] px-5 text-white hover:bg-[#a3183e]"}>
                  {following ? <><BellOff className="mr-1.5 h-4 w-4" />Đang theo dõi</> : <><Bell className="mr-1.5 h-4 w-4" />Theo dõi</>}
                </Button>
              </div>
            </div>
          </header>

          <nav aria-label="Các mục của trang doanh nghiệp" className="sticky top-[64px] z-20 mt-4 border-y border-slate-200 bg-white/95 backdrop-blur sm:rounded-2xl sm:border">
            <div className="flex overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SECTIONS.map((section) => <a key={section.id} href={`#${section.id}`} aria-current={activeSection === section.id ? "true" : undefined}
                className={`shrink-0 border-b-2 px-4 py-3.5 text-sm font-semibold transition-colors ${activeSection === section.id ? "border-[#bd1e49] text-[#bd1e49]" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
                {section.label}{sectionCount[section.id] != null && <span className="ml-1 text-slate-400">({sectionCount[section.id]})</span>}
              </a>)}
            </div>
          </nav>

          <div className="mt-5 grid gap-5 px-4 sm:px-0 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-5">
              <section id="viec-lam" className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                <h2 className="mb-4 text-lg font-extrabold text-slate-900 md:text-xl">{c.openPostings > 0 ? <>Có <span className="text-[#bd1e49]">{c.openPostings.toLocaleString("vi-VN")}</span> việc đang tuyển</> : "Việc đang tuyển"}</h2>
                {postings.isLoading ? <Spinner /> : postings.isError ? <ErrorNote error={postings.error} onRetry={() => postings.refetch()} /> : !jobs.length
                  ? <Empty title="Doanh nghiệp chưa có tin đang tuyển" hint="Bấm Theo dõi để nhận thông báo ngay khi có tin mới." />
                  : <>
                    <div className="space-y-3">{visibleJobs.map((p) => <PostingCard key={p.publicId} posting={p} />)}</div>
                    {jobs.length > JOBS_PREVIEW && <div className="mt-4 text-center"><Button variant="ghost" onClick={() => setShowAllJobs(!showAllJobs)} className="text-[#bd1e49] hover:bg-[#fdecef] hover:text-[#bd1e49]">{showAllJobs ? "Thu gọn" : `Xem thêm ${jobs.length - JOBS_PREVIEW} việc làm`}<ChevronDown className={`ml-1 h-4 w-4 transition-transform ${showAllJobs ? "rotate-180" : ""}`} /></Button></div>}
                    {c.openPostings > jobs.length && <p className="mt-3 text-center text-sm"><Link href={`/viec-lam?cong-ty=${c.id}`} className="font-semibold text-[#bd1e49] hover:underline">Xem toàn bộ {c.openPostings} việc làm</Link></p>}
                  </>}
              </section>

              <section id="gioi-thieu" className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                <h2 className="mb-3 text-lg font-extrabold text-slate-900 md:text-xl">Giới thiệu về {c.name}</h2>
                {c.description?.trim() ? <p className="whitespace-pre-line text-[15px] leading-7 text-slate-700">{c.description}</p> : <p className="text-sm text-slate-500">Doanh nghiệp chưa cập nhật phần giới thiệu.</p>}
              </section>

              <section id="van-phong" className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                <h2 className="mb-4 text-lg font-extrabold text-slate-900 md:text-xl">Văn phòng</h2>
                <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex min-w-0 gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fdecef] text-[#bd1e49]"><MapPin className="h-5 w-5" /></span>
                    <div className="min-w-0"><p className="font-semibold text-slate-900">{c.province}</p><p className="text-sm text-slate-600">{c.address || "Doanh nghiệp chưa cập nhật địa chỉ chi tiết."}</p></div>
                  </div>
                  <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:border-[#bd1e49] hover:text-[#bd1e49]"><Navigation className="h-4 w-4" />Xem bản đồ</a>
                </div>
              </section>

              <section id="danh-gia" className="scroll-mt-32 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                <h2 className="text-lg font-extrabold text-slate-900 md:text-xl">Đánh giá từ người lao động</h2>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                  <div>
                    {reviews.data?.summary.count ? <>
                      <p className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">{reviews.data.summary.average?.toFixed(1)}<Stars value={reviews.data.summary.average ?? 0} /></p>
                      <p className="text-sm text-slate-600">{reviews.data.summary.count} đánh giá{reviews.data.summary.recommendPercent != null ? ` · ${reviews.data.summary.recommendPercent}% khuyên bạn bè làm việc tại đây` : ""}</p>
                    </> : <p className="text-sm text-slate-600">Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ.</p>}
                    <p className="mt-1 text-xs text-slate-500">Đánh giá ẩn danh và được kiểm duyệt trước khi hiển thị.</p>
                  </div>
                  {c.viewer?.reviewStatus === "pending" ? <span className="text-sm text-amber-700">Đánh giá của bạn đang chờ duyệt</span>
                    : c.viewer?.reviewStatus ? <span className="text-sm text-slate-500">Bạn đã đánh giá doanh nghiệp này</span>
                    : <Button variant="outline" onClick={() => (isSignedIn ? setWriting(!writing) : signIn())}><MessageSquareText className="mr-1.5 h-4 w-4" />Viết đánh giá</Button>}
                </div>
                {writing && <ReviewForm companyId={companyId} onDone={() => setWriting(false)} />}
                {reviews.data?.items.map((r) => (
                  <article key={r.id} className="border-t border-slate-100 pt-4">
                    <p className="flex flex-wrap items-center gap-2 text-sm"><Stars value={r.ratingOverall} /><span className="font-semibold text-slate-900">{r.jobTitle || STATUS_LABEL[r.employmentStatus]}</span><span className="text-slate-500">{r.jobTitle ? `${STATUS_LABEL[r.employmentStatus]} · ` : ""}{formatDate(r.createdAt)}</span></p>
                    <p className="mt-2 text-sm text-slate-700"><span className="font-semibold text-emerald-700">Điểm tốt: </span>{r.pros}</p>
                    <p className="mt-1 text-sm text-slate-700"><span className="font-semibold text-red-700">Cần cải thiện: </span>{r.cons}</p>
                    {r.recommend && <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><ThumbsUp className="h-3.5 w-3.5" />Khuyên bạn bè làm việc tại đây</p>}
                  </article>
                ))}
              </section>
            </div>

            <aside className="space-y-5 lg:sticky lg:top-[136px] lg:self-start">
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="mb-4 font-bold text-slate-900">Thông tin chung</h2>
                <dl className="space-y-3.5 text-sm">
                  <InfoRow icon={Building2} label="Lĩnh vực" value={c.industry} />
                  <InfoRow icon={Users} label="Quy mô" value={c.size ? `${c.size} nhân sự` : null} />
                  <InfoRow icon={CalendarDays} label="Năm thành lập" value={c.establishedYear} />
                  <InfoRow icon={MapPin} label="Trụ sở" value={c.address || c.province} />
                  <InfoRow icon={Globe} label="Website" value={c.website ? <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-medium text-[#bd1e49] hover:underline">{websiteLabel(c.website)}<ExternalLink className="h-3.5 w-3.5" /></a> : null} />
                </dl>
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
                  <Stat label="Việc đang tuyển" value={c.openPostings.toLocaleString("vi-VN")} />
                  <Stat label="Đánh giá" value={c.reviewAverage != null ? <span className="inline-flex items-center gap-1">{c.reviewAverage.toFixed(1)}<Star className="h-4 w-4 fill-amber-400 text-amber-400" /></span> : "—"} />
                  <Stat label={`Xem hồ sơ trong ${c.responseRate?.windowDays ?? 7} ngày`} value={c.responseRate ? `${c.responseRate.percent}%` : "—"} />
                </div>
                {!c.responseRate && <p className="mt-2 text-center text-xs text-slate-400">Tỷ lệ xem hồ sơ hiện chưa đủ dữ liệu.</p>}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="mb-3 font-bold text-slate-900">Chia sẻ doanh nghiệp</h2>
                <div className="flex flex-wrap gap-2">
                  <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-[#1877f2] hover:text-[#1877f2]">Facebook</a>
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-[#0a66c2] hover:text-[#0a66c2]">LinkedIn</a>
                  <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-[#bd1e49] hover:text-[#bd1e49]">{copied ? <><Check className="h-4 w-4" />Đã sao chép</> : <><Link2 className="h-4 w-4" />Sao chép liên kết</>}</button>
                </div>
              </section>

              {!!relatedCompanies.length && <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="mb-3 font-bold text-slate-900">Doanh nghiệp cùng lĩnh vực</h2>
                <ul className="space-y-3">
                  {relatedCompanies.map((item) => <li key={item.id}>
                    <Link href={`/doanh-nghiep/${item.id}`} className="group flex items-center gap-3">
                      <CompanyLogo src={item.logo} name={item.name} className="h-12 w-12" />
                      <span className="min-w-0"><span className="line-clamp-1 text-sm font-semibold text-slate-900 group-hover:text-[#bd1e49]">{item.name}</span><span className="flex items-center gap-1 text-xs text-slate-500"><Briefcase className="h-3 w-3" />{item.openJobCount ? `${item.openJobCount} việc làm` : item.province}</span></span>
                    </Link>
                  </li>)}
                </ul>
                <Link href={`/doanh-nghiep?industry=${encodeURIComponent(c.industry)}`} className="mt-4 block text-sm font-semibold text-[#bd1e49] hover:underline">Xem thêm doanh nghiệp {c.industry}</Link>
              </section>}
            </aside>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: React.ReactNode }) {
  return <div className="flex gap-3"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><div className="min-w-0"><dt className="text-slate-500">{label}</dt><dd className="break-words font-medium text-slate-900">{value || <span className="font-normal text-slate-400">Chưa cập nhật</span>}</dd></div></div>;
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><p className="text-lg font-extrabold text-slate-900">{value}</p><p className="text-[11px] leading-tight text-slate-500">{label}</p></div>;
}

function ReviewForm({ companyId, onDone }: { companyId: number; onDone: () => void }) {
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [form, setForm] = useState({ employmentStatus: "current", jobTitle: "", ratingOverall: 0, ratingSalary: 0, ratingCulture: 0, ratingManagement: 0, pros: "", cons: "", recommend: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problems: Record<string, string> = {};
    if (!form.ratingOverall) problems.ratingOverall = "Chọn số sao đánh giá chung.";
    if (form.pros.trim().length < 20) problems.pros = "Viết tối thiểu 20 ký tự.";
    if (form.cons.trim().length < 20) problems.cons = "Viết tối thiểu 20 ký tự.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    actions.review.mutate({ companyId, body: {
      employmentStatus: form.employmentStatus, jobTitle: form.jobTitle.trim() || null, ratingOverall: form.ratingOverall,
      ratingSalary: form.ratingSalary || null, ratingCulture: form.ratingCulture || null, ratingManagement: form.ratingManagement || null,
      pros: form.pros.trim(), cons: form.cons.trim(), recommend: form.recommend === "" ? null : form.recommend === "yes",
    } }, {
      onSuccess: () => { toast({ title: "Đã gửi đánh giá", description: "Đánh giá sẽ hiển thị sau khi được kiểm duyệt." }); onDone(); },
      onError: (err) => toast({ title: "Không gửi được đánh giá", description: err.message, variant: "destructive" }),
    });
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5" noValidate>
      <h3 className="font-bold text-slate-900">Đánh giá của bạn</h3>
      <p className="text-sm text-slate-500">Tên của bạn không hiển thị. Hãy viết trung thực, không nêu tên cá nhân hay thông tin mật.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Bạn là" required><select className={inputClass} value={form.employmentStatus} onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })}>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Vị trí"><input className={inputClass} maxLength={120} value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} placeholder="VD: Nhân viên kinh doanh" /></Field>
      </div>
      <Field label="Đánh giá chung" required error={errors.ratingOverall}><Stars value={form.ratingOverall} onChange={(v) => setForm({ ...form, ratingOverall: v })} label="Đánh giá chung" /></Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Lương, phúc lợi"><Stars value={form.ratingSalary} onChange={(v) => setForm({ ...form, ratingSalary: v })} label="Lương, phúc lợi" /></Field>
        <Field label="Văn hóa"><Stars value={form.ratingCulture} onChange={(v) => setForm({ ...form, ratingCulture: v })} label="Văn hóa" /></Field>
        <Field label="Quản lý"><Stars value={form.ratingManagement} onChange={(v) => setForm({ ...form, ratingManagement: v })} label="Quản lý" /></Field>
      </div>
      <Field label="Điểm tốt" required error={errors.pros}><textarea rows={3} maxLength={3000} className={inputClass} value={form.pros} onChange={(e) => setForm({ ...form, pros: e.target.value })} /></Field>
      <Field label="Cần cải thiện" required error={errors.cons}><textarea rows={3} maxLength={3000} className={inputClass} value={form.cons} onChange={(e) => setForm({ ...form, cons: e.target.value })} /></Field>
      <Field label="Bạn có khuyên bạn bè làm việc tại đây không?"><select className={`${inputClass} max-w-xs`} value={form.recommend} onChange={(e) => setForm({ ...form, recommend: e.target.value })}><option value="">Không trả lời</option><option value="yes">Có</option><option value="no">Không</option></select></Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onDone}>Hủy</Button><Button type="submit" disabled={actions.review.isPending}>{actions.review.isPending ? "Đang gửi…" : "Gửi đánh giá"}</Button></div>
    </form>
  );
}
