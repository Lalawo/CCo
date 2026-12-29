import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Clock, Plus, Trash2, X } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCandidateActions, useMeta, useProfile, useSkillSearch, type Education, type Experience, type FullProfile, type Level, type ProfileInput } from "../api";
import { ErrorNote, Field, LEVEL_LABEL, PageTitle, Spinner, inputClass } from "../shared";

type Form = Omit<ProfileInput, "skills" | "yearsExperience" | "expectedSalaryMin" | "expectedSalaryMax"> & {
  skills: { id?: number; name: string }[]; yearsExperience: string; salaryMin: string; salaryMax: string;
};

function toForm(data: FullProfile): Form {
  const p = data.profile;
  return {
    fullName: data.user.fullName, phone: data.user.phone ?? "", headline: p?.headline ?? "", summary: p?.summary ?? "", dateOfBirth: p?.dateOfBirth ?? "",
    provinceId: p?.provinceId ?? null, yearsExperience: String(p?.yearsExperience ?? 0), currentLevel: p?.currentLevel ?? null,
    salaryMin: p?.expectedSalaryMin ? String(p.expectedSalaryMin / 1_000_000) : "", salaryMax: p?.expectedSalaryMax ? String(p.expectedSalaryMax / 1_000_000) : "",
    desiredTitles: p?.desiredTitles ?? [], desiredProvinceIds: p?.desiredProvinceIds ?? [], desiredIndustryIds: p?.desiredIndustryIds ?? [],
    jobSeekingStatus: p?.jobSeekingStatus ?? "open", visibility: p?.visibility ?? "employers_only",
    experiences: data.experiences, educations: data.educations, skills: data.skills,
  };
}

function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-slate-900">{title}</h2>{action}</div>{children}</section>;
}

export default function CandidateProfile() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const profile = useProfile();
  const { data: meta } = useMeta();
  const schools = useQuery({ queryKey: ["schools", "options"], queryFn: async () => {
    const response = await fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/schools`);
    if (!response.ok) return [] as { id: number; name: string }[];
    return ((await response.json()) as { id: number; name: string }[]).map(({ id, name }) => ({ id, name }));
  }, staleTime: 3_600_000 });
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [form, setForm] = useState<Form | null>(null);
  const [skillText, setSkillText] = useState("");
  const [titleText, setTitleText] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const skillOptions = useSkillSearch(skillText.trim());

  useEffect(() => { if (profile.data && !form) setForm(toForm(profile.data)); }, [profile.data, form]);
  if (profile.isLoading || !form) return profile.isError ? <ErrorNote error={profile.error} onRetry={() => profile.refetch()} /> : <Spinner />;

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm({ ...form, [key]: value });
  const setExperience = (index: number, patch: Partial<Experience>) => set("experiences", form.experiences.map((e, i) => (i === index ? { ...e, ...patch } : e)));
  const setEducation = (index: number, patch: Partial<Education>) => set("educations", form.educations.map((e, i) => (i === index ? { ...e, ...patch } : e)));
  const addSkill = (skill: { id?: number; name: string }) => {
    const name = skill.name.trim();
    if (!name || form.skills.length >= 30 || form.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    set("skills", [...form.skills, { ...skill, name }]);
    setSkillText("");
  };

  function save(e: React.FormEvent) {
    e.preventDefault();
    const problems: Record<string, string> = {};
    if (form!.fullName.trim().length < 2) problems.fullName = "Vui lòng nhập họ tên.";
    if (form!.phone && !/^[0-9+\s().-]{8,20}$/.test(form!.phone)) problems.phone = "Số điện thoại không hợp lệ.";
    const min = Number(form!.salaryMin) || 0, max = Number(form!.salaryMax) || 0;
    if (min && max && max < min) problems.salary = "Mức tối đa phải lớn hơn hoặc bằng mức tối thiểu.";
    form!.experiences.forEach((x, i) => { if (!x.companyName.trim() || !x.title.trim() || !x.startDate) problems[`exp${i}`] = "Cần nhập công ty, chức danh và ngày bắt đầu."; else if (x.endDate && x.endDate < x.startDate) problems[`exp${i}`] = "Ngày kết thúc phải sau ngày bắt đầu."; });
    form!.educations.forEach((x, i) => { if (!x.schoolName.trim()) problems[`edu${i}`] = "Cần nhập tên trường."; });
    setErrors(problems);
    if (Object.keys(problems).length) { toast({ title: "Vui lòng kiểm tra lại thông tin", variant: "destructive" }); return; }

    const { salaryMin: _a, salaryMax: _b, ...rest } = form!;
    actions.saveProfile.mutate({
      ...rest, phone: form!.phone || null, headline: form!.headline || null, summary: form!.summary || null, dateOfBirth: form!.dateOfBirth || null,
      yearsExperience: Number(form!.yearsExperience) || 0, expectedSalaryMin: min ? min * 1_000_000 : null, expectedSalaryMax: max ? max * 1_000_000 : null,
      experiences: form!.experiences.map(({ id: _id, ...x }) => ({ ...x, endDate: x.endDate || null, description: x.description || null })),
      educations: form!.educations.filter((x) => !x.verifiedBySchool).map(({ id: _id, verifiedBySchool: _v, verificationStatus: _s, verificationNote: _n, ...x }) => x),
      skills: form!.skills.map((s) => s.id ?? s.name),
    }, {
      onSuccess: (data) => { setForm(toForm(data as FullProfile)); toast({ title: "Đã lưu hồ sơ" }); },
      onError: (err) => toast({ title: "Không lưu được hồ sơ", description: err.message, variant: "destructive" }),
    });
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-4xl space-y-5" noValidate>
      <PageTitle title="Hồ sơ cá nhân" subtitle={`Mức hoàn thiện: ${profile.data?.profile?.completeness ?? 0}%. Nhà tuyển dụng xem thông tin này khi bạn ứng tuyển.`}
        actions={<Button type="submit" disabled={actions.saveProfile.isPending}>{actions.saveProfile.isPending ? "Đang lưu…" : "Lưu hồ sơ"}</Button>} />

      <Card title="Thông tin cơ bản">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Họ và tên" required error={errors.fullName}><input className={inputClass} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} maxLength={120} autoComplete="name" /></Field>
          <Field label="Email đăng nhập" hint="Đổi email trong phần quản lý tài khoản."><input className={`${inputClass} bg-slate-50`} value={profile.data!.user.email} readOnly /></Field>
          <Field label="Số điện thoại" error={errors.phone}><input className={inputClass} value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" /></Field>
          <Field label="Ngày sinh"><input type="date" className={inputClass} value={form.dateOfBirth ?? ""} onChange={(e) => set("dateOfBirth", e.target.value)} /></Field>
          <Field label="Nơi ở hiện tại"><select className={inputClass} value={form.provinceId ?? ""} onChange={(e) => set("provinceId", Number(e.target.value) || null)}><option value="">Chọn tỉnh thành</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Chức danh / giới thiệu ngắn" hint="VD: Kế toán tổng hợp · 3 năm kinh nghiệm"><input className={inputClass} value={form.headline ?? ""} onChange={(e) => set("headline", e.target.value)} maxLength={160} /></Field>
          <Field label="Số năm kinh nghiệm"><input type="number" min={0} max={60} step={0.5} className={inputClass} value={form.yearsExperience} onChange={(e) => set("yearsExperience", e.target.value)} /></Field>
          <Field label="Cấp bậc hiện tại"><select className={inputClass} value={form.currentLevel ?? ""} onChange={(e) => set("currentLevel", (e.target.value || null) as Level | null)}><option value="">Chưa chọn</option>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        </div>
        <div className="mt-3"><Field label="Giới thiệu bản thân" hint={`${form.summary?.length ?? 0}/4000 ký tự`}><textarea rows={4} maxLength={4000} className={inputClass} value={form.summary ?? ""} onChange={(e) => set("summary", e.target.value)} /></Field></div>
      </Card>

      <Card title="Kỹ năng">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {form.skills.map((s) => <Badge key={s.name} variant="secondary" className="gap-1 font-normal">{s.name}<button type="button" className="-my-1 -mr-2 p-2" aria-label={`Xóa ${s.name}`} onClick={() => set("skills", form.skills.filter((x) => x.name !== s.name))}><X className="h-3 w-3" /></button></Badge>)}
          {form.skills.length === 0 && <p className="text-sm text-slate-500">Thêm ít nhất 3 kỹ năng để nhận gợi ý việc làm.</p>}
        </div>
        <div className="relative max-w-md">
          <input className={inputClass} value={skillText} onChange={(e) => setSkillText(e.target.value)} maxLength={40} placeholder="Nhập kỹ năng rồi nhấn Enter"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(skillOptions.data?.find((o) => o.name.toLowerCase() === skillText.trim().toLowerCase()) ?? { name: skillText }); } }} />
          {skillText.trim() && (skillOptions.data?.length ?? 0) > 0 && (
            <div className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg">
              {skillOptions.data!.map((o) => <button key={o.id} type="button" className="block w-full px-3 py-1.5 text-left hover:bg-slate-50" onClick={() => addSkill(o)}>{o.name}</button>)}
            </div>
          )}
        </div>
      </Card>

      <Card title="Kinh nghiệm làm việc" action={<Button type="button" variant="outline" size="sm" disabled={form.experiences.length >= 20} onClick={() => set("experiences", [{ companyName: "", title: "", startDate: "", endDate: null, description: "" }, ...form.experiences])}><Plus className="mr-1 h-4 w-4" />Thêm</Button>}>
        {form.experiences.length === 0 && <p className="text-sm text-slate-500">Chưa có kinh nghiệm nào. Sinh viên có thể thêm công việc bán thời gian, dự án hoặc hoạt động câu lạc bộ.</p>}
        <div className="space-y-4">
          {form.experiences.map((x, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Chức danh" required><input className={inputClass} value={x.title} onChange={(e) => setExperience(i, { title: e.target.value })} maxLength={160} /></Field>
                <Field label="Công ty / tổ chức" required><input className={inputClass} value={x.companyName} onChange={(e) => setExperience(i, { companyName: e.target.value })} maxLength={160} /></Field>
                <Field label="Từ ngày" required><input type="date" className={inputClass} value={x.startDate} onChange={(e) => setExperience(i, { startDate: e.target.value })} /></Field>
                <Field label="Đến ngày" hint="Để trống nếu đang làm"><input type="date" className={inputClass} value={x.endDate ?? ""} onChange={(e) => setExperience(i, { endDate: e.target.value || null })} /></Field>
              </div>
              <div className="mt-3"><Field label="Mô tả công việc, thành tích"><textarea rows={3} maxLength={3000} className={inputClass} value={x.description ?? ""} onChange={(e) => setExperience(i, { description: e.target.value })} /></Field></div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-red-600">{errors[`exp${i}`]}</span>
                <Button type="button" variant="ghost" size="sm" className="text-red-600" onClick={() => set("experiences", form.experiences.filter((_, j) => j !== i))}><Trash2 className="mr-1 h-4 w-4" />Xóa</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Học vấn" action={<Button type="button" variant="outline" size="sm" disabled={form.educations.length >= 10} onClick={() => set("educations", [...form.educations, { schoolName: "", major: "", degree: "", gpa: null, gpaScale: 4, startYear: null, endYear: null }])}><Plus className="mr-1 h-4 w-4" />Thêm</Button>}>
        {form.educations.length === 0 && <p className="text-sm text-slate-500">Chưa có thông tin học vấn.</p>}
        <div className="space-y-4">
          {form.educations.map((x, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3">
              {x.verifiedBySchool && <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-emerald-700"><BadgeCheck className="h-4 w-4" />Đã được nhà trường xác nhận (không thể tự sửa)</p>}
              {!x.verifiedBySchool && x.id && x.schoolId && x.verificationStatus !== "rejected" && <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-amber-700"><Clock className="h-4 w-4" />Đang chờ nhà trường xác nhận</p>}
              {x.verificationStatus === "rejected" && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700"><strong>Nhà trường chưa xác nhận:</strong> {x.verificationNote ?? "Vui lòng kiểm tra lại thông tin."} Sửa thông tin cho đúng rồi lưu để gửi lại.</p>}
              <fieldset disabled={x.verifiedBySchool} className="grid gap-3 sm:grid-cols-2">
                <Field label="Trường" required error={errors[`edu${i}`]} hint={x.schoolId ? "Trường có trên CareerConnect: thông tin sẽ được gửi để trường xác nhận." : "Chọn tên trường trong danh sách gợi ý để trường xác nhận học vấn cho bạn."}>
                  <input className={inputClass} value={x.schoolName} list="cc-school-options" maxLength={200}
                    onChange={(e) => { const match = schools.data?.find((s) => s.name === e.target.value); setEducation(i, { schoolName: e.target.value, schoolId: match?.id ?? null }); }} />
                </Field>
                <Field label="Ngành học"><input className={inputClass} value={x.major ?? ""} onChange={(e) => setEducation(i, { major: e.target.value })} maxLength={160} /></Field>
                <Field label="Bằng cấp"><select className={inputClass} value={x.degree ?? ""} onChange={(e) => setEducation(i, { degree: e.target.value })}><option value="">Chưa chọn</option>{["Trung cấp", "Cao đẳng", "Cử nhân", "Kỹ sư", "Thạc sĩ", "Tiến sĩ", "Chứng chỉ"].map((d) => <option key={d}>{d}</option>)}</select></Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="GPA"><input type="number" min={0} max={x.gpaScale ?? 10} step={0.01} className={inputClass} value={x.gpa ?? ""} onChange={(e) => setEducation(i, { gpa: e.target.value === "" ? null : Number(e.target.value) })} /></Field>
                  <Field label="Thang điểm"><select className={inputClass} value={x.gpaScale ?? 4} onChange={(e) => setEducation(i, { gpaScale: Number(e.target.value) as 4 | 10 })}><option value={4}>4.0</option><option value={10}>10</option></select></Field>
                </div>
                <Field label="Năm bắt đầu"><input type="number" min={1950} max={2100} className={inputClass} value={x.startYear ?? ""} onChange={(e) => setEducation(i, { startYear: Number(e.target.value) || null })} /></Field>
                <Field label="Năm tốt nghiệp (dự kiến)"><input type="number" min={1950} max={2100} className={inputClass} value={x.endYear ?? ""} onChange={(e) => setEducation(i, { endYear: Number(e.target.value) || null })} /></Field>
              </fieldset>
              {!x.verifiedBySchool && <div className="mt-2 text-right"><Button type="button" variant="ghost" size="sm" className="text-red-600" onClick={() => set("educations", form.educations.filter((_, j) => j !== i))}><Trash2 className="mr-1 h-4 w-4" />Xóa</Button></div>}
            </div>
          ))}
        </div>
      </Card>

      <Card title="Công việc mong muốn">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Vị trí mong muốn (tối đa 5)" hint="Nhấn Enter để thêm">
            <input className={inputClass} value={titleText} maxLength={80} onChange={(e) => setTitleText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const t = titleText.trim(); if (t && form.desiredTitles.length < 5 && !form.desiredTitles.includes(t)) set("desiredTitles", [...form.desiredTitles, t]); setTitleText(""); } }} />
            <span className="mt-1.5 flex flex-wrap gap-1.5">{form.desiredTitles.map((t) => <Badge key={t} variant="secondary" className="gap-1 font-normal">{t}<button type="button" className="-my-1 -mr-2 p-2" aria-label={`Xóa ${t}`} onClick={() => set("desiredTitles", form.desiredTitles.filter((x) => x !== t))}><X className="h-3 w-3" /></button></Badge>)}</span>
          </Field>
          <Field label="Nơi làm việc mong muốn (tối đa 5)">
            <select className={inputClass} value="" onChange={(e) => { const id = Number(e.target.value); if (id && form.desiredProvinceIds.length < 5 && !form.desiredProvinceIds.includes(id)) set("desiredProvinceIds", [...form.desiredProvinceIds, id]); }}><option value="">Thêm tỉnh thành…</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <span className="mt-1.5 flex flex-wrap gap-1.5">{form.desiredProvinceIds.map((id) => <Badge key={id} variant="secondary" className="gap-1 font-normal">{meta?.provinces.find((p) => p.id === id)?.name ?? id}<button type="button" className="-my-1 -mr-2 p-2" aria-label="Xóa" onClick={() => set("desiredProvinceIds", form.desiredProvinceIds.filter((x) => x !== id))}><X className="h-3 w-3" /></button></Badge>)}</span>
          </Field>
          <Field label="Lĩnh vực mong muốn (tối đa 5)">
            <select className={inputClass} value="" onChange={(e) => { const id = Number(e.target.value); if (id && form.desiredIndustryIds.length < 5 && !form.desiredIndustryIds.includes(id)) set("desiredIndustryIds", [...form.desiredIndustryIds, id]); }}><option value="">Thêm lĩnh vực…</option>{meta?.industries.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
            <span className="mt-1.5 flex flex-wrap gap-1.5">{form.desiredIndustryIds.map((id) => <Badge key={id} variant="secondary" className="gap-1 font-normal">{meta?.industries.find((p) => p.id === id)?.label ?? id}<button type="button" className="-my-1 -mr-2 p-2" aria-label="Xóa" onClick={() => set("desiredIndustryIds", form.desiredIndustryIds.filter((x) => x !== id))}><X className="h-3 w-3" /></button></Badge>)}</span>
          </Field>
          <Field label="Lương mong muốn từ (triệu/tháng)"><input type="number" min={0} max={2000} className={inputClass} value={form.salaryMin} onChange={(e) => set("salaryMin", e.target.value)} /></Field>
          <Field label="Đến (triệu/tháng)" error={errors.salary}><input type="number" min={0} max={2000} className={inputClass} value={form.salaryMax} onChange={(e) => set("salaryMax", e.target.value)} /></Field>
        </div>
      </Card>

      <Card title="Quyền riêng tư">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Trạng thái tìm việc"><select className={inputClass} value={form.jobSeekingStatus} onChange={(e) => set("jobSeekingStatus", e.target.value)}><option value="actively_looking">Đang tích cực tìm việc</option><option value="open">Sẵn sàng nghe cơ hội mới</option><option value="not_looking">Chưa có nhu cầu</option></select></Field>
          <Field label="Ai được tìm thấy hồ sơ của bạn" hint="Email và số điện thoại chỉ hiện với doanh nghiệp bạn đã ứng tuyển.">
            <select className={inputClass} value={form.visibility} onChange={(e) => set("visibility", e.target.value)}><option value="employers_only">Nhà tuyển dụng đã xác minh</option><option value="public">Công khai</option><option value="hidden">Ẩn hồ sơ (chỉ nơi tôi ứng tuyển mới xem được)</option></select>
          </Field>
        </div>
      </Card>

      <datalist id="cc-school-options">{schools.data?.map((s) => <option key={s.id} value={s.name} />)}</datalist>
      <div className="sticky bottom-[var(--tabbar,0px)] z-20 -mx-4 border-t border-slate-200 bg-white/95 px-4 py-3 text-right backdrop-blur md:-mx-6 md:px-6">
        <Button type="submit" disabled={actions.saveProfile.isPending}>{actions.saveProfile.isPending ? "Đang lưu…" : "Lưu hồ sơ"}</Button>
      </div>
    </form>
  );
}
