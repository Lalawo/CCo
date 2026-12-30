import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, CalendarX2, Gift, Bookmark, Briefcase, Building2, CalendarClock, CheckCircle2, ExternalLink, Eye, MapPin, Send, Share2, ShieldAlert, UserPlus, Users, Wallet } from "lucide-react";
import { DetailHero, DetailLayout, DetailSection, DetailText, FactList, MobileActionBar, SideCard, heroPrimary, heroSecondary } from "@/components/public/Detail";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { InternshipPostingDetails } from "./InternshipPostingDetails";
import { BenefitTiles } from "./benefits";
import { shareSource, useShareVisit } from "./social";
import { track } from "./tracking";
import { ReportPosting, UploadCvButton, fileSize } from "./workflows";
import { ApiError, api, useCandidateActions, usePosting, useResumes, useSession, type Kind, type PostingDetail } from "./api";
import { EMPLOYMENT_LABEL, Empty, ErrorNote, LEVEL_LABEL, Logo, PostingCard, SampleNotice, Spinner, StageBadge, WORK_MODE_LABEL, formatDate, formatSalary, inputClass, postingHref, usePortalHref } from "./shared";

/** The address people are on, so previews and Google point at the site that is really running. */
const SITE = window.location.origin;

/** schema.org JobPosting so the page is eligible for Google for Jobs. */
function jobPostingJsonLd(p: PostingDetail) {
  const employment: Record<string, string> = { full_time: "FULL_TIME", part_time: "PART_TIME", contract: "CONTRACTOR", freelance: "CONTRACTOR", internship: "INTERN", seasonal: "TEMPORARY" };
  return {
    "@context": "https://schema.org", "@type": "JobPosting", title: p.title,
    description: `${p.description}\n\n${p.requirements}${p.benefits ? `\n\n${p.benefits}` : ""}`,
    datePosted: p.publishedAt ?? undefined, validThrough: p.expiresAt ?? undefined, employmentType: employment[p.employmentType],
    identifier: { "@type": "PropertyValue", name: "CareerConnect", value: p.publicId },
    hiringOrganization: { "@type": "Organization", name: p.companyName ?? p.schoolName, sameAs: p.companyWebsite ?? undefined, logo: p.companyLogo ? new URL(p.companyLogo, SITE).href : undefined },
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
    if (posting.isSample || posting.expired) {
      // Sample and expired postings must not reach search engines as open vacancies.
      const robots = document.createElement("meta");
      robots.name = "robots";
      robots.content = "noindex";
      document.head.append(robots);
      return () => { document.title = previous; robots.remove(); };
    }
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
  useShareVisit(posting?.publicId);
  useEffect(() => { if (posting?.publicId) track("job_view", posting.publicId); }, [posting?.publicId]);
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
          ? <Empty title="Tin tuyển dụng không còn hiển thị" hint="Nhà tuyển dụng có thể đã đóng hoặc gỡ tin này." action={<Button asChild><Link href={listHref}>Xem việc làm khác</Link></Button>} />
          : <ErrorNote error={legacy.error ?? query.error} onRetry={() => query.refetch()} />}
      </div></PublicLayout>
    );
  }

  const owner = posting.companyName ?? posting.schoolName ?? "Đơn vị tuyển dụng";
  const application = posting.viewer?.application ?? null;
  const saved = posting.viewer?.saved ?? false;
  const expired = posting.expired;
  const deadline = !posting.expiresAt ? (expired ? "Đã hết hạn" : "Đến khi tuyển đủ") : `${formatDate(posting.expiresAt)}${expired ? " (đã hết hạn)" : ""}`;
  const dimmed = expired ? "opacity-60" : "";
  const signIn = () => navigate(`/sign-in?redirect_url=${encodeURIComponent(location)}`);

  function openApply() {
    track("apply_click", posting!.publicId);
    if (!isSignedIn) return signIn();
    setResumeId(resumes.data?.find((r) => r.isDefault)?.id ?? resumes.data?.[0]?.id ?? null);
    setApplyOpen(true);
  }
  function submit() {
    actions.apply.mutate({ publicId: posting!.publicId, resumeId, coverLetter, source: shareSource() }, {
      onSuccess: () => { setApplyOpen(false); toast({ title: "Đã gửi hồ sơ ứng tuyển", description: "Theo dõi trạng thái tại mục Việc đã ứng tuyển." }); },
      onError: (e) => toast({ title: "Chưa gửi được hồ sơ", description: e.message, variant: "destructive" }),
    });
  }
  async function share() {
    const url = window.location.href;
    track("job_share", posting!.publicId);
    if (navigator.share) await navigator.share({ title: posting!.title, url }).catch(() => undefined);
    else { await navigator.clipboard.writeText(url); toast({ title: "Đã sao chép liên kết" }); }
  }

  const facts: [typeof Wallet, string, string][] = [
    [Wallet, "Mức lương", formatSalary(posting)],
    [MapPin, "Địa điểm", [posting.address, posting.provinceName].filter(Boolean).join(", ") || "Chưa cập nhật"],
    [Briefcase, "Hình thức", `${EMPLOYMENT_LABEL[posting.employmentType]} · ${WORK_MODE_LABEL[posting.workMode]}`],
    [Users, "Cấp bậc", posting.level ? LEVEL_LABEL[posting.level] : "Không yêu cầu"],
    [CalendarClock, "Hạn nộp hồ sơ", deadline],
    [Eye, "Kinh nghiệm", posting.minYearsExperience ? `Từ ${posting.minYearsExperience} năm` : "Không yêu cầu"],
    ...(posting.headcount ? [[UserPlus, "Số lượng tuyển", `${posting.headcount} người`] as [typeof Wallet, string, string]] : []),
  ];

  const typeLabel = kind === "internship" ? "Thực tập" : "Việc làm";
  const applyButton = (extra = "") => posting.isSample
    ? <span aria-disabled className={`${heroPrimary} cursor-not-allowed opacity-60 ${extra}`}>Tin mẫu, không nhận hồ sơ</span>
    : application
    ? <Link href={ph("/candidate/applied-jobs")} className={`${heroPrimary} bg-emerald-600 hover:bg-emerald-700 ${extra}`}><CheckCircle2 className="h-4 w-4" />Đã ứng tuyển · xem trạng thái</Link>
    : expired
    ? <span aria-disabled className={`${heroPrimary} cursor-not-allowed !bg-slate-500 hover:!bg-slate-500 ${extra}`}><CalendarX2 className="h-4 w-4" />Tin đã hết hạn</span>
    : <button type="button" onClick={openApply} className={`${heroPrimary} ${extra}`}><Send className="h-4 w-4" />Ứng tuyển ngay</button>;
  const toggleSave = () => (isSignedIn ? actions.toggleSaved.mutate({ publicId: posting.publicId, saved: !saved }) : signIn());

  return (
    <PublicLayout>
      <DetailHero
        crumbs={[
          { label: "Trang chủ", href: "/" },
          { label: typeLabel, href: listHref },
          ...(posting.jobFunctionName && posting.jobFunctionId ? [{ label: posting.jobFunctionName, href: `${listHref}?nganh-nghe=${posting.jobFunctionId}` }]
            : posting.industryName ? [{ label: posting.industryName, href: `${listHref}?nganh=${posting.industryId}` }] : []),
        ]}
        logo={<Logo src={posting.companyLogo ?? posting.schoolLogo} name={owner} school={!posting.companyName} />}
        title={posting.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {posting.companyId ? <Link href={`/doanh-nghiep/${posting.companyId}`} className="font-semibold text-white hover:underline">{owner}</Link> : <span className="font-semibold text-white">{owner}</span>}
            {posting.companyVerified && <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300"><BadgeCheck className="h-3.5 w-3.5" />Đã xác minh</span>}
          </span>
        }
        chips={[
          { icon: Wallet, label: formatSalary(posting), tone: "brand" },
          { icon: MapPin, label: posting.provinceName ?? "Chưa cập nhật địa điểm" },
          { icon: Eye, label: posting.minYearsExperience ? `Từ ${posting.minYearsExperience} năm kinh nghiệm` : "Không yêu cầu kinh nghiệm" },
          { icon: expired ? CalendarX2 : CalendarClock, label: expired ? (posting.expiresAt ? `Đã hết hạn ngày ${formatDate(posting.expiresAt)}` : "Đã hết hạn") : posting.expiresAt ? `Hạn nộp ${formatDate(posting.expiresAt)}` : "Nhận hồ sơ đến khi tuyển đủ" },
        ]}
        actions={<>
          {applyButton()}
          <button type="button" aria-pressed={saved} onClick={toggleSave} className={heroSecondary}><Bookmark className="h-4 w-4" fill={saved ? "currentColor" : "none"} />{saved ? "Đã lưu" : "Lưu tin"}</button>
          <button type="button" onClick={share} className={heroSecondary}><Share2 className="h-4 w-4" />Chia sẻ</button>
          {application && <StageBadge stage={application.stage} />}
        </>}
        meta={`${posting.applyCount} lượt ứng tuyển · ${posting.viewCount} lượt xem`}
      />

      <DetailLayout
        aside={<>
          <div className={dimmed}><SideCard title="Thông tin chung">
            <FactList items={facts.map(([icon, label, value]) => ({ icon, label, value }))} />
          </SideCard></div>
          <SideCard title={`Về ${posting.companyName ? "doanh nghiệp" : "đơn vị tuyển dụng"}`}>
            <div className="flex items-center gap-3">
              <Logo src={posting.companyLogo ?? posting.schoolLogo} name={owner} school={!posting.companyName} />
              <div className="min-w-0">
                <p className="font-semibold leading-5 text-[#1d2939]">{owner}</p>
                {posting.companySize && <p className="mt-0.5 text-xs text-[#667085]">Quy mô: {posting.companySize}</p>}
              </div>
            </div>
            {posting.companyDescription && <p className="mt-3 line-clamp-5 text-sm leading-6 text-[#475467]">{posting.companyDescription}</p>}
            {posting.companyId && <Button asChild variant="outline" size="sm" className="mt-4 w-full"><Link href={`/doanh-nghiep/${posting.companyId}`}><Building2 className="mr-1.5 h-4 w-4" />Xem trang công ty & đánh giá</Link></Button>}
            {posting.companyId && <Button asChild variant="ghost" size="sm" className="mt-1 w-full"><Link href={`${listHref}?cong-ty=${posting.companyId}`}>Tất cả tin của công ty</Link></Button>}
          </SideCard>
          {posting.similar.length > 0 && (
            <SideCard title={`${typeLabel} tương tự`}>
              <div className="-mx-1 space-y-2">{posting.similar.map((s) => <PostingCard key={s.publicId} posting={s} />)}</div>
            </SideCard>
          )}
        </>}
      >
        {posting.isSample && <SampleNotice><strong>Đây là tin mẫu.</strong> Doanh nghiệp và vị trí này do C-Co đặt ra để minh họa, không phải cơ hội việc làm thật và không nhận hồ sơ. <Link href={listHref} className="font-semibold underline">Xem các tin khác</Link></SampleNotice>}
        {expired && (
          <div role="note" data-testid="expired-notice" className="flex gap-3 rounded-xl border border-slate-300 bg-slate-100 p-4 text-sm leading-6 text-slate-700">
            <CalendarX2 className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
            <p><strong className="text-slate-900">Tin tuyển dụng này đã hết hạn{posting.expiresAt ? ` từ ngày ${formatDate(posting.expiresAt)}` : ""}.</strong> Nhà tuyển dụng không còn nhận hồ sơ. <Link href={posting.industryId ? `${listHref}?nganh=${posting.industryId}` : listHref} className="font-semibold text-[#bd1e49] underline">Xem các tin còn hạn</Link></p>
          </div>
        )}
        <div className={`space-y-4 ${dimmed}`} data-testid="posting-body">
        <DetailSection title="Mô tả công việc" icon={Briefcase}><DetailText text={posting.description} /></DetailSection>
        <DetailSection title="Yêu cầu ứng viên" icon={Users}><DetailText text={posting.requirements} /></DetailSection>
        <InternshipPostingDetails posting={posting} />
        {posting.benefits && <DetailSection title="Quyền lợi" icon={Wallet}><DetailText text={posting.benefits} /></DetailSection>}
        {posting.benefitCodes?.length > 0 && (
          <DetailSection title="Phúc lợi công ty" icon={Gift}>
            <BenefitTiles selected={posting.benefitCodes} only={posting.benefitCodes} columns={5} />
          </DetailSection>
        )}
        {posting.skills.length > 0 && (
          <DetailSection title="Kỹ năng liên quan">
            <div className="flex flex-wrap gap-2">
              {posting.skills.map((s) => <Link key={s.id} href={`${listHref}?q=${encodeURIComponent(s.name)}`} className="rounded-full border border-[#e6e8ed] bg-[#f6f7f9] px-3 py-1.5 text-[13px] text-[#344054] hover:border-[#c51e4b] hover:text-[#bd1e46]">{s.name}</Link>)}
            </div>
          </DetailSection>
        )}
        <DetailSection title="Địa điểm làm việc" icon={MapPin}>
          <p className="text-[15px] text-[#344054]">{[posting.address, posting.provinceName].filter(Boolean).join(", ") || "Chưa cập nhật"}</p>
          <p className="mt-1 text-sm text-[#667085]">{EMPLOYMENT_LABEL[posting.employmentType]} · {WORK_MODE_LABEL[posting.workMode]}</p>
        </DetailSection>
        </div>
        {!posting.isSample && !expired && <DetailSection title="Cách ứng tuyển">
          <p className="text-[15px] leading-7 text-[#344054]">Bấm “Ứng tuyển ngay”, chọn CV và gửi kèm thư giới thiệu nếu có. Bạn theo dõi trạng thái hồ sơ trong mục Việc đã ứng tuyển.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {application
              ? <Button asChild variant="outline"><Link href={ph("/candidate/applied-jobs")}><CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-600" />Đã ứng tuyển · xem trạng thái</Link></Button>
              : <Button onClick={openApply} className="bg-[#c51e4b] px-6 font-bold hover:bg-[#a91840]"><Send className="mr-1.5 h-4 w-4" />Ứng tuyển ngay</Button>}
            <Button variant="outline" aria-pressed={saved} onClick={toggleSave}><Bookmark className="mr-1.5 h-4 w-4" fill={saved ? "currentColor" : "none"} />{saved ? "Đã lưu" : "Lưu tin"}</Button>
          </div>
        </DetailSection>}
        {posting.source === "crawler" && posting.sourceUrl && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            Tin được tổng hợp từ nguồn bên ngoài. <a href={posting.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-semibold underline">Xem tin gốc<ExternalLink className="h-3 w-3" /></a>
          </p>
        )}
        <div className="flex gap-2 rounded-xl border border-[#e6e8ed] bg-white p-3 text-xs leading-5 text-[#667085]"><ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" /><p>Cảnh báo an toàn: nhà tuyển dụng hợp pháp không yêu cầu ứng viên đặt cọc hay nộp phí. Nếu thấy dấu hiệu bất thường, hãy dừng lại và báo cho quản trị viên.{!posting.isSample && !expired && <> <ReportPosting publicId={posting.publicId} title={posting.title} isSignedIn={isSignedIn} onSignIn={signIn} /></>}</p></div>
        <div className="h-16 lg:hidden" aria-hidden />
      </DetailLayout>

      <MobileActionBar>
        {applyButton("flex-1")}
        <button type="button" aria-label={saved ? "Bỏ lưu tin" : "Lưu tin"} aria-pressed={saved} onClick={toggleSave} className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#e6e8ed] text-[#344054]"><Bookmark className="h-5 w-5" fill={saved ? "currentColor" : "none"} /></button>
      </MobileActionBar>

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
                      <span className="min-w-0 flex-1 break-words font-medium">{r.title}{r.file && <span className="ml-1.5 text-xs font-normal text-slate-500">{r.file.contentType === "application/pdf" ? "PDF" : "Word"} · {fileSize(r.file.size)}</span>}</span>{r.isDefault && <Badge variant="secondary">Mặc định</Badge>}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  Bạn chưa có CV. Hệ thống sẽ gửi thông tin từ hồ sơ cá nhân. <Link href={ph("/candidate/cv")} className="font-semibold underline">Tạo CV</Link> hoặc <Link href={ph("/candidate/profile")} className="font-semibold underline">hoàn thiện hồ sơ</Link> để tăng cơ hội.
                </p>
              )}
              <div className="mt-2"><UploadCvButton disabled={(resumes.data?.length ?? 0) >= 10} onUploaded={(r) => setResumeId(r.id)} /></div>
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
