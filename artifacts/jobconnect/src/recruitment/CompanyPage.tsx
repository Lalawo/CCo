import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { BadgeCheck, Bell, BellOff, Building2, Globe, MapPin, MessageSquareText, Star, ThumbsUp, Users } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCandidateActions, useCompanyReviews, useJobSearch, usePublicCompany, useSession } from "./api";
import { Empty, ErrorNote, Field, Logo, PostingCard, Spinner, formatDate, inputClass } from "./shared";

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
  const [tab, setTab] = useState<"jobs" | "about" | "reviews">("jobs");
  const [writing, setWriting] = useState(false);

  if (!companyId) return <PublicLayout><div className="container mx-auto px-4 py-16"><Empty title="Không tìm thấy doanh nghiệp" action={<Button asChild size="sm"><Link href="/doanh-nghiep">Xem danh sách doanh nghiệp</Link></Button>} /></div></PublicLayout>;
  if (company.isLoading) return <PublicLayout><div className="container mx-auto px-4 py-16"><Spinner /></div></PublicLayout>;
  if (company.isError || !company.data) return <PublicLayout><div className="container mx-auto px-4 py-16"><ErrorNote error={company.error} onRetry={() => company.refetch()} /><p className="mt-4 text-center"><Link href="/doanh-nghiep" className="text-sm font-semibold text-[#bd1e49] underline">Về danh sách doanh nghiệp</Link></p></div></PublicLayout>;
  const c = company.data;
  const signIn = () => navigate(`/sign-in?redirect_url=${encodeURIComponent(location)}`);
  const following = c.viewer?.following ?? false;
  function toggleFollow() {
    if (!isSignedIn) return signIn();
    actions.follow.mutate({ companyId, following: !following }, {
      onSuccess: () => toast({ title: following ? "Đã bỏ theo dõi" : `Đang theo dõi ${c.name}`, description: following ? undefined : "Bạn sẽ nhận thông báo khi doanh nghiệp đăng tin mới." }),
      onError: (e) => toast({ title: "Không thực hiện được", description: e.message, variant: "destructive" }),
    });
  }
  const tabs: ["jobs" | "about" | "reviews", string][] = [["jobs", `Việc đang tuyển (${c.openPostings})`], ["about", "Giới thiệu"], ["reviews", `Đánh giá (${c.reviewCount})`]];

  return (
    <PublicLayout>
      <div className="bg-slate-50 pb-12">
        {c.coverImage ? <img src={c.coverImage} alt="" className="h-40 w-full object-cover md:h-56" /> : <div className="h-24 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 md:h-32" />}
        <div className="container mx-auto max-w-5xl px-4">
          <header className="-mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start gap-4">
              <Logo src={c.logo} name={c.name} />
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#172235] md:text-3xl">{c.name}</h1>
                {c.verified && <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-emerald-700"><BadgeCheck className="h-4 w-4" />Doanh nghiệp đã xác minh</p>}
                <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1"><Building2 className="h-4 w-4" />{c.industry}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{c.province}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{c.size} nhân sự</span>
                  {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-[#bd1e49] hover:underline"><Globe className="h-4 w-4" />Website</a>}
                </p>
              </div>
              <Button onClick={toggleFollow} variant={following ? "outline" : "default"} disabled={actions.follow.isPending} aria-pressed={following}>
                {following ? <><BellOff className="mr-1.5 h-4 w-4" />Đang theo dõi</> : <><Bell className="mr-1.5 h-4 w-4" />Theo dõi</>}
              </Button>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4">
              <div><dt className="text-slate-500">Người theo dõi</dt><dd className="text-lg font-bold text-slate-900">{c.followers.toLocaleString("vi-VN")}</dd></div>
              <div><dt className="text-slate-500">Đánh giá</dt><dd className="text-lg font-bold text-slate-900">{c.reviewAverage != null ? <span className="inline-flex items-center gap-1.5">{c.reviewAverage.toFixed(1)}<Stars value={c.reviewAverage} /></span> : "Chưa có"}</dd></div>
              <div><dt className="text-slate-500">Việc đang tuyển</dt><dd className="text-lg font-bold text-slate-900">{c.openPostings}</dd></div>
              <div><dt className="text-slate-500">Xem hồ sơ trong {c.responseRate?.windowDays ?? 7} ngày</dt><dd className="text-lg font-bold text-slate-900">{c.responseRate ? `${c.responseRate.percent}%` : "Chưa đủ dữ liệu"}</dd>{c.responseRate && <p className="text-xs text-slate-500">Tính trên {c.responseRate.sample} hồ sơ trong 90 ngày</p>}</div>
            </dl>
          </header>

          <div className="mt-5 flex gap-1 border-b border-slate-200" role="tablist">
            {tabs.map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === key ? "border-[#bd1e49] text-[#bd1e49]" : "border-transparent text-slate-600 hover:text-slate-900"}`}>{label}</button>)}
          </div>

          <div className="mt-5">
            {tab === "jobs" && (postings.isLoading ? <Spinner /> : !postings.data?.items.length
              ? <Empty title="Doanh nghiệp chưa có tin đang tuyển" hint="Bấm Theo dõi để nhận thông báo ngay khi có tin mới." />
              : <div className="space-y-3">{postings.data.items.map((p) => <PostingCard key={p.publicId} posting={p} />)}</div>)}

            {tab === "about" && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="mb-2 font-bold text-slate-900">Về {c.name}</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{c.description}</p>
                <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
                  {c.address && <div><dt className="text-slate-500">Địa chỉ</dt><dd className="text-slate-900">{c.address}</dd></div>}
                  {c.establishedYear && <div><dt className="text-slate-500">Năm thành lập</dt><dd className="text-slate-900">{c.establishedYear}</dd></div>}
                </dl>
              </section>
            )}

            {tab === "reviews" && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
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
                  <article key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="flex flex-wrap items-center gap-2 text-sm"><Stars value={r.ratingOverall} /><span className="font-semibold text-slate-900">{r.jobTitle || STATUS_LABEL[r.employmentStatus]}</span><span className="text-slate-500">{r.jobTitle ? `${STATUS_LABEL[r.employmentStatus]} · ` : ""}{formatDate(r.createdAt)}</span></p>
                    <p className="mt-2 text-sm text-slate-700"><span className="font-semibold text-emerald-700">Điểm tốt: </span>{r.pros}</p>
                    <p className="mt-1 text-sm text-slate-700"><span className="font-semibold text-red-700">Cần cải thiện: </span>{r.cons}</p>
                    {r.recommend && <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><ThumbsUp className="h-3.5 w-3.5" />Khuyên bạn bè làm việc tại đây</p>}
                  </article>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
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
