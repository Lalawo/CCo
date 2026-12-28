/** Hỗ trợ: doanh nghiệp gửi yêu cầu cho C-Co và đọc câu trả lời. */
import { useState, type FormEvent } from "react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { TicketCard } from "../analytics/customers";
import { TOPIC, useReportAction, type Ticket, type Topic } from "../analytics/customer-data";
import { useReport } from "../analytics/data";
import { Empty, ErrorNote, Field, PageTitle, Spinner, inputClass } from "../shared";
import { useCompany } from "./company";

export default function EmployerSupport() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}
const blank = { topic: "posting" as Topic, subject: "", body: "" };
function Content() {
  const company = useCompany(), source = { root: "/company/analytics", companyId: company.companyId }, { toast } = useToast();
  const query = useReport<{ working_days: number; items: Ticket[] }>(source, "support-tickets", {}), action = useReportAction<typeof blank>(source), [form, setForm] = useState(blank);
  function send(e: FormEvent) {
    e.preventDefault();
    action.mutate({ path: "support-tickets", method: "POST", body: { ...form, subject: form.subject.trim(), body: form.body.trim() } }, {
      onSuccess: () => { setForm(blank); toast({ title: "Đã gửi yêu cầu hỗ trợ", description: "Bạn nhận được thông báo khi C-Co trả lời." }); }, onError: (error) => toast({ title: "Không gửi được", description: error.message, variant: "destructive" }),
    });
  }
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Hỗ trợ" subtitle={query.data ? `C-Co trả lời trong ${query.data.working_days} ngày làm việc.` : undefined} />
      <form onSubmit={send} className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <Field label="Bạn cần hỗ trợ về"><select className={inputClass} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value as Topic })}>{Object.entries(TOPIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <div className="sm:col-span-2"><Field label="Tiêu đề" required><input required minLength={3} maxLength={150} className={inputClass} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field></div>
        <div className="sm:col-span-3"><Field label="Nội dung" required hint="Ghi rõ tên tin hoặc hồ sơ liên quan nếu có."><textarea required minLength={5} maxLength={3000} rows={4} className={inputClass} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field></div>
        <Button type="submit" className="sm:col-start-3" disabled={action.isPending}>Gửi yêu cầu</Button>
      </form>
      <h2 className="mb-3 font-bold text-slate-900">Yêu cầu của doanh nghiệp</h2>
      {query.isLoading ? <Spinner /> : query.isError ? <ErrorNote error={query.error} onRetry={() => query.refetch()} /> : !query.data?.items.length ? <Empty title="Chưa có yêu cầu nào" /> : <ul className="space-y-3">{query.data.items.map((t) => <li key={t.id}><TicketCard t={t} /></li>)}</ul>}
    </div>
  );
}
