import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, Field, Spinner, inputClass } from "../shared";
import { ScheduleFields } from "../internship-ui";
import { TERM_KIND_LABEL, formatDay, formatVnd, useCompanyOffers, useCompanyWorkActions, usePartnerTerms, type OfferInput, type PartnerTerm } from "../internships";

/** Chỉ tiêu nhận sinh viên theo đợt của trường (đường C): doanh nghiệp khai, trường phân bổ, người hướng dẫn xác nhận. */
export function InternshipOffers({ companyId, canEdit }: { companyId: number; canEdit: boolean }) {
  const offers = useCompanyOffers(companyId);
  const actions = useCompanyWorkActions(companyId);
  const { toast } = useToast();
  const [creating, setCreating] = useState(false);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f8f9fb] p-4 text-sm text-[#475467]">
        <p className="max-w-2xl">Nhận sinh viên theo đợt thực tập của trường: khai số lượng, ngành, thời gian và người hướng dẫn. Nhà trường ghép sinh viên vào chỉ tiêu; người hướng dẫn nhận email để xác nhận từng sinh viên.</p>
        {canEdit && <Button onClick={() => setCreating(true)}><Plus className="mr-1.5 h-4 w-4" />Thêm chỉ tiêu</Button>}
      </div>
      {offers.isLoading ? <Spinner /> : offers.isError ? <ErrorNote error={offers.error} onRetry={() => offers.refetch()} /> : !offers.data?.length ? (
        <Empty title="Chưa có chỉ tiêu nào" hint="Thêm chỉ tiêu cho một đợt thực tập của trường đối tác." />
      ) : (
        <ul className="space-y-3">
          {offers.data.map((o) => (
            <li key={o.publicId} className="rounded-2xl border border-[#e6e8ed] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#bd1e46]">{o.schoolName} · {o.termKind ? TERM_KIND_LABEL[o.termKind] : ""} · {o.termName}</p>
                  <p className="font-semibold text-[#141d2f]">{o.position}</p>
                  <p className="text-sm text-[#667085]">{formatDay(o.startDate)} – {formatDay(o.endDate)} · {o.majors.length ? o.majors.join(", ") : "mọi ngành"} · phụ cấp {formatVnd(o.stipendVnd)}</p>
                  <p className="text-xs text-[#667085]">Người hướng dẫn: {o.mentorName}{o.mentorEmail ? ` · ${o.mentorEmail}` : ""}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-xl font-bold text-[#141d2f]">{o.filled}/{o.slots}</p>
                  <p className="text-xs text-[#667085]">{o.status === "open" ? "Đang nhận" : o.status === "closed" ? "Đã đóng" : "Đã rút"}</p>
                </div>
              </div>
              {canEdit && o.status !== "withdrawn" && (
                <div className="mt-3 flex justify-end gap-2">
                  <Button size="sm" variant="outline" disabled={actions.setOfferStatus.isPending} onClick={() => actions.setOfferStatus.mutate({ publicId: o.publicId, status: o.status === "open" ? "closed" : "open" }, { onError: (e) => toast({ title: "Không đổi được", description: e.message, variant: "destructive" }) })}>{o.status === "open" ? "Đóng nhận" : "Mở lại"}</Button>
                  {o.filled === 0 && <Button size="sm" variant="ghost" className="text-red-700" onClick={() => window.confirm("Rút chỉ tiêu này?") && actions.setOfferStatus.mutate({ publicId: o.publicId, status: "withdrawn" })}>Rút</Button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Sheet open={creating} onOpenChange={setCreating}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">{creating && <OfferForm companyId={companyId} onDone={() => setCreating(false)} />}</SheetContent>
      </Sheet>
    </div>
  );
}

function OfferForm({ companyId, onDone }: { companyId: number; onDone: () => void }) {
  const [q, setQ] = useState("");
  const terms = usePartnerTerms(q);
  const actions = useCompanyWorkActions(companyId);
  const { toast } = useToast();
  const [term, setTerm] = useState<PartnerTerm | null>(null);
  const [f, setF] = useState<OfferInput>({ termPublicId: "", position: "", description: "", majors: [], slots: 2, workAddress: "", startDate: "", endDate: "", workSchedule: "full_time", daysPerWeek: null, stipendVnd: null, mentorName: "", mentorTitle: "", mentorEmail: "", mentorPhone: "" });
  const [majors, setMajors] = useState("");
  const pick = (t: PartnerTerm) => { setTerm(t); setF({ ...f, termPublicId: t.publicId, startDate: t.startDate, endDate: t.endDate }); };
  const valid = term && f.position.trim().length >= 2 && f.workAddress.trim().length >= 5 && f.mentorName.trim().length >= 2 && /@/.test(f.mentorEmail) && f.endDate > f.startDate && f.slots >= 1;
  return (
    <div>
      <SheetHeader><SheetTitle>Thêm chỉ tiêu thực tập</SheetTitle><SheetDescription>Chỉ tiêu gắn với một đợt của một trường. Sinh viên được trường phân bổ, không ứng tuyển trực tiếp.</SheetDescription></SheetHeader>
      <div className="my-5 space-y-4">
        {!term ? (
          <div>
            <Field label="Chọn đợt thực tập của trường"><input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên trường hoặc tên đợt" /></Field>
            {terms.isLoading ? <Spinner /> : !terms.data?.length ? <p className="mt-2 text-sm text-[#667085]">Không có đợt nào đang nhận chỉ tiêu từ doanh nghiệp.</p> : (
              <ul className="mt-2 space-y-2">{terms.data.map((t) => (
                <li key={t.publicId}><button type="button" onClick={() => pick(t)} className="w-full rounded-xl border border-slate-200 p-3 text-left text-sm hover:border-[#bd1e46]">
                  <p className="font-semibold">{t.schoolName}</p><p>{t.name} · {TERM_KIND_LABEL[t.kind]}</p><p className="text-xs text-[#667085]">{formatDay(t.startDate)} – {formatDay(t.endDate)}, tối thiểu {t.minWeeks} tuần</p>
                </button></li>
              ))}</ul>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 flex items-center justify-between rounded-xl bg-[#f8f9fb] p-3 text-sm"><span><strong>{term.schoolName}</strong> · {term.name}</span><Button size="sm" variant="ghost" onClick={() => setTerm(null)}>Đổi</Button></div>
            <Field label="Vị trí" required><input className={inputClass} maxLength={160} value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} /></Field>
            <Field label="Số sinh viên nhận" required><input type="number" min={1} max={500} className={inputClass} value={f.slots} onChange={(e) => setF({ ...f, slots: Number(e.target.value) || 1 })} /></Field>
            <div className="sm:col-span-2"><Field label="Ngành phù hợp" hint="Cách nhau bằng dấu phẩy. Để trống nếu nhận mọi ngành."><input className={inputClass} value={majors} onChange={(e) => { setMajors(e.target.value); setF({ ...f, majors: e.target.value.split(",").map((m) => m.trim()).filter((m) => m.length >= 2) }); }} /></Field></div>
            <div className="sm:col-span-2"><Field label="Mô tả công việc"><textarea className={inputClass} rows={3} maxLength={3000} value={f.description ?? ""} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Field label="Địa chỉ nơi thực tập" required><input className={inputClass} maxLength={300} value={f.workAddress} onChange={(e) => setF({ ...f, workAddress: e.target.value })} /></Field></div>
            <Field label="Bắt đầu" required><input type="date" className={inputClass} value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
            <Field label="Kết thúc" required><input type="date" className={inputClass} value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
            <ScheduleFields schedule={f.workSchedule} days={f.daysPerWeek ?? null} onChange={(s, d) => setF({ ...f, workSchedule: s, daysPerWeek: d })} />
            <Field label="Phụ cấp mỗi tháng (VNĐ)"><input inputMode="numeric" className={inputClass} value={f.stipendVnd ?? ""} onChange={(e) => setF({ ...f, stipendVnd: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })} /></Field>
            <Field label="Người hướng dẫn" required><input className={inputClass} maxLength={120} value={f.mentorName} onChange={(e) => setF({ ...f, mentorName: e.target.value })} /></Field>
            <Field label="Chức vụ"><input className={inputClass} maxLength={120} value={f.mentorTitle ?? ""} onChange={(e) => setF({ ...f, mentorTitle: e.target.value })} /></Field>
            <Field label="Email người hướng dẫn" required><input type="email" className={inputClass} maxLength={200} value={f.mentorEmail} onChange={(e) => setF({ ...f, mentorEmail: e.target.value })} /></Field>
            <Field label="Điện thoại"><input className={inputClass} maxLength={20} value={f.mentorPhone ?? ""} onChange={(e) => setF({ ...f, mentorPhone: e.target.value })} /></Field>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button variant="ghost" onClick={onDone}>Hủy</Button>
        <Button disabled={!valid || actions.createOffer.isPending} onClick={() => actions.createOffer.mutate({ ...f, description: f.description?.trim() || null, mentorTitle: f.mentorTitle?.trim() || null, mentorPhone: f.mentorPhone?.trim() || null }, {
          onSuccess: () => { toast({ title: "Đã gửi chỉ tiêu cho nhà trường" }); onDone(); },
          onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
        })}>Lưu chỉ tiêu</Button>
      </div>
    </div>
  );
}
