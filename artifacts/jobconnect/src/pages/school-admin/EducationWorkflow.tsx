import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import SchoolAccessGate from "@/components/school-admin/SchoolAccessGate";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertCircle, Check, ChevronRight, ClipboardList, GraduationCap,
  Loader2, RefreshCw, Search, ShieldCheck, UserRound, Waypoints,
} from "lucide-react";
import {
  educationJson, useEducationCycles, useEducationMethods, useEducationPrograms,
  type EducationCycle, type EducationMethod, type EducationProgram,
} from "@/hooks/use-education-catalog";

type RecordItem = Record<string, any>;
type Tab = "admissions" | "academic" | "success" | "timeline";

const selectClass = "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100";
const labelClass = "mb-1.5 block text-[11px] font-bold uppercase tracking-[.12em] text-slate-500";
const cardClass = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm";

function message(error: unknown) { return error instanceof Error ? error.message : "Không thể hoàn tất yêu cầu."; }
function useEducationList<T>(schoolId: number, section: string, enabled = true) {
  return useQuery({ queryKey: ["education", schoolId, "workflow", section], queryFn: () => educationJson<T>(`/schools/${schoolId}/${section}`), enabled: schoolId > 0 && enabled });
}
function useWorkflowCreate<T = RecordItem>(schoolId: number, path: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => educationJson<T>(`/schools/${schoolId}${path}`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["education", schoolId] }),
  });
}
function QueryNotice({ loading, error, retry }: { loading: boolean; error: unknown; retry: () => void }) {
  if (loading) return <div className="space-y-2 py-3"><div className="h-10 animate-pulse rounded-xl bg-slate-100" /><div className="h-10 animate-pulse rounded-xl bg-slate-100" /></div>;
  if (error) return <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-800"><AlertCircle className="h-5 w-5 shrink-0 text-rose-500" /><span className="flex-1">{message(error)}</span><Button size="sm" variant="outline" onClick={retry}><RefreshCw className="h-3.5 w-3.5" />Thử lại</Button></div>;
  return null;
}
function TextField({ label, value, onChange, type = "text", required = true, placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return <label><span className={labelClass}>{label}{required && <b className="text-rose-500"> *</b>}</span><Input value={value} onChange={e => onChange(e.target.value)} type={type} required={required} placeholder={placeholder} /></label>;
}
function SelectField({ label, value, onChange, options, placeholder = "Chọn dữ liệu có sẵn", required = true }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; placeholder?: string; required?: boolean }) {
  return <label><span className={labelClass}>{label}{required && <b className="text-rose-500"> *</b>}</span><select className={selectClass} value={value} onChange={e => onChange(e.target.value)} required={required}><option value="">{placeholder}</option>{options.map(x => <option value={x.value} key={x.value}>{x.label}</option>)}</select></label>;
}
function FormShell({ id, title, hint, error, pending, enabled = true, onSubmit, children, submit = "Lưu bước này" }: { id?: string; title: string; hint: string; error: unknown; pending: boolean; enabled?: boolean; onSubmit: () => void; children: ReactNode; submit?: string }) {
  return <form id={id} className={cardClass} onSubmit={e => { e.preventDefault(); if (enabled) onSubmit(); }}><div className="mb-5 flex items-start justify-between gap-3"><div><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{hint}</p></div><ClipboardList className="h-5 w-5 text-violet-500" /></div><div className="grid gap-4 md:grid-cols-2">{children}</div>{error ? <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{message(error)}</p> : null}<Button type="submit" disabled={pending || !enabled} className="mt-5 bg-violet-600 hover:bg-violet-500">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{pending ? "Đang ghi..." : submit}</Button></form>;
}

export default function EducationWorkflow() {
  const access = useSchoolAdminSchool();
  const schoolId = access.schoolId;
  const [tab, setTab] = useState<Tab>(() => {
    const view = new URLSearchParams(window.location.search).get("view");
    return view === "academic" || view === "success" || view === "timeline" ? view : "admissions";
  });
  const [candidateId, setCandidateId] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [choiceId, setChoiceId] = useState("");
  const [resultId, setResultId] = useState("");
  const [enrollmentId, setEnrollmentId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [notice, setNotice] = useState("");
  if (!schoolId) return <SchoolAdminLayout><div className="py-10"><SchoolAccessGate access={access} /></div></SchoolAdminLayout>;

  return <SchoolAdminLayout><div className="mx-auto max-w-7xl space-y-6">
    <Header schoolName={access.school?.name ?? "Trường của bạn"} />
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /><p><b>Dữ liệu nhập cần xác minh.</b> Màn hình này không tự suy đoán trạng thái tuyển sinh và không lưu thông tin cá nhân trên thiết bị.</p></div>
    <div className="grid gap-2 sm:grid-cols-4">{([{ id: "admissions", label: "Tuyển sinh", icon: ClipboardList }, { id: "academic", label: "Học vụ", icon: GraduationCap }, { id: "success", label: "Hoàn tất ghi danh", icon: Check }, { id: "timeline", label: "Dòng thời gian", icon: Waypoints }] as const).map(x => { const Icon = x.icon; return <button key={x.id} onClick={() => setTab(x.id)} className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-left text-sm font-semibold transition ${tab === x.id ? "bg-violet-600 text-white shadow-lg shadow-violet-200" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-violet-300"}`}><Icon className="h-4 w-4" />{x.label}<ChevronRight className="ml-auto h-4 w-4 opacity-50" /></button>; })}</div>
    {notice && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
    {tab === "admissions" && <Admissions schoolId={schoolId} candidateId={candidateId} setCandidateId={setCandidateId} applicationId={applicationId} setApplicationId={setApplicationId} choiceId={choiceId} setChoiceId={setChoiceId} resultId={resultId} setResultId={setResultId} setEnrollmentId={setEnrollmentId} setNotice={setNotice} />}
    {tab === "academic" && <Academic schoolId={schoolId} studentId={studentId} setStudentId={setStudentId} setNotice={setNotice} />}
    {tab === "success" && <Success schoolId={schoolId} resultId={resultId} enrollmentId={enrollmentId} setResultId={setResultId} setEnrollmentId={setEnrollmentId} setStudentId={setStudentId} setNotice={setNotice} />}
    {tab === "timeline" && <Timeline studentId={studentId} setStudentId={setStudentId} />}
  </div></SchoolAdminLayout>;
}
function Header({ schoolName }: { schoolName: string }) {
  return <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-violet-500">Tuyển sinh / đào tạo</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Hồ sơ & đào tạo</h1><p className="mt-1 text-sm text-slate-500">Đi từng bước từ hồ sơ tuyển sinh đến sinh viên và học vụ.</p></div><div className="rounded-xl border border-violet-100 bg-white px-4 py-3 text-sm font-semibold text-violet-800">{schoolName}</div></header>;
}

type AdmissionProps = { schoolId: number; candidateId: string; setCandidateId: (x: string) => void; applicationId: string; setApplicationId: (x: string) => void; choiceId: string; setChoiceId: (x: string) => void; resultId: string; setResultId: (x: string) => void; setEnrollmentId: (x: string) => void; setNotice: (x: string) => void };
function Admissions(p: AdmissionProps) {
  const cycles = useEducationCycles(p.schoolId), programs = useEducationPrograms(p.schoolId);
  const [cycleId, setCycleId] = useState(""), [programId, setProgramId] = useState(""), [methodId, setMethodId] = useState(""), [candidateCode, setCandidateCode] = useState(""), [fullName, setFullName] = useState(""), [email, setEmail] = useState(""), [applicationCode, setApplicationCode] = useState(""), [preferences, setPreferences] = useState([{ programId: "", methodId: "" }, { programId: "", methodId: "" }, { programId: "", methodId: "" }]), [result, setResult] = useState<"admitted" | "rejected">("admitted");
  const methods = useEducationMethods(p.schoolId, cycleId);
  const candidate = useWorkflowCreate(p.schoolId, "/candidates"), application = useWorkflowCreate(p.schoolId, "/applications"), choice = useWorkflowCreate(p.schoolId, `/applications/${p.applicationId}/choices`), resultMutation = useWorkflowCreate(p.schoolId, `/choices/${p.choiceId}/results`);
  const cycleOptions = ((cycles.data ?? []) as EducationCycle[]).map(x => ({ value: x.id, label: `${x.admissionYear} · ${x.cycleName}` })), programOptions = ((programs.data ?? []) as EducationProgram[]).map(x => ({ value: x.id, label: `${x.programCode} · ${x.programName}` })), methodOptions = ((methods.data ?? []) as EducationMethod[]).map(x => ({ value: x.id, label: `${x.methodCode} · ${x.methodName}` }));
  const notify = (text: string) => p.setNotice(text);
  return <div className="grid gap-5 xl:grid-cols-2">
    <FormShell title="1. Tạo ứng viên" hint="Nhập mã và họ tên từ hồ sơ đã kiểm tra. Email là tùy chọn." error={candidate.error} pending={candidate.isPending} onSubmit={() => candidate.mutate({ candidateCode: candidateCode.trim(), fullName: fullName.trim(), ...(email.trim() ? { email: email.trim() } : {}) }, { onSuccess: (x: any) => { p.setCandidateId(x.id); notify("Đã tạo ứng viên. Tiếp tục tạo hồ sơ tuyển sinh."); } })}><TextField label="Mã ứng viên" value={candidateCode} onChange={setCandidateCode} /><TextField label="Họ và tên" value={fullName} onChange={setFullName} /><TextField label="Email (không bắt buộc)" value={email} onChange={setEmail} required={false} type="email" /></FormShell>
    <FormShell title="2. Tạo hồ sơ" hint="Chọn chu kỳ đã có trong danh mục trường; không tự tạo trạng thái." error={application.error} pending={application.isPending} enabled={!!p.candidateId && !!cycleId} onSubmit={() => application.mutate({ candidateId: p.candidateId, admissionCycleId: cycleId, applicationCode: applicationCode.trim() }, { onSuccess: (x: any) => { p.setApplicationId(x.id); notify("Đã tạo hồ sơ. Thêm đủ ba nguyện vọng."); } })}><TextField label="Mã hồ sơ" value={applicationCode} onChange={setApplicationCode} /><SelectField label="Chu kỳ tuyển sinh" value={cycleId} onChange={setCycleId} options={cycleOptions} /></FormShell>
    <FormShell title="3. Thêm nguyện vọng 1" hint="Mỗi lựa chọn phải khớp chỉ tiêu đã cấu hình. Tạo tuần tự ba lựa chọn." error={choice.error} pending={choice.isPending} enabled={!!p.applicationId && !!(preferences[0].programId || programId) && !!(preferences[0].methodId || methodId)} onSubmit={() => choice.mutate({ preferenceNo: 1, programId: preferences[0].programId || programId, methodId: preferences[0].methodId || methodId }, { onSuccess: (x: any) => { p.setChoiceId(x.id); notify("Đã ghi nguyện vọng 1."); } })}><SelectField label="Chương trình" value={preferences[0].programId || programId} onChange={v => { setProgramId(v); setPreferences(a => a.map((x, i) => i === 0 ? { ...x, programId: v } : x)); }} options={programOptions} /><SelectField label="Phương thức" value={preferences[0].methodId || methodId} onChange={v => { setMethodId(v); setPreferences(a => a.map((x, i) => i === 0 ? { ...x, methodId: v } : x)); }} options={methodOptions} /></FormShell>
    {[1, 2].map(no => <FormShell key={no} title={`4. Thêm nguyện vọng ${no + 1}`} hint="Chọn chương trình và phương thức đã xác minh." error={choice.error} pending={choice.isPending} onSubmit={() => choice.mutate({ preferenceNo: no + 1, programId: preferences[no].programId, methodId: preferences[no].methodId }, { onSuccess: () => notify(`Đã ghi nguyện vọng ${no + 1}.`) })}><SelectField label="Chương trình" value={preferences[no].programId} onChange={v => setPreferences(a => a.map((x, i) => i === no ? { ...x, programId: v } : x))} options={programOptions} /><SelectField label="Phương thức" value={preferences[no].methodId} onChange={v => setPreferences(a => a.map((x, i) => i === no ? { ...x, methodId: v } : x))} options={methodOptions} /></FormShell>)}
    <FormShell title="5. Ghi kết quả" hint="Chỉ ghi nhận kết quả do cán bộ xác minh. Không có trạng thái giả lập." error={resultMutation.error} pending={resultMutation.isPending} onSubmit={() => resultMutation.mutate({ result }, { onSuccess: (x: any) => { p.setResultId(x.id); notify("Đã ghi kết quả. Kết quả trúng tuyển có thể chuyển sang ghi danh."); } })}><SelectField label="Kết quả đã xác minh" value={result} onChange={v => setResult(v as "admitted" | "rejected")} options={[{ value: "admitted", label: "Trúng tuyển" }, { value: "rejected", label: "Không trúng tuyển" }]} /></FormShell>
    <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600"><div className="flex gap-3"><Search className="h-5 w-5 text-violet-500" /><div><p className="font-semibold text-slate-800">Ràng buộc an toàn</p><p className="mt-1 leading-6">Chưa đủ mã định danh hoặc chưa chọn dữ liệu danh mục thì nút gửi sẽ bị trình duyệt chặn. Chỉ lựa chọn có chỉ tiêu hợp lệ mới được máy chủ tiếp nhận.</p></div></div></div>
  </div>;
}

type AcademicProps = { schoolId: number; studentId: string; setStudentId: (x: string) => void; setNotice: (x: string) => void };
function Academic({ schoolId, studentId, setStudentId, setNotice }: AcademicProps) {
  const cohorts = useEducationList<RecordItem[]>(schoolId, "cohorts"), classes = useEducationList<RecordItem[]>(schoolId, "classes"), courses = useEducationList<RecordItem[]>(schoolId, "courses"), students = useEducationList<RecordItem[]>(schoolId, "students");
  const programs = useEducationPrograms(schoolId);
  const [cohortId, setCohortId] = useState(""), [classId, setClassId] = useState(""), [programId, setProgramId] = useState(""), [classCode, setClassCode] = useState(""), [className, setClassName] = useState(""), [courseCode, setCourseCode] = useState(""), [courseName, setCourseName] = useState(""), [credits, setCredits] = useState(""), [courseId, setCourseId] = useState(""), [semester, setSemester] = useState(""), [academicYear, setAcademicYear] = useState(""), [registrationId, setRegistrationId] = useState(""), [finalScore, setFinalScore] = useState(""), [totalScore, setTotalScore] = useState(""), [letterGrade, setLetterGrade] = useState(""), [passed, setPassed] = useState("true");
  const cohort = useWorkflowCreate(schoolId, "/cohorts"), klass = useWorkflowCreate(schoolId, "/classes"), course = useWorkflowCreate(schoolId, "/courses"), placement = useWorkflowCreate(schoolId, `/students/${studentId}/placement`), registration = useWorkflowCreate(schoolId, "/registrations"), grade = useWorkflowCreate(schoolId, "/grades");
  const programOptions = ((programs.data ?? []) as EducationProgram[]).map(x => ({ value: x.id, label: `${x.programCode} · ${x.programName}` }));
  const cohortOptions = (cohorts.data ?? []).map(x => ({ value: String(x.id), label: `${x.cohortCode ?? x.code ?? x.id} · ${x.name ?? ""}` }));
  const classOptions = (classes.data ?? []).map(x => ({ value: String(x.id), label: `${x.classCode ?? x.id} · ${x.className ?? ""}` }));
  const courseOptions = (courses.data ?? []).map(x => ({ value: String(x.id), label: `${x.courseCode} · ${x.courseName}` }));
  const studentOptions = (students.data ?? []).map(x => ({ value: String(x.id), label: `${x.studentCode ?? x.id} · ${x.major ?? "Sinh viên"}` }));
  return <div className="grid gap-5 xl:grid-cols-2">
    <FormShell title="1. Tạo khóa và lớp" hint="Khóa học và lớp phải gắn với chương trình đã có." error={cohort.error || klass.error} pending={cohort.isPending || klass.isPending} onSubmit={() => cohort.mutate({ cohortCode: classCode.trim(), admissionYear: Number(academicYear), programId, name: className.trim() }, { onSuccess: (x: any) => { setCohortId(x.id); klass.mutate({ cohortId: x.id, classCode: classCode.trim(), className: className.trim() }, { onSuccess: (k: any) => { setClassId(k.id); setNotice("Đã tạo khóa và lớp."); } }); } })}><TextField label="Mã khóa" value={classCode} onChange={setClassCode} /><TextField label="Tên khóa / lớp" value={className} onChange={setClassName} /><TextField label="Năm tuyển sinh" value={academicYear} onChange={setAcademicYear} type="number" /><SelectField label="Chương trình" value={programId} onChange={setProgramId} options={programOptions} /></FormShell>
    <FormShell title="2. Tạo học phần" hint="Nhập mã, tên và số tín chỉ từ đề cương đã xác nhận." error={course.error} pending={course.isPending} onSubmit={() => course.mutate({ courseCode: courseCode.trim(), courseName: courseName.trim(), credits: Number(credits) }, { onSuccess: (x: any) => { setCourseId(x.id); setNotice("Đã tạo học phần."); } })}><TextField label="Mã học phần" value={courseCode} onChange={setCourseCode} /><TextField label="Tên học phần" value={courseName} onChange={setCourseName} /><TextField label="Tín chỉ" value={credits} onChange={setCredits} type="number" /></FormShell>
    <FormShell title="3. Phân lớp sinh viên" hint="Chọn sinh viên và các thực thể đã có; không nhập ID trường thủ công." error={placement.error} pending={placement.isPending} onSubmit={() => placement.mutate({ programId, cohortId: cohortId || undefined, classId: classId || undefined }, { onSuccess: () => setNotice("Đã cập nhật phân lớp.") })}><SelectField label="Sinh viên" value={studentId} onChange={setStudentId} options={studentOptions} /><SelectField label="Chương trình" value={programId} onChange={setProgramId} options={programOptions} /><SelectField label="Khóa" value={cohortId} onChange={setCohortId} options={cohortOptions} required={false} /><SelectField label="Lớp" value={classId} onChange={setClassId} options={classOptions} required={false} /></FormShell>
    <FormShell title="4. Đăng ký học phần" hint="Đăng ký cho sinh viên đã được phân lớp." error={registration.error} pending={registration.isPending} onSubmit={() => registration.mutate({ studentId: Number(studentId), courseId, semester: semester.trim(), academicYear: Number(academicYear) }, { onSuccess: (x: any) => { setRegistrationId(x.id); setNotice("Đã tạo đăng ký học phần."); } })}><SelectField label="Sinh viên" value={studentId} onChange={setStudentId} options={studentOptions} /><SelectField label="Học phần" value={courseId} onChange={setCourseId} options={courseOptions} /><TextField label="Học kỳ" value={semester} onChange={setSemester} /><TextField label="Năm học" value={academicYear} onChange={setAcademicYear} type="number" /></FormShell>
    <FormShell title="5. Ghi điểm" hint="Chỉ ghi điểm cho đăng ký học phần đã có." error={grade.error} pending={grade.isPending} onSubmit={() => grade.mutate({ courseRegistrationId: registrationId, finalScore: finalScore.trim(), totalScore: totalScore.trim(), letterGrade: letterGrade.trim(), passed }, { onSuccess: () => setNotice("Đã ghi điểm học phần.") })}><TextField label="Mã đăng ký" value={registrationId} onChange={setRegistrationId} placeholder="Dán mã từ dữ liệu đã xác minh" /><TextField label="Điểm cuối kỳ" value={finalScore} onChange={setFinalScore} /><TextField label="Tổng điểm" value={totalScore} onChange={setTotalScore} /><TextField label="Điểm chữ" value={letterGrade} onChange={setLetterGrade} /><SelectField label="Đạt" value={passed} onChange={setPassed} options={[{ value: "true", label: "Đạt" }, { value: "false", label: "Không đạt" }]} /></FormShell>
    <div className="space-y-3">{[students, cohorts, classes, courses].map((q, i) => <QueryNotice key={i} loading={q.isLoading} error={q.error} retry={() => q.refetch()} />)}</div>
  </div>;
}

type SuccessProps = { schoolId: number; resultId: string; enrollmentId: string; setResultId: (x: string) => void; setEnrollmentId: (x: string) => void; setStudentId: (x: string) => void; setNotice: (x: string) => void };
function Success({ schoolId, resultId, enrollmentId, setResultId, setEnrollmentId, setStudentId, setNotice }: SuccessProps) {
  const programs = useEducationPrograms(schoolId), cohorts = useEducationList<RecordItem[]>(schoolId, "cohorts");
  const [programId, setProgramId] = useState(""), [cohortId, setCohortId] = useState(""), [enrollmentCode, setEnrollmentCode] = useState(""), [studentCode, setStudentCode] = useState(""), [email, setEmail] = useState(""), [major, setMajor] = useState("");
  const enroll = useWorkflowCreate(schoolId, `/results/${resultId}/enrollments`), student = useWorkflowCreate(schoolId, `/enrollments/${enrollmentId}/create-student`);
  const programOptions = ((programs.data ?? []) as EducationProgram[]).map(x => ({ value: x.id, label: `${x.programCode} · ${x.programName}` }));
  const cohortOptions = (cohorts.data ?? []).map(x => ({ value: String(x.id), label: `${x.cohortCode ?? x.id} · ${x.name ?? ""}` }));
  return <div className="grid gap-5 xl:grid-cols-2"><div className="rounded-3xl border border-violet-200 bg-violet-50 p-6"><Check className="h-8 w-8 text-violet-600" /><h2 className="mt-4 text-xl font-bold text-slate-900">Hoàn tất sau khi trúng tuyển</h2><p className="mt-2 text-sm leading-6 text-slate-600">Chỉ kết quả <b>admitted</b> mới được chuyển sang ghi danh. Lấy mã kết quả từ bước Tuyển sinh, hoặc chọn hồ sơ đã có ở lần làm việc trước.</p><label className="mt-5 block"><span className={labelClass}>Mã kết quả trúng tuyển</span><Input value={resultId} onChange={e => setResultId(e.target.value)} placeholder="ID đã xác minh" /></label></div>
    <FormShell title="1. Tạo ghi danh" hint="Chương trình phải khớp lựa chọn trúng tuyển." error={enroll.error} pending={enroll.isPending} onSubmit={() => enroll.mutate({ enrollmentCode: enrollmentCode.trim(), programId, ...(cohortId ? { cohortId } : {}) }, { onSuccess: (x: any) => { setEnrollmentId(x.id); setNotice("Đã tạo ghi danh. Tiếp tục tạo sinh viên."); } })}><TextField label="Mã ghi danh" value={enrollmentCode} onChange={setEnrollmentCode} /><SelectField label="Chương trình" value={programId} onChange={setProgramId} options={programOptions} /><SelectField label="Khóa (không bắt buộc)" value={cohortId} onChange={setCohortId} options={cohortOptions} required={false} /></FormShell>
    <FormShell title="2. Tạo sinh viên" hint="Email là định danh liên hệ; xác nhận trước khi ghi." error={student.error} pending={student.isPending} onSubmit={() => student.mutate({ studentCode: studentCode.trim(), email: email.trim(), major: major.trim() }, { onSuccess: (x: any) => { setStudentId(String(x.id)); setNotice("Đã tạo sinh viên. Có thể xem dòng thời gian."); } })}><TextField label="Mã sinh viên" value={studentCode} onChange={setStudentCode} /><TextField label="Email" value={email} onChange={setEmail} type="email" /><TextField label="Chuyên ngành" value={major} onChange={setMajor} /></FormShell>
  </div>;
}

function Timeline({ studentId, setStudentId }: { studentId: string; setStudentId: (x: string) => void }) {
  const timeline = useQuery({ queryKey: ["education", "timeline", studentId], queryFn: () => educationJson<{ studentId: number; events: RecordItem[] }>(`/students/${studentId}/timeline`), enabled: /^\d+$/.test(studentId) });
  return <div className={cardClass}><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-violet-500">Read-only verification view</p><h2 className="mt-1 text-xl font-bold text-slate-900">Dòng thời gian sinh viên</h2><p className="mt-1 text-sm text-slate-500">Thông tin nhập từ hệ thống; chưa xác minh sẽ được đánh dấu rõ.</p></div><div className="flex gap-2"><Input value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="ID sinh viên" /><Button onClick={() => timeline.refetch()} disabled={!/^\d+$/.test(studentId)}>Xem</Button></div></div><div className="mt-6"><QueryNotice loading={timeline.isLoading} error={timeline.error} retry={() => timeline.refetch()} />{!timeline.isLoading && !timeline.error && !timeline.data && <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400"><UserRound className="mx-auto mb-2 h-7 w-7" />Nhập mã sinh viên để xem lịch sử.</div>}{timeline.data && <div className="relative ml-3 border-l border-violet-200 pl-6">{timeline.data.events.map((event, i) => <div key={`${event.type}-${i}`} className="relative mb-5 last:mb-0"><span className="absolute -left-[31px] top-1 h-2.5 w-2.5 rounded-full bg-violet-500 ring-4 ring-violet-50" /><p className="text-xs font-bold uppercase tracking-wide text-violet-600">{event.type}</p><p className="mt-1 text-xs text-slate-400">{event.occurredAt ? new Date(event.occurredAt).toLocaleString("vi-VN") : "Chưa xác minh thời điểm"}</p><pre className="mt-2 overflow-x-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{JSON.stringify(event.data, null, 2)}</pre></div>)}</div>}</div></div>;
}