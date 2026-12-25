import { useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertCircle, BadgeCheck, CalendarDays, CheckCircle2, ClipboardList, GraduationCap, Link2, Search } from "lucide-react";
import { useListSchools } from "@workspace/api-client-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useMeta, useResumes } from "../api";
import { Empty, ErrorNote, Field, PageTitle, Spinner, inputClass } from "../shared";
import {
  REGISTRATION_STATUS_LABEL, ROUTE_HINT, ROUTE_LABEL, TERM_KIND_LABEL, formatDay, useMyInternships, useStudentInternshipActions, weeksBetween,
  type InternshipRoute, type MyInternships, type PlacementInput, type RegistrationInput,
} from "../internships";
import { isChosen, isLive, useMyRequests } from "../internship-requests";
import { StudentPlacementWork } from "./StudentPlacementWork";
import { PhaseBadge, PlacementFacts, PlacementFields, PlacementTracker, ScheduleFields, emptyPlacement } from "../internship-ui";

/** Thực tập của tôi (sinh viên): liên kết MSSV, đợt đang mở, đăng ký, tiến trình xác nhận ba bên. */
export default function StudentInternships() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

type OpenTerm = MyInternships["openTerms"][number];

function Content() {
  const data = useMyInternships();
  const [registering, setRegistering] = useState<OpenTerm | null>(null);
  const [declaring, setDeclaring] = useState<MyInternships["registrations"][number] | null>(null);

  if (data.isLoading) return <Spinner />;
  if (data.isError) return <ErrorNote error={data.error} onRetry={() => data.refetch()} />;
  const { student, openTerms, registrations } = data.data!;
  const newTerms = openTerms.filter((t) => !t.registered);
  const active = registrations.filter((r) => r.status !== "withdrawn");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageTitle title="Thực tập của tôi" subtitle="Đăng ký đợt thực tập của trường, khai nơi thực tập và theo dõi trường, doanh nghiệp xác nhận." />

      {student ? <StudentCard student={student} /> : <LinkCard />}

      <Journey linked={!!student} registrations={active} />

      {active.map((reg) => <RegistrationCard key={reg.publicId} reg={reg} onDeclare={() => setDeclaring(reg)} />)}

      <section>
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-[#141d2f]"><CalendarDays className="h-5 w-5 text-[#bd1e46]" />Đợt thực tập đang mở</h2>
        {newTerms.length === 0 ? (
          <Empty title={openTerms.length ? "Bạn đã đăng ký tất cả các đợt đang mở" : "Chưa có đợt thực tập nào đang mở cho bạn"} hint={student ? "Khi trường mở đợt cho ngành, khóa hoặc lớp của bạn, đợt sẽ hiện ở đây và bạn nhận thông báo." : "Liên kết mã số sinh viên để thấy các đợt thực tập trường mở cho bạn."}
            action={<Button asChild variant="outline"><Link href="/thuc-tap"><Search className="mr-1.5 h-4 w-4" />Xem tin thực tập trên sàn</Link></Button>} />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {newTerms.map((term) => <TermCard key={term.publicId} term={term} onRegister={() => setRegistering(term)} />)}
          </ul>
        )}
      </section>

      <Sheet open={!!registering} onOpenChange={(open) => !open && setRegistering(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {registering && <RegisterWizard term={registering} student={student} onDone={() => setRegistering(null)} />}
        </SheetContent>
      </Sheet>
      <Sheet open={!!declaring} onOpenChange={(open) => !open && setDeclaring(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {declaring && <DeclarePlacement reg={declaring} onDone={() => setDeclaring(null)} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Năm bước từ lúc liên kết mã số sinh viên tới lúc đi thực tập, kèm việc cần làm ngay. */
function Journey({ linked, registrations }: { linked: boolean; registrations: MyInternships["registrations"] }) {
  const requests = useMyRequests();
  const items = requests.data?.items ?? [];
  const live = registrations.flatMap((r) => r.placements).find((p) => ["pending", "confirmed", "grading", "completed"].includes(p.status));
  const registered = registrations.some((r) => r.status !== "ineligible");
  const open = items.filter((r) => isLive(r.status));
  const accepted = items.find((r) => r.status === "accepted" && !isChosen(r));
  const invited = items.find((r) => r.status === "invited");
  const done = [linked, registered, open.length > 0 || !!live, !!accepted || live?.companyDecision === "confirmed", !!live && live.status !== "pending"];
  const labels = ["Liên kết mã sinh viên", "Đăng ký đợt", "Liên hệ doanh nghiệp", "Doanh nghiệp nhận", "Trường duyệt"];
  const next = live ? (live.status !== "pending" ? null : live.schoolDecision === "pending" ? { text: "Nhà trường đang duyệt nơi thực tập của bạn.", href: null, label: "" } : { text: "Trường đã duyệt, đang chờ doanh nghiệp xác nhận.", href: null, label: "" })
    : invited ? { text: `${invited.companyName} mời bạn thực tập. Trả lời trước khi lời mời hết hạn.`, href: `/student/internship-requests?de-nghi=${invited.publicId}`, label: "Xem lời mời" }
    : accepted ? (registered ? { text: `${accepted.companyName} đã nhận bạn. Chọn nơi này để gửi trường duyệt.`, href: `/student/internship-requests?de-nghi=${accepted.publicId}`, label: "Xem và chọn" } : { text: `${accepted.companyName} đã nhận bạn. Đăng ký đợt của trường bên dưới để gửi duyệt.`, href: null, label: "" })
    : open.length ? { text: `Bạn đang chờ ${open.length} doanh nghiệp trả lời. Gửi thêm vài nơi để chắc có chỗ.`, href: "/student/internship-requests?muc=da-gui", label: "Xem đề nghị" }
    : { text: "Đăng một đơn kèm CV để nhiều doanh nghiệp cùng xem, và gửi thêm đề nghị tới nơi bạn thích nhất.", href: "/student/internship-listing", label: "Đăng đơn xin thực tập" };
  if (requests.isLoading || (live && live.status !== "pending")) return null;
  return (
    <section aria-label="Tiến trình tìm nơi thực tập" className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
      <ol className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5">
        {labels.map((label, i) => (
          <li key={label} className={`border-t-2 pt-2 text-sm ${done[i] ? "border-emerald-500 text-emerald-800" : "border-slate-200 text-[#667085]"}`}>
            <span className="flex items-center gap-1.5 font-semibold">{done[i] ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <span className="h-3 w-3 shrink-0 rounded-full border-2 border-slate-300" />}{label}</span>
          </li>
        ))}
      </ol>
      {next && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f8f9fb] p-3"><p className="text-sm text-[#344054]">{next.text}</p>{next.href && <Button asChild size="sm"><Link href={next.href}>{next.label}</Link></Button>}</div>}
    </section>
  );
}

function StudentCard({ student }: { student: NonNullable<MyInternships["student"]> }) {
  const facts: [string, string][] = [
    ["Mã số sinh viên", student.studentCode], ["Ngành", student.programName ?? student.major], ["Khóa", student.cohortName ?? "—"], ["Lớp", student.className ?? "—"],
    ["Sinh viên năm", student.academicYearNo ? String(student.academicYearNo) : "—"], ["Tín chỉ tích lũy", student.creditsEarned != null ? String(student.creditsEarned) : "Trường chưa cập nhật"],
    ["Điểm trung bình", student.gpa ?? "Trường chưa cập nhật"],
  ];
  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><BadgeCheck className="h-4 w-4" />Dữ liệu từ {student.schoolName}</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-[#667085]">{k}</dt><dd className="font-medium text-[#141d2f]">{v}</dd></div>)}
      </dl>
      <p className="mt-3 text-xs text-[#667085]">Thông tin này do nhà trường cung cấp, bạn không tự sửa được. Sai sót hãy báo phòng đào tạo.</p>
    </section>
  );
}

function LinkCard() {
  const schools = useListSchools({});
  const actions = useStudentInternshipActions();
  const { toast } = useToast();
  const [form, setForm] = useState({ schoolId: 0, studentCode: "", dateOfBirth: "" });
  const submit = () => actions.link.mutate(form, {
    onSuccess: () => toast({ title: "Đã liên kết mã số sinh viên" }),
    onError: (e) => toast({ title: "Chưa liên kết được", description: e.message, variant: "destructive" }),
  });
  return (
    <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
      <p className="flex items-center gap-2 font-semibold text-[#141d2f]"><Link2 className="h-4 w-4 text-[#bd1e46]" />Liên kết mã số sinh viên</p>
      <p className="mt-1 text-sm text-[#667085]">Đăng nhập bằng email trường cấp sẽ tự liên kết. Nếu bạn dùng email cá nhân, nhập mã số sinh viên và ngày sinh để hệ thống tìm trong dữ liệu của trường.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Field label="Trường" required>
            <select className={inputClass} value={form.schoolId || ""} onChange={(e) => setForm({ ...form, schoolId: Number(e.target.value) })}>
              <option value="">Chọn trường</option>
              {(schools.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Mã số sinh viên" required><input className={inputClass} value={form.studentCode} onChange={(e) => setForm({ ...form, studentCode: e.target.value })} maxLength={40} /></Field>
        <Field label="Ngày sinh" required><input type="date" className={inputClass} value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></Field>
      </div>
      <div className="mt-3 flex justify-end"><Button disabled={!form.schoolId || form.studentCode.trim().length < 3 || !form.dateOfBirth || actions.link.isPending} onClick={submit}>Liên kết</Button></div>
    </section>
  );
}

function TermCard({ term, onRegister }: { term: OpenTerm; onRegister: () => void }) {
  const e = term.eligibility;
  return (
    <li className="flex flex-col rounded-2xl border border-[#e6e8ed] bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#bd1e46]">{TERM_KIND_LABEL[term.kind]} · {term.schoolName}</p>
      <h3 className="mt-1 font-display text-lg font-bold text-[#141d2f]">{term.name}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-sm">
        <dt className="text-[#667085]">Hạn đăng ký</dt><dd className="font-semibold text-[#141d2f]">{formatDay(term.registrationDeadline)}</dd>
        <dt className="text-[#667085]">Thời gian</dt><dd className="font-medium">{formatDay(term.startDate)} – {formatDay(term.endDate)}</dd>
        <dt className="text-[#667085]">Tối thiểu</dt><dd className="font-medium">{term.minWeeks} tuần</dd>
        {term.minCredits != null && <><dt className="text-[#667085]">Tín chỉ tích lũy</dt><dd className="font-medium">≥ {term.minCredits}</dd></>}
        {term.minGpa != null && <><dt className="text-[#667085]">Điểm trung bình</dt><dd className="font-medium">≥ {term.minGpa}{term.gpaScale ? `/${term.gpaScale}` : ""}</dd></>}
      </dl>
      {term.prerequisiteNote && <p className="mt-2 text-xs text-[#667085]">{term.prerequisiteNote}</p>}
      <div className={`mt-3 rounded-lg px-3 py-2 text-xs ${e.result === "eligible" ? "bg-emerald-50 text-emerald-800" : e.result === "ineligible" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>
        {e.result === "eligible" ? <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4" />Bạn đủ điều kiện theo dữ liệu của trường.</span>
          : <span className="flex items-start gap-1.5"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{e.reasons.join(" ")}</span>}
      </div>
      <div className="mt-auto flex justify-end pt-4">
        {term.registered ? <span className="text-sm font-semibold text-emerald-700">Đã đăng ký</span>
          : <Button disabled={e.result === "ineligible"} onClick={onRegister}><ClipboardList className="mr-1.5 h-4 w-4" />Đăng ký đợt</Button>}
      </div>
    </li>
  );
}

function RegistrationCard({ reg, onDeclare }: { reg: MyInternships["registrations"][number]; onDeclare: () => void }) {
  const actions = useStudentInternshipActions();
  const { toast } = useToast();
  const live = reg.placements.find((p) => ["pending", "confirmed", "grading"].includes(p.status)) ?? reg.placements.find((p) => p.status === "completed");
  const past = reg.placements.filter((p) => p !== live);
  const canDeclare = !live && ["submitted", "eligible"].includes(reg.status) && reg.term.allowedRoutes.includes("self_arranged");
  const withdraw = () => {
    if (!window.confirm("Rút đăng ký đợt thực tập này? Nơi thực tập đang chờ xác nhận (nếu có) cũng bị hủy.")) return;
    actions.withdraw.mutate(reg.publicId, { onSuccess: () => toast({ title: "Đã rút đăng ký" }), onError: (e) => toast({ title: "Không rút được", description: e.message, variant: "destructive" }) });
  };
  return (
    <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#bd1e46]">{TERM_KIND_LABEL[reg.term.kind]} · {reg.term.schoolName}</p>
          <h2 className="font-display text-lg font-bold text-[#141d2f]">{reg.term.name}</h2>
          <p className="mt-0.5 text-sm text-[#667085]">{ROUTE_LABEL[reg.route]} · {REGISTRATION_STATUS_LABEL[reg.status]}</p>
        </div>
        <div className="flex gap-2">
          {canDeclare && <Button size="sm" variant="outline" onClick={onDeclare}>Khai nơi tự liên hệ</Button>}
          {["submitted", "eligible", "ineligible"].includes(reg.status) && <Button size="sm" variant="ghost" className="text-red-600" onClick={withdraw}>Rút đăng ký</Button>}
        </div>
      </div>
      {reg.eligibilityNote && <p className={`mt-3 rounded-lg px-3 py-2 text-xs ${reg.status === "ineligible" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{reg.eligibilityNote}</p>}
      {live ? (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between"><p className="text-sm font-semibold text-[#141d2f]">Nơi thực tập</p><PhaseBadge placement={live} /></div>
          <PlacementTracker placement={live} />
          <PlacementFacts placement={live} />
          {live.schoolNote && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-[#475467]">Nhà trường: {live.schoolNote}</p>}
          {["confirmed", "grading", "completed"].includes(live.status) && <StudentPlacementWork publicId={live.publicId} />}
        </div>
      ) : reg.route === "apply" && ["submitted", "eligible"].includes(reg.status) ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-[#475467]">
          Gửi đề nghị thẳng tới doanh nghiệp hoặc ứng tuyển tin thực tập. Nơi nhận bạn sẽ được gửi về trường duyệt và hiện ở đây.
          <div className="mt-3 flex flex-wrap gap-2"><Button asChild size="sm"><Link href="/student/internship-listing">Đăng đơn kèm CV</Link></Button><Button asChild size="sm" variant="outline"><Link href="/student/internship-requests?muc=tim"><Search className="mr-1.5 h-4 w-4" />Tìm doanh nghiệp</Link></Button><Button asChild size="sm" variant="outline"><Link href="/thuc-tap">Xem tin thực tập</Link></Button></div>
        </div>
      ) : reg.route === "school_assigned" && ["submitted", "eligible"].includes(reg.status) ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-[#475467]">Nhà trường sẽ ghép bạn với doanh nghiệp đối tác của đợt. Bạn nhận thông báo khi có kết quả.</p>
      ) : null}
      {past.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-[#667085]">Nơi thực tập trước đó ({past.length})</summary>
          <ul className="mt-2 space-y-2">
            {past.map((p) => (
              <li key={p.publicId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                <span>{p.companyName} · {p.position}</span>
                <span className="flex items-center gap-2"><PhaseBadge placement={p} />{(p.schoolNote || p.companyNote || p.cancelReason) && <span className="text-xs text-[#667085]">{p.cancelReason ?? (p.schoolDecision === "rejected" ? p.schoolNote : p.companyNote)}</span>}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

const STEPS = ["Thông tin học tập", "Đường vào và thời gian", "Nơi thực tập", "Hồ sơ và cam kết"];

/** F-SV1: đăng ký đợt thực tập, 4 bước. */
function RegisterWizard({ term, student, onDone }: { term: OpenTerm; student: MyInternships["student"]; onDone: () => void }) {
  const meta = useMeta();
  const resumes = useResumes();
  const actions = useStudentInternshipActions();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RegistrationInput>({
    route: term.allowedRoutes[0]!, availableFrom: term.startDate, availableTo: term.endDate, workSchedule: "full_time", daysPerWeek: null,
    provinceIds: [], remoteOk: false, resumeId: null, shareGpa: false, emergencyContact: { name: "", relation: "", phone: "" }, note: "", commitment: false,
  });
  const [placement, setPlacement] = useState<PlacementInput>(emptyPlacement(term.startDate, term.endDate));
  const set = <K extends keyof RegistrationInput>(key: K, v: RegistrationInput[K]) => setForm((f) => ({ ...f, [key]: v }));
  const defaultResume = useMemo(() => resumes.data?.find((r) => r.isDefault)?.id ?? resumes.data?.[0]?.id ?? null, [resumes.data]);

  const stepError = (() => {
    if (step === 1) {
      if (form.availableTo <= form.availableFrom) return "Ngày kết thúc phải sau ngày bắt đầu.";
      if (weeksBetween(form.availableFrom, form.availableTo) < term.minWeeks) return `Khoảng thời gian có thể đi cần tối thiểu ${term.minWeeks} tuần.`;
    }
    if (step === 2 && form.route === "self_arranged") {
      if (placement.companyName.trim().length < 2 || placement.workAddress.trim().length < 5 || placement.position.trim().length < 2) return "Nhập tên doanh nghiệp, địa chỉ và vị trí.";
      if (placement.jobDescription.trim().length < 50) return "Mô tả công việc dự kiến tối thiểu 50 ký tự.";
      if (!placement.mentorName.trim() || !/^\S+@\S+\.\S+$/.test(placement.mentorEmail)) return "Nhập tên và email người hướng dẫn.";
      if (weeksBetween(placement.startDate, placement.endDate) < term.minWeeks) return `Thời gian thực tập cần tối thiểu ${term.minWeeks} tuần.`;
    }
    if (step === 3) {
      const c = form.emergencyContact;
      if (c.name.trim().length < 2 || c.relation.trim().length < 2 || !/^(\+?84|0)[0-9 .-]{8,13}$/.test(c.phone.trim())) return "Nhập đủ liên hệ khẩn cấp với số điện thoại hợp lệ.";
      if (!form.commitment) return "Cần đánh dấu cam kết tuân thủ nội quy thực tập.";
    }
    return null;
  })();

  const submit = () => {
    const body: RegistrationInput = {
      ...form, resumeId: form.resumeId ?? defaultResume, note: form.note?.trim() || null,
      placement: form.route === "self_arranged" ? { ...placement, companyTaxCode: placement.companyTaxCode?.trim() || null, department: placement.department?.trim() || null, mentorTitle: placement.mentorTitle?.trim() || null, mentorPhone: placement.mentorPhone?.trim() || null } : null,
    };
    actions.register.mutate({ termPublicId: term.publicId, body }, {
      onSuccess: (r) => { toast({ title: "Đã gửi đăng ký", description: r.status === "eligible" ? "Bạn đủ điều kiện theo dữ liệu của trường." : "Nhà trường sẽ kiểm tra điều kiện của bạn." }); onDone(); },
      onError: (e) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" }),
    });
  };

  return (
    <div>
      <SheetHeader>
        <SheetTitle>Đăng ký: {term.name}</SheetTitle>
        <SheetDescription>{term.schoolName} · hạn {formatDay(term.registrationDeadline)}</SheetDescription>
      </SheetHeader>
      <ol className="my-5 grid grid-cols-4 gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-semibold ${i === step ? "border-[#bd1e46] bg-[#fdf0f3] text-[#bd1e46]" : i < step ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}>{i + 1}. {label}</li>
        ))}
      </ol>

      {step === 0 && (student ? <StudentCard student={student} /> : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Tài khoản chưa liên kết mã số sinh viên. Bạn vẫn đăng ký được vì trường đã xác nhận học vấn của bạn; cán bộ sẽ kiểm tra điều kiện thủ công.
        </div>
      ))}

      {step === 1 && (
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-[#141d2f]">Bạn tìm nơi thực tập bằng cách nào?</legend>
            <div className="space-y-2">
              {term.allowedRoutes.map((r: InternshipRoute) => (
                <label key={r} className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${form.route === r ? "border-[#bd1e46] bg-[#fdf0f3]" : "border-slate-200"}`}>
                  <input type="radio" name="route" checked={form.route === r} onChange={() => set("route", r)} className="mt-1" />
                  <span><span className="block text-sm font-semibold">{ROUTE_LABEL[r]}</span><span className="block text-xs text-[#667085]">{ROUTE_HINT[r]}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Có thể bắt đầu từ" required><input type="date" className={inputClass} value={form.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} /></Field>
            <Field label="Đến ngày" required><input type="date" className={inputClass} value={form.availableTo} onChange={(e) => set("availableTo", e.target.value)} /></Field>
            <ScheduleFields schedule={form.workSchedule} days={form.daysPerWeek ?? null} onChange={(s, d) => setForm((f) => ({ ...f, workSchedule: s, daysPerWeek: d }))} />
            <Field label="Khu vực có thể đi (tối đa 3)">
              <select multiple className={`${inputClass} h-24`} value={form.provinceIds.map(String)} onChange={(e) => set("provinceIds", [...e.target.selectedOptions].map((o) => Number(o.value)).slice(0, 3))}>
                {(meta.data?.provinces ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.remoteOk} onChange={(e) => set("remoteOk", e.target.checked)} />Có thể thực tập từ xa</label>
        </div>
      )}

      {step === 2 && (form.route === "self_arranged" ? <PlacementFields value={placement} onChange={setPlacement} minWeeks={term.minWeeks} /> : (
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-[#475467]">{ROUTE_HINT[form.route]} Bước này không cần khai thêm.</p>
      ))}

      {step === 3 && (
        <div className="space-y-4">
          <Field label="CV gửi doanh nghiệp" hint={resumes.data?.length ? undefined : "Bạn chưa có CV. Tạo ở mục CV của tôi để doanh nghiệp xem được năng lực."}>
            <select className={inputClass} value={form.resumeId ?? defaultResume ?? ""} onChange={(e) => set("resumeId", e.target.value ? Number(e.target.value) : null)}>
              <option value="">Không đính kèm</option>
              {(resumes.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.title}{r.isDefault ? " (mặc định)" : ""}</option>)}
            </select>
          </Field>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={form.shareGpa} onChange={(e) => set("shareGpa", e.target.checked)} /><span>Cho doanh nghiệp xem điểm trung bình<span className="block text-xs text-[#667085]">Mặc định không. Nhà trường luôn thấy điểm của bạn.</span></span></label>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm font-semibold text-[#141d2f]">Liên hệ khẩn cấp</p><p className="mb-2 text-xs text-[#667085]">Chỉ nhà trường thấy.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Họ tên" required><input className={inputClass} value={form.emergencyContact.name} onChange={(e) => set("emergencyContact", { ...form.emergencyContact, name: e.target.value })} /></Field>
              <Field label="Quan hệ" required><input className={inputClass} value={form.emergencyContact.relation} onChange={(e) => set("emergencyContact", { ...form.emergencyContact, relation: e.target.value })} placeholder="Bố, mẹ..." /></Field>
              <Field label="Điện thoại" required><input className={inputClass} inputMode="tel" value={form.emergencyContact.phone} onChange={(e) => set("emergencyContact", { ...form.emergencyContact, phone: e.target.value })} /></Field>
            </div>
          </div>
          <Field label="Ghi chú cho nhà trường"><textarea className={inputClass} rows={2} maxLength={1000} value={form.note ?? ""} onChange={(e) => set("note", e.target.value)} placeholder="Ví dụ: cần hỗ trợ chỗ ở, đang đi làm thêm buổi tối..." /></Field>
          <label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm"><input type="checkbox" className="mt-1" checked={form.commitment} onChange={(e) => set("commitment", e.target.checked)} />Tôi cam kết thông tin khai là đúng và tuân thủ nội quy thực tập của nhà trường và doanh nghiệp tiếp nhận.</label>
        </div>
      )}

      {stepError && step > 0 && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">{stepError}</p>}
      <div className="mt-6 flex justify-between gap-2 border-t border-slate-100 pt-4">
        <Button variant="ghost" onClick={() => (step === 0 ? onDone() : setStep(step - 1))}>{step === 0 ? "Hủy" : "Quay lại"}</Button>
        {step < STEPS.length - 1
          ? <Button disabled={!!stepError} onClick={() => setStep(step + 1)}>Tiếp tục</Button>
          : <Button disabled={!!stepError || actions.register.isPending} onClick={submit}><GraduationCap className="mr-1.5 h-4 w-4" />Gửi đăng ký</Button>}
      </div>
    </div>
  );
}

function DeclarePlacement({ reg, onDone }: { reg: MyInternships["registrations"][number]; onDone: () => void }) {
  const actions = useStudentInternshipActions();
  const { toast } = useToast();
  const [value, setValue] = useState<PlacementInput>(emptyPlacement(reg.availableFrom, reg.availableTo));
  const ready = value.companyName.trim().length >= 2 && value.workAddress.trim().length >= 5 && value.position.trim().length >= 2 && value.jobDescription.trim().length >= 50
    && value.mentorName.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(value.mentorEmail) && weeksBetween(value.startDate, value.endDate) >= reg.term.minWeeks;
  const submit = () => actions.declarePlacement.mutate({
    registrationPublicId: reg.publicId,
    body: { ...value, companyTaxCode: value.companyTaxCode?.trim() || null, department: value.department?.trim() || null, mentorTitle: value.mentorTitle?.trim() || null, mentorPhone: value.mentorPhone?.trim() || null },
  }, {
    onSuccess: () => { toast({ title: "Đã gửi nơi thực tập cho nhà trường duyệt" }); onDone(); },
    onError: (e) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" }),
  });
  return (
    <div>
      <SheetHeader><SheetTitle>Khai nơi thực tập tự liên hệ</SheetTitle><SheetDescription>{reg.term.name}</SheetDescription></SheetHeader>
      <div className="my-5"><PlacementFields value={value} onChange={setValue} minWeeks={reg.term.minWeeks} /></div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button variant="ghost" onClick={onDone}>Hủy</Button>
        <Button disabled={!ready || actions.declarePlacement.isPending} onClick={submit}>Gửi trường duyệt</Button>
      </div>
    </div>
  );
}
