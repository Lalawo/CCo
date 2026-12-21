import { useState } from "react";
import { Mail, Phone, Search, UserCheck } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, ErrorNote, PageTitle, Spinner, formatDate, formatDateTime, inputClass } from "@/recruitment/shared";
import {
  ASKER_ROLE_LABEL, INQUIRY_STAGES, INQUIRY_STAGE_LABEL, INQUIRY_STAGE_STYLE, deliveryNote, useSchoolAdmissionActions, useSchoolInquiries,
  type InquiryStage, type SchoolInquiry,
} from "@/recruitment/admissions";

/** ADS-13: hàng chờ tư vấn tuyển sinh. Mỗi câu hỏi có bước xử lý, người phụ trách, hẹn liên hệ lại và trả lời. */
export default function AdmissionInquiriesPage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const [stage, setStage] = useState<InquiryStage | "">("new");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const inquiries = useSchoolInquiries(schoolId ?? null, { stage: stage || undefined, q: q.trim() || undefined, page });

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để xem câu hỏi tư vấn" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  const counts = inquiries.data?.counts ?? {};
  const total = Object.values(counts).reduce((a, n) => a + (n ?? 0), 0);

  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Tư vấn tuyển sinh" subtitle="Câu hỏi thí sinh và phụ huynh gửi từ trang trường. Trả lời ở đây thì người hỏi nhận được trong ứng dụng và qua email." />
      <div role="tablist" className="mb-4 flex flex-wrap gap-1 border-b border-[#e6e8ed]">
        {([["", "Tất cả", total] as const, ...INQUIRY_STAGES.map((s) => [s, INQUIRY_STAGE_LABEL[s], counts[s] ?? 0] as const)]).map(([key, label, n]) => (
          <button key={key || "all"} role="tab" aria-selected={stage === key} onClick={() => { setStage(key); setPage(1); }}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${stage === key ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#667085] hover:text-[#141d2f]"}`}>
            {label}<span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{n}</span>
          </button>
        ))}
      </div>
      <label className="relative mb-4 block max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input aria-label="Tìm người hỏi" className={`${inputClass} pl-9`} placeholder="Tìm theo tên, số điện thoại, email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </label>
      {inquiries.isLoading ? <Spinner /> : inquiries.isError ? <ErrorNote error={inquiries.error} onRetry={() => inquiries.refetch()} /> : !inquiries.data?.items.length ? (
        <Empty title={stage === "new" ? "Không còn câu hỏi mới" : "Chưa có câu hỏi nào"} hint="Thí sinh gửi câu hỏi từ nút “Hỏi tư vấn” trên trang tuyển sinh của trường." />
      ) : (
        <>
          <ul className="space-y-3">{inquiries.data.items.map((item) => <InquiryCard key={item.publicId} schoolId={schoolId} item={item} />)}</ul>
          {(inquiries.data.items.length === inquiries.data.pageSize || page > 1) && (
            <div className="mt-4 flex justify-center gap-2">
              <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button>
              <Button size="sm" variant="outline" disabled={inquiries.data.items.length < inquiries.data.pageSize} onClick={() => setPage(page + 1)}>Trang sau</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function InquiryCard({ schoolId, item }: { schoolId: number; item: SchoolInquiry }) {
  const { updateInquiry } = useSchoolAdmissionActions(schoolId);
  const { toast } = useToast();
  const [reply, setReply] = useState("");
  const [assignedTo, setAssignedTo] = useState(item.assignedTo ?? "");
  const [nextActionAt, setNextActionAt] = useState(item.nextActionAt ?? "");
  const save = (body: Parameters<typeof updateInquiry.mutate>[0], done?: string) => updateInquiry.mutate(body, {
    onSuccess: (r) => { toast({ title: done ?? "Đã cập nhật", description: deliveryNote(r.emailDelivery) || undefined }); if (body.reply) setReply(""); },
    onError: (e) => toast({ title: "Không lưu được", description: (e as Error).message, variant: "destructive" }),
  });
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4" data-testid={`inquiry-${item.publicId}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-900">{item.name} <span className="text-xs font-normal text-slate-500">· {item.askerRole ? ASKER_ROLE_LABEL[item.askerRole] : "Người hỏi"}{item.graduationYear ? ` · tốt nghiệp THPT ${item.graduationYear}` : ""}</span>
            {item.hasAccount && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700"><UserCheck className="h-3 w-3" />Có tài khoản</span>}</p>
          <p className="mt-0.5 flex flex-wrap gap-3 text-xs text-slate-600">
            <a href={`tel:${item.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 hover:underline"><Phone className="h-3 w-3" />{item.phone}</a>
            {item.email && <a href={`mailto:${item.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail className="h-3 w-3" />{item.email}</a>}
            <span>Gửi {formatDateTime(item.createdAt)}</span>
            {item.cycleName && <span>{item.cycleName}</span>}
          </p>
        </div>
        <select aria-label="Bước xử lý" className={`rounded-full border-0 px-3 py-1 text-xs font-semibold ${INQUIRY_STAGE_STYLE[item.stage]}`} value={item.stage}
          onChange={(e) => save({ publicId: item.publicId, stage: e.target.value as InquiryStage }, `Chuyển sang “${INQUIRY_STAGE_LABEL[e.target.value as InquiryStage]}”`)}>
          {INQUIRY_STAGES.map((s) => <option key={s} value={s}>{INQUIRY_STAGE_LABEL[s]}</option>)}
        </select>
      </div>
      {(item.interest || item.methodCode) && <p className="mt-2 text-xs text-slate-600">Quan tâm: {[item.interest, item.methodCode && `phương thức ${item.methodCode}`].filter(Boolean).join(" · ")}</p>}
      {item.question && <p className="mt-2 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-800">{item.question}</p>}
      {item.reply && <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-sm"><p className="text-xs font-semibold text-emerald-800">Đã trả lời {item.repliedAt ? formatDate(item.repliedAt) : ""}</p><p className="mt-1 whitespace-pre-line text-slate-800">{item.reply}</p></div>}
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_160px_auto]">
        <input aria-label="Người phụ trách" className={inputClass} placeholder="Người phụ trách" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} />
        <input aria-label="Hẹn liên hệ lại" type="date" className={inputClass} value={nextActionAt} onChange={(e) => setNextActionAt(e.target.value)} />
        <Button size="sm" variant="outline" disabled={updateInquiry.isPending || (assignedTo === (item.assignedTo ?? "") && nextActionAt === (item.nextActionAt ?? ""))}
          onClick={() => save({ publicId: item.publicId, assignedTo: assignedTo.trim() || null, nextActionAt: nextActionAt || null })}>Lưu phân công</Button>
      </div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <textarea aria-label="Trả lời" rows={2} className={inputClass} placeholder={item.email || item.hasAccount ? "Trả lời người hỏi (gửi email và thông báo trong ứng dụng)" : "Ghi lại nội dung đã tư vấn qua điện thoại"} value={reply} onChange={(e) => setReply(e.target.value)} />
        <Button size="sm" className="shrink-0 self-end" disabled={reply.trim().length < 5 || updateInquiry.isPending} onClick={() => save({ publicId: item.publicId, reply: reply.trim() }, "Đã lưu trả lời")}>Gửi trả lời</Button>
      </div>
    </li>
  );
}
