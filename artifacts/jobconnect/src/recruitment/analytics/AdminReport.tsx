/** Báo cáo tổng hợp để in, xuất tệp, và doanh nghiệp ngừng tuyển hoặc đổi nhu cầu. */
import { Link } from "wouter";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { BASE, type AdminFilters } from "./AdminAnalytics";
import { Loaded } from "./CompanyReport";
import { DIMENSION_LABEL, FigureTable, SummaryStats, dimensionSheet, totalSheet } from "./DimensionReport";
import { Donut } from "./charts";
import { day, exportWorkbook, num, useReport, type ActivityCompany, type CompanyActivity, type Dimension, type DimensionData, type IdleState } from "./data";
import { Card, DataTable, TrackingNote, type FilterState } from "./parts";

const ROOT = { root: "/admin/analytics" };
const IDLE: Record<IdleState, string> = { hiring: "Đang có tin hiển thị", under_30: "Ngừng dưới 30 ngày", "30_59": "Ngừng 30 đến 59 ngày", "60_89": "Ngừng 60 đến 89 ngày", "90_plus": "Ngừng từ 90 ngày", never: "Chưa từng đăng tin" };

/** Who stopped hiring, and whose demand moved most. */
export function CompanyMoves({ filters, periodQuery }: { filters: AdminFilters; periodQuery: string }) {
  const query = useReport<CompanyActivity>(ROOT, "company-activity", { ...filters, basis: undefined });
  const link = (c: ActivityCompany) => <Link href={`${BASE}/companies/${c.company_id}?${periodQuery}`} className="font-semibold text-slate-900 hover:underline">{c.name}</Link>;
  const moved = (title: string, rows: ActivityCompany[], empty: string) => (
    <Card title={title} hint="Số cần tuyển của tin mới đăng, so với kỳ trước."><DataTable rows={rows} rowKey={(c) => c.company_id} empty={empty} columns={[{ label: "Doanh nghiệp", value: link }, { label: "Kỳ trước", value: (c) => num(c.previous_openings) }, { label: "Kỳ này", value: (c) => num(c.new_openings) }, { label: "Thay đổi", value: (c) => `${c.change > 0 ? "+" : ""}${num(c.change)}` }]} /></Card>
  );
  return (
    <Loaded query={query}>{(d) => <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Donut title="Tình trạng tuyển dụng" hint="Doanh nghiệp có người quản lý tài khoản, tính đến lúc này." unit="doanh nghiệp" keepOrder slices={d.by_state.map((s) => ({ key: s.state, label: IDLE[s.state], value: s.companies }))} />
        <Card title="Ngừng tuyển từ 30 ngày" hint="Lâu nhất đứng trước, tối đa 50 doanh nghiệp."><div className="max-h-72 overflow-y-auto"><DataTable rows={d.idle} rowKey={(c) => c.company_id} empty="Không có doanh nghiệp nào ngừng tuyển từ 30 ngày" columns={[{ label: "Doanh nghiệp", value: link }, { label: "Số ngày ngừng", value: (c) => num(c.idle_days) }, { label: "Hoạt động gần nhất", value: (c) => (c.last_active_on ? day(c.last_active_on) : "–") }]} /></div></Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">{moved("Nhu cầu tuyển tăng", d.rising, "Chưa có doanh nghiệp nào tăng nhu cầu")}{moved("Nhu cầu tuyển giảm", d.falling, "Chưa có doanh nghiệp nào giảm nhu cầu")}</div>
    </>}</Loaded>
  );
}

const PARTS: Dimension[] = ["company", "job_industry", "function_group", "level", "job_province"];
/** Every dimension for the chosen filters on one page: print it, save it as PDF, or take it all as one workbook. */
export function AdminReport({ filters, state, scope }: { filters: AdminFilters; state: FilterState; /** The chosen filters in words, for the printed page. */ scope: string }) {
  const { toast } = useToast();
  const f = { ...filters, basis: undefined };
  const company = useReport<DimensionData>(ROOT, "dimensions/company", f), industry = useReport<DimensionData>(ROOT, "dimensions/job_industry", f), position = useReport<DimensionData>(ROOT, "dimensions/function_group", f), level = useReport<DimensionData>(ROOT, "dimensions/level", f), province = useReport<DimensionData>(ROOT, "dimensions/job_province", f);
  const parts = [company, industry, position, level, province];
  const ready = parts.every((p) => p.data && !p.isPlaceholderData);
  const download = () => exportWorkbook(`bao-cao-tuyen-dung_${filters.from}_${filters.to}`, [totalSheet(company.data!.total), ...parts.map((p, i) => dimensionSheet(PARTS[i]!, p.data!.items))])
    .catch((e: Error) => toast({ title: "Không xuất được tệp", description: e.message, variant: "destructive" }));
  return (
    <div className="space-y-4 print:[&_table]:text-[8px] print:[&_td_span]:!text-[8px] print:[&_td]:!min-w-0 print:[&_td]:px-0.5 print:[&_th]:px-0.5 print:[&_th]:text-[7px]">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate-600">Báo cáo tổng hợp từ {day(filters.from)} đến {day(filters.to)}. Phạm vi: {scope || "toàn hệ thống"}.</p>
        <div className="flex gap-2 print:hidden"><Button size="sm" variant="outline" disabled={!ready} onClick={() => void download()}><Download className="mr-1.5 h-4 w-4" />Excel, mọi bảng</Button><Button size="sm" disabled={!ready} onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />In hoặc lưu PDF</Button></div></div>
      <Loaded query={company}>{(d) => <><TrackingNote head={d} /><Card title="Tổng hợp"><SummaryStats f={d.total} platform /></Card></>}</Loaded>
      {parts.map((p, i) => <Loaded key={PARTS[i]} query={p}>{(d) => <Card title={`Theo ${DIMENSION_LABEL[PARTS[i]!].toLowerCase()}`} hint={`${num(d.groups)} nhóm, hiện tối đa 10 nhóm có nhu cầu cao nhất. Tệp Excel có đủ.`}>
        <FigureTable platform by={PARTS[i]!} items={d.items.slice(0, 10)} link={PARTS[i] === "company" ? (g) => `${BASE}/companies/${g.key}?${state.periodQuery}` : undefined} /></Card>}</Loaded>)}
    </div>
  );
}
