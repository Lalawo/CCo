/** Doanh thu, khách hàng, khảo sát hài lòng, yêu cầu hỗ trợ và hiệu quả chi phí của tin (phần G). */
import { useState, type FormEvent, type ReactNode } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Field, formatDateTime, inputClass } from "../shared";
import { Loaded } from "./CompanyReport";
import { UnitSearch } from "./UnitSearch";
import { MonthColumns } from "./charts";
import {
  LEAD_STATUS, ORDER_STATUS, PRODUCT, TOPIC, useReportAction, type Care, type Lead, type LeadInput, type LeadStatus, type Order, type OrderInput, type OrderStatus, type PostingReturn, type Product, type Revenue, type Survey, type Ticket,
} from "./customer-data";
import { SOURCE_LABEL, day, num, pct, today, useReport, vnd, type Filters, type Source } from "./data";
import { million } from "./DimensionReport";
import { Two } from "./growth";
import { BarList, Card, DataTable, NoData, Stats } from "./parts";

const span = (f: Filters) => ({ from: f.from, to: f.to });
const digits = (text: string) => Number(text.replace(/\D/g, "").slice(0, 12));
const strong = (text: ReactNode) => <span className="font-semibold text-slate-900">{text}</span>;
const Money = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) => <input inputMode="numeric" aria-label={label} className={inputClass} value={value} onChange={(e) => { const n = digits(e.target.value); onChange(n ? num(n) : ""); }} />;
const RowActions = ({ name, onEdit, onRemove }: { name: string; onEdit?: () => void; onRemove?: () => void }) => <span className="inline-flex gap-3">
  {onEdit && <button type="button" aria-label={`Sửa ${name}`} className="text-slate-500 hover:text-slate-900" onClick={onEdit}><Pencil className="h-4 w-4" /></button>}
  {onRemove && <button type="button" aria-label={`Xóa ${name}`} className="text-slate-500 hover:text-red-600" onClick={onRemove}><Trash2 className="h-4 w-4" /></button>}
</span>;
/** Saves, says so, and shows the server's reason when it refuses. */
function useSave(root: Source) {
  const action = useReportAction<unknown>(root), { toast } = useToast();
  const run = (v: { path: string; method: "POST" | "PUT" | "DELETE"; body?: unknown }, done: string, then?: () => void) =>
    action.mutate(v, { onSuccess: () => { then?.(); toast({ title: done }); }, onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }) });
  return { run, busy: action.isPending };
}

// ── Doanh thu ──
export function RevenueTab({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<Revenue>(root, "revenue", span(filters));
  return (
    <div className="space-y-4">
      <Loaded query={query}>{(d) => { const r = d.revenue, h = d.retention, c = d.customers; const money = (label: string, value: number | null, note?: string) => ({ label, value, text: vnd(value), note }); return <>
        {d.reason && <p role="note" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{d.reason}</p>}
        <Card title="Doanh thu" hint="Tiền đã thu trừ tiền đã hoàn trong kỳ, theo ngày thu và ngày hoàn. C-Co chưa nhận thanh toán trên website, nên số liệu lấy từ các đơn hàng được nhập ở dưới."><Stats items={[
          money("Doanh thu trong kỳ", r.total_revenue), money("Doanh thu định kỳ mỗi tháng (MRR)", r.mrr, "gói còn hiệu lực ngày cuối kỳ"), { label: "Doanh nghiệp trả phí", value: r.paid_companies, note: "có đơn còn hiệu lực trong kỳ" }, money("Doanh thu mỗi doanh nghiệp (ARPA)", r.average_revenue_per_company),
          { label: "Đơn hàng mới", value: r.total_orders }, { label: "Đơn thu tiền trong kỳ", value: r.paid_orders }, money("Đang chờ thanh toán", r.pending_payments, "tính đến lúc này"), money("Đã hoàn tiền", r.refunded_amount),
        ]} /></Card>
        {d.available && <Two>
          <MonthColumns title="Doanh thu theo tháng" hint="12 tháng gần nhất, đơn vị triệu đồng." points={d.by_month.map((m) => ({ month: m.month, revenue: Math.round(m.revenue / 100_000) / 10, mrr: Math.round(m.mrr / 100_000) / 10 }))} series={[{ key: "revenue", label: "Doanh thu" }, { key: "mrr", label: "MRR cuối tháng" }]} />
          <Card title="Theo sản phẩm" hint="Doanh thu trong kỳ, đã trừ hoàn tiền."><BarList unit="đồng" format={million} items={[["posting", r.job_posting_revenue], ["vip", r.vip_revenue], ["subscription", r.subscription_revenue], ["advertising", r.advertising_revenue], ["other", r.other_revenue]].map(([key, value]) => ({ key: String(key), label: PRODUCT[key as Product], value: Number(value ?? 0) }))} /></Card>
        </Two>}
        {h && c && <Card title="Giữ khách và chi phí có khách"><Stats items={[
          { label: "Tỷ lệ gia hạn", value: h.renewal_rate, text: pct(h.renewal_rate), note: `${num(h.plans_renewed)} trên ${num(h.plans_due)} gói đã qua 30 ngày từ ngày hết hạn${h.plans_waiting ? `; ${num(h.plans_waiting)} gói còn trong 30 ngày` : ""}` },
          { label: "Tỷ lệ rời bỏ", value: h.churn_rate, text: pct(h.churn_rate), note: `${num(h.churned)} trên ${num(h.paying_at_start)} khách trả phí đầu kỳ` },
          money("Chi phí có một khách (CAC)", c.cac, c.acquisition_cost == null ? "chưa nhập chi phí bán hàng, marketing trong kỳ" : `${num(c.new_customers)} khách trả tiền lần đầu`),
          money("Giá trị vòng đời khách (LTV)", c.ltv, d.gross_margin == null ? "cần nhập biên lợi nhuận gộp" : c.ltv == null ? "cần có khách rời bỏ trong 12 tháng để ước tính" : `rời bỏ ${pct(c.monthly_churn)} mỗi tháng, tính trên 12 tháng`),
        ]} /><MarginForm key={d.gross_margin ?? ""} root={root} value={d.gross_margin} /></Card>}
        <Card title="Khách hàng tiềm năng" hint="Theo ngày tiếp nhận trong kỳ. Chỉ tính là chuyển đổi khi doanh nghiệp đã trả tiền một đơn hàng từ ngày đó trở đi."><Stats columns="sm:grid-cols-3" items={[
          { label: "Khách hàng tiềm năng", value: d.leads.total }, { label: "Đã mua", value: d.leads.converted }, { label: "Tỷ lệ chuyển đổi", value: d.leads.conversion_rate, text: pct(d.leads.conversion_rate), note: d.leads.not_linked ? `${num(d.leads.not_linked)} khách chưa gắn với doanh nghiệp trên C-Co nên chưa đối chiếu được` : undefined },
        ]} />{d.leads.total > 0 && <div className="mt-4 grid gap-6 lg:grid-cols-2"><div><h3 className="mb-2 text-sm font-semibold text-slate-700">Theo bước</h3><BarList keepOrder unit="khách" items={Object.entries(LEAD_STATUS).map(([key, label]) => ({ key, label, value: d.leads.by_status.find((g) => g.key === key)?.leads ?? 0 }))} /></div>
          <div><h3 className="mb-2 text-sm font-semibold text-slate-700">Theo nguồn</h3><BarList unit="khách" items={d.leads.by_source.map((g) => ({ key: g.key, label: SOURCE_LABEL[g.key] ?? g.key, value: g.leads, note: g.converted ? `${num(g.converted)} đã mua` : undefined }))} /></div></div>}</Card>
      </>; }}</Loaded>
      <Orders root={root} filters={filters} />
      <Leads root={root} filters={filters} />
    </div>
  );
}
function MarginForm({ root, value }: { root: Source; value: number | null }) {
  const { run, busy } = useSave(root), [text, setText] = useState(value == null ? "" : String(value).replace(".", ","));
  function save(e: FormEvent) { e.preventDefault(); const n = Number(text.replace(",", ".")); run({ path: "gross-margin", method: "PUT", body: { value: text.trim() ? n : null } }, "Đã lưu biên lợi nhuận gộp"); }
  return <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-2 print:hidden"><Field label="Biên lợi nhuận gộp (%)" hint="Giả định do bạn nhập, chỉ dùng để tính LTV."><input inputMode="decimal" className={`${inputClass} !w-32`} value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6))} /></Field><Button type="submit" size="sm" variant="outline" disabled={busy}>Lưu</Button></form>;
}
function CompanyChoice({ value, onChange }: { value: { id: number; name: string } | null; onChange: (v: { id: number; name: string } | null) => void }) {
  if (value) return <button type="button" onClick={() => onChange(null)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900" aria-label={`Bỏ chọn ${value.name}`}><span className="truncate">{value.name}</span><X className="h-4 w-4 shrink-0 text-slate-500" /></button>;
  return <UnitSearch only="company" label="Tìm doanh nghiệp" placeholder="Gõ tên doanh nghiệp" className="w-full" entry={(p, body, className, done) => <button type="button" className={`${className} w-full text-left`} onClick={() => { done(); onChange({ id: p.id, name: p.name }); }}>{body}</button>} />;
}
const plusDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const blankOrder = () => ({ id: 0, company: null as { id: number; name: string } | null, product: "subscription" as Product, plan_name: "", amount: "", status: "paid" as OrderStatus, ordered_on: today(), paid_on: today(), starts_on: today(), ends_on: plusDays(today(), 29), refunded: "", refunded_on: today(), note: "" });
export function Orders({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<{ items: Order[] }>(root, "orders", span(filters)), { run, busy } = useSave(root), { toast } = useToast(), [form, setForm] = useState(blankOrder);
  const put = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  function save(e: FormEvent) {
    e.preventDefault();
    const amount = digits(form.amount), refunded = form.status === "paid" ? digits(form.refunded) : 0;
    if (!form.company || !amount) { toast({ title: form.company ? "Nhập số tiền" : "Chọn doanh nghiệp", variant: "destructive" }); return; }
    const body: OrderInput = { company_id: form.company.id, product: form.product, plan_name: form.plan_name.trim(), amount, status: form.status, ordered_on: form.ordered_on, paid_on: form.status === "paid" ? form.paid_on : null, starts_on: form.starts_on, ends_on: form.ends_on, refunded, refunded_on: refunded ? form.refunded_on : null, note: form.note.trim() || null };
    run(form.id ? { path: `orders/${form.id}`, method: "PUT", body } : { path: "orders", method: "POST", body }, form.id ? "Đã sửa đơn hàng" : "Đã ghi đơn hàng", () => setForm(blankOrder()));
  }
  const edit = (o: Order) => { setForm({ id: o.id, company: o.company_id ? { id: o.company_id, name: o.company_name } : null, product: o.product, plan_name: o.plan_name, amount: num(o.amount), status: o.status, ordered_on: o.ordered_on, paid_on: o.paid_on ?? today(), starts_on: o.starts_on, ends_on: o.ends_on, refunded: o.refunded ? num(o.refunded) : "", refunded_on: o.refunded_on ?? today(), note: o.note ?? "" }); document.getElementById("don-hang")?.scrollIntoView({ block: "start" }); };
  const date = (label: string, key: "ordered_on" | "paid_on" | "starts_on" | "ends_on" | "refunded_on", limit = true) => <Field label={label} required><input type="date" required max={limit ? today() : undefined} className={inputClass} value={form[key]} onChange={(e) => put({ [key]: e.target.value })} /></Field>;
  return (
    <div id="don-hang" className="scroll-mt-4"><Card title="Đơn hàng" hint="Đơn đặt, thu tiền, hoàn tiền hoặc còn hiệu lực trong kỳ, cùng mọi đơn đang chờ thanh toán.">
      <form onSubmit={save} className="mb-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        <div className="sm:col-span-2"><Field label="Doanh nghiệp" required><CompanyChoice value={form.company} onChange={(company) => put({ company })} /></Field></div>
        <Field label="Sản phẩm"><select className={inputClass} value={form.product} onChange={(e) => put({ product: e.target.value as Product })}>{Object.entries(PRODUCT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Tên gói" required><input className={inputClass} required minLength={2} maxLength={120} value={form.plan_name} onChange={(e) => put({ plan_name: e.target.value })} /></Field>
        <Field label="Số tiền (đồng)" required><Money value={form.amount} onChange={(amount) => put({ amount })} /></Field>
        <Field label="Trạng thái"><select className={inputClass} value={form.status} onChange={(e) => put({ status: e.target.value as OrderStatus })}>{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {date("Ngày đặt", "ordered_on")}{form.status === "paid" ? date("Ngày thu tiền", "paid_on") : <div className="hidden lg:block" />}{date("Hiệu lực từ", "starts_on", false)}{date("Đến hết ngày", "ends_on", false)}
        {form.status === "paid" && <Field label="Đã hoàn (đồng)"><Money value={form.refunded} onChange={(refunded) => put({ refunded })} /></Field>}{form.status === "paid" && !!digits(form.refunded) && date("Ngày hoàn", "refunded_on")}
        <Field label="Ghi chú"><input className={inputClass} maxLength={300} value={form.note} onChange={(e) => put({ note: e.target.value })} /></Field>
        <div className="flex items-end gap-2"><Button type="submit" className="flex-1" disabled={busy}>{form.id ? "Lưu thay đổi" : "Ghi đơn hàng"}</Button>{!!form.id && <Button type="button" variant="outline" onClick={() => setForm(blankOrder())}>Bỏ sửa</Button>}</div>
      </form>
      <Loaded query={query}>{(d) => <DataTable rows={d.items} rowKey={(o) => o.id} empty="Chưa có đơn hàng nào trong kỳ này" columns={[
        { label: "Doanh nghiệp", value: (o) => <>{strong(o.company_name)}<span className="block text-xs text-slate-500">{PRODUCT[o.product]} · {o.plan_name}{o.note && ` · ${o.note}`}</span></> },
        { label: "Trạng thái", left: true, value: (o) => <>{ORDER_STATUS[o.status]}{o.paid_on && <span className="block text-xs text-slate-500">{day(o.paid_on)}</span>}</> }, { label: "Hiệu lực", left: true, value: (o) => `${day(o.starts_on)} – ${day(o.ends_on)}` },
        { label: "Số tiền", value: (o) => <>{vnd(o.amount)}{o.refunded > 0 && <span className="block text-xs text-slate-500">đã hoàn {vnd(o.refunded)}</span>}</> },
        { label: "Sửa, xóa", value: (o) => <RowActions name={`đơn ${o.plan_name} của ${o.company_name}`} onEdit={() => edit(o)} onRemove={o.status === "paid" ? undefined : () => { if (window.confirm("Xóa đơn hàng này?")) run({ path: `orders/${o.id}`, method: "DELETE" }, "Đã xóa đơn hàng"); }} /> },
      ]} />}</Loaded>
    </Card></div>
  );
}
const blankLead = () => ({ id: 0, company: null as { id: number; name: string } | null, company_name: "", contact: "", source: "other", status: "new" as LeadStatus, opened_on: today(), note: "" });
function Leads({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<{ items: Lead[] }>(root, "leads", span(filters)), { run, busy } = useSave(root), [form, setForm] = useState(blankLead);
  const put = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const bodyOf = (l: LeadInput): LeadInput => ({ company_id: l.company_id, company_name: l.company_name, contact: l.contact, source: l.source, status: l.status, opened_on: l.opened_on, note: l.note });
  function save(e: FormEvent) {
    e.preventDefault();
    const body: LeadInput = { company_id: form.company?.id ?? null, company_name: form.company?.name ?? form.company_name.trim(), contact: form.contact.trim() || null, source: form.source, status: form.status, opened_on: form.opened_on, note: form.note.trim() || null };
    run(form.id ? { path: `leads/${form.id}`, method: "PUT", body } : { path: "leads", method: "POST", body }, form.id ? "Đã sửa khách hàng tiềm năng" : "Đã ghi khách hàng tiềm năng", () => setForm(blankLead()));
  }
  return (
    <div id="khach-tiem-nang" className="scroll-mt-4"><Card title="Danh sách khách hàng tiềm năng" hint="Gắn với doanh nghiệp trên C-Co để tự đối chiếu khi doanh nghiệp mua hàng.">
      <form onSubmit={save} className="mb-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        <Field label="Doanh nghiệp trên C-Co"><CompanyChoice value={form.company} onChange={(company) => put({ company })} /></Field>
        {!form.company && <Field label="Hoặc ghi tên" required><input className={inputClass} required minLength={2} maxLength={200} value={form.company_name} onChange={(e) => put({ company_name: e.target.value })} /></Field>}
        <Field label="Người liên hệ"><input className={inputClass} maxLength={200} value={form.contact} onChange={(e) => put({ contact: e.target.value })} /></Field>
        <Field label="Nguồn"><select className={inputClass} value={form.source} onChange={(e) => put({ source: e.target.value })}>{Object.entries(SOURCE_LABEL).filter(([k]) => k !== "unknown").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Bước"><select className={inputClass} value={form.status} onChange={(e) => put({ status: e.target.value as LeadStatus })}>{Object.entries(LEAD_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Ngày tiếp nhận" required><input type="date" required max={today()} className={inputClass} value={form.opened_on} onChange={(e) => put({ opened_on: e.target.value })} /></Field>
        <Field label="Ghi chú"><input className={inputClass} maxLength={500} value={form.note} onChange={(e) => put({ note: e.target.value })} /></Field>
        <div className="flex items-end gap-2"><Button type="submit" className="flex-1" disabled={busy}>{form.id ? "Lưu thay đổi" : "Ghi khách hàng"}</Button>{!!form.id && <Button type="button" variant="outline" onClick={() => setForm(blankLead())}>Bỏ sửa</Button>}</div>
      </form>
      <Loaded query={query}>{(d) => <DataTable rows={d.items} rowKey={(l) => l.id} empty="Chưa có khách hàng tiềm năng nào trong kỳ này" columns={[
        { label: "Khách hàng", value: (l) => <>{strong(l.company_name)}<span className="block text-xs text-slate-500">{[!l.company_id && "Chưa gắn doanh nghiệp", l.contact, l.note].filter(Boolean).join(" · ")}</span></> },
        { label: "Nguồn", left: true, value: (l) => SOURCE_LABEL[l.source] ?? l.source }, { label: "Tiếp nhận", left: true, value: (l) => day(l.opened_on) },
        { label: "Bước", left: true, value: (l) => <select aria-label={`Bước của ${l.company_name}`} className={`${inputClass} !w-auto !py-1.5`} disabled={busy} value={l.status} onChange={(e) => run({ path: `leads/${l.id}`, method: "PUT", body: { ...bodyOf(l), status: e.target.value } }, "Đã đổi bước")}>{Object.entries(LEAD_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select> },
        { label: "Sửa, xóa", value: (l) => <RowActions name={l.company_name} onEdit={() => { setForm({ id: l.id, company: l.company_id ? { id: l.company_id, name: l.company_name } : null, company_name: l.company_name, contact: l.contact ?? "", source: l.source, status: l.status, opened_on: l.opened_on, note: l.note ?? "" }); document.getElementById("khach-tiem-nang")?.scrollIntoView({ block: "start" }); }} onRemove={() => { if (window.confirm(`Xóa ${l.company_name} khỏi danh sách?`)) run({ path: `leads/${l.id}`, method: "DELETE" }, "Đã xóa"); }} /> },
      ]} />}</Loaded>
    </Card></div>
  );
}

// ── Chăm sóc khách hàng ──
const SCORE = ["1 điểm, rất không hài lòng", "2 điểm", "3 điểm", "4 điểm", "5 điểm, rất hài lòng"];
export function SurveyCard({ title, hint, d }: { title: string; hint: string; d: Survey }) {
  return <Card title={title} hint={hint}>
    <Stats columns="sm:grid-cols-3" items={[{ label: "Điểm trung bình", value: d.average, text: d.average == null ? undefined : `${num(d.average)}/5`, note: d.average == null && d.answers ? `có ${num(d.answers)} câu trả lời, cần ít nhất ${d.min_answers} để giữ kín người trả lời` : undefined }, { label: "Chấm 4 hoặc 5 điểm", value: d.satisfied_rate, text: pct(d.satisfied_rate) }, { label: "Số câu trả lời", value: d.answers }]} />
    {d.by_score && d.answers > 0 && <div className="mt-4"><BarList keepOrder unit="câu trả lời" items={d.by_score.map((value, i) => ({ key: String(i + 1), label: SCORE[i]!, value })).reverse()} /></div>}
    {d.comments.length > 0 && <div className="mt-4"><h3 className="text-sm font-semibold text-slate-700">Ý kiến gần đây</h3><ul className="mt-2 max-h-72 space-y-2 overflow-y-auto text-sm">{d.comments.map((c, i) => <li key={i} className="rounded-lg bg-slate-50 p-2.5 text-slate-800"><b>{c.score}/5</b> {c.comment}<span className="block text-xs text-slate-500">{formatDateTime(c.created_at)}</span></li>)}</ul></div>}
  </Card>;
}
export function CareTab({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<Care>(root, "care", span(filters));
  return (
    <div className="space-y-4">
      <Loaded query={query}>{(d) => <>
        <Card title="Yêu cầu hỗ trợ" hint={`Hạn trả lời là ${d.support.working_days} ngày làm việc từ lúc doanh nghiệp gửi, không tính thứ Bảy và Chủ nhật.`}><Stats columns="sm:grid-cols-3 lg:grid-cols-6" items={[
          { label: "Mới trong kỳ", value: d.support.opened }, { label: "Đã đóng trong kỳ", value: d.support.closed }, { label: "Đúng hạn", value: d.support.on_time_rate, text: pct(d.support.on_time_rate), note: d.support.closed ? `${num(d.support.on_time)} trên ${num(d.support.closed)} yêu cầu` : undefined },
          { label: "Thời gian xử lý", value: d.support.median_hours, text: `${num(d.support.median_hours)} giờ`, note: "mức giữa" }, { label: "Đang chờ", value: d.support.open_now, note: "tính đến lúc này" }, { label: "Đã quá hạn", value: d.support.overdue_now, note: "tính đến lúc này" },
        ]} /></Card>
        <Two><SurveyCard title="Ứng viên hài lòng" hint="Câu hỏi hiện trong đơn ứng tuyển sau khi có kết quả." d={d.candidate} /><SurveyCard title="Doanh nghiệp hài lòng" hint="Câu hỏi hiện trong hồ sơ sau mỗi lượt tuyển được người." d={d.employer} /></Two>
      </>}</Loaded>
      <TicketDesk root={root} />
    </div>
  );
}
function TicketDesk({ root }: { root: Source }) {
  const [status, setStatus] = useState<Ticket["status"]>("open"), query = useReport<{ items: Ticket[] }>(root, "support-tickets", { status });
  return <Card title="Trả lời yêu cầu hỗ trợ" action={<select aria-label="Trạng thái yêu cầu" className={`${inputClass} !w-auto`} value={status} onChange={(e) => setStatus(e.target.value as Ticket["status"])}><option value="open">Đang chờ</option><option value="closed">Đã đóng</option></select>}>
    <Loaded query={query}>{(d) => d.items.length ? <ul className="space-y-3">{d.items.map((t) => <li key={t.id}><TicketCard t={t}>{t.status === "open" && <Answer root={root} id={t.id} />}</TicketCard></li>)}</ul> : <p className="py-6 text-center"><NoData>{status === "open" ? "Không có yêu cầu nào đang chờ" : "Chưa có yêu cầu nào được đóng"}</NoData></p>}</Loaded>
  </Card>;
}
export function TicketCard({ t, children }: { t: Ticket; children?: ReactNode }) {
  const late = (t.closed_at ? Date.parse(t.closed_at) : Date.now()) > Date.parse(t.due_at);
  return <article className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3"><h3 className="font-bold text-slate-900">{t.subject}</h3><span className={late ? "text-xs font-semibold text-red-700" : "text-xs text-slate-600"}>{t.closed_at ? `Đã trả lời ${formatDateTime(t.closed_at)}${late ? ", trễ hạn" : ""}` : `${late ? "Đã quá hạn trả lời từ" : "Hạn trả lời"} ${formatDateTime(t.due_at)}`}</span></div>
    <p className="text-xs text-slate-500">{[t.company_name, TOPIC[t.topic], `gửi ${formatDateTime(t.created_at)}`].filter(Boolean).join(" · ")}</p>
    <p className="mt-2 whitespace-pre-line break-words text-slate-800">{t.body}</p>
    {t.reply && <p className="mt-2 whitespace-pre-line break-words rounded-lg bg-slate-50 p-2.5 text-slate-800"><b className="block text-xs text-slate-600">C-Co trả lời</b>{t.reply}</p>}
    {children}
  </article>;
}
function Answer({ root, id }: { root: Source; id: number }) {
  const { run, busy } = useSave(root), [reply, setReply] = useState("");
  return <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); run({ path: `support-tickets/${id}/close`, method: "POST", body: { reply: reply.trim() } }, "Đã trả lời và đóng yêu cầu"); }}>
    <Field label="Trả lời doanh nghiệp"><textarea required minLength={5} maxLength={3000} rows={3} className={inputClass} value={reply} onChange={(e) => setReply(e.target.value)} /></Field><Button type="submit" size="sm" disabled={busy}>Trả lời và đóng</Button></form>;
}

// ── Doanh nghiệp: hài lòng của ứng viên, hiệu quả chi phí của tin ──
export function CandidateSurvey({ source, filters }: { source: Source; filters: Filters }) {
  const query = useReport<{ candidate: Survey }>({ ...source, jobId: undefined }, "satisfaction", span(filters));
  return <Loaded query={query}>{(d) => <SurveyCard title="Ứng viên hài lòng" hint="Ứng viên trả lời một câu sau khi đơn có kết quả. Bạn xem điểm chung, không xem được ai chấm." d={d.candidate} />}</Loaded>;
}
export function PostingReturns({ source, filters, canEdit }: { source: Source; filters: Filters; canEdit: boolean }) {
  const query = useReport<PostingReturn>({ ...source, jobId: undefined }, "posting-return", span(filters)), { run, busy } = useSave(source);
  const [value, setValue] = useState<string | null>(null);
  return <Loaded query={query}>{(d) => <Card title="Hiệu quả chi phí của tin" hint="Giá trị các lượt tuyển được so với chi phí đã ghi cho từng tin trong kỳ. 0% là vừa đủ hoàn chi phí. Chi phí chung không gắn với tin thì không tính.">
    {canEdit && <form className="mb-4 flex flex-wrap items-end gap-2 print:hidden" onSubmit={(e) => { e.preventDefault(); run({ path: "hire-value", method: "PUT", body: { value: digits(value ?? num(d.hire_value)) || null } }, "Đã lưu giá trị một lượt tuyển", () => setValue(null)); }}>
      <Field label="Giá trị một lượt tuyển được (đồng)" hint="Ước tính của bạn, ví dụ phí thuê ngoài cho một vị trí tương tự."><Money value={value ?? (d.hire_value == null ? "" : num(d.hire_value))} onChange={setValue} /></Field><Button type="submit" size="sm" variant="outline" disabled={busy}>Lưu</Button></form>}
    <Stats columns="sm:grid-cols-3" items={[{ label: "Chi phí ghi cho tin", value: d.cost, text: vnd(d.cost) }, { label: "Người được tuyển từ các tin này", value: d.hired }, { label: "Hiệu quả chi phí", value: d.roi, text: pct(d.roi), note: d.hire_value == null ? "cần nhập giá trị một lượt tuyển" : undefined }]} />
    <div className="mt-4"><DataTable rows={d.items} rowKey={(j) => j.job_id} empty="Chưa ghi chi phí nào cho từng tin trong kỳ này" columns={[{ label: "Tin", value: (j) => strong(j.title) }, { label: "Chi phí", value: (j) => vnd(j.cost) }, { label: "Được tuyển", value: (j) => num(j.hired) }, { label: "Hiệu quả", value: (j) => pct(j.roi) }]} /></div>
  </Card>}</Loaded>;
}
