import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, School } from "lucide-react";
import ImageInput, { isImageAddress } from "@/components/ImageInput";
import { Button } from "@/components/ui/button";
import { ErrorNote, Field, Spinner, formatDate, inputClass } from "@/recruitment/shared";
import { useRequestSchoolAccess, useSchoolAccess } from "@/recruitment/api";

type SchoolOption = { id: number; name: string; code?: string | null; province?: string | null };
const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

/** What a new school account sees first: say which school it belongs to, then wait for the platform to confirm. */
export default function SchoolAccessRequest({ fallback, onRefresh }: { fallback: ReactNode; onRefresh: () => void }) {
  const access = useSchoolAccess(true);
  if (access.isLoading) return <Spinner />;
  if (access.isError) return <ErrorNote error={access.error} onRetry={() => access.refetch()} />;
  // The account does belong to a school, so the failure is something else and the page explains it.
  if (access.data!.hasAccess) return <>{fallback}</>;
  const request = access.data!.request;
  if (request?.status === "pending") {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6" data-testid="school-access-pending">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Clock className="h-5 w-5" /></span>
        <h1 className="mt-3 text-lg font-extrabold text-slate-900">Yêu cầu của bạn đang chờ duyệt</h1>
        <p className="mt-1 text-sm leading-6 text-slate-600">Bạn đã xin quyền quản trị <strong>{request.schoolName}</strong> ngày {formatDate(request.createdAt)}. CareerConnect kiểm tra xong, bạn sẽ vào được không gian nhà trường bằng chính tài khoản này.</p>
        <Button variant="outline" className="mt-4" onClick={() => { void access.refetch(); onRefresh(); }}>Kiểm tra lại</Button>
      </section>
    );
  }
  return <RequestForm rejected={request?.status === "rejected" ? { school: request.schoolName, note: request.decisionNote } : null} />;
}

function RequestForm({ rejected }: { rejected: { school: string; note: string | null } | null }) {
  const schools = useQuery({
    queryKey: ["schools", "access-options"],
    queryFn: async () => {
      const response = await fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/schools`);
      if (!response.ok) throw new Error("Không tải được danh sách trường.");
      return await response.json() as SchoolOption[];
    },
    staleTime: 300_000,
  });
  const send = useRequestSchoolAccess();
  const [search, setSearch] = useState("");
  const [school, setSchool] = useState<SchoolOption | null>(null);
  const [form, setForm] = useState({ position: "", phone: "", note: "", logo: "", coverImage: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const matches = useMemo(() => {
    const words = fold(search).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return (schools.data ?? []).filter((s) => { const text = fold(`${s.name} ${s.code ?? ""}`); return words.every((w) => text.includes(w)); }).slice(0, 8);
  }, [schools.data, search]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const problems: Record<string, string> = {};
    if (!school) problems.school = "Tìm và chọn trường của bạn.";
    if (form.position.trim().length < 2) problems.position = "Nhập chức vụ hoặc phòng ban.";
    if (!/^[0-9+\s().-]{8,20}$/.test(form.phone.trim())) problems.phone = "Nhập số điện thoại liên hệ.";
    for (const key of ["logo", "coverImage"] as const) if (form[key] && !isImageAddress(form[key])) problems[key] = "Chọn ảnh từ máy hoặc dán đường dẫn bắt đầu bằng https://";
    setErrors(problems);
    if (!school || Object.keys(problems).length) return;
    send.mutate({ schoolId: school.id, position: form.position.trim(), phone: form.phone.trim(), note: form.note.trim() || null, logo: form.logo || null, coverImage: form.coverImage || null });
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6" data-testid="school-access-form">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46]"><School className="h-5 w-5" /></span>
        <div><h1 className="text-lg font-extrabold text-slate-900">Chọn trường của bạn</h1><p className="text-sm leading-6 text-slate-500">CareerConnect kiểm tra trước khi giao quyền quản trị, để không ai sửa được thông tin của trường khác.</p></div>
      </div>
      {rejected && <p role="note" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Yêu cầu trước cho {rejected.school} chưa được duyệt{rejected.note ? `: ${rejected.note}` : "."} Bạn có thể bổ sung và gửi lại.</p>}
      <div className="space-y-3">
        {school ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
            <span className="font-semibold text-slate-900">{school.name}</span>
            <button type="button" className="shrink-0 font-semibold text-[#bd1e46]" onClick={() => setSchool(null)}>Chọn lại</button>
          </div>
        ) : (
          <div>
            <Field label="Trường" required error={errors.school} hint={schools.isLoading ? "Đang tải danh sách trường…" : "Gõ tên hoặc mã trường."}>
              <input className={inputClass} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ví dụ: Bách khoa" data-testid="input-school-search" />
            </Field>
            {schools.isError && <p className="mt-1 text-xs text-red-600">{schools.error.message}</p>}
            {matches.length > 0 && (
              <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {matches.map((s) => <li key={s.id}><button type="button" onClick={() => { setSchool(s); setErrors({}); }} className="w-full px-3 py-2.5 text-left text-sm hover:bg-slate-50" data-testid="option-school"><span className="font-medium text-slate-900">{s.name}</span>{s.province && <span className="text-slate-500"> · {s.province}</span>}</button></li>)}
              </ul>
            )}
            {!!search.trim() && !!schools.data && !matches.length && <p className="mt-2 text-sm text-slate-600">Không thấy trường này. Hãy thử tên khác, hoặc gửi thông tin qua trang Liên hệ để CareerConnect thêm trường.</p>}
          </div>
        )}
        <Field label="Chức vụ, phòng ban" required error={errors.position}><input className={inputClass} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} maxLength={120} name="position" /></Field>
        <Field label="Điện thoại liên hệ" required error={errors.phone}><input className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" name="phone" /></Field>
        <Field label="Ghi chú" hint="Nếu không dùng email của trường, hãy cho biết cách để CareerConnect xác minh bạn."><textarea rows={3} className={inputClass} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={1000} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageInput kind="logo" label="Logo trường" value={form.logo} onChange={(logo) => setForm((f) => ({ ...f, logo }))} error={errors.logo} />
          <ImageInput kind="cover" label="Ảnh trường" value={form.coverImage} onChange={(coverImage) => setForm((f) => ({ ...f, coverImage }))} error={errors.coverImage} />
        </div>
        <p className="text-xs text-slate-500">Khi yêu cầu được duyệt, logo và ảnh sẽ được đưa vào hồ sơ trường nếu trường chưa có. Sau đó bạn đổi được trong phần Thông tin & cài đặt.</p>
      </div>
      {send.isError && <p role="alert" className="mt-3 text-sm text-red-600">{send.error.message}</p>}
      <Button type="submit" className="mt-4 w-full" disabled={send.isPending}>{send.isPending ? "Đang gửi…" : "Gửi yêu cầu"}</Button>
    </form>
  );
}
