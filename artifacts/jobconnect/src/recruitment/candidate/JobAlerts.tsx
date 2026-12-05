import { useState } from "react";
import { Trash2 } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useCandidateActions, useJobAlerts, useMeta, type JobAlert, type Level, type WorkMode } from "../api";
import { Empty, ErrorNote, Field, LEVEL_LABEL, PageTitle, Spinner, WORK_MODE_LABEL, inputClass } from "../shared";

const FREQUENCY = { instant: "Ngay khi có tin", daily: "Hằng ngày", weekly: "Hằng tuần" } as const;

export default function CandidateJobAlerts() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const alerts = useJobAlerts();
  const { data: meta } = useMeta();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [form, setForm] = useState({ q: "", provinceId: "", industryId: "", level: "", workMode: "", salary: "", frequency: "daily" as JobAlert["frequency"] });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const province = meta?.provinces.find((p) => String(p.id) === form.provinceId)?.name;
    const name = [form.q.trim(), province].filter(Boolean).join(" · ") || "Việc làm mới";
    actions.createAlert.mutate({
      name, frequency: form.frequency, active: true,
      criteria: {
        q: form.q.trim() || undefined, kind: "job", provinceId: Number(form.provinceId) || undefined, industryId: Number(form.industryId) || undefined,
        level: (form.level || undefined) as Level | undefined, workMode: (form.workMode || undefined) as WorkMode | undefined,
        salaryMin: Number(form.salary) > 0 ? Number(form.salary) * 1_000_000 : undefined,
      },
    }, {
      onSuccess: () => { toast({ title: "Đã tạo thông báo việc làm" }); setForm({ ...form, q: "" }); },
      onError: (e) => toast({ title: "Không tạo được thông báo", description: e.message, variant: "destructive" }),
    });
  }

  const describe = (a: JobAlert) => [
    a.criteria.q && `“${a.criteria.q}”`, meta?.provinces.find((p) => p.id === a.criteria.provinceId)?.name, meta?.industries.find((i) => i.id === a.criteria.industryId)?.label,
    a.criteria.level && LEVEL_LABEL[a.criteria.level], a.criteria.workMode && WORK_MODE_LABEL[a.criteria.workMode], a.criteria.salaryMin && `từ ${a.criteria.salaryMin / 1_000_000} triệu`,
  ].filter(Boolean).join(" · ") || "Tất cả việc làm mới";

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Thông báo việc làm" subtitle="Lưu tiêu chí tìm kiếm để nhận tin mới phù hợp. Tối đa 10 thông báo." />
      <form onSubmit={submit} className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <Field label="Từ khóa"><input className={inputClass} value={form.q} onChange={set("q")} maxLength={100} placeholder="VD: kế toán tổng hợp" /></Field>
        <Field label="Tỉnh / thành phố"><select className={inputClass} value={form.provinceId} onChange={set("provinceId")}><option value="">Toàn quốc</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Ngành nghề"><select className={inputClass} value={form.industryId} onChange={set("industryId")}><option value="">Tất cả ngành</option>{meta?.industries.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</select></Field>
        <Field label="Cấp bậc"><select className={inputClass} value={form.level} onChange={set("level")}><option value="">Tất cả</option>{Object.entries(LEVEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Hình thức"><select className={inputClass} value={form.workMode} onChange={set("workMode")}><option value="">Tất cả</option>{Object.entries(WORK_MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Lương tối thiểu (triệu/tháng)"><input className={inputClass} type="number" min={0} max={2000} value={form.salary} onChange={set("salary")} /></Field>
        <Field label="Tần suất"><select className={inputClass} value={form.frequency} onChange={set("frequency")}>{Object.entries(FREQUENCY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <div className="flex items-end"><Button type="submit" className="w-full" disabled={actions.createAlert.isPending}>Tạo thông báo</Button></div>
      </form>

      {alerts.isLoading ? <Spinner /> : alerts.isError ? <ErrorNote error={alerts.error} onRetry={() => alerts.refetch()} /> : !alerts.data?.length ? (
        <Empty title="Bạn chưa có thông báo việc làm nào" hint="Tạo thông báo ở trên, hoặc bấm “Nhận thông báo” ngay trên trang kết quả tìm kiếm." />
      ) : (
        <ul className="space-y-2">
          {alerts.data.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{a.name}</p>
                <p className="text-xs text-slate-500">{describe(a)} · {FREQUENCY[a.frequency]}</p>
              </div>
              <Switch checked={a.active} onCheckedChange={(active) => actions.updateAlert.mutate({ id: a.id, active })} aria-label={a.active ? "Tắt thông báo" : "Bật thông báo"} />
              <Button variant="ghost" size="icon" aria-label="Xóa thông báo" onClick={() => actions.deleteAlert.mutate(a.id)}><Trash2 className="h-4 w-4 text-slate-500" /></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
