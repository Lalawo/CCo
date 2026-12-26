/** "Báo cáo trao đổi": one page a platform admin goes through with a company or a school, on screen or printed to PDF. */
import type { ReactNode } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { day, num, pct, useReport, type Benchmark, type Conversion, type Filters, type Funnel, type Head, type JobRow, type Overview, type Source, type SourceRow } from "./data";
import { Loaded } from "./CompanyReport";
import { BenchmarkCard, Card, DataTable, FunnelChart, RatesChart, SourcesChart, Stats, TrackingNote, TrendChart, type StatItem } from "./parts";

const ROOT = { root: "/admin/analytics" };

/** Everything inside prints; menus, filters and tabs around it do not. */
export function Discussion({ filters, children }: { filters: Filters; children: ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="max-w-2xl text-sm text-slate-600">Dùng khi làm việc với đối tác. Chọn kỳ ở trên, rồi in hoặc chọn “Lưu thành PDF” trong hộp thoại in.</p>
        <Button size="sm" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />In hoặc lưu PDF</Button>
      </div>
      <p className="text-sm text-slate-700"><span className="hidden font-bold text-[#bd1e46] print:inline">CareerConnect.vn · </span>Báo cáo kỳ {day(filters.from)} – {day(filters.to)}, theo giờ Việt Nam.</p>
      {children}
    </div>
  );
}

export function CompanyDiscussion({ source, filters, partnerId }: { source: Source; filters: Filters; partnerId: string }) {
  const period = { ...filters, basis: undefined };
  const overview = useReport<Overview>(source, "overview", period);
  const funnel = useReport<Funnel>(source, "funnel", period);
  const conversion = useReport<Conversion>(source, "conversion", period);
  const candidates = useReport<Head & { by_source: SourceRow[] }>(source, "candidates", period);
  const jobs = useReport<Head & { items: JobRow[] }>(source, "jobs", period);
  // The others have no such posting or department, so the comparison covers the whole company.
  const benchmark = useReport<Benchmark>(ROOT, `benchmark/company/${partnerId}`, { from: filters.from, to: filters.to, source: filters.source, kind: filters.kind });
  const narrowed = !!(filters.job_id || filters.department_id);
  return (
    <Discussion filters={filters}>
      <Loaded query={overview}>{(d) => {
        const known = !!d.tracking.since && d.previous_period.from >= d.tracking.since;
        const items: StatItem[] = [
          { label: "Tin đang hiển thị", value: d.current.active_jobs, note: "tính đến lúc này" }, { label: "Người xem tin", value: d.overview.unique_viewers, before: known ? d.previous.unique_viewers : undefined },
          { label: "Hồ sơ nhận được", value: d.overview.total_applications, before: d.previous.total_applications }, { label: "CV đạt yêu cầu", value: d.overview.valid_applications, before: d.previous.valid_applications },
          { label: "Đã phỏng vấn", value: d.overview.interview_attended, before: d.previous.interview_attended }, { label: "Được tuyển", value: d.overview.hired, before: d.previous.hired },
        ];
        return <><TrackingNote head={d} /><Card title="Kết quả chính" hint={`So với kỳ trước, ${day(d.previous_period.from)} – ${day(d.previous_period.to)}.`}><Stats columns="sm:grid-cols-3 print:grid-cols-3" items={items} /></Card>
          <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2"><TrendChart title="Người xem tin" points={d.series.points} unit={d.series.unit} field="unique_viewers" /><TrendChart title="Hồ sơ ứng tuyển" points={d.series.points} unit={d.series.unit} field="total_applications" /></div></>;
      }}</Loaded>
      <Loaded query={funnel}>{(d) => <Card title="Phễu tuyển dụng"><FunnelChart steps={d.steps} /></Card>}</Loaded>
      <Loaded query={benchmark}>{(d) => <>{narrowed && <p className="text-sm text-slate-600">Phần so sánh dưới đây tính cho cả doanh nghiệp, không theo tin hoặc phòng ban đang lọc.</p>}<BenchmarkCard data={d} partner="doanh nghiệp" /></>}</Loaded>
      <Loaded query={conversion}>{(d) => <RatesChart months={d.by_month} />}</Loaded>
      <Loaded query={candidates}>{(d) => <SourcesChart rows={d.by_source} />}</Loaded>
      <Loaded query={jobs}>{(d) => <Card title="Tin có nhiều hồ sơ nhất"><DataTable rows={d.items.slice(0, 10)} rowKey={(j) => j.job_id} empty="Không có tin nào hiển thị trong kỳ này" columns={[
        { label: "Tin tuyển dụng", value: (j) => <span className="font-semibold text-slate-900">{j.title}</span> }, { label: "Người xem", value: (j) => num(j.metrics.unique_viewers) }, { label: "Hồ sơ", value: (j) => num(j.metrics.total_applications) },
        { label: "CV đạt", value: (j) => num(j.metrics.valid_applications) }, { label: "Phỏng vấn", value: (j) => num(j.metrics.interview_attended) }, { label: "Được tuyển", value: (j) => <>{num(j.metrics.hired)}{j.headcount ? <span className="text-slate-500">/{j.headcount}</span> : null}</> }, { label: "Xem → ứng tuyển", value: (j) => pct(j.conversion.view_to_apply_rate) },
      ]} /></Card>}</Loaded>
    </Discussion>
  );
}

export function SchoolBenchmark({ schoolId, filters }: { schoolId: string; filters: Filters }) {
  const query = useReport<Benchmark>(ROOT, `benchmark/school/${schoolId}`, { from: filters.from, to: filters.to });
  return <Loaded query={query}>{(d) => <BenchmarkCard data={d} partner="trường" />}</Loaded>;
}
