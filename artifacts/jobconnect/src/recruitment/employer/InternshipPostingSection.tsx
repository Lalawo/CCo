import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { InternshipPostingFields } from "../api";
import { Field, inputClass } from "../shared";

/** Every key the internship section edits, with the values a new posting starts from. */
export type InternshipForm = Required<Omit<InternshipPostingFields, "mentor">> & { mentor: { name: string; title: string; email: string; phone: string } };

export const blankInternship = (): InternshipForm => ({
  internshipStartDate: null, internshipEndDate: null, startFlexible: false, minWeeks: 8, workSchedule: "full_time", daysPerWeek: null, acceptedMajors: [], acceptedStudyYears: [3, 4],
  acceptedInternshipTypes: ["employment", "course", "graduation"], mentor: { name: "", title: "", email: "", phone: "" }, signsSchoolForms: true, usesSchoolEvaluation: true,
  supportsThesis: "negotiable", requiresNda: false, perks: [], conversionPossible: "maybe", selectionSteps: ["Xét hồ sơ", "Phỏng vấn"],
});

export function internshipFromDetail(d: InternshipPostingFields): InternshipForm {
  const b = blankInternship();
  return {
    internshipStartDate: d.internshipStartDate ?? null, internshipEndDate: d.internshipEndDate ?? null, startFlexible: d.startFlexible ?? false, minWeeks: d.minWeeks ?? null,
    workSchedule: d.workSchedule ?? null, daysPerWeek: d.daysPerWeek ?? null, acceptedMajors: d.acceptedMajors ?? [], acceptedStudyYears: d.acceptedStudyYears ?? [],
    acceptedInternshipTypes: d.acceptedInternshipTypes ?? [], signsSchoolForms: d.signsSchoolForms ?? null, usesSchoolEvaluation: d.usesSchoolEvaluation ?? null,
    supportsThesis: d.supportsThesis ?? null, requiresNda: d.requiresNda ?? false, perks: d.perks ?? [], conversionPossible: d.conversionPossible ?? null,
    selectionSteps: d.selectionSteps ?? b.selectionSteps,
    mentor: d.mentor ? { name: d.mentor.name, title: d.mentor.title ?? "", email: d.mentor.email, phone: d.mentor.phone ?? "" } : b.mentor,
  };
}

/** What the API receives. The mentor is sent only once it has a name and an email. */
export function internshipPayload(f: InternshipForm): InternshipPostingFields {
  const m = f.mentor;
  return {
    ...f, daysPerWeek: f.workSchedule === "part_time" ? f.daysPerWeek : null,
    mentor: m.name.trim() && m.email.trim() ? { name: m.name.trim(), title: m.title.trim() || null, email: m.email.trim(), phone: m.phone.trim() || null } : null,
  };
}

/** Mirrors the API check (INT-11) so the poster sees what is missing before pressing publish. */
export function missingInternship(f: InternshipForm): string[] {
  const missing: string[] = [];
  if (!f.internshipStartDate && !f.startFlexible) missing.push("ngày bắt đầu (hoặc chọn linh hoạt)");
  if (!f.internshipEndDate && !f.minWeeks) missing.push("ngày kết thúc hoặc số tuần tối thiểu");
  if (!f.workSchedule) missing.push("lịch làm việc");
  if (!f.acceptedMajors.length) missing.push("ngành phù hợp");
  if (!f.acceptedInternshipTypes.length) missing.push("loại thực tập nhận");
  if (!f.mentor.name.trim() || !f.mentor.email.trim()) missing.push("người hướng dẫn");
  if (f.acceptedInternshipTypes.some((t) => t !== "employment") && f.signsSchoolForms !== true) missing.push("đồng ý ký giấy tiếp nhận của trường");
  return missing;
}

const TYPES: [NonNullable<InternshipPostingFields["acceptedInternshipTypes"]>[number], string, string][] = [
  ["employment", "Thực tập trải nghiệm", "Sinh viên tự đi làm, không gắn học phần"],
  ["course", "Thực tập học phần", "Theo đợt của trường, có đánh giá cuối kỳ"],
  ["graduation", "Thực tập tốt nghiệp", "Có giảng viên hướng dẫn, có thể làm đề tài"],
];
const PERK_SUGGESTIONS = ["Phụ cấp ăn trưa", "Hỗ trợ gửi xe", "Laptop làm việc", "Giấy xác nhận thực tập", "Thư giới thiệu", "Đào tạo nội bộ"];

function Chips({ values, onChange, suggestions, placeholder, max }: { values: string[]; onChange: (v: string[]) => void; suggestions?: string[]; placeholder: string; max: number }) {
  const [text, setText] = useState("");
  const add = (v: string) => { const t = v.trim(); if (t.length >= 2 && values.length < max && !values.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...values, t]); setText(""); };
  return (
    <div>
      <input className={inputClass} value={text} maxLength={80} placeholder={placeholder} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(text); } }} onBlur={() => text && add(text)} />
      <span className="mt-2 flex flex-wrap gap-1.5">
        {values.map((v) => <Badge key={v} variant="secondary" className="gap-1 font-normal">{v}<button type="button" className="-my-1 -mr-2 p-2" aria-label={`Xóa ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}><X className="h-3 w-3" /></button></Badge>)}
        {suggestions?.filter((s) => !values.includes(s)).map((s) => <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-500 hover:border-slate-400">+ {s}</button>)}
      </span>
    </div>
  );
}

/**
 * F-DN1: điều sinh viên và nhà trường cần biết trước khi ứng tuyển thực tập.
 * Bắt buộc khi đăng (INT-11); bản nháp được lưu thiếu.
 */
export function InternshipPostingSection({ value, onChange }: { value: InternshipForm; onChange: (v: InternshipForm) => void }) {
  const set = <K extends keyof InternshipForm>(k: K, v: InternshipForm[K]) => onChange({ ...value, [k]: v });
  const missing = missingInternship(value);
  const schoolTypes = value.acceptedInternshipTypes.some((t) => t !== "employment");
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div>
        <h2 className="font-bold text-slate-900">Thông tin thực tập</h2>
        <p className="text-sm text-slate-500">Sinh viên và nhà trường dựa vào phần này để biết kỳ thực tập có khớp lịch học và yêu cầu của trường không.</p>
      </div>
      {missing.length > 0 && (
        <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />Cần bổ sung trước khi đăng: {missing.join(", ")}.</p>
      )}

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">Nhận loại thực tập nào *</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {TYPES.map(([k, label, hint]) => {
            const on = value.acceptedInternshipTypes.includes(k);
            return (
              <label key={k} className={`cursor-pointer rounded-xl border p-3 text-sm ${on ? "border-[#bd1e46] bg-[#fdf0f3]" : "border-slate-200"}`}>
                <span className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={on} onChange={(e) => set("acceptedInternshipTypes", e.target.checked ? [...value.acceptedInternshipTypes, k] : value.acceptedInternshipTypes.filter((x) => x !== k))} />{label}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Ngày bắt đầu"><input type="date" className={inputClass} disabled={value.startFlexible} value={value.internshipStartDate ?? ""} onChange={(e) => set("internshipStartDate", e.target.value || null)} /></Field>
        <Field label="Ngày kết thúc"><input type="date" className={inputClass} value={value.internshipEndDate ?? ""} onChange={(e) => set("internshipEndDate", e.target.value || null)} /></Field>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={value.startFlexible} onChange={(e) => onChange({ ...value, startFlexible: e.target.checked, ...(e.target.checked ? { internshipStartDate: null } : {}) })} />Bắt đầu linh hoạt theo lịch của trường</label>
        <Field label="Số tuần tối thiểu"><input type="number" min={1} max={52} className={inputClass} value={value.minWeeks ?? ""} onChange={(e) => set("minWeeks", e.target.value ? Number(e.target.value) : null)} /></Field>
        <Field label="Lịch làm việc" required>
          <div className="flex items-center gap-3">
            <select className={`${inputClass} w-auto`} value={value.workSchedule ?? ""} onChange={(e) => onChange({ ...value, workSchedule: (e.target.value || null) as InternshipForm["workSchedule"], daysPerWeek: e.target.value === "part_time" ? value.daysPerWeek ?? 3 : null })}>
              <option value="">Chọn</option><option value="full_time">Toàn thời gian</option><option value="part_time">Bán thời gian</option>
            </select>
            {value.workSchedule === "part_time" && <label className="flex items-center gap-1.5 text-sm"><input type="number" min={1} max={7} className={`${inputClass} w-20`} value={value.daysPerWeek ?? 3} onChange={(e) => set("daysPerWeek", Number(e.target.value) || null)} />buổi/tuần</label>}
          </div>
        </Field>
        <Field label="Sinh viên năm">
          <div className="flex flex-wrap gap-3 pt-1">
            {[1, 2, 3, 4, 5].map((y) => <label key={y} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={value.acceptedStudyYears.includes(y)} onChange={(e) => set("acceptedStudyYears", e.target.checked ? [...value.acceptedStudyYears, y].sort() : value.acceptedStudyYears.filter((x) => x !== y))} />{y}</label>)}
          </div>
        </Field>
      </div>
      <Field label="Ngành phù hợp" required hint="Nhấn Enter sau mỗi ngành. VD: Công nghệ thông tin, Kỹ thuật phần mềm.">
        <Chips values={value.acceptedMajors} onChange={(v) => set("acceptedMajors", v)} placeholder="Tên ngành" max={20} />
      </Field>

      <div className="border-t border-slate-100 pt-3">
        <p className="text-sm font-semibold text-slate-800">Người hướng dẫn *</p>
        <p className="mb-2 text-xs text-slate-500">Hiện tên và chức vụ trên tin. Email chỉ dùng để nhà trường gửi đề nghị xác nhận, không công khai.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Họ tên"><input className={inputClass} maxLength={120} value={value.mentor.name} onChange={(e) => set("mentor", { ...value.mentor, name: e.target.value })} /></Field>
          <Field label="Chức vụ"><input className={inputClass} maxLength={120} value={value.mentor.title} onChange={(e) => set("mentor", { ...value.mentor, title: e.target.value })} /></Field>
          <Field label="Email công ty"><input type="email" className={inputClass} maxLength={200} value={value.mentor.email} onChange={(e) => set("mentor", { ...value.mentor, email: e.target.value })} /></Field>
          <Field label="Điện thoại"><input className={inputClass} maxLength={20} inputMode="tel" value={value.mentor.phone} onChange={(e) => set("mentor", { ...value.mentor, phone: e.target.value })} /></Field>
        </div>
      </div>

      <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
        <p className="sm:col-span-2 text-sm font-semibold text-slate-800">Phối hợp với nhà trường</p>
        <label className={`flex items-start gap-2 text-sm ${schoolTypes ? "text-slate-800" : "text-slate-500"}`}><input type="checkbox" className="mt-1" checked={value.signsSchoolForms === true} onChange={(e) => set("signsSchoolForms", e.target.checked)} />Ký giấy tiếp nhận và xác nhận của trường{schoolTypes && " *"}</label>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={value.usesSchoolEvaluation === true} onChange={(e) => set("usesSchoolEvaluation", e.target.checked)} />Chấm phiếu đánh giá theo mẫu của trường</label>
        <Field label="Hướng dẫn đề tài tốt nghiệp"><select className={inputClass} value={value.supportsThesis ?? ""} onChange={(e) => set("supportsThesis", (e.target.value || null) as InternshipForm["supportsThesis"])}><option value="">Chưa xác định</option><option value="yes">Có</option><option value="negotiable">Trao đổi theo đề tài</option><option value="no">Không</option></select></Field>
        <Field label="Cơ hội làm chính thức"><select className={inputClass} value={value.conversionPossible ?? ""} onChange={(e) => set("conversionPossible", (e.target.value || null) as InternshipForm["conversionPossible"])}><option value="">Chưa xác định</option><option value="yes">Có, nếu đạt</option><option value="maybe">Tùy nhu cầu</option><option value="no">Không</option></select></Field>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={value.requiresNda} onChange={(e) => set("requiresNda", e.target.checked)} />Yêu cầu ký cam kết bảo mật (NDA)</label>
      </div>

      <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
        <Field label="Các bước tuyển chọn" hint="Theo thứ tự, nhấn Enter sau mỗi bước."><Chips values={value.selectionSteps} onChange={(v) => set("selectionSteps", v)} placeholder="VD: Bài test ngắn" suggestions={["Xét hồ sơ", "Bài test", "Phỏng vấn"]} max={8} /></Field>
        <Field label="Hỗ trợ khác"><Chips values={value.perks} onChange={(v) => set("perks", v)} placeholder="VD: Phụ cấp ăn trưa" suggestions={PERK_SUGGESTIONS} max={12} /></Field>
      </div>
    </section>
  );
}
