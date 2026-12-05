import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Bookmark, Briefcase, Building2, CalendarClock, CheckCircle2, ExternalLink, Eye, MapPin, Send, Share2, Users, Wallet } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ApiError, api, useCandidateActions, usePosting, useResumes, useSession, type Kind, type PostingDetail } from "./api";
import { EMPLOYMENT_LABEL, Empty, ErrorNote, LEVEL_LABEL, Logo, PostingCard, Spinner, StageBadge, WORK_MODE_LABEL, formatDate, formatSalary, inputClass, postingHref, usePortalHref } from "./shared";

const SITE = "https://careerconnect.vn";

/** schema.org JobPosting so the page is eligible for Google for Jobs. */
function jobPostingJsonLd(p: PostingDetail) {
  const employment: Record<string, string> = { full_time: "FULL_TIME", part_time: "PART_TIME", contract: "CONTRACTOR", freelance: "CONTRACTOR", internship: "INTERN", seasonal: "TEMPORARY" };
  return {
    "@context": "https://schema.org", "@type": "JobPosting", title: p.title,
    description: `${p.description}\n\n${p.requirements}${p.benefits ? `\n\n${p.benefits}` : ""}`,
    datePosted: p.publishedAt ?? undefined, validThrough: p.expiresAt ?? undefined, employmentType: employment[p.employmentType],
    identifier: { "@type": "PropertyValue", name: "CareerConnect", value: p.publicId },
    hiringOrganization: { "@type": "Organization", name: p.companyName ?? p.schoolName, sameAs: p.companyWebsite ?? undefined, logo: p.companyLogo ?? undefined },
    jobLocation: p.provinceName ? { "@type": "Place", address: { "@type": "PostalAddress", streetAddress: p.address ?? undefined, addressRegion: p.provinceName, addressCountry: "VN" } } : undefined,
    jobLocationType: p.workMode === "remote" ? "TELECOMMUTE" : undefined,
    applicantLocationRequirements: p.workMode === "remote" ? { "@type": "Country", name: "VN" } : undefined,
    baseSalary: p.salaryMin || p.salaryMax ? { "@type": "MonetaryAmount", currency: "VND", value: { "@type": "QuantitativeValue", minValue: p.salaryMin ?? undefined, maxValue: p.salaryMax ?? undefined, unitText: "MONTH" } } : undefined,
    directApply: true,
  };
}

function useSeo(posting: PostingDetail | undefined) {
  useEffect(() => {
    if (!posting) return;
    const previous = document.title;
    document.title = `${posting.title} – ${posting.companyName ?? posting.schoolName ?? "CareerConnect"} | CareerConnect.vn`;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(jobPostingJsonLd(posting));
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = `${SITE}${postingHref(posting)}`;
    document.head.append(script, canonical);
    return () => { document.title = previous; script.remove(); canonical.remove(); };
  }, [posting]);
}

function Block({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-2 text-base font-bold text-slate-900">{title}</h2>
      {/* Rendered as text (never as HTML) so employer-supplied content cannot inject markup. */}
      <div className="whitespace-pre-line text-sm leading-7 text-slate-700">{text}</div>
    </section>
  );
}

export default function JobPostingPage({ kind = "job" }: { kind?: Kind }) {
  const { id = "" } = useParams<{ id: string }>();
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const isLegacyId = /^\d+$/.test(id);
  // Old numeric links (/viec-lam/123) are forwarded to the new slug URL.
  const legacy = useQuery({ queryKey: ["v2", "legacy", kind, id], queryFn: () => api<{ slug: string }>(`/job-postings/legacy/${kind}/${id}`), enabled: isLegacyId, retry: false });
  useEffect(() => { if (legacy.data) navigate(`/${kind === "internship" ? "thuc-tap" : "viec-lam"}/${legacy.data.slug}`, { replace: true }); }, [legacy.data, kind, navigate]);

  const query = usePosting(isLegacyId ? "" : id);
  const posting = query.data;
  useSeo(posting);
  const { isSignedIn } = useSession();
  const ph = usePortalHref();
  const resumes = useResumes();
  const actions = useCandidateActions();
  const [applyOpen, setApplyOpen] = useState(false);
  const [resumeId, setResumeId] = useState<number | null>(null);
  const [coverLetter, setCoverLetter] = useState("");

  const listHref = kind === "internship" ? "/thuc-tap" : "/viec-lam";
  if (isLegacyId ? legacy.isLoading || !!legacy.data : query.isLoading) return <PublicLayout><Spinner /></PublicLayout>;
  if (!posting) {
    const notFound = (legacy.error ?? query.error) instanceof ApiError && ((legacy.error ?? query.error) as ApiError).status === 404;
    return (
      <PublicLayout><div className="mx-auto max-w-3xl px-4 py-12">
        {notFound
          ? <Empty title="Tin tuyển dụng không còn hiển thị" hint="Tin có thể đã hết hạn hoặc nhà tuyển dụng đã đóng tin." action={<Button asChild><Link href={listHref}>Xem việc làm khác</Link></Button>} />
          : <ErrorNote error={legacy.error ?? query.error} onRetry={() => query.refetch()} />}
      </div></PublicLayout>
    );
  }

  const owner = posting.companyName ?? posting.schoolName ?? "Đơn vị tuyển dụng";
  const application = posting.viewer?.application ?? null;
  const saved = posting.viewer?.saved ?? false;
  const signIn = () => navigate(`/sign-in?redirect_url=${encodeURIComponent(location)}`);

  function openApply() {
    if (!isSignedIn) return signIn();
    setResumeId(resumes.data?.find((r) => r.isDefault)?.id ?? resumes.data?.[0]?.id ?? null);
    setApplyOpen(true);
  }
  function submit() {
    actions.apply.mutate({ publicId: posting!.publicId, resumeId, coverLetter }, {
      onSuccess: () => { setApplyOpen(false); toast({ title: "Đã gửi hồ sơ ứng tuyển", description: "Theo dõi trạng thái tại mục Việc đã ứng tuyển." }); },
      onError: (e) => toast({ title: "Chưa gửi được hồ sơ", description: e.message, variant: "destructive" }),
    });
  }
  async function share() {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title: posting!.title, url }).catch(() => undefined);
    else { await navigator.clipboard.writeText(url); toast({ title: "Đã sao chép liên kết" }); }
  }

  const facts: [typeof Wallet, string, string][] = [
    [Wallet, "Mức lương", formatSalary(posting)],
    [MapPin, "Địa điểm", [posting.address, posting.provinceName].filter(Boolean).join(", ") || "Chưa cập nhật"],
    [Briefcase, "Hình thức", `${EMPLOYMENT_LABEL[posting.employmentType]} · ${WORK_MODE_LABEL[posting.workMode]}`],
    [Users, "Cấp bậc", posting.level ? LEVEL_LABEL[posting.level] : "Không yêu cầu"],
    [CalendarClock, "Hạn nộp hồ sơ", posting.expiresAt ? formatDate(posting.expiresAt) : "Đến khi tuyển đủ"],
    [Eye, "Kinh nghiệm", posting.minYearsExperience ? `Từ ${posting.minYearsExperience} năm` : "Không yêu cầu"],
  ];

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <nav className="mb-4 text-xs text-slate-500" aria-label="Đường dẫn">
          <Link href="/" className="hover:underline">Trang chủ</Link> / <Link href={listHref} className="hover:underline">{kind === "internship" ? "Thực tập" : "Việc làm"}</Link>
          {posting.industryName && <> / <Link href={`${listHref}?nganh=${posting.industryId}`} className="hover:underline">{posting.industryName}</Link></>}
        </nav>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <header className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex gap-4">
                <Logo src={posting.companyLogo ?? posting.schoolLogo} name={owner} school={!posting.companyName} />
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-2xl font-extrabold leading-snug tracking-tight text-[#172235]">{posting.title}</h1>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
                    {posting.companyId ? <Link href={`/doanh-nghiep/${posting.companyId}`} className="font-medium hover:underline">{owner}</Link> : owner}
                    {posting.companyVerified && <span className="inline-flex items-center gap-1 text-xs text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" />Doanh nghiệp đã xác minh</span>}
                  </p>
                </div>
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {facts.map(([Icon, label, value]) => (
                  <div key={label} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#f9edf0] text-[#bd1e49]"><Icon className="h-4 w-4" /></span>
                    <div><dt className="text-xs text-slate-500">{label}</dt><dd className="text-sm font-semibold text-slate-800">{value}</dd></div>
                  </div>
                ))}
              </dl>
              {posting.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {posting.skills.map((s) => <Link key={s.id} href={`${listHref}?q=${encodeURIComponent(s.name)}`}><Badge variant="secondary" className="font-normal hover:bg-slate-200">{s.name}</Badge></Link>)}
                </div>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {application
                  ? <Button asChild variant="outline"><Link href={ph("/candidate/applied-jobs")}><CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-600" />Đã ứng tuyển · xem trạng thái</Link></Button>
                  : <Button onClick={openApply} className="bg-[#bd1e49] px-6 font-bold hover:bg-[#a91840]"><Send className="mr-1.5 h-4 w-4" />Ứng tuyển ngay</Button>}
                <Button variant="outline" aria-pressed={saved} onClick={() => (isSignedIn ? actions.toggleSaved.mutate({ publicId: posting.publicId, saved: !saved }) : signIn())}>
                  <Bookmark className="mr-1.5 h-4 w-4" fill={saved ? "currentColor" : "none"} />{saved ? "Đã lưu" : "Lưu tin"}
                </Button>
                <Button variant="ghost" onClick={share}><Share2 className="mr-1.5 h-4 w-4" />Chia sẻ</Button>
                {application && <StageBadge stage={application.stage} />}
                <span className="ml-auto text-xs text-slate-500">{posting.applyCount} lượt ứng tuyển · {posting.viewCount} lượt xem</span>
              </div>
            </header>

            <Block title="Mô tả công việc" text={posting.description} />
            <Block title="Yêu cầu ứng viên" text={posting.requirements} />
            <Block title="Quyền lợi" text={posting.benefits} />
            {posting.source === "crawler" && posting.sourceUrl && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Tin được tổng hợp từ nguồn bên ngoài. <a href={posting.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-semibold underline">Xem tin gốc<ExternalLink className="h-3 w-3" /></a>
              </p>
            )}
            <p className="text-xs text-slate-500">Cảnh báo an toàn: nhà tuyển dụng hợp pháp không yêu cầu ứng viên đặt cọc hay nộp phí. Nếu thấy dấu hiệu bất thường, hãy dừng lại và báo cho CareerConnect.</p>
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900"><Building2 className="h-4 w-4" />Về {posting.companyName ? "doanh nghiệp" : "đơn vị tuyển dụng"}</h2>
              <p className="font-semibold text-slate-800">{owner}</p>
              {posting.companySize && <p className="mt-1 text-xs text-slate-500">Quy mô: {posting.companySize}</p>}
              {posting.companyDescription && <p className="mt-2 line-clamp-5 text-sm text-slate-600">{posting.companyDescription}</p>}
              {posting.companyId && <Button asChild variant="outline" size="sm" className="mt-3 w-full"><Link href={`/doanh-nghiep/${posting.companyId}`}>Xem trang công ty & đánh giá</Link></Button>}
              {posting.companyId && <Button asChild variant="ghost" size="sm" className="mt-1 w-full"><Link href={`${listHref}?cong-ty=${posting.companyId}`}>Tất cả tin của công ty</Link></Button>}
            </section>
            {posting.similar.length > 0 && (
              <section>
                <h2 className="mb-2 text-sm font-bold text-slate-900">Việc làm tương tự</h2>
                <div className="space-y-2">{posting.similar.map((s) => <PostingCard key={s.publicId} posting={s} />)}</div>
              </section>
            )}
          </aside>
        </div>
      </div>

      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ứng tuyển: {posting.title}</DialogTitle>
            <DialogDescription>{owner} sẽ nhận được CV và thư giới thiệu của bạn.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Chọn CV</p>
              {resumes.isLoading ? <Spinner /> : resumes.data && resumes.data.length > 0 ? (
                <div className="space-y-1.5">
                  {resumes.data.map((r) => (
                    <label key={r.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-sm ${resumeId === r.id ? "border-[#bd1e49] bg-[#f9edf0]/40" : "border-slate-200"}`}>
                      <input type="radio" name="resume" checked={resumeId === r.id} onChange={() => setResumeId(r.id)} />
                      <span className="flex-1 font-medium">{r.title}</span>{r.isDefault && <Badge variant="secondary">Mặc định</Badge>}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  Bạn chưa có CV. Hệ thống sẽ gửi thông tin từ hồ sơ cá nhân. <Link href={ph("/candidate/cv")} className="font-semibold underline">Tạo CV</Link> hoặc <Link href={ph("/candidate/profile")} className="font-semibold underline">hoàn thiện hồ sơ</Link> để tăng cơ hội.
                </p>
              )}
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Thư giới thiệu (không bắt buộc)</span>
              <textarea value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} maxLength={4000} rows={5} className={inputClass} placeholder="Vì sao bạn phù hợp với vị trí này?" />
              <span className="mt-1 block text-right text-xs text-slate-400">{coverLetter.length}/4000</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApplyOpen(false)}>Hủy</Button>
            <Button onClick={submit} disabled={actions.apply.isPending} className="bg-[#bd1e49] hover:bg-[#a91840]">{actions.apply.isPending ? "Đang gửi…" : "Gửi hồ sơ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PublicLayout>
  );
}
