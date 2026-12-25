import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { useMatchMetrics, type MatchMetrics } from "../api";
import { ErrorNote, PageTitle, Spinner } from "../shared";

const PERIODS = [7, 30, 90] as const;
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");
const card = "rounded-2xl border border-slate-200 bg-white p-4";

function Tile({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className={card}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function Body({ m }: { m: MatchMetrics }) {
  const a = m.applications;
  return (
    <div className="space-y-4">
      {!m.enoughData && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          Mới có {m.pushes.candidate} lượt đẩy tới ứng viên trong {m.days} ngày. Chưa nên chỉnh trọng số chấm điểm cho tới khi có ít nhất 300 lượt, để tránh chỉnh theo vài trường hợp lẻ.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Tỷ lệ mở" value={pct(m.instant.read, m.instant.sent)} hint={`${m.instant.read}/${m.instant.sent} thông báo tin phù hợp đã được mở`} />
        <Tile label="Tỷ lệ hành động" value={pct(m.actedWithin7d, m.pushes.candidate)} hint={`Ứng tuyển hoặc lưu tin trong 7 ngày, trên ${m.pushes.candidate} lượt đẩy`} />
        <Tile label="Qua sàng lọc: đơn từ gợi ý" value={pct(a.fromPushScreened, a.fromPush)} hint={`${a.fromPushScreened}/${a.fromPush} đơn, so với ${pct(a.organicScreened, a.organic)} ở đơn tự tìm`} />
        <Tile label="Độ phủ tin mới" value={pct(m.coverage.withStrongCandidate, m.coverage.newPostings)} hint={`${m.coverage.withStrongCandidate}/${m.coverage.newPostings} tin việc làm mới có ứng viên rất phù hợp`} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Tile label="Lời mời ứng tuyển" value={String(m.invitations.sent)} hint={`${m.invitations.applied} đã ứng tuyển, ${m.invitations.declined} không quan tâm`} />
        <Tile label="Hồ sơ đẩy tới nhà tuyển dụng" value={String(m.pushes.employer)} hint="Mỗi hồ sơ tối đa 10 tin mỗi tuần" />
        <Tile label="Mức làm phiền" value={String(m.annoyance.turnedOff)} hint={`người đã tắt báo việc phù hợp; ${m.annoyance.slowedDown} người đang tự chuyển sang bản tóm tắt vì bỏ qua thông báo`} />
      </div>
    </div>
  );
}

/** How well matching and pushes work, read from what was pushed and what people did next. */
export default function MatchingMetrics() {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const metrics = useMatchMetrics(days);
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-5xl">
        <PageTitle title="Hiệu quả gợi ý và đẩy tin" subtitle="Gợi ý tốt là gợi ý được mở và dẫn tới đơn qua vòng sàng lọc, không phải gợi ý được gửi nhiều." />
        <div className="mb-4 flex gap-2" role="tablist">
          {PERIODS.map((d) => (
            <button key={d} role="tab" aria-selected={days === d} onClick={() => setDays(d)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium ${days === d ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>{d} ngày</button>
          ))}
        </div>
        {metrics.isLoading ? <Spinner /> : metrics.isError ? <ErrorNote error={metrics.error} onRetry={() => metrics.refetch()} /> : metrics.data && <Body m={metrics.data} />}
      </div>
    </SuperAdminLayout>
  );
}
