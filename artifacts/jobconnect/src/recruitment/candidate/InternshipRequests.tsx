import { useEffect, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, BadgeCheck, Briefcase, Building2, CheckCircle2, MapPin, PenLine, Search, Send } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { CompanyLogo } from "@/pages/Companies";
import { useResumes } from "../api";
import { Empty, ErrorNote, Field, PageTitle, Spinner, inputClass, timeAgo } from "../shared";
import { ScheduleFields } from "../internship-ui";
import { formatVnd, weeksBetween, useMyInternships } from "../internships";
import {
  LETTER_BLANK, PURPOSE_LABEL, isChosen, isLive, letterTemplate, useHostCompanies, useMyRequest, useMyRequestActions, useMyRequests,
  type HostCompany, type MyRequests, type RequestDetail, type RequestInput, type RequestPurpose,
} from "../internship-requests";
import { Conversation, Facts, OfferFacts, RequestBadge, ResumeSnapshot, periodText, scheduleText } from "../internship-request-ui";
import { SampleConversation, SampleHosts, useInternshipSamples } from "../internship-samples";

const BASE = "/student/internship-requests";

/** Xin thực tập: tìm doanh nghiệp nhận thực tập, gửi thư theo mẫu, trao đổi và chọn nơi đã nhận mình. */
export default function InternshipRequests() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const params = new URLSearchParams(useSearch());
  const [, navigate] = useLocation();
  const mine = useMyRequests();
  const openId = params.get("de-nghi");
  const companyId = Number(params.get("cong-ty")) || 0;
  const target = useHostCompanies({ id: companyId }, companyId > 0);
  const [picked, setPicked] = useState<HostCompany | null>(null);
  const tab = params.get("muc") === "tim" || (companyId > 0 && !openId) ? "find" : "sent";
  // The company page sends people here with ?cong-ty=, which opens the letter for that company.
  useEffect(() => { if (companyId > 0 && target.data?.items[0]?.id === companyId) setPicked(target.data.items[0]); }, [companyId, target.data]);

  if (mine.isLoading) return <Spinner />;
  if (mine.isError) return <ErrorNote error={mine.error} onRetry={() => mine.refetch()} />;
  const data = mine.data!;
  if (openId) return <Detail publicId={openId} />;
  const showFind = tab === "find" || (!data.items.length && !params.get("muc"));
  const close = () => { setPicked(null); if (companyId) navigate(`${BASE}?muc=tim`, { replace: true }); };

  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Đề nghị và lời mời thực tập" subtitle="Gửi đề nghị thẳng tới doanh nghiệp, kể cả khi họ chưa đăng tin. Bạn trao đổi, nhận trả lời và gửi trường duyệt ngay tại đây." />
      <p className="mb-4 rounded-xl border border-[#f3c4d1] bg-[#fdf0f3] p-3 text-sm text-[#344054]">Muốn doanh nghiệp tự tìm đến bạn? <Link href="/student/internship-listing" className="font-semibold text-[#bd1e46] underline">Đăng một đơn xin thực tập kèm CV</Link> để các doanh nghiệp đã xác minh cùng xem và mời.</p>
      <div role="tablist" className="mb-5 flex flex-wrap gap-1 border-b border-[#e6e8ed]">
        {([["tim", "Tìm doanh nghiệp", showFind], ["da-gui", `Đề nghị và lời mời (${data.items.length})`, !showFind]] as const).map(([k, label, on]) => (
          <button key={k} role="tab" aria-selected={on} onClick={() => navigate(`${BASE}?muc=${k}`)} className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${on ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#667085]"}`}>{label}</button>
        ))}
      </div>
      {companyId > 0 && target.data && !target.data.items.length && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Doanh nghiệp này chưa nhận đề nghị trên CareerConnect. Bạn chọn nơi khác bên dưới, hoặc tự liên hệ rồi khai ở mục <Link href="/student/internships" className="font-semibold underline">Thực tập của tôi</Link>.</p>}
      {showFind ? <Finder data={data} onPick={setPicked} /> : <SentList data={data} />}
      <Sheet open={!!picked} onOpenChange={(open) => !open && close()}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">{picked && <RequestForm company={picked} data={data} onClose={close} />}</SheetContent>
      </Sheet>
    </div>
  );
}

function Finder({ data, onPick }: { data: MyRequests; onPick: (c: HostCompany) => void }) {
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState({ q: "", province: "", industry: "", page: 1 });
  const list = useHostCompanies(filter);
  const live = new Map(data.items.filter((i) => isLive(i.status)).map((i) => [i.companyId, i]));
  const suggestion = data.defaults.major;
  const samples = useInternshipSamples().data;
  const filtered = !!(filter.q || filter.province || filter.industry);
  return (
    <div>
      <form className="mb-4 grid gap-3 rounded-2xl border border-[#e6e8ed] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_200px_auto]" onSubmit={(e) => { e.preventDefault(); setFilter({ ...filter, q: draft.trim(), page: 1 }); }}>
        <input aria-label="Tên doanh nghiệp hoặc ngành" className={inputClass} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Tên doanh nghiệp hoặc ngành học" />
        <select aria-label="Tỉnh thành" className={inputClass} value={filter.province} onChange={(e) => setFilter({ ...filter, province: e.target.value, page: 1 })}><option value="">Mọi tỉnh thành</option>{(list.data?.provinces ?? []).map((p) => <option key={p}>{p}</option>)}</select>
        <select aria-label="Lĩnh vực" className={inputClass} value={filter.industry} onChange={(e) => setFilter({ ...filter, industry: e.target.value, page: 1 })}><option value="">Mọi lĩnh vực</option>{(list.data?.industries ?? []).map((p) => <option key={p}>{p}</option>)}</select>
        <Button type="submit"><Search className="mr-1.5 h-4 w-4" />Tìm</Button>
        {suggestion && filter.q !== suggestion && <button type="button" onClick={() => { setDraft(suggestion); setFilter({ ...filter, q: suggestion, page: 1 }); }} className="w-fit text-left text-xs font-semibold text-[#bd1e46] hover:underline sm:col-span-2 lg:col-span-4">Tìm nơi nhận ngành {suggestion}</button>}
      </form>
      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        <Empty title={filter.q || filter.province || filter.industry ? "Không có doanh nghiệp khớp bộ lọc" : "Chưa có doanh nghiệp nào nhận đề nghị"} hint="Bạn vẫn có thể ứng tuyển tin thực tập, hoặc tự liên hệ bên ngoài rồi khai nơi thực tập cho trường."
          action={<div className="flex flex-wrap justify-center gap-2"><Button asChild size="sm"><Link href="/thuc-tap">Xem tin thực tập</Link></Button><Button asChild size="sm" variant="outline"><Link href="/student/internships">Khai nơi tự liên hệ</Link></Button></div>} />
      ) : <>
        <p className="mb-3 text-sm text-[#667085]">{list.data.total} doanh nghiệp đã xác minh đang nhận đề nghị thực tập</p>
        <ul className="grid gap-3 md:grid-cols-2">
          {list.data.items.map((c) => {
            const current = live.get(c.id);
            return (
              <li key={c.id} className="flex flex-col rounded-2xl border border-[#e6e8ed] bg-white p-4">
                <div className="flex gap-3">
                  <CompanyLogo src={c.logo} name={c.name} className="h-12 w-12 shrink-0" />
                  <div className="min-w-0">
                    <Link href={`/doanh-nghiep/${c.id}`} className="font-semibold text-[#141d2f] hover:text-[#bd1e46]">{c.name}</Link>
                    <p className="flex flex-wrap items-center gap-x-3 text-xs text-[#667085]"><span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{c.industry}</span><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{c.province}</span></p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-[#475467]">{c.internshipNote || c.description}</p>
                {c.internshipMajors.length > 0 && <p className="mt-2 text-xs text-[#475467]"><span className="font-semibold">Nhận ngành:</span> {c.internshipMajors.join(", ")}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                  <span className="text-xs text-[#667085]">{c.repliedPercent != null ? `Đã trả lời ${c.repliedPercent}% đề nghị` : ""}</span>
                  <div className="flex gap-2">
                    {c.openPostings > 0 && <Button asChild size="sm" variant="outline"><Link href={`/thuc-tap?cong-ty=${c.id}`}><Briefcase className="mr-1.5 h-4 w-4" />{c.openPostings} tin</Link></Button>}
                    {current ? <Button asChild size="sm" variant="outline"><Link href={`${BASE}?de-nghi=${current.publicId}`}>Mở đề nghị</Link></Button> : <Button size="sm" onClick={() => onPick(c)}><Send className="mr-1.5 h-4 w-4" />Xin thực tập</Button>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {list.data.total > list.data.pageSize && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><Button size="sm" variant="outline" disabled={filter.page === 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Trang trước</Button><span>Trang {filter.page} / {Math.ceil(list.data.total / list.data.pageSize)}</span><Button size="sm" variant="outline" disabled={filter.page * list.data.pageSize >= list.data.total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Trang sau</Button></div>}
      </>}
      {samples && !filtered && filter.page === 1 && <SampleHosts hosts={samples.hosts} />}
    </div>
  );
}

function SentList({ data }: { data: MyRequests }) {
  if (!data.items.length) return <><Empty title="Bạn chưa có đề nghị hay lời mời nào" action={<Button asChild size="sm"><Link href={`${BASE}?muc=tim`}>Tìm doanh nghiệp</Link></Button>} /><SampleConversation me="student" /></>;
  return (
    <>
      <p className="mb-3 text-sm text-[#667085]">Đang chờ trả lời hoặc đang trao đổi: {data.live}/{data.maxLive}. Nên gửi vài nơi cùng lúc, đừng chờ một nơi.</p>
      <ul className="space-y-3">
        {data.items.map((r) => (
          <li key={r.publicId}>
            <Link href={`${BASE}?de-nghi=${r.publicId}`} className="flex gap-3 rounded-2xl border border-[#e6e8ed] bg-white p-4 hover:border-[#bd1e46]">
              <CompanyLogo src={r.companyLogo} name={r.companyName} className="h-11 w-11 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2"><p className="font-semibold text-[#141d2f]">{r.companyName}</p><RequestBadge request={r} /></div>
                <p className="text-sm text-[#475467]">{r.invite?.position ?? r.position}</p>
                {r.lastMessage && <p className={`mt-1 truncate text-sm ${r.unread ? "font-semibold text-[#141d2f]" : "text-[#667085]"}`}>{r.lastMessage.sender === "student" ? "Bạn: " : ""}{r.lastMessage.body}</p>}
                <p className="mt-1 text-xs text-[#667085]">{r.initiatedBy === "company" ? "Mời bạn" : "Gửi"} {timeAgo(r.createdAt).toLowerCase()}{r.unread ? ` · ${r.unread} tin nhắn mới` : ""}{r.status === "invited" ? " · Cần bạn trả lời" : ""}{r.status === "accepted" && !isChosen(r) ? " · Cần bạn quyết định" : ""}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

const plusDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86_400_000).toISOString().slice(0, 10);

function RequestForm({ company, data, onClose }: { company: HostCompany; data: MyRequests; onClose: () => void }) {
  const internships = useMyInternships();
  const resumes = useResumes();
  const actions = useMyRequestActions();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  // Dates follow the school's term when the student has one, so the company sees a period the school will accept.
  const term = internships.data?.registrations.find((r) => ["submitted", "eligible"].includes(r.status))?.term ?? internships.data?.openTerms[0] ?? null;
  const firstDay = plusDays(new Date().toISOString().slice(0, 10), 30);
  const [f, setF] = useState<RequestInput>({
    companyId: company.id, purpose: "graduation", position: "", thesisTopic: "", introduction: "", schoolName: data.defaults.schoolName, major: data.defaults.major,
    startDate: term?.startDate ?? firstDay, endDate: term?.endDate ?? plusDays(firstDay, 84), workSchedule: "full_time", daysPerWeek: null, resumeId: null, shareGpa: false, consent: false,
  });
  const set = <K extends keyof RequestInput>(k: K, v: RequestInput[K]) => setF((x) => ({ ...x, [k]: v }));
  useEffect(() => { if (term) setF((x) => ({ ...x, startDate: term.startDate, endDate: term.endDate, purpose: term.kind })); }, [term?.publicId]);
  const defaultCv = resumes.data?.find((r) => r.isDefault)?.id ?? resumes.data?.[0]?.id ?? null;
  useEffect(() => { if (defaultCv) setF((x) => ({ ...x, resumeId: x.resumeId ?? defaultCv })); }, [defaultCv]);
  const [tried, setTried] = useState(false);
  const template = () => letterTemplate({ ...data.defaults, ...f, companyName: company.name });
  const weeks = weeksBetween(f.startDate, f.endDate);
  const errors = {
    position: f.position.trim().length < 2 ? "Ghi mảng việc bạn muốn làm." : "",
    school: !f.schoolName?.trim() ? "Nhập tên trường." : "", major: !f.major?.trim() ? "Nhập ngành học." : "",
    dates: f.endDate <= f.startDate ? "Ngày kết thúc phải sau ngày bắt đầu." : "",
    letter: LETTER_BLANK.test(f.introduction) ? "Còn chỗ trong ngoặc vuông chưa điền." : f.introduction.trim().length < 80 ? "Viết tối thiểu 80 ký tự." : "",
    consent: f.consent ? "" : "Cần đồng ý để doanh nghiệp liên hệ được với bạn.",
  };
  const err = (k: keyof typeof errors) => (tried && errors[k] ? errors[k] : undefined);
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setTried(true);
    if (Object.values(errors).some(Boolean)) {
      requestAnimationFrame(() => document.querySelector("[data-request-form] .text-red-600")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    actions.send.mutate({ ...f, thesisTopic: f.thesisTopic?.trim() || null }, {
      onSuccess: (r) => { toast({ title: `Đã gửi đề nghị tới ${company.name}`, description: "Bạn nhận thông báo khi doanh nghiệp trả lời." }); navigate(`${BASE}?de-nghi=${r.publicId}`); },
      onError: (x) => toast({ title: "Chưa gửi được", description: x.message, variant: "destructive" }),
    });
  };
  return (
    <form onSubmit={submit} noValidate data-request-form>
      <SheetHeader><SheetTitle>Xin thực tập tại {company.name}</SheetTitle><SheetDescription>{company.industry} · {company.province}</SheetDescription></SheetHeader>
      {(company.internshipNote || company.internshipMajors.length > 0) && <div className="mt-4 rounded-xl bg-[#f8f9fb] p-3 text-sm text-[#344054]">{company.internshipNote && <p className="whitespace-pre-line">{company.internshipNote}</p>}{company.internshipMajors.length > 0 && <p className="mt-1"><strong>Nhận ngành:</strong> {company.internshipMajors.join(", ")}</p>}</div>}
      <div className="my-5 grid gap-4 sm:grid-cols-2">
        <Field label="Mục đích" required><select className={inputClass} value={f.purpose} onChange={(e) => set("purpose", e.target.value as RequestPurpose)}>{Object.entries(PURPOSE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Mảng việc muốn thực tập" required error={err("position")}><input className={inputClass} maxLength={160} value={f.position} onChange={(e) => set("position", e.target.value)} placeholder="VD: Lập trình web" /></Field>
        {f.purpose === "graduation" && <div className="sm:col-span-2"><Field label="Hướng đề tài đồ án" hint="Chưa chốt cũng được. Doanh nghiệp dựa vào đây để xem có người hướng dẫn phù hợp không."><input className={inputClass} maxLength={500} value={f.thesisTopic ?? ""} onChange={(e) => set("thesisTopic", e.target.value)} placeholder="VD: Hệ thống quản lý kho cho cửa hàng bán lẻ" /></Field></div>}
        {data.defaults.verifiedBySchool
          ? <p className="flex items-start gap-1.5 text-sm text-emerald-800 sm:col-span-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />{f.schoolName}, ngành {f.major}. Trường đã xác nhận.</p>
          : <><Field label="Trường" required error={err("school")}><input className={inputClass} maxLength={200} value={f.schoolName ?? ""} onChange={(e) => set("schoolName", e.target.value)} /></Field><Field label="Ngành học" required error={err("major")}><input className={inputClass} maxLength={160} value={f.major ?? ""} onChange={(e) => set("major", e.target.value)} /></Field></>}
        <Field label="Bắt đầu" required><input type="date" className={inputClass} value={f.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
        <Field label="Kết thúc" required error={err("dates")} hint={`${weeks} tuần${term ? `. Đợt của trường cần tối thiểu ${term.minWeeks} tuần.` : "."}`}><input type="date" className={inputClass} value={f.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
        <ScheduleFields schedule={f.workSchedule} days={f.daysPerWeek} onChange={(s, d) => setF((x) => ({ ...x, workSchedule: s, daysPerWeek: d }))} />
        <Field label="CV gửi kèm" hint={resumes.data?.length ? undefined : "Bạn chưa có CV."}><select className={inputClass} value={f.resumeId ?? ""} onChange={(e) => set("resumeId", Number(e.target.value) || null)}><option value="">Không đính kèm</option>{(resumes.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select></Field>
        {!resumes.isLoading && !resumes.data?.length && <p className="text-sm sm:col-span-2"><Link href="/student/cv" className="font-semibold text-[#bd1e46] hover:underline">Tạo CV trước khi gửi</Link> để doanh nghiệp dễ nhận lời hơn.</p>}
        <div className="sm:col-span-2">
          <div className="mb-1 flex items-center justify-between gap-2"><span className="text-sm font-medium text-slate-700">Thư gửi doanh nghiệp <span className="text-red-500">*</span></span><button type="button" onClick={() => { if (!f.introduction.trim() || window.confirm("Thay nội dung đang viết bằng thư mẫu?")) set("introduction", template()); }} className="inline-flex items-center gap-1 text-sm font-semibold text-[#bd1e46] hover:underline"><PenLine className="h-4 w-4" />Dùng thư mẫu</button></div>
          <textarea aria-label="Thư gửi doanh nghiệp" rows={12} maxLength={3000} className={inputClass} value={f.introduction} onChange={(e) => set("introduction", e.target.value)} placeholder="Bấm Dùng thư mẫu, rồi thay các chỗ trong ngoặc vuông bằng thông tin của bạn." />
          {err("letter") ? <span className="mt-1 block text-xs text-red-600">{errors.letter}</span> : <span className="mt-1 block text-xs text-slate-500">{f.introduction.length}/3000 ký tự</span>}
        </div>
        {data.defaults.hasGpa && <label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" className="mt-1" checked={f.shareGpa} onChange={(e) => set("shareGpa", e.target.checked)} />Cho doanh nghiệp này xem điểm trung bình của tôi</label>}
        <div className="sm:col-span-2"><label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={f.consent} onChange={(e) => set("consent", e.target.checked)} />Tôi đồng ý chia sẻ họ tên, email, số điện thoại và CV đính kèm với {company.name}.</label>{err("consent") && <span className="mt-1 block text-xs text-red-600">{errors.consent}</span>}</div>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="ghost" onClick={onClose}>Hủy</Button><Button type="submit" disabled={actions.send.isPending}><Send className="mr-1.5 h-4 w-4" />{actions.send.isPending ? "Đang gửi…" : "Gửi đề nghị"}</Button></div>
    </form>
  );
}

function Detail({ publicId }: { publicId: string }) {
  const query = useMyRequest(publicId);
  const internships = useMyInternships();
  const mine = useMyRequests();
  const actions = useMyRequestActions();
  const { toast } = useToast();
  // Reading marks the messages as read on the server; refresh the list so its badge follows.
  const loaded = query.data?.messages.length;
  useEffect(() => { if (loaded !== undefined) void mine.refetch(); }, [loaded]);
  if (query.isLoading) return <Spinner />;
  if (query.isError || !query.data) return <ErrorNote error={query.error} onRetry={() => query.refetch()} />;
  const r = query.data;
  const fail = (title: string) => (e: Error) => toast({ title, description: e.message, variant: "destructive" });
  const registered = internships.data?.registrations.some((x) => ["submitted", "eligible"].includes(x.status)) ?? false;
  const chosen = isChosen(r);
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link href={`${BASE}?muc=da-gui`} className="inline-flex items-center gap-1 text-sm font-semibold text-[#475467] hover:text-[#bd1e46]"><ArrowLeft className="h-4 w-4" />Đề nghị và lời mời</Link>
      <div className="flex flex-wrap items-center gap-3">
        <CompanyLogo src={r.companyLogo} name={r.companyName} className="h-12 w-12" />
        <div className="min-w-0 flex-1"><h1 className="font-display text-xl font-bold text-[#141d2f]">{r.companyName}</h1><p className="text-sm text-[#667085]">{r.invite?.position ?? r.position} · {PURPOSE_LABEL[r.purpose]}</p></div>
        <RequestBadge request={r} />
      </div>

      {r.status === "invited" && <InviteAnswer request={r} />}

      {r.status === "accepted" && r.offer && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-emerald-800"><CheckCircle2 className="h-5 w-5" />{r.companyName} nhận bạn thực tập</h2>
          {r.decisionNote && <p className="mt-1 whitespace-pre-line text-sm text-[#344054]">{r.decisionNote}</p>}
          <div className="my-4"><OfferFacts offer={r.offer} /></div>
          {chosen ? <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{r.placementStatus === "pending" ? "Bạn đã chọn nơi này. Nhà trường đang duyệt." : "Nhà trường và doanh nghiệp đều đã xác nhận."} <Link href="/student/internships" className="font-semibold underline">Xem ở Thực tập của tôi</Link></p>
            : registered ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3"><p className="text-sm text-emerald-900">Chọn nơi này để gửi nhà trường duyệt. Các đề nghị khác tự đóng khi trường duyệt xong.</p><Button disabled={actions.choose.isPending} onClick={() => actions.choose.mutate(publicId, { onSuccess: (x) => toast({ title: "Đã gửi nhà trường duyệt", description: x.termName }), onError: fail("Chưa chọn được") })}>Chọn nơi này</Button></div>
            : <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-3"><p className="text-sm text-amber-900">Để kỳ thực tập được trường công nhận, bạn đăng ký đợt thực tập của trường trước, rồi quay lại chọn nơi này. Nếu trường chưa dùng CareerConnect, bạn liên hệ người hướng dẫn ở trên và làm giấy tờ với khoa.</p><Button asChild variant="outline"><Link href="/student/internships">Đăng ký đợt</Link></Button></div>}
        </section>
      )}
      {r.status === "declined" && <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{r.companyName} chưa nhận lần này: {r.decisionNote} <Link href={`${BASE}?muc=tim`} className="font-semibold underline">Tìm nơi khác</Link></p>}
      {r.status === "withdrawn" && r.decisionNote && <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">{r.decisionNote}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Conversation me="student" intro={r.initiatedBy === "company" ? null : r.introduction} introAt={r.createdAt} introName="Bạn" messages={r.messages} canWrite={isLive(r.status)} busy={actions.message.isPending} closedNote={r.status === "invited" ? "Đồng ý trao đổi ở trên để nhắn tin với doanh nghiệp." : "Đề nghị đã kết thúc."}
          quickReplies={["Dạ, em có thể phỏng vấn vào thời gian anh/chị sắp xếp ạ.", "Anh/chị cho em hỏi công ty đã xem đề nghị của em chưa ạ?", "Công ty có thể hướng dẫn đề tài đồ án của em không ạ?"]}
          onSend={(body, done) => actions.message.mutate({ publicId, body }, { onSuccess: done, onError: fail("Chưa gửi được") })} />
        <aside className="h-fit space-y-4 rounded-2xl border border-[#e6e8ed] bg-white p-4">
          <h2 className="font-semibold text-[#141d2f]">{r.initiatedBy === "company" ? "Đơn của bạn" : "Đề nghị của bạn"}</h2>
          <Facts rows={[["Thời gian", periodText(r)], ["Lịch", scheduleText(r)], ...(r.thesisTopic ? [["Đề tài", r.thesisTopic] as [string, string]] : []), ...(r.initiatedBy === "student" ? [["Doanh nghiệp xem", r.companyViewedAt ? timeAgo(r.companyViewedAt) : "Chưa xem"] as [string, string]] : [])]} />
          {r.resumeSnapshot && <ResumeSnapshot resume={r.resumeSnapshot} />}
          {isLive(r.status) && !chosen && <Button variant="ghost" size="sm" className="w-full text-red-600" disabled={actions.withdraw.isPending} onClick={() => window.confirm(`Rút đề nghị với ${r.companyName}?`) && actions.withdraw.mutate(publicId, { onSuccess: () => toast({ title: "Đã rút đề nghị" }), onError: fail("Không rút được") })}>Rút đề nghị</Button>}
        </aside>
      </div>
    </div>
  );
}

/** Lời mời từ doanh nghiệp đã đọc đơn (INT-21): sinh viên đồng ý thì liên hệ và tin nhắn mới mở. */
function InviteAnswer({ request: r }: { request: RequestDetail }) {
  const actions = useMyRequestActions();
  const { toast } = useToast();
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  const answer = (accept: boolean) => actions.respond.mutate({ publicId: r.publicId, accept, note: note.trim() || null }, {
    onSuccess: () => { setDeclining(false); toast({ title: accept ? "Đã mở trao đổi" : "Đã trả lời", description: accept ? `${r.companyName} liên hệ được với bạn. Bạn có thể nhắn tin ngay bên dưới.` : `${r.companyName} đã được báo.` }); },
    onError: (e) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" }),
  });
  return (
    <section className="rounded-2xl border border-[#f3c4d1] bg-white p-5">
      <h2 className="font-display text-lg font-bold text-[#141d2f]">{r.companyName} đã xem đơn và mời bạn thực tập</h2>
      <div className="my-4"><Facts rows={[["Vị trí", r.invite?.position ?? r.position], ["Phụ cấp dự kiến", r.invite?.stipendVnd ? formatVnd(r.invite.stipendVnd) : "Chưa nêu, bạn nên hỏi"], ["Địa điểm", r.invite?.workAddress ?? "Chưa nêu, bạn nên hỏi"], ["Hết hạn trả lời", new Date(Date.parse(r.createdAt) + 14 * 86_400_000).toLocaleDateString("vi-VN")]]} /></div>
      <Field label={declining ? "Lý do (không bắt buộc)" : "Lời nhắn cho doanh nghiệp (không bắt buộc)"}><textarea rows={2} maxLength={1000} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder={declining ? "VD: Em đã có nơi khác phù hợp với đề tài hơn." : "VD: Em phỏng vấn được các buổi chiều thứ 3 và thứ 5."} /></Field>
      <p className="mt-3 text-sm text-[#475467]">{declining ? "Doanh nghiệp không nhận được email, số điện thoại của bạn và không giữ CV từ lời mời này." : `Khi đồng ý, bạn cho ${r.companyName} xem email và số điện thoại để hẹn phỏng vấn. Bạn chưa bị ràng buộc nhận nơi này.`}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {declining ? <><Button variant="destructive" disabled={actions.respond.isPending} onClick={() => answer(false)}>Xác nhận chưa nhận lời mời</Button><Button variant="ghost" onClick={() => setDeclining(false)}>Quay lại</Button></>
          : <><Button disabled={actions.respond.isPending} onClick={() => answer(true)}>Đồng ý trao đổi</Button><Button variant="outline" onClick={() => setDeclining(true)}>Chưa nhận lời mời</Button><Button asChild variant="ghost"><Link href={`/doanh-nghiep/${r.companyId}`}>Xem trang công ty</Link></Button></>}
      </div>
    </section>
  );
}
