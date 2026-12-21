import { useState, type ReactNode } from "react";
import { Building2, Check, Clock, GraduationCap, UserRound, X } from "lucide-react";
import { Field, inputClass } from "./shared";
import { formatDay, placementPhase, type CompanyDecisionInput, type Placement, type PlacementInput, type WorkSchedule } from "./internships";

const TONE: Record<string, string> = {
  wait: "bg-amber-50 text-amber-800 border-amber-200", ok: "bg-emerald-50 text-emerald-700 border-emerald-200",
  bad: "bg-red-50 text-red-700 border-red-200", done: "bg-slate-100 text-slate-700 border-slate-200",
};

export function PhaseBadge({ placement }: { placement: Pick<Placement, "status" | "schoolDecision" | "companyDecision" | "startDate" | "endDate"> }) {
  const phase = placementPhase(placement);
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[phase.tone]}`}>{phase.label}</span>;
}

/** Ba bên của một thỏa thuận: sinh viên đã khai, trường duyệt, doanh nghiệp xác nhận, rồi đang thực tập. */
export function PlacementTracker({ placement }: { placement: Placement }) {
  const phase = placementPhase(placement);
  const steps: { label: string; who: ReactNode; state: "done" | "current" | "todo" | "failed"; when?: string | null }[] = [
    { label: "Đăng ký", who: <><UserRound className="h-3.5 w-3.5" />Sinh viên</>, state: "done", when: placement.createdAt },
    {
      label: "Trường duyệt", who: <><GraduationCap className="h-3.5 w-3.5" />Nhà trường</>, when: placement.schoolDecidedAt,
      state: placement.schoolDecision === "approved" ? "done" : placement.schoolDecision === "rejected" ? "failed" : placement.status === "pending" ? "current" : "todo",
    },
    {
      label: "Doanh nghiệp xác nhận", who: <><Building2 className="h-3.5 w-3.5" />{placement.companyName}</>, when: placement.companyDecidedAt,
      state: placement.companyDecision === "confirmed" ? "done" : placement.companyDecision === "declined" ? "failed" : placement.status === "pending" && placement.schoolDecision !== "rejected" ? "current" : "todo",
    },
    {
      label: phase.key === "upcoming" ? "Sắp bắt đầu" : "Đang thực tập", who: <><Clock className="h-3.5 w-3.5" />{formatDay(placement.startDate)} – {formatDay(placement.endDate)}</>,
      state: ["active", "evaluation", "grading", "completed"].includes(phase.key) ? "done" : phase.key === "upcoming" ? "current" : "todo",
    },
  ];
  return (
    <ol className="grid gap-3 sm:grid-cols-4" aria-label="Tiến trình xác nhận ba bên">
      {steps.map((s, i) => (
        <li key={s.label} className={`relative rounded-xl border p-3 ${s.state === "current" ? "border-amber-300 bg-amber-50/60" : s.state === "failed" ? "border-red-200 bg-red-50/60" : s.state === "done" ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200 bg-white"}`}>
          <div className="flex items-center gap-2">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.state === "done" ? "bg-emerald-600 text-white" : s.state === "failed" ? "bg-red-600 text-white" : s.state === "current" ? "bg-amber-500 text-white" : "bg-slate-200 text-slate-600"}`}>
              {s.state === "done" ? <Check className="h-3.5 w-3.5" /> : s.state === "failed" ? <X className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className="text-sm font-semibold text-[#141d2f]">{s.label}</span>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-xs text-[#667085]">{s.who}</p>
          {s.when && s.state !== "todo" && <p className="mt-0.5 text-[11px] text-[#98a2b3]">{formatDay(s.when)}</p>}
        </li>
      ))}
    </ol>
  );
}

export function PlacementFacts({ placement, children }: { placement: Placement; children?: ReactNode }) {
  const rows: [string, ReactNode][] = [
    ["Doanh nghiệp", placement.companyName],
    ["Vị trí", [placement.position, placement.department].filter(Boolean).join(" · ")],
    ["Địa điểm", placement.workAddress ?? "—"],
    ["Thời gian", `${formatDay(placement.startDate)} – ${formatDay(placement.endDate)}`],
    ["Lịch làm", placement.workSchedule === "part_time" ? `Bán thời gian${placement.daysPerWeek ? `, ${placement.daysPerWeek} buổi/tuần` : ""}` : "Toàn thời gian"],
    ["Phụ cấp", placement.stipendVnd ? `${new Intl.NumberFormat("vi-VN").format(placement.stipendVnd)} ₫/tháng` : "Không có hoặc chưa khai"],
    ["Người hướng dẫn", [placement.mentorName, placement.mentorTitle].filter(Boolean).join(" · ")],
    ["Liên hệ hướng dẫn", [placement.mentorEmail, placement.mentorPhone].filter(Boolean).join(" · ")],
  ];
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map(([k, v]) => <div key={k}><dt className="text-xs text-[#667085]">{k}</dt><dd className="font-medium text-[#141d2f]">{v}</dd></div>)}
      {children}
    </dl>
  );
}

export const emptyPlacement = (from: string, to: string): PlacementInput => ({
  companyName: "", companyTaxCode: "", workAddress: "", position: "", department: "", jobDescription: "", startDate: from, endDate: to,
  workSchedule: "full_time", daysPerWeek: null, stipendVnd: null, mentorName: "", mentorTitle: "", mentorEmail: "", mentorPhone: "",
});

/** F-SV1 bước 3a: nơi thực tập sinh viên tự liên hệ. */
export function PlacementFields({ value, onChange, minWeeks }: { value: PlacementInput; onChange: (v: PlacementInput) => void; minWeeks: number }) {
  const set = <K extends keyof PlacementInput>(key: K, v: PlacementInput[K]) => onChange({ ...value, [key]: v });
  const [stipendOn, setStipendOn] = useState(value.stipendVnd != null && value.stipendVnd > 0);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Tên doanh nghiệp" required><input className={inputClass} value={value.companyName} onChange={(e) => set("companyName", e.target.value)} maxLength={200} placeholder="Công ty TNHH ..." /></Field>
      <Field label="Mã số thuế" hint="Có mã số thuế thì doanh nghiệp đã đăng ký trên CareerConnect sẽ thấy đề nghị ngay trong cổng của họ."><input className={inputClass} value={value.companyTaxCode ?? ""} onChange={(e) => set("companyTaxCode", e.target.value.replace(/[^\d-]/g, ""))} maxLength={14} inputMode="numeric" placeholder="10 hoặc 13 số" /></Field>
      <div className="sm:col-span-2"><Field label="Địa chỉ nơi thực tập" required><input className={inputClass} value={value.workAddress} onChange={(e) => set("workAddress", e.target.value)} maxLength={300} /></Field></div>
      <Field label="Vị trí thực tập" required><input className={inputClass} value={value.position} onChange={(e) => set("position", e.target.value)} maxLength={160} placeholder="Thực tập sinh lập trình web" /></Field>
      <Field label="Bộ phận"><input className={inputClass} value={value.department ?? ""} onChange={(e) => set("department", e.target.value)} maxLength={160} /></Field>
      <div className="sm:col-span-2">
        <Field label="Mô tả công việc dự kiến" required hint="Tối thiểu 50 ký tự. Trường dựa vào đây để xem công việc có đúng ngành không.">
          <textarea className={inputClass} rows={3} value={value.jobDescription} onChange={(e) => set("jobDescription", e.target.value)} maxLength={2000} />
        </Field>
      </div>
      <Field label="Ngày bắt đầu" required><input type="date" className={inputClass} value={value.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
      <Field label="Ngày kết thúc" required hint={`Tối thiểu ${minWeeks} tuần.`}><input type="date" className={inputClass} value={value.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
      <ScheduleFields schedule={value.workSchedule} days={value.daysPerWeek ?? null} onChange={(s, d) => onChange({ ...value, workSchedule: s, daysPerWeek: d })} />
      <Field label="Phụ cấp">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={stipendOn} onChange={(e) => { setStipendOn(e.target.checked); if (!e.target.checked) set("stipendVnd", null); }} />Có phụ cấp</label>
          {stipendOn && <input className={inputClass} inputMode="numeric" value={value.stipendVnd ?? ""} onChange={(e) => set("stipendVnd", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)} placeholder="VNĐ mỗi tháng" />}
        </div>
      </Field>
      <div className="sm:col-span-2 mt-1 border-t border-slate-100 pt-3"><p className="text-sm font-semibold text-[#141d2f]">Người hướng dẫn tại doanh nghiệp</p><p className="text-xs text-[#667085]">Sau khi trường duyệt, người này nhận email để xác nhận tiếp nhận bạn. Nên dùng email công ty.</p></div>
      <Field label="Họ tên" required><input className={inputClass} value={value.mentorName} onChange={(e) => set("mentorName", e.target.value)} maxLength={120} /></Field>
      <Field label="Chức vụ"><input className={inputClass} value={value.mentorTitle ?? ""} onChange={(e) => set("mentorTitle", e.target.value)} maxLength={120} /></Field>
      <Field label="Email" required><input type="email" className={inputClass} value={value.mentorEmail} onChange={(e) => set("mentorEmail", e.target.value)} maxLength={200} /></Field>
      <Field label="Điện thoại"><input className={inputClass} value={value.mentorPhone ?? ""} onChange={(e) => set("mentorPhone", e.target.value)} maxLength={20} inputMode="tel" /></Field>
    </div>
  );
}

export function ScheduleFields({ schedule, days, onChange }: { schedule: WorkSchedule; days: number | null; onChange: (s: WorkSchedule, d: number | null) => void }) {
  return (
    <Field label="Lịch làm việc" required>
      <div className="flex flex-wrap items-center gap-3">
        <select className={`${inputClass} w-auto`} value={schedule} onChange={(e) => onChange(e.target.value as WorkSchedule, e.target.value === "full_time" ? null : days ?? 3)}>
          <option value="full_time">Toàn thời gian</option><option value="part_time">Bán thời gian</option>
        </select>
        {schedule === "part_time" && (
          <label className="flex items-center gap-1.5 text-sm"><input type="number" min={1} max={7} className={`${inputClass} w-20`} value={days ?? 3} onChange={(e) => onChange(schedule, Number(e.target.value) || null)} />buổi/tuần</label>
        )}
      </div>
    </Field>
  );
}

/**
 * F-DN2: doanh nghiệp trả lời đề nghị tiếp nhận. Dùng ở cổng doanh nghiệp và ở link xác nhận không cần tài khoản (withSigner).
 * Khi đồng ý, doanh nghiệp có thể chỉnh ngày, lịch, phụ cấp, địa điểm và người hướng dẫn; trường thấy bản đã chỉnh.
 */
export type CompanyAnswer = CompanyDecisionInput & { signerName?: string; signerTitle?: string; authority?: boolean };
export function CompanyDecisionForm({ placement, withSigner, busy, onSubmit }: {
  placement: Pick<Placement, "startDate" | "endDate" | "workSchedule" | "daysPerWeek" | "stipendVnd" | "workAddress" | "mentorName" | "mentorTitle" | "mentorPhone">;
  withSigner?: boolean; busy?: boolean; onSubmit: (answer: CompanyAnswer) => void;
}) {
  const [decision, setDecision] = useState<"confirmed" | "declined">("confirmed");
  const [f, setF] = useState({
    startDate: placement.startDate, endDate: placement.endDate, workSchedule: placement.workSchedule, daysPerWeek: placement.daysPerWeek,
    stipendVnd: placement.stipendVnd, workAddress: placement.workAddress ?? "", mentorName: placement.mentorName, mentorTitle: placement.mentorTitle ?? "", mentorPhone: placement.mentorPhone ?? "",
  });
  const [note, setNote] = useState("");
  const [signer, setSigner] = useState({ name: "", title: "", authority: false });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const signerOk = !withSigner || (signer.name.trim().length >= 2 && signer.title.trim().length >= 2 && signer.authority);
  const valid = signerOk && (decision === "declined" ? note.trim().length >= 5 : f.endDate > f.startDate && f.mentorName.trim().length >= 2);
  const submit = () => {
    const base: CompanyAnswer = decision === "declined" ? { decision, note: note.trim() } : {
      decision, note: note.trim() || null, startDate: f.startDate, endDate: f.endDate, workSchedule: f.workSchedule, daysPerWeek: f.workSchedule === "part_time" ? f.daysPerWeek : null,
      stipendVnd: f.stipendVnd, workAddress: f.workAddress.trim() || undefined, mentorName: f.mentorName.trim(), mentorTitle: f.mentorTitle.trim() || null, mentorPhone: f.mentorPhone.trim() || null,
    };
    onSubmit(withSigner ? { ...base, signerName: signer.name.trim(), signerTitle: signer.title.trim(), authority: signer.authority } : base);
  };
  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Trả lời" className="grid gap-2 sm:grid-cols-2">
        {([["confirmed", "Đồng ý tiếp nhận", "Xác nhận nhận sinh viên với thông tin dưới đây."], ["declined", "Không tiếp nhận", "Sinh viên và nhà trường nhận lý do để tìm nơi khác."]] as const).map(([k, label, hint]) => (
          <label key={k} className={`cursor-pointer rounded-xl border p-3 ${decision === k ? (k === "confirmed" ? "border-emerald-400 bg-emerald-50" : "border-red-300 bg-red-50") : "border-slate-200 bg-white"}`}>
            <span className="flex items-center gap-2 text-sm font-semibold"><input type="radio" name="decision" checked={decision === k} onChange={() => setDecision(k)} />{label}</span>
            <span className="mt-0.5 block text-xs text-[#667085]">{hint}</span>
          </label>
        ))}
      </div>
      {decision === "confirmed" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ngày bắt đầu" required><input type="date" className={inputClass} value={f.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
          <Field label="Ngày kết thúc" required><input type="date" className={inputClass} value={f.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
          <ScheduleFields schedule={f.workSchedule} days={f.daysPerWeek} onChange={(s, d) => setF((x) => ({ ...x, workSchedule: s, daysPerWeek: d }))} />
          <Field label="Phụ cấp mỗi tháng (VNĐ)" hint="Để trống nếu không có."><input inputMode="numeric" className={inputClass} value={f.stipendVnd ?? ""} onChange={(e) => set("stipendVnd", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)} /></Field>
          <div className="sm:col-span-2"><Field label="Địa điểm làm việc"><input className={inputClass} value={f.workAddress} maxLength={300} onChange={(e) => set("workAddress", e.target.value)} /></Field></div>
          <Field label="Người hướng dẫn" required><input className={inputClass} value={f.mentorName} maxLength={120} onChange={(e) => set("mentorName", e.target.value)} /></Field>
          <Field label="Chức vụ người hướng dẫn"><input className={inputClass} value={f.mentorTitle} maxLength={120} onChange={(e) => set("mentorTitle", e.target.value)} /></Field>
          <Field label="Điện thoại người hướng dẫn"><input className={inputClass} value={f.mentorPhone} maxLength={20} inputMode="tel" onChange={(e) => set("mentorPhone", e.target.value)} /></Field>
          <Field label="Ghi chú cho sinh viên và nhà trường"><input className={inputClass} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="VD: mang CCCD bản sao ngày đầu" /></Field>
        </div>
      ) : (
        <Field label="Lý do không tiếp nhận" required hint="Tối thiểu 5 ký tự."><textarea className={inputClass} rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      )}
      {withSigner && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
          <p className="sm:col-span-2 text-sm font-semibold text-[#141d2f]">Người xác nhận</p>
          <Field label="Họ tên" required><input className={inputClass} value={signer.name} maxLength={120} onChange={(e) => setSigner({ ...signer, name: e.target.value })} /></Field>
          <Field label="Chức vụ" required><input className={inputClass} value={signer.title} maxLength={120} onChange={(e) => setSigner({ ...signer, title: e.target.value })} /></Field>
          <label className="sm:col-span-2 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={signer.authority} onChange={(e) => setSigner({ ...signer, authority: e.target.checked })} />Tôi có thẩm quyền hoặc được doanh nghiệp giao tiếp nhận sinh viên thực tập, và thông tin trên là đúng.</label>
        </div>
      )}
      <div className="flex justify-end">
        <button type="button" disabled={!valid || busy} onClick={submit}
          className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${decision === "confirmed" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"}`}>
          {decision === "confirmed" ? "Xác nhận tiếp nhận" : "Gửi từ chối"}
        </button>
      </div>
    </div>
  );
}
