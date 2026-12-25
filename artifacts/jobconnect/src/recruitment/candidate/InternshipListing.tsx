import { useEffect, useState } from "react";
import { Link } from "wouter";
import { BadgeCheck, Bookmark, Eye, FileText, Mail, Pause, Pencil, Send, X } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CompanyLogo } from "@/pages/Companies";
import { useMeta, useResumes, useSession } from "../api";
import { ErrorNote, Field, PageTitle, Spinner, inputClass, scrollToFirstError, timeAgo } from "../shared";
import { ScheduleFields } from "../internship-ui";
import { useMyInternships, weeksBetween } from "../internships";
import { PURPOSE_LABEL, type RequestPurpose } from "../internship-requests";
import { ListingBody } from "../internship-listing-ui";
import { useMyListing, useMyListingActions, type ListingInput, type MyListing } from "../internship-listings";
import { SampleListingCards, SampleSection, useInternshipSamples } from "../internship-samples";

/** Đơn xin thực tập (INT-19): một đơn kèm CV, mọi doanh nghiệp đã xác minh cùng xem và gửi lời mời. */
export default function InternshipListing() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

/** Đơn viết dở được giữ trong phiên này, để sang trang tạo CV rồi quay lại không mất chữ. */
const draftKey = (userId: string) => `cc_internship_listing_draft:${userId}`;
const readDraft = (userId: string): Partial<ListingInput> | null => { try { return JSON.parse(sessionStorage.getItem(draftKey(userId)) ?? "null"); } catch { return null; } };

function Content() {
  const query = useMyListing();
  const userId = useSession().me!.user.publicId;
  const [editing, setEditing] = useState(() => !!readDraft(userId));
  if (query.isLoading) return <Spinner />;
  if (query.isError || !query.data) return <ErrorNote error={query.error} onRetry={() => query.refetch()} />;
  const { listing } = query.data;
  const showForm = !listing || (editing && listing.status !== "hidden");
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Đơn xin thực tập" subtitle="Viết một đơn kèm CV. Các doanh nghiệp đã xác minh cùng xem, và doanh nghiệp phù hợp gửi lời mời cho bạn." />
      {showForm ? <ListingForm data={query.data} userId={userId} onDone={() => setEditing(false)} /> : <Published data={query.data} onEdit={() => setEditing(true)} />}
      {showForm && <Examples major={query.data.defaults.major} />}
    </div>
  );
}

/** Đơn viết tốt để tham khảo cách viết; ngành gần với sinh viên lên trước. */
function Examples({ major }: { major: string | null }) {
  const items = useInternshipSamples().data?.listings ?? [];
  if (!items.length) return null;
  const near = (m: string) => Number(!!major && (m.toLowerCase().includes(major.toLowerCase()) || major.toLowerCase().includes(m.toLowerCase())));
  return <SampleSection title="Tham khảo đơn mẫu" note="Các đơn dưới đây do CareerConnect viết để bạn xem cách nêu mong muốn và kết quả cụ thể. Hãy viết bằng việc bạn đã làm thật, đừng chép lại."><SampleListingCards items={[...items].sort((a, b) => near(b.major) - near(a.major))} limit={4} /></SampleSection>;
}

function Published({ data, onEdit }: { data: MyListing; onEdit: () => void }) {
  const l = data.listing!;
  const activity = data.activity!;
  const actions = useMyListingActions();
  const meta = useMeta();
  const { toast } = useToast();
  const fail = (e: Error) => toast({ title: "Không thực hiện được", description: e.message, variant: "destructive" });
  const provinces = (meta.data?.provinces ?? []).filter((p) => l.provinceIds.includes(p.id)).map((p) => p.name);
  const state = l.status === "hidden" ? { tone: "border-red-200 bg-red-50 text-red-900", title: "Đơn đang bị ẩn", text: `Lý do: ${l.moderationNote ?? "vi phạm quy định"}. Viết cho lienhe@careerconnect.vn để được mở lại.` }
    : l.status === "placed" ? { tone: "border-emerald-200 bg-emerald-50 text-emerald-900", title: "Bạn đã có nơi thực tập", text: "Đơn không còn hiển thị với doanh nghiệp. Bạn đăng lại được khi cần tìm nơi khác." }
    : l.status === "paused" ? { tone: "border-slate-200 bg-slate-50 text-slate-800", title: "Đơn đang tạm ẩn", text: "Doanh nghiệp không thấy đơn này. Sửa và đăng lại khi bạn sẵn sàng." }
    : !l.live ? { tone: "border-amber-200 bg-amber-50 text-amber-900", title: "Đơn đã quá ngày bắt đầu", text: "Doanh nghiệp không còn thấy đơn. Cập nhật thời gian thực tập rồi đăng lại." }
    : { tone: "border-emerald-200 bg-emerald-50 text-emerald-900", title: "Đơn đang hiển thị với doanh nghiệp đã xác minh", text: activity.matchingCompanies ? `${activity.matchingCompanies} doanh nghiệp đang nhận thực tập có nhu cầu khớp với đơn của bạn.` : "Hiện chưa có doanh nghiệp nào khai đúng ngành hoặc kỹ năng của bạn. Đơn vẫn hiển thị, và bạn nên chủ động gửi thêm đề nghị." };
  return (
    <div className="space-y-5">
      <section className={`rounded-2xl border p-5 ${state.tone}`}>
        <h2 className="font-display text-lg font-bold">{state.title}</h2>
        <p className="mt-1 text-sm">{state.text}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {l.status !== "hidden" && <Button size="sm" onClick={onEdit}><Pencil className="mr-1.5 h-4 w-4" />{l.live ? "Sửa đơn" : "Sửa và đăng lại"}</Button>}
          <Button asChild size="sm" variant="outline"><Link href="/student/internship-requests?muc=tim"><Send className="mr-1.5 h-4 w-4" />Gửi thêm đề nghị</Link></Button>
          {l.status === "open" && <Button size="sm" variant="outline" disabled={actions.pause.isPending} onClick={() => actions.pause.mutate(undefined, { onSuccess: () => toast({ title: "Đã tạm ẩn đơn" }), onError: fail })}><Pause className="mr-1.5 h-4 w-4" />Tạm ẩn</Button>}
          {l.status !== "hidden" && <Button size="sm" variant="ghost" className="text-red-700" disabled={actions.remove.isPending} onClick={() => window.confirm("Xóa đơn và bản CV kèm theo? Các lời mời chưa trả lời cũng bị xóa.") && actions.remove.mutate(undefined, { onSuccess: () => toast({ title: "Đã xóa đơn" }), onError: fail })}>Xóa đơn</Button>}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
          <p className="mb-3 text-xs font-semibold text-[#667085]">Doanh nghiệp thấy như sau</p>
          <h2 className="font-display text-xl font-bold text-[#141d2f]">{l.position}</h2>
          <p className="mb-4 text-sm text-[#475467]">{l.major}, {l.schoolName}</p>
          <ListingBody listing={{ ...l, provinces }} />
        </section>
        <aside className="h-fit space-y-4 rounded-2xl border border-[#e6e8ed] bg-white p-4">
          <Link href="/student/internship-requests?muc=da-gui" className="flex items-center justify-between rounded-xl bg-[#fdf0f3] p-3 text-sm font-semibold text-[#bd1e46]"><span className="flex items-center gap-2"><Mail className="h-4 w-4" />Lời mời đã nhận</span>{activity.invitations}</Link>
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#141d2f]"><Eye className="h-4 w-4" />Doanh nghiệp đã xem ({activity.viewers.length})</h2>
            {!activity.viewers.length ? <p className="mt-2 text-sm text-[#667085]">Chưa có. Đơn có sản phẩm cụ thể và kỹ năng rõ ràng thường dễ được đọc hơn.</p> : (
              <ul className="mt-2 space-y-2">{activity.viewers.map((v) => (
                <li key={v.companyId}><Link href={`/doanh-nghiep/${v.companyId}`} className="flex items-center gap-2 text-sm hover:text-[#bd1e46]"><CompanyLogo src={v.companyLogo} name={v.companyName} className="h-8 w-8 shrink-0" /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{v.companyName}</span><span className="block text-xs text-[#667085]">{timeAgo(v.viewedAt)}</span></span>{v.saved && <Bookmark aria-label="Đã lưu đơn" className="h-4 w-4 text-[#bd1e46]" fill="currentColor" />}</Link></li>
              ))}</ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

const plusDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86_400_000).toISOString().slice(0, 10);

function ListingForm({ data, userId, onDone }: { data: MyListing; userId: string; onDone: () => void }) {
  const internships = useMyInternships();
  const resumes = useResumes();
  const meta = useMeta();
  const actions = useMyListingActions();
  const { toast } = useToast();
  const { listing, defaults } = data;
  const term = internships.data?.registrations.find((r) => ["submitted", "eligible"].includes(r.status))?.term ?? internships.data?.openTerms[0] ?? null;
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState<ListingInput>(() => ({
    purpose: "graduation", position: "", wishes: "", strengths: "", thesisTopic: "", skills: defaults.skills, portfolioUrl: "", schoolName: defaults.schoolName, major: defaults.major, studyYear: defaults.studyYear,
    startDate: plusDays(today, 30), endDate: plusDays(today, 30 + 84), workSchedule: "full_time", daysPerWeek: null, provinceIds: defaults.provinceId ? [defaults.provinceId] : [], remoteOk: false, resumeId: null, shareGpa: false, publicPreview: false,
    ...(listing ? {
      purpose: listing.purpose, position: listing.position, wishes: listing.wishes, strengths: listing.strengths, thesisTopic: listing.thesisTopic, skills: listing.skills, portfolioUrl: listing.portfolioUrl, schoolName: listing.schoolName, major: listing.major,
      studyYear: listing.studyYear, startDate: listing.startDate, endDate: listing.endDate, workSchedule: listing.workSchedule, daysPerWeek: listing.daysPerWeek, provinceIds: listing.provinceIds, remoteOk: listing.remoteOk, resumeId: listing.resumeId, shareGpa: listing.shareGpa, publicPreview: listing.publicPreview,
    } : {}),
    ...readDraft(userId), consent: false,
  }));
  const [touched, setTouched] = useState(() => !!listing || !!readDraft(userId));
  const set = <K extends keyof ListingInput>(k: K, v: ListingInput[K]) => { setTouched(true); setF((x) => ({ ...x, [k]: v })); };
  // Dates follow the school's term when the student has one, so companies see a period the school will accept.
  useEffect(() => { if (term && !touched) setF((x) => ({ ...x, startDate: term.startDate, endDate: term.endDate, purpose: term.kind })); }, [term?.publicId]);
  useEffect(() => { if (touched) sessionStorage.setItem(draftKey(userId), JSON.stringify(f)); }, [f, touched]);
  const cvs = resumes.data ?? [];
  const defaultCv = cvs.find((r) => r.isDefault)?.id ?? cvs[0]?.id ?? null;
  useEffect(() => { if (resumes.data) setF((x) => ({ ...x, resumeId: resumes.data.some((r) => r.id === x.resumeId) ? x.resumeId : defaultCv })); }, [resumes.data, defaultCv]);
  const [skill, setSkill] = useState("");
  const addSkill = (raw: string) => { const next = raw.split(",").map((s) => s.trim()).filter(Boolean); if (next.length) set("skills", [...new Map([...f.skills, ...next].map((s) => [s.toLowerCase(), s])).values()].slice(0, 15)); setSkill(""); };
  const [tried, setTried] = useState(false);
  const weeks = weeksBetween(f.startDate, f.endDate);
  const errors = {
    position: f.position.trim().length < 2 ? "Ghi vị trí hoặc mảng việc bạn muốn làm." : "",
    wishes: f.wishes.trim().length < 40 ? "Viết tối thiểu 40 ký tự." : "", strengths: f.strengths.trim().length < 40 ? "Viết tối thiểu 40 ký tự." : "",
    skills: f.skills.length < 3 ? "Nhập ít nhất 3 kỹ năng." : "",
    portfolio: f.portfolioUrl?.trim() && !/^https?:\/\/\S+\.\S+/.test(f.portfolioUrl.trim()) ? "Link phải bắt đầu bằng http:// hoặc https://" : "",
    school: !f.schoolName?.trim() ? "Nhập tên trường." : "", major: !f.major?.trim() ? "Nhập ngành học." : "",
    start: f.startDate < today ? "Ngày bắt đầu đã qua." : "",
    dates: f.endDate <= f.startDate ? "Ngày kết thúc phải sau ngày bắt đầu." : weeks > 52 ? "Tối đa 52 tuần." : "",
    place: !f.provinceIds.length && !f.remoteOk ? "Chọn ít nhất một tỉnh thành, hoặc chọn làm từ xa." : "",
    cv: !f.resumeId ? "Đơn cần có CV để doanh nghiệp đọc." : "",
    consent: f.consent ? "" : "Cần đồng ý để doanh nghiệp xem được đơn.",
  };
  const err = (k: keyof typeof errors) => (tried && errors[k] ? errors[k] : undefined);
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setTried(true);
    if (Object.values(errors).some(Boolean)) { scrollToFirstError(); return; }
    actions.publish.mutate({ ...f, thesisTopic: f.purpose === "graduation" ? f.thesisTopic?.trim() || null : null, portfolioUrl: f.portfolioUrl?.trim() || null }, {
      onSuccess: () => { sessionStorage.removeItem(draftKey(userId)); toast({ title: "Đã đăng đơn", description: "Bạn nhận thông báo khi có doanh nghiệp mời." }); window.scrollTo({ top: 0 }); onDone(); },
      onError: (x) => toast({ title: "Chưa đăng được", description: x.message, variant: "destructive" }),
    });
  };
  const section = "rounded-2xl border border-[#e6e8ed] bg-white p-5";
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <section className={section}>
        <h2 className="mb-4 font-semibold text-[#141d2f]">Bạn muốn thực tập gì</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mục đích" required><select className={inputClass} value={f.purpose} onChange={(e) => set("purpose", e.target.value as RequestPurpose)}>{Object.entries(PURPOSE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Vị trí hoặc mảng việc" required error={err("position")}><input className={inputClass} maxLength={160} value={f.position} onChange={(e) => set("position", e.target.value)} placeholder="VD: Lập trình web, Kế toán kho" /></Field>
          <div className="sm:col-span-2"><Field label="Bạn muốn được làm và học gì" required error={err("wishes")} hint="Nêu việc cụ thể, công cụ, và điều bạn cần ở người hướng dẫn. Không ghi email hay số điện thoại: hệ thống sẽ che lại."><textarea rows={4} maxLength={1500} className={inputClass} value={f.wishes} onChange={(e) => set("wishes", e.target.value)} placeholder="VD: Em muốn tham gia làm tính năng thật của một sản phẩm web, được góp ý code hằng tuần." /></Field></div>
          {f.purpose === "graduation" && <div className="sm:col-span-2"><Field label="Hướng đề tài đồ án" hint="Chưa chốt cũng được."><input className={inputClass} maxLength={500} value={f.thesisTopic ?? ""} onChange={(e) => set("thesisTopic", e.target.value)} placeholder="VD: Quản lý kho cho cửa hàng bán lẻ" /></Field></div>}
        </div>
      </section>

      <section className={section}>
        <h2 className="mb-4 font-semibold text-[#141d2f]">Vì sao doanh nghiệp nên gặp bạn</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Bạn đã làm được gì" required error={err("strengths")} hint="Bài tập lớn, dự án, việc làm thêm, câu lạc bộ. Ghi phần việc của bạn và kết quả."><textarea rows={4} maxLength={1500} className={inputClass} value={f.strengths} onChange={(e) => set("strengths", e.target.value)} placeholder="VD: Em làm phần giỏ hàng trong đồ án môn học nhóm 4 người, dùng React và Node.js, có 200 đơn thử." /></Field></div>
          <div className="sm:col-span-2">
            <Field label="Kỹ năng" required error={err("skills")} hint="Nhập từng kỹ năng rồi bấm Enter. Từ 3 đến 15 kỹ năng.">
              <input className={inputClass} value={skill} maxLength={120} onChange={(e) => setSkill(e.target.value)} onBlur={() => addSkill(skill)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSkill(skill); } }} placeholder="VD: React" />
            </Field>
            {f.skills.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">{f.skills.map((s) => <li key={s} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pl-3 pr-1 text-sm">{s}<button type="button" aria-label={`Bỏ ${s}`} onClick={() => set("skills", f.skills.filter((x) => x !== s))} className="rounded-full p-1 hover:bg-slate-200"><X className="h-3 w-3" /></button></li>)}</ul>}
          </div>
          <Field label="CV gửi kèm" required error={err("cv")} hint={cvs.length ? "Đơn giữ bản CV tại lúc đăng. Sửa CV thì đăng lại đơn." : undefined}>
            <select className={inputClass} value={f.resumeId ?? ""} onChange={(e) => set("resumeId", Number(e.target.value) || null)}><option value="">Chọn CV</option>{cvs.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select>
          </Field>
          <Field label="Link sản phẩm" error={err("portfolio")} hint="GitHub, Behance, bài viết. Không bắt buộc."><input className={inputClass} type="url" maxLength={500} value={f.portfolioUrl ?? ""} onChange={(e) => set("portfolioUrl", e.target.value)} placeholder="https://" /></Field>
          {!resumes.isLoading && !cvs.length && <p className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2"><FileText className="h-4 w-4 shrink-0" />Bạn chưa có CV. <Link href="/student/cv" onClick={() => setTouched(true)} className="font-semibold underline">Tạo CV</Link> rồi quay lại, phần đã viết vẫn còn.</p>}
        </div>
      </section>

      <section className={section}>
        <h2 className="mb-4 font-semibold text-[#141d2f]">Trường, thời gian và nơi thực tập</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {defaults.verifiedBySchool
            ? <p className="flex items-start gap-1.5 text-sm text-emerald-800 sm:col-span-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />{defaults.schoolName}, ngành {defaults.major}. Đơn có dấu Trường xác nhận.</p>
            : <><Field label="Trường" required error={err("school")}><input className={inputClass} maxLength={200} value={f.schoolName ?? ""} onChange={(e) => set("schoolName", e.target.value)} /></Field><Field label="Ngành học" required error={err("major")}><input className={inputClass} maxLength={160} value={f.major ?? ""} onChange={(e) => set("major", e.target.value)} /></Field>
              <Field label="Sinh viên năm"><select className={inputClass} value={f.studyYear ?? ""} onChange={(e) => set("studyYear", Number(e.target.value) || null)}><option value="">Chọn năm</option>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Năm {n}</option>)}</select></Field></>}
          <ScheduleFields schedule={f.workSchedule} days={f.daysPerWeek} onChange={(s, d) => { setTouched(true); setF((x) => ({ ...x, workSchedule: s, daysPerWeek: d })); }} />
          <Field label="Bắt đầu" required error={err("start")}><input type="date" min={today} className={inputClass} value={f.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
          <Field label="Kết thúc" required error={err("dates")} hint={`${weeks} tuần.${term ? ` Đợt của trường cần tối thiểu ${term.minWeeks} tuần.` : ""}`}><input type="date" min={f.startDate} className={inputClass} value={f.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Nơi thực tập" required error={err("place")} hint="Tối đa 5 tỉnh thành.">
              <select className={inputClass} value="" disabled={f.provinceIds.length >= 5} onChange={(e) => { const id = Number(e.target.value); if (id) set("provinceIds", [...new Set([...f.provinceIds, id])]); }}><option value="">Thêm tỉnh thành</option>{(meta.data?.provinces ?? []).filter((p) => !f.provinceIds.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </Field>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {f.provinceIds.map((id) => { const name = meta.data?.provinces.find((p) => p.id === id)?.name; return name ? <span key={id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pl-3 pr-1 text-sm">{name}<button type="button" aria-label={`Bỏ ${name}`} onClick={() => set("provinceIds", f.provinceIds.filter((x) => x !== id))} className="rounded-full p-1 hover:bg-slate-200"><X className="h-3 w-3" /></button></span> : null; })}
              <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={f.remoteOk} onChange={(e) => set("remoteOk", e.target.checked)} />Làm từ xa được</label>
            </div>
          </div>
        </div>
      </section>

      <section className={section}>
        <h2 className="mb-3 font-semibold text-[#141d2f]">Ai được xem</h2>
        <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-[#475467]">
          <li>Chỉ người tuyển dụng của doanh nghiệp đã xác minh đọc được đơn và CV. Bạn thấy doanh nghiệp nào đã xem.</li>
          <li>Email và số điện thoại chỉ mở cho doanh nghiệp mà bạn đồng ý trao đổi.</li>
          <li>Đơn tự ẩn khi trường xác nhận bạn đã có nơi thực tập. Bạn tạm ẩn hoặc xóa lúc nào cũng được.</li>
        </ul>
        <div className="space-y-3 text-sm">
          {defaults.hasGpa && <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={f.shareGpa} onChange={(e) => set("shareGpa", e.target.checked)} />Cho doanh nghiệp xem điểm trung bình của tôi</label>}
          <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={f.publicPreview} onChange={(e) => set("publicPreview", e.target.checked)} /><span>Hiện bản tóm tắt ẩn danh trên trang công khai cho doanh nghiệp<span className="block text-xs text-[#667085]">Chỉ có ngành, mảng việc, kỹ năng, tỉnh và tháng bắt đầu. Không có tên bạn, tên trường hay CV.</span></span></label>
          <div><label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} />Tôi đồng ý cho doanh nghiệp đã xác minh trên CareerConnect xem họ tên, đơn và CV này để xét nhận thực tập.</label>{err("consent") && <span data-field-error className="mt-1 block text-xs text-red-600">{errors.consent}</span>}</div>
        </div>
      </section>

      <div className="flex justify-end gap-2">
        {listing && <Button type="button" variant="ghost" onClick={() => { sessionStorage.removeItem(draftKey(userId)); onDone(); }}>Hủy</Button>}
        <Button type="submit" disabled={actions.publish.isPending}><Send className="mr-1.5 h-4 w-4" />{actions.publish.isPending ? "Đang đăng…" : listing ? "Lưu và đăng" : "Đăng đơn"}</Button>
      </div>
    </form>
  );
}
