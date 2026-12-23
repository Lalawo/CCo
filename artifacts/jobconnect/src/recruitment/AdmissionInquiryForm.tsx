import { useState } from "react";
import { Link } from "wouter";
import { useAuth as useClerkAuth } from "@clerk/react";
import { CheckCircle, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Field, inputClass } from "./shared";
import { ASKER_ROLE_LABEL, useSendInquiry, type AskerRole, type InquiryInput, type SchoolAdmissions } from "./admissions";

/**
 * F-TS1: hỏi tư vấn tuyển sinh. Đủ để trường gọi lại và trả lời đúng câu hỏi: ai hỏi, liên hệ, năm tốt nghiệp THPT,
 * ngành và phương thức quan tâm, câu hỏi, đồng ý để trường liên hệ. Người đã đăng nhập xem trả lời ở "Tư vấn của tôi".
 */
export default function AdmissionInquiryForm({ schoolId, programs, methods, source = "school_page" }: {
  schoolId: number; programs: SchoolAdmissions["programs"]; methods: { code: string; name: string }[]; source?: InquiryInput["source"];
}) {
  const { userId } = useClerkAuth();
  const send = useSendInquiry(schoolId);
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", phone: "", email: "", askerRole: "student" as AskerRole, graduationYear: "", programIds: [] as string[], methodCode: "", question: "", consent: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ signedIn: boolean } | null>(null);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Nhập họ tên";
    if (!/^(\+?84|0)[0-9 .-]{8,13}$/.test(form.phone.trim())) next.phone = "Số điện thoại không hợp lệ";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Email không hợp lệ";
    if (form.question.trim().length < 10) next.question = "Câu hỏi tối thiểu 10 ký tự";
    if (!form.consent) next.consent = "Cần đồng ý để trường liên hệ tư vấn";
    setErrors(next);
    if (Object.keys(next).length) return;
    send.mutate({
      name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || null, askerRole: form.askerRole,
      graduationYear: form.graduationYear ? Number(form.graduationYear) : null, programIds: form.programIds, methodCode: form.methodCode || null,
      question: form.question.trim(), consent: true, source,
    }, {
      onSuccess: (r) => setDone({ signedIn: r.signedIn }),
      onError: (e) => toast({ title: "Không gửi được câu hỏi", description: (e as Error).message, variant: "destructive" }),
    });
  };

  const year = new Date().getFullYear();
  return (
    <form onSubmit={submit} noValidate className="rounded-2xl border border-[#e6e8ed] bg-white p-6 shadow-sm" data-testid="admission-inquiry-form">
      <h2 className="flex items-center gap-2 font-bold"><MessageSquare className="h-5 w-5 text-[#bd1e46]" />Hỏi tư vấn tuyển sinh</h2>
      <p className="mb-4 mt-1 text-xs text-slate-500">Câu hỏi chuyển thẳng tới phòng tuyển sinh của trường.{userId ? " Trả lời sẽ hiện ở “Tư vấn của tôi”." : " Đăng nhập trước khi gửi để xem trả lời ngay trong tài khoản."}</p>
      {done ? (
        <div className="py-6 text-center">
          <CheckCircle className="mx-auto mb-3 h-12 w-12 text-green-500" />
          <p className="font-semibold">Đã gửi câu hỏi</p>
          <p className="mt-1 text-sm text-slate-500">Trường sẽ gọi lại hoặc trả lời qua email.</p>
          {done.signedIn && <Link href="/candidate/admission-inquiries" className="mt-3 inline-block text-sm font-semibold text-[#bd1e46] hover:underline">Xem ở “Tư vấn của tôi”</Link>}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-2" role="radiogroup" aria-label="Bạn là">
            {(Object.keys(ASKER_ROLE_LABEL) as AskerRole[]).map((r) => (
              <button key={r} type="button" role="radio" aria-checked={form.askerRole === r} onClick={() => set("askerRole", r)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${form.askerRole === r ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-slate-200 text-slate-600"}`}>{ASKER_ROLE_LABEL[r]}</button>
            ))}
          </div>
          <Field label="Họ và tên" required error={errors.name}><input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></Field>
          <Field label="Số điện thoại" required error={errors.phone}><input className={inputClass} value={form.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" /></Field>
          <Field label="Email" hint="Để nhận trả lời qua email" error={errors.email}><input className={inputClass} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></Field>
          <Field label="Năm tốt nghiệp THPT">
            <select className={inputClass} value={form.graduationYear} onChange={(e) => set("graduationYear", e.target.value)}>
              <option value="">Chọn năm</option>
              {[year + 2, year + 1, year, year - 1, year - 2].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </Field>
          {programs.length > 0 && (
            <div>
              <Field label="Ngành quan tâm" hint={form.programIds.length >= 3 ? "Đã chọn đủ 3 ngành" : "Chọn tối đa 3 ngành"}>
                <select className={inputClass} value="" disabled={form.programIds.length >= 3} onChange={(e) => e.target.value && set("programIds", [...form.programIds, e.target.value])}>
                  <option value="">Thêm ngành…</option>
                  {programs.filter((p) => !form.programIds.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              {form.programIds.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">{form.programIds.map((id) => (
                <li key={id}><button type="button" onClick={() => set("programIds", form.programIds.filter((x) => x !== id))} aria-label={`Bỏ ngành ${programs.find((p) => p.id === id)?.name}`}
                  className="rounded-full bg-[#fdf0f3] px-2.5 py-1 text-xs font-semibold text-[#bd1e46] hover:bg-[#f9dfe6]">{programs.find((p) => p.id === id)?.name} ×</button></li>
              ))}</ul>}
            </div>
          )}
          {methods.length > 0 && (
            <Field label="Phương thức quan tâm">
              <select className={inputClass} value={form.methodCode} onChange={(e) => set("methodCode", e.target.value)}>
                <option value="">Chưa chọn</option>
                {methods.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Câu hỏi" required error={errors.question}><textarea className={inputClass} rows={3} maxLength={1000} value={form.question} onChange={(e) => set("question", e.target.value)} placeholder="Ví dụ: Ngành này xét tổ hợp nào, học phí bao nhiêu?" /></Field>
          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input type="checkbox" className="mt-0.5" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} />
            <span>Tôi đồng ý để trường dùng thông tin này liên hệ tư vấn tuyển sinh.{errors.consent && <span className="block text-red-600">{errors.consent}</span>}</span>
          </label>
          <Button type="submit" className="w-full bg-[#bd1e46] hover:bg-[#a3193c]" disabled={send.isPending}>{send.isPending ? "Đang gửi..." : "Gửi câu hỏi"}</Button>
        </div>
      )}
    </form>
  );
}
