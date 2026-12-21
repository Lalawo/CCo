import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { Search, ShieldCheck } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero, { heroButton, heroField } from "@/components/public/PageHero";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCandidateActions, useMeta, useSalaryInsight, useSession, type Level } from "./api";
import { Empty, ErrorNote, Field, LEVEL_LABEL, Spinner, inputClass } from "./shared";

const LEVEL_ORDER: Level[] = ["intern", "fresher", "junior", "middle", "senior", "lead", "manager", "director"];
const million = (v: number) => `${(v / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} triệu`;

/** Salary lookup built only from moderated reports; a level is shown once it has enough samples to stay anonymous. */
export default function SalaryPage() {
  const params = new URLSearchParams(useSearch());
  const [, navigate] = useLocation();
  const { data: meta } = useMeta();
  const title = params.get("q") ?? "";
  const provinceId = Number(params.get("tinh")) || undefined;
  const [text, setText] = useState(title);
  const [province, setProvince] = useState(provinceId ? String(provinceId) : "");
  const insight = useSalaryInsight({ title, provinceId });
  const [sharing, setSharing] = useState(false);
  const { isSignedIn } = useSession();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams();
    if (text.trim()) next.set("q", text.trim());
    if (province) next.set("tinh", province);
    navigate(`/luong${next.size ? `?${next}` : ""}`);
  }
  const levels = [...(insight.data?.levels ?? [])].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
  const top = Math.max(1, ...levels.map((l) => l.p75));

  return (
    <PublicLayout>
      <PageHero
        compact
        containerClassName="container mx-auto max-w-4xl px-4"
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Công cụ", href: "/cong-cu" }, { label: "Tra cứu lương" }]}
        title="Tra cứu lương"
        description="Mức lương tháng trước thuế do người lao động chia sẻ ẩn danh, tổng hợp theo cấp bậc."
      >
          <form onSubmit={submit} className="flex flex-wrap gap-2">
            <label className="relative min-w-[220px] flex-1"><span className="sr-only">Chức danh</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className={`${heroField} pl-9`} value={text} onChange={(e) => setText(e.target.value)} placeholder="VD: kế toán, backend, marketing" maxLength={80} /></label>
            <select aria-label="Tỉnh thành" className="h-12 min-w-[160px] rounded-xl border-0 bg-white px-3 text-[15px] text-slate-900 outline-none focus:ring-2 focus:ring-[#8ab3ff]" value={province} onChange={(e) => setProvince(e.target.value)}><option value="">Toàn quốc</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <button type="submit" className={heroButton}>Tra cứu</button>
          </form>
      </PageHero>

      <div className="container mx-auto max-w-4xl space-y-5 px-4 py-8">
        {title.trim().length < 2 ? <Empty title="Nhập chức danh để tra cứu" hint="Gõ ít nhất 2 ký tự, có dấu hoặc không dấu đều được." />
          : insight.isLoading ? <Spinner />
          : insight.isError ? <ErrorNote error={insight.error} onRetry={() => insight.refetch()} />
          : !levels.length ? <Empty title={`Chưa đủ dữ liệu lương cho “${title}”`} hint={`Mỗi cấp bậc cần ít nhất ${insight.data?.minSample ?? 3} chia sẻ đã duyệt để hiển thị. Chia sẻ mức lương của bạn giúp cộng đồng có số liệu sớm hơn.`}
              action={<Button asChild variant="outline" size="sm"><Link href={`/viec-lam?q=${encodeURIComponent(title)}&sap-xep=salary_desc`}>Xem lương trong tin đang tuyển</Link></Button>} />
          : (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold text-slate-900">Lương “{title}” theo cấp bậc</h2>
              <p className="mb-4 text-sm text-slate-500">Thanh thể hiện khoảng giữa của thị trường (25% đến 75%); vạch đậm là mức trung vị.</p>
              <ul className="space-y-4">
                {levels.map((l) => (
                  <li key={l.level}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="font-semibold text-slate-900">{LEVEL_LABEL[l.level]}</span><span className="text-slate-600">Trung vị <strong className="text-slate-900">{million(l.median)}</strong> · {million(l.p25)} đến {million(l.p75)} · {l.sample} chia sẻ</span></div>
                    <div className="relative mt-1.5 h-3 rounded-full bg-slate-100" aria-hidden="true">
                      <div className="absolute h-3 rounded-full bg-[#005aff]/35" style={{ left: `${(l.p25 / top) * 100}%`, width: `${Math.max(1, ((l.p75 - l.p25) / top) * 100)}%` }} />
                      <div className="absolute top-[-2px] h-4 w-1 rounded bg-[#005aff]" style={{ left: `calc(${(l.median / top) * 100}% - 2px)` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-4"><Link href={`/viec-lam?q=${encodeURIComponent(title)}`} className="text-sm font-semibold text-[#005aff] hover:underline">Xem việc làm “{title}” đang tuyển</Link></p>
            </section>
          )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-bold text-slate-900">Chia sẻ mức lương của bạn</h2><p className="flex items-center gap-1.5 text-sm text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" />Ẩn danh. Chỉ số liệu tổng hợp được hiển thị, không ai xem được chia sẻ riêng lẻ.</p></div>
            {!sharing && (isSignedIn ? <Button variant="outline" onClick={() => setSharing(true)}>Chia sẻ lương</Button> : <Button asChild variant="outline"><Link href={`/sign-in?redirect_url=${encodeURIComponent("/luong")}`}>Đăng nhập để chia sẻ</Link></Button>)}
          </div>
          {sharing && <SalaryForm defaultTitle={title} onDone={() => setSharing(false)} />}
        </section>
      </div>
    </PublicLayout>
  );
}

function SalaryForm({ defaultTitle, onDone }: { defaultTitle: string; onDone: () => void }) {
  const { data: meta } = useMeta();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [form, setForm] = useState({ jobTitle: defaultTitle, level: "", provinceId: "", yearsExperience: "", monthly: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value });
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problems: Record<string, string> = {};
    const monthly = Number(form.monthly);
    if (form.jobTitle.trim().length < 2) problems.jobTitle = "Nhập chức danh.";
    if (!form.level) problems.level = "Chọn cấp bậc.";
    if (!(monthly >= 1 && monthly <= 2000)) problems.monthly = "Nhập lương tháng từ 1 đến 2000 triệu.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    actions.reportSalary.mutate({
      jobTitle: form.jobTitle.trim(), level: form.level, provinceId: form.provinceId ? Number(form.provinceId) : null,
      yearsExperience: form.yearsExperience === "" ? null : Number(form.yearsExperience), monthlyGross: Math.round(monthly * 1_000_000),
    }, {
      onSuccess: () => { toast({ title: "Cảm ơn bạn đã chia sẻ", description: "Số liệu sẽ được tính sau khi kiểm duyệt." }); onDone(); },
      onError: (err) => toast({ title: "Không gửi được", description: err.message, variant: "destructive" }),
    });
  }
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2" noValidate>
      <Field label="Chức danh" required error={errors.jobTitle}><input className={inputClass} maxLength={120} value={form.jobTitle} onChange={set("jobTitle")} /></Field>
      <Field label="Cấp bậc" required error={errors.level}><select className={inputClass} value={form.level} onChange={set("level")}><option value="">Chọn cấp bậc</option>{LEVEL_ORDER.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}</select></Field>
      <Field label="Lương tháng trước thuế (triệu đồng)" required error={errors.monthly}><input type="number" min={1} max={2000} step={0.5} className={inputClass} value={form.monthly} onChange={set("monthly")} /></Field>
      <Field label="Số năm kinh nghiệm"><input type="number" min={0} max={50} className={inputClass} value={form.yearsExperience} onChange={set("yearsExperience")} /></Field>
      <Field label="Nơi làm việc"><select className={inputClass} value={form.provinceId} onChange={set("provinceId")}><option value="">Không nêu</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <div className="flex items-end justify-end gap-2"><Button type="button" variant="ghost" onClick={onDone}>Hủy</Button><Button type="submit" disabled={actions.reportSalary.isPending}>{actions.reportSalary.isPending ? "Đang gửi…" : "Gửi chia sẻ"}</Button></div>
    </form>
  );
}
