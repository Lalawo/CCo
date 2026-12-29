/** Bảng điều khiển toàn hệ thống theo vai trò: ban giám đốc, kinh doanh, vận hành. */
import { Link } from "wouter";
import { BASE, BreakdownChart, type AdminFilters } from "./AdminAnalytics";
import { Loaded } from "./CompanyReport";
import { AttentionJobs, Backlog, Pair, SourceQuality, StepTimes } from "./CompanyDashboard";
import Executive from "./Executive";
import { CustomersCard, HealthCard, ServiceSection } from "./growth";
import { AgeBars, Donut, MonthColumns } from "./charts";
import { num, pct, useReport, type AccountState, type Accounts, type Dashboard, type Operations, type Unclaimed } from "./data";
import { Chapter, Hero } from "./story";
import { Card, DataTable, LensPicker, useFilters, type Lens } from "./parts";

const ROOT = { root: "/admin/analytics" };
const LENSES: Lens[] = [
  { key: "giam-doc", label: "Ban giám đốc", question: "Nền tảng có lớn lên không, và có thật sự giúp người ta được tuyển không?" },
  { key: "kinh-doanh", label: "Kinh doanh", question: "Nên gọi cho doanh nghiệp nào trước, và nói với họ điều gì?" },
  { key: "van-hanh", label: "Vận hành", question: "Tin nào chờ duyệt lâu, và doanh nghiệp nào đang để ứng viên chờ?" },
];
type Props = { filters: AdminFilters; periodQuery: string };

export default function AdminDashboard({ filters, state }: { filters: AdminFilters; state: ReturnType<typeof useFilters> }) {
  const lens = LENSES.find((l) => l.key === state.lens) ?? LENSES[0]!;
  const View = lens.key === "kinh-doanh" ? Sales : Operating, basisless = { ...filters, basis: undefined };
  return <div className="space-y-4"><LensPicker lenses={LENSES} value={lens} state={state} />{lens.key === "giam-doc" ? <Executive filters={basisless} state={state} /> : <View filters={basisless} periodQuery={state.periodQuery} />}</div>;
}
const companyLink = (id: number, periodQuery: string, tab = "") => `${BASE}/companies/${id}?${tab}${periodQuery}`;

const STATE: Record<AccountState, [label: string, advice: string]> = {
  no_applications: ["Có tin, chưa có hồ sơ", "Xem lại tiêu đề, mức lương và yêu cầu trong tin"], falling: ["Hồ sơ giảm từ một nửa", "Hỏi nhu cầu tuyển, gợi ý làm mới tin"], no_jobs: ["Không có tin nào đang mở", "Hỏi kế hoạch tuyển sắp tới"],
  steady: ["Có hồ sơ, chưa tuyển được", "Trao đổi về tốc độ xử lý hồ sơ"], hiring: ["Có người được tuyển", "Giữ liên lạc, xin nhận xét"],
};
function Sales({ filters, periodQuery }: Props) {
  const accounts = useReport<Accounts>(ROOT, "accounts", { ...filters, owner: undefined }), unclaimed = useReport<Unclaimed>(ROOT, "unclaimed", { ...filters, owner: undefined });
  const companies = { ...filters, owner: "company" };
  return (
    <>
      <Loaded query={accounts}>{(d) => { const of = (s: AccountState) => d.by_state.find((x) => x.state === s)?.companies ?? 0, helped = of("no_applications") + of("falling"); return <>
        <Hero label="Khách hàng cần hỗ trợ ngay" value={helped} sentence={d.total && !helped ? `Không có khách hàng nào đăng tin mà thiếu hồ sơ hoặc bị giảm hồ sơ mạnh.${unclaimed.data?.companies ? " Nên dành thời gian mời các doanh nghiệp chưa có tài khoản mà đã có người ứng tuyển." : ""}` : d.total ? `Trong ${num(d.total)} doanh nghiệp có tài khoản, đây là những nơi đăng tin mà không có hồ sơ, hoặc hồ sơ giảm từ một nửa so với kỳ trước.` : "Chưa có doanh nghiệp nào có tài khoản."}
          sides={[{ label: "Có tin, chưa có hồ sơ", value: num(of("no_applications")) }, { label: "Hồ sơ giảm từ một nửa", value: num(of("falling")) }, { label: "Không có tin đang mở", value: num(of("no_jobs")) }, { label: "Chưa có tài khoản, đã có người ứng tuyển", value: num(unclaimed.data?.companies) }]} />
        <Chapter n={1} title="Gọi ai trước?" lead="Khách hàng đang gặp khó, rồi đến nơi chưa có tài khoản mà đã có người ứng tuyển.">
          <Card title="Khách hàng nên liên hệ" hint="Tối đa 30 doanh nghiệp, nhóm cần hỗ trợ đứng trước. Bấm vào tên để mở báo cáo trao đổi."><div className="max-h-[30rem] overflow-y-auto"><DataTable rows={d.items} rowKey={(c) => c.company_id} empty="Chưa có doanh nghiệp nào có người quản lý" columns={[
            { label: "Doanh nghiệp", value: (c) => <><Link href={companyLink(c.company_id, periodQuery, "muc=trao-doi&")} className="font-semibold text-slate-900 hover:underline">{c.name}</Link><span className="block text-xs text-slate-500">{c.province}</span></> },
            { label: "Tình trạng và gợi ý", left: true, value: (c) => <><span className="block min-w-44 font-medium text-slate-900">{STATE[c.state][0]}</span><span className="block text-xs text-slate-500">{STATE[c.state][1]}</span></> },
            { label: "Tin đang mở", value: (c) => num(c.active_jobs) }, { label: "Hết hạn trong 7 ngày", value: (c) => num(c.expiring_jobs) }, { label: "Hồ sơ", value: (c) => num(c.applications) }, { label: "Kỳ trước", value: (c) => num(c.previous_applications) }, { label: "Được tuyển", value: (c) => num(c.hired) },
          ]} /></div></Card>
          <Loaded query={unclaimed}>{(u) => <Card title="Chưa có tài khoản, đã có người ứng tuyển" hint="Tin lấy từ website khác. Chưa ai mở được các hồ sơ này, nên đây là lý do tốt để mời doanh nghiệp nhận trang."><div className="max-h-[30rem] overflow-y-auto"><DataTable rows={u.items} rowKey={(c) => c.company_id} empty="Không có hồ sơ nào gửi tới doanh nghiệp chưa có tài khoản" columns={[
            { label: "Doanh nghiệp", value: (c) => <><Link href={companyLink(c.company_id, periodQuery)} className="font-semibold text-slate-900 hover:underline">{c.name}</Link><span className="block text-xs text-slate-500">{c.province}</span></> },
            { label: "Hồ sơ chưa ai mở", value: (c) => num(c.waiting) }, { label: "Hồ sơ trong kỳ", value: (c) => num(c.applications) }, { label: "Người xem trong kỳ", value: (c) => num(c.viewers) }, { label: "Tin đang hiển thị", value: (c) => num(c.active_jobs) },
          ]} /></div></Card>}</Loaded>
        </Chapter>
        <Chapter n={2} title="Khách hàng có ở lại không?">
          <CustomersCard root={ROOT} filters={{ ...filters, owner: undefined } as AdminFilters} />
          <Donut title="Tình trạng doanh nghiệp" hint="So hồ sơ trong kỳ với kỳ liền trước. Mỗi doanh nghiệp nằm ở một nhóm." unit="doanh nghiệp" keepOrder slices={d.by_state.map((s) => ({ key: s.state, label: STATE[s.state][0], value: s.companies }))} />
        </Chapter></>; }}</Loaded>
      <Chapter n={3} title="Nên mở rộng ở đâu?">
        <Pair><BreakdownChart by="industry" title="Theo ngành của doanh nghiệp" filters={companies} /><BreakdownChart by="province" title="Theo tỉnh thành của doanh nghiệp" filters={companies} /></Pair>
      </Chapter>
    </>
  );
}

function Operating({ filters, periodQuery }: Props) {
  const operations = useReport<Operations>(ROOT, "operations", filters), dashboard = useReport<Dashboard>(ROOT, "dashboard", filters);
  const jobLink = (j: { company_id: number | null; job_id: string }) => (j.company_id ? `${BASE}/companies/${j.company_id}/jobs/${j.job_id}?${periodQuery}` : null);
  return (
    <>
      <Loaded query={operations}>{(d) => { const ages = d.pending_jobs, pending = Object.values(ages).reduce((a, b) => a + b, 0), late = ages["4_7"] + ages["8_14"] + ages["15_plus"]; return <>
        <Hero label="Tin đang chờ duyệt" value={pending} sentence={pending ? `${late ? `${num(late)} tin đã chờ từ 4 ngày trở lên.` : "Chưa có tin nào chờ quá 3 ngày."} Tính đến lúc này.` : "Không còn tin nào chờ duyệt."}
          sides={[{ label: "Thời gian duyệt tin", value: d.review.median_hours == null ? "–" : `${num(d.review.median_hours)} giờ`, note: d.review.decided ? `mức giữa của ${num(d.review.decided)} tin đã xét` : undefined }, { label: "Tin bị từ chối", value: pct(d.review.rejection_rate), note: "trên số tin đã xét trong kỳ" },
            { label: `Hồ sơ chưa mở quá ${d.late_after_days} ngày`, value: num(dashboard.data?.workload.now.unread_late), note: "ở doanh nghiệp và trường có tài khoản" }, { label: "Đơn vị để ứng viên chờ", value: `${num(d.slow_companies.length)}${d.slow_companies.length === 10 ? "+" : ""}` }]} />
        <Chapter n={1} title="Việc gì đang quá hạn?" lead="Tính đến lúc này.">
          <Pair>
            <AgeBars title="Tin chờ duyệt đã bao lâu" unit="tin" empty="Không còn tin nào chờ duyệt" rows={[{ label: "Chờ duyệt", ...d.pending_jobs }]} />
            <Card title="Doanh nghiệp để ứng viên chờ" hint={`Hồ sơ chưa mở quá ${d.late_after_days} ngày.`}><DataTable rows={d.slow_companies} rowKey={(c) => c.company_id} empty="Mọi hồ sơ đều đã được mở đúng hạn" columns={[
              { label: "Doanh nghiệp", value: (c) => <Link href={companyLink(c.company_id, periodQuery)} className="font-semibold text-slate-900 hover:underline">{c.name}</Link> }, { label: "Hồ sơ quá hạn", value: (c) => num(c.unread_late) }, { label: "Chờ lâu nhất", value: (c) => `${num(c.oldest_days)} ngày` },
            ]} /></Card>
          </Pair>
          <Loaded query={dashboard}>{(b) => <AttentionJobs d={b} owner link={jobLink} />}</Loaded>
        </Chapter></>; }}</Loaded>
      <Chapter n={2} title="Ứng viên được phục vụ thế nào?" lead="Chỉ gồm tin có người quản lý.">
        <Loaded query={dashboard}>{(d) => <Pair><Backlog d={d} /><StepTimes d={d} /></Pair>}</Loaded>
        <ServiceSection source={ROOT} filters={{ ...filters, managed: "1" }} owner link={jobLink} />
      </Chapter>
      <Chapter n={3} title="Hệ thống có chạy ổn định không?"><HealthCard root={ROOT} filters={filters} /></Chapter>
      <Chapter n={4} title="Chất lượng nguồn và nhịp tuyển dụng">
        <Loaded query={dashboard}>{(d) => <Pair><SourceQuality d={d} /><MonthColumns title="Hồ sơ, phỏng vấn và tuyển được" points={d.by_month} series={[{ key: "applications", label: "Hồ sơ" }, { key: "interview_attended", label: "Đã phỏng vấn" }, { key: "hired", label: "Được tuyển" }]} /></Pair>}</Loaded>
      </Chapter>
    </>
  );
}
