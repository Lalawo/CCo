import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearch } from "wouter";
import { AlertTriangle, CheckCircle2, Circle, Eye, X } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useEmployerActions, useEmployerPosting, useJobFunctions, useMeta, useSkillSearch, type BenefitCode, type EmploymentType, type EmployerPostingDetail, type Kind, type Level, type PostingInput, type WorkMode } from "../api";
import { scrollToFirstError, EMPLOYMENT_LABEL, Empty, ErrorNote, Field, LEVEL_LABEL, PageTitle, Spinner, WORK_MODE_LABEL, formatSalary, inputClass } from "../shared";
import { usePostingOwner } from "./company";
import { BenefitTiles } from "../benefits";
import { useReport } from "../analytics/data";
import { InternshipPostingSection, blankInternship, internshipFromDetail, internshipPayload, missingInternship, type InternshipForm } from "./InternshipPostingSection";

type Form = {
  kind: Kind; internshipTrack: string; title: string; industryId: string; jobFunctionId: string; benefitCodes: BenefitCode[]; provinceId: string; address: string; level: string; employmentType: EmploymentType; workMode: WorkMode;
  headcount: string; salaryMin: string; salaryMax: string; salaryNegotiable: boolean; minYearsExperience: string; durationWeeks: string;
  description: string; requirements: string; benefits: string; expiresAt: string; skills: { id?: number; name: string; required?: boolean }[];
  intern: InternshipForm; department: string;
};
const blank = (kind: Kind): Form => ({
  kind, internshipTrack: "employment", title: "", industryId: "", jobFunctionId: "", benefitCodes: [], provinceId: "", address: "", level: kind === "internship" ? "intern" : "", employmentType: kind === "internship" ? "internship" : "full_time",
  workMode: "onsite", headcount: "1", salaryMin: "", salaryMax: "", salaryNegotiable: false, minYearsExperience: "", durationWeeks: "", description: "", requirements: "", benefits: "", expiresAt: "", skills: [], intern: blankInternship(), department: "",
});
const fromDetail = (d: EmployerPostingDetail): Form => ({
  kind: d.kind, internshipTrack: d.internshipTrack ?? "employment", title: d.title, industryId: d.industryId ? String(d.industryId) : "", jobFunctionId: d.jobFunctionId ? String(d.jobFunctionId) : "", benefitCodes: d.benefitCodes ?? [], provinceId: d.provinceId ? String(d.provinceId) : "",
  address: d.address ?? "", level: d.level ?? "", employmentType: d.employmentType, workMode: d.workMode, headcount: d.headcount ? String(d.headcount) : "",
  salaryMin: d.salaryMin ? String(d.salaryMin / 1_000_000) : "", salaryMax: d.salaryMax ? String(d.salaryMax / 1_000_000) : "", salaryNegotiable: d.salaryNegotiable,
  minYearsExperience: d.minYearsExperience != null ? String(d.minYearsExperience) : "", durationWeeks: d.durationWeeks ? String(d.durationWeeks) : "",
  description: d.description, requirements: d.requirements, benefits: d.benefits ?? "", expiresAt: d.expiresAt ? d.expiresAt.slice(0, 10) : "", skills: d.skills,
  intern: internshipFromDetail(d), department: d.department ?? "",
});
const num = (text: string) => (text.trim() === "" ? null : Number(text));

export default function EmployerJobForm() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

/** Create / edit form for the current owner (company or school). */
export function PostingForm() {
  return <Content />;
}

const RESUBMITTABLE = ["draft", "paused", "closed", "expired", "rejected"];

function Content() {
  const owner = usePostingOwner();
  const [preview, setPreview] = useState(false);
  const { publicId } = useParams<{ publicId?: string }>();
  const initialKind: Kind = new URLSearchParams(useSearch()).get("kind") === "internship" ? "internship" : "job";
  const existing = useEmployerPosting(publicId ?? null);
  const departments = useReport<{ departments: { id: number; name: string }[] }>({ root: "/company/analytics", companyId: owner.id }, "filters", {}, owner.type === "company");
  const { data: meta } = useMeta();
  const functions = useJobFunctions();
  const actions = useEmployerActions(owner.id, owner);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [form, setForm] = useState<Form | null>(publicId ? null : blank(initialKind));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [skillText, setSkillText] = useState("");
  const skillOptions = useSkillSearch(skillText.trim());
  useEffect(() => { if (existing.data && !form) setForm(fromDetail(existing.data)); }, [existing.data, form]);

  const listHref = (k: Kind) => (owner.type === "company" && k === "internship" ? "/employer/internships" : `${owner.base}/jobs`);
  if (!owner.canRecruit) return <Empty title="Bạn không có quyền tạo hoặc sửa tin" hint="Liên hệ quản trị viên doanh nghiệp để được cấp quyền Chuyên viên tuyển dụng." action={<Button asChild variant="outline" size="sm"><Link href={listHref("job")}>Về danh sách tin</Link></Button>} />;
  if (owner.blocked) return <Empty title="Chưa thể đăng tin" hint="Hồ sơ doanh nghiệp chưa được chấp nhận. Hãy cập nhật thông tin doanh nghiệp theo ghi chú của CareerConnect." action={<Button asChild size="sm"><Link href="/employer/settings">Mở hồ sơ doanh nghiệp</Link></Button>} />;
  if (publicId && existing.isError) return <ErrorNote error={existing.error} />;
  if (!form) return <Spinner />;

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm({ ...form, [key]: value });
  const input = (key: keyof Form) => ({ value: form[key] as string, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(key, e.target.value as never) });
  const addSkill = (skill: { id?: number; name: string }) => {
    const name = skill.name.trim();
    if (!name || form.skills.length >= 15 || form.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    set("skills", [...form.skills, { ...skill, name }]); setSkillText("");
  };

  function validate(): PostingInput | null {
    const f = form!;
    const problems: Record<string, string> = {};
    if (f.title.trim().length < 5) problems.title = "Tiêu đề tối thiểu 5 ký tự.";
    if (!f.provinceId) problems.provinceId = "Chọn nơi làm việc.";
    if (!f.industryId) problems.industryId = "Chọn lĩnh vực.";
    if (f.description.trim().length < 30) problems.description = "Mô tả tối thiểu 30 ký tự.";
    if (f.requirements.trim().length < 10) problems.requirements = "Yêu cầu tối thiểu 10 ký tự.";
    const min = num(f.salaryMin), max = num(f.salaryMax);
    if (!f.salaryNegotiable && min == null && max == null) problems.salary = "Nhập mức lương hoặc chọn Thỏa thuận. Tin có mức lương rõ ràng thường nhận nhiều hồ sơ hơn.";
    if (min != null && max != null && max < min) problems.salary = "Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu.";
    if (f.expiresAt && new Date(`${f.expiresAt}T23:59:59`) < new Date()) problems.expiresAt = "Hạn nộp phải ở tương lai.";
    if (f.expiresAt && new Date(`${f.expiresAt}T00:00:00`).getTime() > Date.now() + 181 * 86_400_000) problems.expiresAt = "Hạn nộp tối đa 180 ngày kể từ hôm nay.";
    if (/^[^a-zà-ỹ]*$/.test(f.title.trim()) && /[A-ZÀ-Ỹ]{6,}/.test(f.title)) problems.title = "Không viết hoa toàn bộ tiêu đề.";
    if (/(đặt cọc|dat coc|nộp phí|nop phi|phí giữ chỗ|phi giu cho)/i.test(`${f.description} ${f.requirements} ${f.benefits}`)) problems.description = "Tin không được yêu cầu ứng viên đặt cọc hoặc nộp phí.";
    setErrors(problems);
    if (Object.keys(problems).length) { toast({ title: "Vui lòng kiểm tra các trường được đánh dấu", variant: "destructive" }); scrollToFirstError(); return null; }
    return {
      kind: f.kind, internshipTrack: f.kind === "internship" ? f.internshipTrack : null, title: f.title.trim(), industryId: Number(f.industryId), jobFunctionId: num(f.jobFunctionId), benefitCodes: f.benefitCodes, provinceId: Number(f.provinceId), address: f.address || null,
      level: (f.level || null) as Level | null, employmentType: f.employmentType, workMode: f.workMode, headcount: num(f.headcount),
      salaryMin: min != null ? Math.round(min * 1_000_000) : null, salaryMax: max != null ? Math.round(max * 1_000_000) : null, salaryNegotiable: f.salaryNegotiable,
      minYearsExperience: num(f.minYearsExperience), durationWeeks: f.kind === "internship" ? num(f.durationWeeks) : null,
      description: f.description, requirements: f.requirements, benefits: f.benefits || null,
      expiresAt: f.expiresAt ? new Date(`${f.expiresAt}T23:59:59`).toISOString() : null,
      skills: f.skills.filter((s) => s.required !== false).map((s) => s.id ?? s.name),
      preferredSkills: f.skills.filter((s) => s.required === false).map((s) => s.id ?? s.name),
      ...(owner.type === "company" ? { department: f.department.trim() || null } : {}),
      ...(f.kind === "internship" ? internshipPayload(f.intern) : {}),
    };
  }

  async function save(publish: boolean) {
    const body = validate();
    if (!body) return;
    const missing = publish && form!.kind === "internship" ? missingInternship(form!.intern) : [];
    if (missing.length) { toast({ title: "Tin thực tập còn thiếu thông tin", description: `${missing.join(", ")}. Bạn vẫn có thể lưu nháp.`, variant: "destructive" }); return; }
    try {
      const saved = publicId ? await actions.updatePosting.mutateAsync({ publicId, body }) : await actions.createPosting.mutateAsync(body);
      let message = "Đã lưu tin";
      if (publish && (!existing.data || RESUBMITTABLE.includes(existing.data.status))) {
        const result = await actions.setPostingStatus.mutateAsync({ publicId: saved.publicId, status: "published" });
        message = result.status === "pending_review" ? "Tin đã gửi duyệt" : "Tin đã được đăng";
      }
      toast({ title: message });
      navigate(listHref(form!.kind));
    } catch (e) {
      toast({ title: "Không lưu được tin", description: e instanceof Error ? e.message : undefined, variant: "destructive" });
    }
  }
  const busy = actions.createPosting.isPending || actions.updatePosting.isPending || actions.setPostingStatus.isPending;
  const isInternship = form.kind === "internship";
  const canPublish = !existing.data || RESUBMITTABLE.includes(existing.data.status);
  // Plain checks on what the poster typed; they explain what makes a posting easier to find and trust.
  const quality = [
    { label: "Có mức lương cụ thể", done: !form.salaryNegotiable && (form.salaryMin.trim() !== "" || form.salaryMax.trim() !== "") },
    { label: "Mô tả công việc từ 300 ký tự", done: form.description.trim().length >= 300 },
    { label: "Yêu cầu ứng viên từ 150 ký tự", done: form.requirements.trim().length >= 150 },
    { label: "Có quyền lợi", done: form.benefits.trim().length >= 30 },
    { label: "Từ 3 kỹ năng trở lên", done: form.skills.length >= 3 },
    { label: "Có địa chỉ làm việc", done: form.address.trim().length >= 5 },
    { label: "Có hạn nộp hồ sơ", done: !!form.expiresAt },
  ];
  const lines = (text: string) => text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const maxDeadline = new Date(Date.now() + 180 * 86_400_000).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form className="mx-auto max-w-4xl space-y-5" onSubmit={(e) => { e.preventDefault(); void save(false); }} noValidate>
      <PageTitle title={publicId ? "Sửa tin tuyển dụng" : isInternship ? "Tạo tin thực tập" : "Tạo tin tuyển dụng"} subtitle="Các trường có dấu * là bắt buộc."
        actions={<Button asChild variant="ghost" size="sm"><Link href={listHref(form.kind)}>Hủy</Link></Button>} />

      {existing.data?.status === "rejected" && existing.data.moderationNote && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div><p className="font-semibold">Tin chưa được duyệt</p><p>Lý do: {existing.data.moderationNote}</p><p className="mt-1">Sửa nội dung rồi bấm “Lưu và gửi duyệt lại”.</p></div>
        </div>
      )}
      {existing.data?.status === "expired" && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Tin đã hết hạn. Chọn hạn nộp hồ sơ mới rồi bấm “Lưu và đăng tin” để đăng lại.</div>}
      {existing.data?.status === "published" && <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">Tin đang hiển thị công khai. Thay đổi có hiệu lực ngay khi lưu.</div>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold text-slate-900">Thông tin chung</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {!publicId && <Field label="Loại tin" required><select className={inputClass} value={form.kind} onChange={(e) => setForm({ ...blank(e.target.value as Kind), title: form.title, description: form.description, requirements: form.requirements })}><option value="job">Việc làm</option><option value="internship">Thực tập</option></select></Field>}
          {isInternship && <Field label="Loại thực tập" required hint="Thực tập tốt nghiệp cần sự phối hợp của nhà trường."><select className={inputClass} {...input("internshipTrack")}><option value="employment">Thực tập trải nghiệm</option><option value="graduation_project">Thực tập tốt nghiệp</option></select></Field>}
          <div className="sm:col-span-2"><Field label="Tiêu đề" required error={errors.title} hint="Ghi rõ chức danh, tránh viết hoa toàn bộ hoặc ký tự đặc biệt."><input className={inputClass} maxLength={200} {...input("title")} placeholder="VD: Kế toán tổng hợp" /></Field></div>
          <Field label="Ngành nghề" hint="Chọn chuyên môn cụ thể để ứng viên lọc đúng. Để trống thì lấy theo lĩnh vực.">
            <select className={inputClass} {...input("jobFunctionId")}>
              <option value="">Chọn ngành nghề</option>
              {functions.data?.groups.map((g) => (
                <optgroup key={g.id} label={g.label}>
                  <option value={g.id}>{g.label} (chung)</option>
                  {g.children.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="Lĩnh vực" required error={errors.industryId}><select className={inputClass} {...input("industryId")}><option value="">Chọn lĩnh vực</option>{meta?.industries.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</select></Field>
          <Field label="Nơi làm việc" required error={errors.provinceId}><select className={inputClass} {...input("provinceId")}><option value="">Chọn tỉnh thành</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <div className="sm:col-span-2"><Field label="Địa chỉ làm việc"><input className={inputClass} maxLength={300} {...input("address")} /></Field></div>
          {!isInternship && <Field label="Cấp bậc"><select className={inputClass} {...input("level")}><option value="">Không yêu cầu</option>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>}
          {!isInternship && <Field label="Loại hợp đồng"><select className={inputClass} {...input("employmentType")}>{Object.entries(EMPLOYMENT_LABEL).filter(([k]) => k !== "internship").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>}
          <Field label="Hình thức làm việc"><select className={inputClass} {...input("workMode")}>{Object.entries(WORK_MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          {owner.type === "company" && <Field label="Phòng ban" hint="Không bắt buộc. Dùng để lọc thống kê theo phòng ban."><input className={inputClass} maxLength={80} list="departments" {...input("department")} /><datalist id="departments">{departments.data?.departments.map((x) => <option key={x.id} value={x.name} />)}</datalist></Field>}
          <Field label="Số lượng tuyển"><input type="number" min={1} max={10000} className={inputClass} {...input("headcount")} /></Field>
          {isInternship ? <Field label="Thời lượng (tuần)"><input type="number" min={1} max={104} className={inputClass} {...input("durationWeeks")} /></Field>
            : <Field label="Kinh nghiệm tối thiểu (năm)"><input type="number" min={0} max={50} className={inputClass} {...input("minYearsExperience")} /></Field>}
          <Field label="Hạn nộp hồ sơ" error={errors.expiresAt} hint="Để trống thì tin tự hết hạn sau 60 ngày kể từ lúc đăng. Tối đa 180 ngày."><input type="date" min={today} max={maxDeadline} className={inputClass} {...input("expiresAt")} /></Field>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold text-slate-900">{isInternship ? "Trợ cấp" : "Mức lương"} (triệu đồng / tháng, trước thuế)</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Từ"><input type="number" min={0} max={2000} step={0.5} className={inputClass} disabled={form.salaryNegotiable} {...input("salaryMin")} /></Field>
          <Field label="Đến"><input type="number" min={0} max={2000} step={0.5} className={inputClass} disabled={form.salaryNegotiable} {...input("salaryMax")} /></Field>
          <label className="flex items-end gap-2 pb-2 text-sm text-slate-700"><input type="checkbox" checked={form.salaryNegotiable} onChange={(e) => setForm({ ...form, salaryNegotiable: e.target.checked, ...(e.target.checked ? { salaryMin: "", salaryMax: "" } : {}) })} />Thỏa thuận</label>
        </div>
        {errors.salary && <p data-field-error className="mt-1 text-xs text-red-600">{errors.salary}</p>}
      </section>

      {isInternship && <InternshipPostingSection value={form.intern} onChange={(intern) => set("intern", intern)} />}

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">Nội dung tin</h2>
        <Field label="Mô tả công việc" required error={errors.description} hint={`${form.description.length}/20000`}><textarea rows={8} maxLength={20000} className={inputClass} {...input("description")} placeholder="Mỗi ý một dòng: nhiệm vụ chính, nhóm làm việc, mục tiêu…" /></Field>
        <Field label="Yêu cầu ứng viên" required error={errors.requirements}><textarea rows={6} maxLength={20000} className={inputClass} {...input("requirements")} /></Field>
        <Field label="Quyền lợi"><textarea rows={4} maxLength={10000} className={inputClass} {...input("benefits")} placeholder="Lương tháng 13, bảo hiểm, đào tạo…" /></Field>
        <div>
          <p className="mb-1 text-sm font-medium text-slate-700">Phúc lợi công ty</p>
          <p className="mb-2 text-xs text-slate-500">Ứng viên lọc tin theo các phúc lợi này ở trang tìm việc.</p>
          <BenefitTiles columns={5} selected={form.benefitCodes} onToggle={(code) => set("benefitCodes", form.benefitCodes.includes(code) ? form.benefitCodes.filter((c) => c !== code) : [...form.benefitCodes, code])} />
        </div>
        <Field label="Kỹ năng (tối đa 15)" hint="Kỹ năng dùng để gợi ý tin cho ứng viên phù hợp. Nhấn Enter để thêm. Bấm vào một kỹ năng để chuyển giữa Bắt buộc và Nên có.">
          <div className="relative max-w-md">
            <input className={inputClass} value={skillText} maxLength={40} onChange={(e) => setSkillText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(skillOptions.data?.find((o) => o.name.toLowerCase() === skillText.trim().toLowerCase()) ?? { name: skillText }); } }} />
            {skillText.trim() && (skillOptions.data?.length ?? 0) > 0 && (
              <div className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg">
                {skillOptions.data!.map((o) => <button key={o.id} type="button" className="block w-full px-3 py-1.5 text-left hover:bg-slate-50" onClick={() => addSkill(o)}>{o.name}</button>)}
              </div>
            )}
          </div>
          <span className="mt-2 flex flex-wrap gap-1.5">{form.skills.map((s) => <Badge key={s.name} variant={s.required === false ? "outline" : "secondary"} className="gap-1 font-normal"><button type="button" title="Bấm để đổi Bắt buộc / Nên có" onClick={() => set("skills", form.skills.map((x) => (x.name === s.name ? { ...x, required: x.required === false } : x)))}>{s.name}<span className="ml-1 text-[10px] text-slate-500">{s.required === false ? "nên có" : "bắt buộc"}</span></button><button type="button" className="-my-1 -mr-2 p-2" aria-label={`Xóa ${s.name}`} onClick={() => set("skills", form.skills.filter((x) => x.name !== s.name))}><X className="h-3 w-3" /></button></Badge>)}</span>
        </Field>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-1 font-bold text-slate-900">Kiểm tra trước khi đăng</h2>
        <p className="mb-3 text-sm text-slate-500">Đạt {quality.filter((q) => q.done).length}/{quality.length} gợi ý. Đây là gợi ý, không bắt buộc.</p>
        <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
          {quality.map((q) => <li key={q.label} className={`flex items-center gap-2 ${q.done ? "text-emerald-700" : "text-slate-500"}`}>{q.done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}{q.label}</li>)}
        </ul>
      </section>

      {preview && (
        <section className="rounded-2xl border-2 border-dashed border-[#e3a3b4] bg-white p-5" aria-label="Xem trước tin">
          <p className="mb-2 text-xs font-semibold uppercase text-[#bd1e46]">Xem trước: ứng viên sẽ thấy</p>
          <h2 className="text-xl font-extrabold text-slate-900">{form.title || "(Chưa có tiêu đề)"}</h2>
          <p className="text-sm text-slate-600">{owner.name}{owner.verified ? " · Đã xác minh" : ""}</p>
          <p className="mt-2 text-sm font-semibold text-emerald-700">{formatSalary({ salaryMin: num(form.salaryMin) != null ? num(form.salaryMin)! * 1_000_000 : null, salaryMax: num(form.salaryMax) != null ? num(form.salaryMax)! * 1_000_000 : null, salaryNegotiable: form.salaryNegotiable })}</p>
          <p className="text-sm text-slate-600">{[meta?.provinces.find((p) => String(p.id) === form.provinceId)?.name, form.address, WORK_MODE_LABEL[form.workMode], form.level ? LEVEL_LABEL[form.level as Level] : null].filter(Boolean).join(" · ")}</p>
          {[["Mô tả công việc", form.description], ["Yêu cầu ứng viên", form.requirements], ["Quyền lợi", form.benefits]].map(([title, body]) => body!.trim() ? (
            <div key={title} className="mt-4"><h3 className="font-bold text-slate-900">{title}</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">{lines(body!).map((l, i) => <li key={i}>{l.replace(/^[-•*]\s*/, "")}</li>)}</ul></div>
          ) : null)}
          {form.skills.length > 0 && <p className="mt-4 flex flex-wrap gap-1.5">{form.skills.map((s) => <Badge key={s.name} variant="secondary" className="font-normal">{s.name}</Badge>)}</p>}
        </section>
      )}

      <div className="sticky bottom-[var(--tabbar,0px)] z-20 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
        {!owner.verified && <span className="mr-auto text-xs text-amber-700">{owner.type === "school" ? "Hồ sơ trường" : "Doanh nghiệp"} chưa xác minh: tin sẽ vào hàng chờ duyệt.</span>}
        <Button type="button" variant="ghost" onClick={() => setPreview(!preview)}><Eye className="mr-1 h-4 w-4" />{preview ? "Ẩn xem trước" : "Xem trước"}</Button>
        <Button type="submit" variant="outline" disabled={busy}>{publicId ? "Lưu thay đổi" : "Lưu nháp"}</Button>
        {canPublish && <Button type="button" disabled={busy} onClick={() => void save(true)}>{busy ? "Đang xử lý…" : existing.data?.status === "rejected" ? "Lưu và gửi duyệt lại" : owner.verified ? "Lưu và đăng tin" : "Lưu và gửi duyệt"}</Button>}
      </div>
    </form>
  );
}
