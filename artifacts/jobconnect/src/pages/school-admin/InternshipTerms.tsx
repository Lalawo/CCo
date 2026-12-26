import { useState } from "react";
import { Link } from "wouter";
import { CalendarPlus, Pencil, Users } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { SampleSchool } from "@/recruitment/internship-samples";
import { Empty, ErrorNote, Field, PageTitle, Spinner, inputClass } from "@/recruitment/shared";
import {
  ROUTE_LABEL, TERM_KIND_LABEL, TERM_STATUS_LABEL, formatDay, useSchoolInternshipActions, useSchoolTerms, useTermOptions,
  type InternshipRoute, type SchoolTerm, type TermInput, type TermStatus,
} from "@/recruitment/internships";

const STATUS_STYLE: Record<TermStatus, string> = {
  draft: "bg-slate-100 text-slate-600", open: "bg-emerald-50 text-emerald-700", closed: "bg-amber-50 text-amber-700", grading: "bg-[#fdf3f5] text-[#a3193c]", archived: "bg-slate-100 text-slate-500",
};
const NEXT: Record<TermStatus, [TermStatus, string][]> = {
  draft: [["open", "Mở đăng ký"]], open: [["closed", "Đóng đăng ký"]], closed: [["open", "Mở lại"], ["grading", "Chuyển sang chấm điểm"]], grading: [["archived", "Lưu trữ"]], archived: [],
};

/** Đợt thực tập (F-TR1): trường mở đợt cho ngành, khóa, lớp; đặt điều kiện, cách tính điểm, đầu mối liên hệ. */
export default function InternshipTermsPage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const terms = useSchoolTerms(schoolId);
  const actions = useSchoolInternshipActions(schoolId);
  const { toast } = useToast();
  const [editing, setEditing] = useState<SchoolTerm | "new" | null>(null);

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để quản lý thực tập" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" hint="Liên hệ quản trị nền tảng để được cấp quyền quản trị trường." />;

  const changeStatus = (term: SchoolTerm, status: TermStatus) => {
    if (status === "open" && term.status === "draft" && !window.confirm(`Mở đăng ký "${term.name}"? Sinh viên thuộc đối tượng sẽ nhận thông báo.`)) return;
    actions.setTermStatus.mutate({ publicId: term.publicId, status }, {
      onSuccess: () => toast({ title: TERM_STATUS_LABEL[status], description: term.name }),
      onError: (e) => toast({ title: "Không đổi được trạng thái", description: e.message, variant: "destructive" }),
    });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Đợt thực tập" subtitle="Mở đợt cho đúng ngành, khóa, lớp. Sinh viên đăng ký, khai nơi thực tập; trường duyệt; doanh nghiệp xác nhận."
        actions={<Button onClick={() => setEditing("new")}><CalendarPlus className="mr-1.5 h-4 w-4" />Tạo đợt</Button>} />
      {terms.isLoading ? <Spinner /> : terms.isError ? <ErrorNote error={terms.error} onRetry={() => terms.refetch()} /> : !terms.data?.length ? (
        <><Empty title="Chưa có đợt thực tập nào" hint="Tạo đợt đầu tiên, ví dụ Thực tập tốt nghiệp học kỳ 2." action={<Button onClick={() => setEditing("new")}>Tạo đợt</Button>} /><SampleSchool /></>
      ) : (
        <ul className="space-y-3">
          {terms.data.map((term) => (
            <li key={term.publicId} className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#bd1e46]">{TERM_KIND_LABEL[term.kind]} · {term.academicYear}{term.semester ? ` · ${term.semester}` : ""}</p>
                  <h2 className="font-display text-lg font-bold text-[#141d2f]">{term.name}</h2>
                  <p className="mt-0.5 text-sm text-[#667085]">Hạn đăng ký {formatDay(term.registrationDeadline)} · {formatDay(term.startDate)} – {formatDay(term.endDate)} · tối thiểu {term.minWeeks} tuần</p>
                  <p className="mt-1 text-xs text-[#667085]">Đối tượng: {term.targets.length ? term.targets.map((t) => t.label).join(", ") : "Mọi sinh viên của trường"}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[term.status]}`}>{TERM_STATUS_LABEL[term.status]}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[["Đăng ký", term.registrations, "/school-admin/internship-queue?tab=registrations"], ["Chờ kiểm tra điều kiện", term.awaitingCheck, "/school-admin/internship-queue?tab=registrations"], ["Nơi thực tập chờ xác nhận", term.pendingPlacements, "/school-admin/internship-queue"], ["Đã có nơi thực tập", term.placed, "/school-admin/internships"]].map(([label, n, href]) => (
                  <Link key={label as string} href={href as string} className="rounded-xl border border-[#eef0f3] bg-[#f8f9fb] p-3 hover:border-[#bd1e46]/40">
                    <p className="text-xs text-[#667085]">{label}</p><p className="font-display text-xl font-bold text-[#141d2f]">{n as number}</p>
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                {term.status !== "archived" && <Button size="sm" variant="outline" onClick={() => setEditing(term)}><Pencil className="mr-1 h-3.5 w-3.5" />Sửa</Button>}
                {NEXT[term.status].map(([status, label]) => <Button key={status} size="sm" variant={status === "open" ? "default" : "outline"} disabled={actions.setTermStatus.isPending} onClick={() => changeStatus(term, status)}>{label}</Button>)}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Sheet open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {editing && <TermForm schoolId={schoolId} term={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

const addDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

function TermForm({ schoolId, term, onDone }: { schoolId: number; term: SchoolTerm | null; onDone: () => void }) {
  const options = useTermOptions(schoolId);
  const actions = useSchoolInternshipActions(schoolId);
  const { toast } = useToast();
  const [form, setForm] = useState<TermInput>(() => term ? {
    name: term.name, academicYear: term.academicYear, semester: term.semester, kind: term.kind, registrationDeadline: term.registrationDeadline, startDate: term.startDate, endDate: term.endDate,
    minWeeks: term.minWeeks, minCredits: term.minCredits, minGpa: term.minGpa, gpaScale: term.gpaScale, prerequisiteNote: term.prerequisiteNote, allowedRoutes: term.allowedRoutes,
    creditCount: term.creditCount, contactName: term.contactName, contactEmail: term.contactEmail, contactPhone: term.contactPhone, gradingWeights: term.gradingWeights,
    targets: term.targets.map(({ programId, cohortId, classId }) => ({ ...(programId ? { programId } : {}), ...(cohortId ? { cohortId } : {}), ...(classId ? { classId } : {}) })),
  } : {
    name: "", academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`, semester: "", kind: "graduation", registrationDeadline: addDays(21), startDate: addDays(35), endDate: addDays(35 + 84),
    minWeeks: 8, minCredits: null, minGpa: null, gpaScale: 4, prerequisiteNote: "", allowedRoutes: ["apply", "self_arranged", "school_assigned"], creditCount: null,
    contactName: "", contactEmail: "", contactPhone: "", gradingWeights: { company: 40, advisor: 30, report: 30, defense: 0 }, targets: [],
  });
  const set = <K extends keyof TermInput>(key: K, v: TermInput[K]) => setForm((f) => ({ ...f, [key]: v }));
  const weightTotal = Object.values(form.gradingWeights).reduce((a, b) => a + b, 0);
  const num = (v: string) => (v.trim() === "" ? null : Number(v));
  const toggleTarget = (kind: "programId" | "cohortId" | "classId", id: string) =>
    set("targets", form.targets.some((t) => t[kind] === id) ? form.targets.filter((t) => t[kind] !== id) : [...form.targets, { [kind]: id }]);

  const submit = () => {
    const body: TermInput = {
      ...form, semester: form.semester?.trim() || null, prerequisiteNote: form.prerequisiteNote?.trim() || null,
      contactName: form.contactName?.trim() || null, contactEmail: form.contactEmail?.trim() || null, contactPhone: form.contactPhone?.trim() || null,
    };
    const done = { onSuccess: () => { toast({ title: term ? "Đã lưu đợt thực tập" : "Đã tạo đợt (bản nháp)", description: term ? undefined : "Bấm Mở đăng ký khi sẵn sàng." }); onDone(); }, onError: (e: Error) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }) };
    if (term) actions.updateTerm.mutate({ publicId: term.publicId, body }, done); else actions.createTerm.mutate(body, done);
  };

  const groups: ["programId" | "cohortId" | "classId", string, { id: string; name: string; code: string }[]][] = [
    ["programId", "Ngành", options.data?.programs ?? []], ["cohortId", "Khóa", options.data?.cohorts ?? []], ["classId", "Lớp", options.data?.classes ?? []],
  ];

  return (
    <div>
      <SheetHeader><SheetTitle>{term ? "Sửa đợt thực tập" : "Tạo đợt thực tập"}</SheetTitle><SheetDescription>Đợt mới ở trạng thái nháp; sinh viên chỉ thấy khi bạn mở đăng ký.</SheetDescription></SheetHeader>
      <div className="my-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Tên đợt" required><input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Thực tập tốt nghiệp HK2 2026-2027" maxLength={200} /></Field></div>
        <Field label="Loại" required><select className={inputClass} value={form.kind} onChange={(e) => set("kind", e.target.value as TermInput["kind"])}><option value="graduation">Thực tập tốt nghiệp</option><option value="course">Thực tập học phần</option></select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Năm học" required><input className={inputClass} value={form.academicYear} onChange={(e) => set("academicYear", e.target.value)} placeholder="2026-2027" /></Field>
          <Field label="Học kỳ"><input className={inputClass} value={form.semester ?? ""} onChange={(e) => set("semester", e.target.value)} placeholder="HK2" /></Field>
        </div>
        <Field label="Hạn đăng ký" required><input type="date" className={inputClass} value={form.registrationDeadline} onChange={(e) => set("registrationDeadline", e.target.value)} /></Field>
        <Field label="Số tuần tối thiểu" required><input type="number" min={1} max={52} className={inputClass} value={form.minWeeks} onChange={(e) => set("minWeeks", Number(e.target.value) || 1)} /></Field>
        <Field label="Bắt đầu" required><input type="date" className={inputClass} value={form.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
        <Field label="Kết thúc" required><input type="date" className={inputClass} value={form.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>

        <div className="sm:col-span-2 border-t border-slate-100 pt-3"><p className="text-sm font-semibold text-[#141d2f]">Điều kiện</p><p className="text-xs text-[#667085]">Kiểm tra tự động theo dữ liệu sinh viên của trường. Thiếu dữ liệu thì đăng ký vào hàng chờ để cán bộ xem.</p></div>
        <Field label="Tín chỉ tích lũy tối thiểu"><input inputMode="numeric" className={inputClass} value={form.minCredits ?? ""} onChange={(e) => set("minCredits", num(e.target.value))} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Điểm TB tối thiểu"><input inputMode="decimal" className={inputClass} value={form.minGpa ?? ""} onChange={(e) => set("minGpa", num(e.target.value.replace(",", ".")))} /></Field>
          <Field label="Thang"><select className={inputClass} value={form.gpaScale ?? 4} onChange={(e) => set("gpaScale", Number(e.target.value))}><option value={4}>4</option><option value={10}>10</option></select></Field>
        </div>
        <div className="sm:col-span-2"><Field label="Học phần tiên quyết, ghi chú điều kiện"><textarea className={inputClass} rows={2} maxLength={1000} value={form.prerequisiteNote ?? ""} onChange={(e) => set("prerequisiteNote", e.target.value)} /></Field></div>

        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-semibold text-[#141d2f]">Đối tượng</p>
          <p className="mb-2 text-xs text-[#667085]">Không chọn gì nghĩa là mọi sinh viên của trường. Chọn ngành, khóa hoặc lớp để giới hạn.</p>
          {groups.map(([kind, label, items]) => items.length > 0 && (
            <details key={kind} className="mb-2 rounded-lg border border-slate-200 px-3 py-2" open={form.targets.some((t) => t[kind])}>
              <summary className="cursor-pointer text-sm">{label} ({form.targets.filter((t) => t[kind]).length} đã chọn)</summary>
              <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {items.map((it) => {
                  const on = form.targets.some((t) => t[kind] === it.id);
                  return <button key={it.id} type="button" onClick={() => toggleTarget(kind, it.id)} className={`rounded-full border px-2.5 py-1 text-xs ${on ? "border-[#bd1e46] bg-[#fdf0f3] text-[#bd1e46]" : "border-slate-300 bg-white"}`}>{it.code} · {it.name}</button>;
                })}
              </div>
            </details>
          ))}
          {options.data && !options.data.programs.length && !options.data.classes.length && <p className="text-xs text-[#98a2b3]">Trường chưa khai ngành, khóa, lớp ở mục Đào tạo.</p>}
        </div>

        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-semibold text-[#141d2f]">Sinh viên tìm nơi thực tập bằng</p>
          <div className="flex flex-wrap gap-3">
            {(Object.keys(ROUTE_LABEL) as InternshipRoute[]).map((r) => (
              <label key={r} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={form.allowedRoutes.includes(r)} onChange={(e) => set("allowedRoutes", e.target.checked ? [...form.allowedRoutes, r] : form.allowedRoutes.filter((x) => x !== r))} />{ROUTE_LABEL[r]}</label>
            ))}
          </div>
        </div>

        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-semibold text-[#141d2f]">Cách tính điểm <span className={`ml-1 text-xs font-normal ${weightTotal === 100 ? "text-emerald-700" : "text-red-600"}`}>(tổng {weightTotal}%)</span></p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([["company", "Doanh nghiệp đánh giá"], ["advisor", "Giảng viên hướng dẫn"], ["report", "Báo cáo"], ["defense", "Bảo vệ"]] as const).map(([k, label]) => (
              <Field key={k} label={`${label} (%)`}><input type="number" min={0} max={100} className={inputClass} value={form.gradingWeights[k]} onChange={(e) => set("gradingWeights", { ...form.gradingWeights, [k]: Number(e.target.value) || 0 })} /></Field>
            ))}
          </div>
        </div>
        <Field label="Số tín chỉ của học phần"><input inputMode="numeric" className={inputClass} value={form.creditCount ?? ""} onChange={(e) => set("creditCount", num(e.target.value))} /></Field>
        <div />
        <div className="sm:col-span-2 border-t border-slate-100 pt-3"><p className="text-sm font-semibold text-[#141d2f]">Đầu mối nhà trường</p><p className="text-xs text-[#667085]">Doanh nghiệp và người hướng dẫn thấy thông tin này khi nhận sinh viên.</p></div>
        <Field label="Đơn vị, cán bộ"><input className={inputClass} value={form.contactName ?? ""} onChange={(e) => set("contactName", e.target.value)} placeholder="Phòng Quan hệ doanh nghiệp" /></Field>
        <Field label="Email"><input type="email" className={inputClass} value={form.contactEmail ?? ""} onChange={(e) => set("contactEmail", e.target.value)} /></Field>
        <Field label="Điện thoại"><input className={inputClass} value={form.contactPhone ?? ""} onChange={(e) => set("contactPhone", e.target.value)} /></Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button variant="ghost" onClick={onDone}>Hủy</Button>
        <Button disabled={weightTotal !== 100 || form.name.trim().length < 5 || !form.allowedRoutes.length || actions.createTerm.isPending || actions.updateTerm.isPending} onClick={submit}><Users className="mr-1.5 h-4 w-4" />{term ? "Lưu" : "Tạo đợt"}</Button>
      </div>
    </div>
  );
}
