/** Bảng điều khiển của trường theo vai trò: ban giám hiệu, phòng thực tập và quan hệ doanh nghiệp, tuyển sinh. */
import { Loaded } from "./CompanyReport";
import { Pair } from "./CompanyDashboard";
import { AgeBars, Donut, GroupBars, MonthColumns } from "./charts";
import { day, num, pct, useReport, type Filters, type Source } from "./data";
import { Card, FunnelChart, LensPicker, Stats, useFilters, type Lens, type StatItem } from "./parts";
import { ADMISSION_STEP, INQUIRY_SOURCE, INTERNSHIP_STEP, ROUTE, days, type AdmissionReport, type CareerReport, type EventReport, type InternshipReport, type SchoolOverview } from "./SchoolReport";

const LENSES: Lens[] = [
  { key: "ban-giam-hieu", label: "Ban giám hiệu", question: "Sinh viên có nơi thực tập, có việc làm không, và tuyển sinh đạt đến đâu?" },
  { key: "quan-he-doanh-nghiep", label: "Thực tập và quan hệ doanh nghiệp", question: "Còn bao nhiêu sinh viên chưa có nơi, và doanh nghiệp nào nên giữ quan hệ?" },
  { key: "tuyen-sinh", label: "Tuyển sinh", question: "Ai đang chờ trả lời, và kênh nào đưa thí sinh đến tận lúc nhập học?" },
];
type Props = { source: Source; filters: Filters };
const rate = (label: string, now: number | null, before: number | null, note?: string): StatItem => ({ label, value: now, text: pct(now), note: before == null ? note : `Kỳ trước ${pct(before)}` });
const useSpan = ({ source, filters }: Props) => {
  const span = { from: filters.from, to: filters.to };
  return <T,>(name: string, extra: Record<string, string | undefined> = {}) => useReport<T>(source, name, { ...span, ...extra });
};

export default function SchoolDashboard({ source, filters, state, admissionsOnly }: Props & { state: ReturnType<typeof useFilters>; admissionsOnly: boolean }) {
  // Admission officers have no right to the other reports, so they get no choice.
  const lenses = admissionsOnly ? LENSES.slice(2) : LENSES;
  const lens = lenses.find((l) => l.key === state.lens) ?? lenses[0]!;
  const View = lens.key === "ban-giam-hieu" ? Board : lens.key === "tuyen-sinh" ? Admission : Partnerships;
  return <div className="space-y-4"><LensPicker lenses={lenses} value={lens} state={state} /><View source={source} filters={filters} /></div>;
}

const ByMajor = ({ d }: { d: InternshipReport }) => <GroupBars title="Thực tập theo ngành" hint="Theo các đăng ký gửi trong kỳ." first="Ngành" rows={d.by_major.map((m) => ({ label: m.major, registered: m.registered, confirmed: m.confirmed, rate: m.placement_rate }))} series={[{ key: "registered", label: "Đăng ký" }, { key: "confirmed", label: "Có nơi, đã xác nhận" }]} note={(r) => (r.rate == null ? null : `${pct(r.rate as number)} số đủ điều kiện đã có nơi`)} />;
/** Where everyone who registered in the period stands today; the groups do not overlap. */
function InternshipStatus({ d }: { d: InternshipReport }) {
  const t = d.totals, waiting = t.found_place - t.confirmed;
  const other = t.registered - t.found_place - t.unplaced;
  return <Donut title="Tình trạng sinh viên đăng ký thực tập" hint="Các đăng ký gửi trong kỳ, tính đến hôm nay." unit="đăng ký" keepOrder slices={[
    { key: "completed", label: "Đã hoàn thành", value: t.completed }, { key: "running", label: "Đã xác nhận, đang thực tập", value: t.confirmed - t.completed }, { key: "waiting", label: "Có nơi, chờ xác nhận", value: waiting }, { key: "unplaced", label: "Chưa có nơi", value: t.unplaced }, { key: "other", label: "Đã rút hoặc không đủ điều kiện", value: Math.max(0, other) },
  ]} />;
}

function Board(props: Props) {
  const get = useSpan(props);
  const overview = get<SchoolOverview>("overview"), internships = get<InternshipReport>("internships"), careers = get<CareerReport>("careers"), admissions = get<AdmissionReport>("admissions");
  return (
    <>
      <Loaded query={overview}>{(d) => <><p className="text-xs text-slate-500">Kỳ trước để so sánh: {day(d.previous_period.from)} – {day(d.previous_period.to)}.</p><Stats items={[
        rate("Sinh viên có nơi thực tập", d.internships.placement_rate, d.previous.internships.placement_rate, "trên số đủ điều kiện"), rate("Hoàn thành thực tập", d.internships.completion_rate, d.previous.internships.completion_rate, "trên số đã xác nhận"),
        { label: "Sinh viên được tuyển", value: d.careers.hired, before: d.previous.careers.hired }, rate("Ứng tuyển và được tuyển", d.careers.hire_rate, d.previous.careers.hire_rate),
        { label: "Câu hỏi tuyển sinh", value: d.admissions.inquiries, before: d.previous.admissions.inquiries }, { label: "Người hỏi đã nhập học", value: d.admissions.enrolled, before: d.previous.admissions.enrolled },
        { label: "Sinh viên có hồ sơ trên C-Co", value: d.students.students_with_profile, note: "tính đến lúc này" }, { label: "Đã kích hoạt tài khoản", value: d.students.activation_rate, text: pct(d.students.activation_rate), note: `${num(d.students.activated_students)}/${num(d.students.total_students)} sinh viên trường đã khai` },
      ]} /></>}</Loaded>
      <Pair><Loaded query={internships}>{(d) => <InternshipStatus d={d} />}</Loaded><Loaded query={careers}>{(d) => <MonthColumns title="Việc làm của sinh viên" hint="6 tháng gần nhất. Mỗi sinh viên đếm một lần trong tháng, chỉ gồm việc làm trên C-Co." points={d.by_month} series={[{ key: "applied", label: "Ứng tuyển" }, { key: "hired", label: "Được tuyển" }]} />}</Loaded></Pair>
      <Pair><Loaded query={internships}>{(d) => <ByMajor d={d} />}</Loaded><Loaded query={careers}>{(d) => <GroupBars title="Việc làm theo ngành" first="Ngành" rows={d.by_major.map((m) => ({ label: m.major, applied: m.applied, hired: m.hired, rate: m.hire_rate }))} series={[{ key: "applied", label: "Ứng tuyển" }, { key: "hired", label: "Được tuyển" }]} note={(r) => (r.rate == null ? null : `${pct(r.rate as number)} được tuyển`)} />}</Loaded></Pair>
      <Loaded query={admissions}>{(d) => <Pair><Quota d={d} /><InquiryMonths d={d} /></Pair>}</Loaded>
    </>
  );
}

function Partnerships(props: Props) {
  const get = useSpan(props);
  const internships = get<InternshipReport>("internships"), careers = get<CareerReport>("careers"), events = get<EventReport>("activities");
  return (
    <>
      <Loaded query={internships}>{(d) => { const t = d.totals, waiting = Object.values(d.waiting_now).reduce((a, b) => a + b, 0); return <>
        <Stats items={[
          { label: "Sinh viên chưa có nơi", value: waiting, note: "mọi đợt đang mở, tính đến lúc này" }, { label: "Có nơi thực tập", value: t.placement_rate, text: pct(t.placement_rate), note: "trên số đủ điều kiện" }, { label: "Thời gian tìm nơi", value: t.average_days_to_place, text: days(t.average_days_to_place), note: "trung bình, từ lúc đăng ký" },
          { label: "Chỗ doanh nghiệp đăng nhận", value: t.offered_slots, note: `${num(t.offering_companies)} doanh nghiệp` }, { label: "Được đề xuất tuyển", value: t.recommendation_rate, text: pct(t.recommendation_rate), note: "trên số đã được đánh giá" }, { label: "Được nơi thực tập tuyển", value: t.hired_by_host, note: t.retention_rate == null ? undefined : `${pct(t.retention_rate)} số đã xác nhận` },
          { label: "Điểm doanh nghiệp chấm", value: t.average_company_score, note: "trung bình" }, { label: "Hoàn thành thực tập", value: t.completion_rate, text: pct(t.completion_rate), note: "trên số đã xác nhận" },
        ]} />
        <Pair><AgeBars title="Sinh viên chưa có nơi đã chờ bao lâu" hint="Các đợt đang mở, tính đến lúc này." unit="sinh viên" empty="Mọi sinh viên đăng ký đều đã có nơi" rows={[{ label: "Chưa có nơi", ...d.waiting_now }]} /><MonthColumns title="Đăng ký và có nơi thực tập" hint="6 tháng gần nhất, theo tháng đăng ký." points={d.by_month} series={[{ key: "registered", label: "Đăng ký" }, { key: "confirmed", label: "Có nơi, đã xác nhận" }]} /></Pair>
        <Pair><GroupBars title="Doanh nghiệp tiếp nhận thực tập" first="Doanh nghiệp" rows={named(d.by_company)} series={[{ key: "confirmed", label: "Đã xác nhận" }, { key: "completed", label: "Hoàn thành" }, { key: "recommended", label: "Đề xuất tuyển" }]} note={(r) => (r.average_company_score == null ? null : `Chấm trung bình ${num(r.average_company_score as number)} điểm`)} />
          <Donut title="Sinh viên tìm nơi bằng cách nào" unit="đăng ký" slices={d.by_route.map((r) => ({ key: r.route, label: ROUTE[r.route] ?? r.route, value: r.registered, note: r.placement_rate == null ? undefined : `${pct(r.placement_rate)} đã có nơi` }))} /></Pair>
        <ByMajor d={d} /><Card title="Phễu thực tập" hint="Các đăng ký gửi trong kỳ, tính đến hôm nay."><FunnelChart steps={d.steps} labels={INTERNSHIP_STEP} base="số đăng ký" title="Phễu thực tập" /></Card>
      </>; }}</Loaded>
      <Pair>
        <Loaded query={careers}>{(d) => <GroupBars title="Doanh nghiệp tuyển sinh viên của trường" first="Doanh nghiệp" rows={named(d.by_company)} series={[{ key: "applied", label: "Sinh viên ứng tuyển" }, { key: "interviewed", label: "Được mời phỏng vấn" }, { key: "hired", label: "Được tuyển" }]} />}</Loaded>
        <Loaded query={events}>{(d) => <GroupBars title="Đăng ký và số chỗ của từng sự kiện" hint="Sự kiện không giới hạn chỗ chỉ có cột đăng ký." first="Sự kiện" empty="Không có sự kiện nào có người đăng ký trong kỳ này" rows={named(d.items.map((e) => ({ ...e, name: e.title })))} series={[{ key: "registrations", label: "Đăng ký" }, { key: "capacity", label: "Số chỗ" }]} note={(r) => day(String(r.starts_at).slice(0, 10))} />}</Loaded>
      </Pair>
    </>
  );
}

const Quota = ({ d }: { d: AdmissionReport }) => <GroupBars title="Chỉ tiêu và kết quả theo đợt" hint="Từ hồ sơ xét tuyển trường đã nhập, nộp trong kỳ." first="Đợt tuyển sinh" empty="Chưa có chỉ tiêu hoặc hồ sơ xét tuyển trong kỳ" rows={d.by_cycle.map((c) => ({ label: `${c.name} (${c.year})`, quota: c.quota, admitted: c.admitted, enrolled: c.enrolled, rate: c.quota_fill_rate }))} series={[{ key: "quota", label: "Chỉ tiêu" }, { key: "admitted", label: "Trúng tuyển" }, { key: "enrolled", label: "Nhập học" }]} note={(r) => (r.rate == null ? null : `Đạt ${pct(r.rate as number)} chỉ tiêu`)} />;
const InquiryMonths = ({ d }: { d: AdmissionReport }) => <MonthColumns title="Câu hỏi, nộp hồ sơ và nhập học" hint="6 tháng gần nhất, theo tháng gửi câu hỏi." points={d.by_month} series={[{ key: "inquiries", label: "Câu hỏi" }, { key: "applied", label: "Nộp hồ sơ" }, { key: "enrolled", label: "Nhập học" }]} />;

function Admission(props: Props) {
  const query = useSpan(props)<AdmissionReport>("admissions");
  return (
    <Loaded query={query}>{(d) => { const t = d.totals; return <>
      <Stats columns="sm:grid-cols-3" items={[
        { label: "Đang chờ liên hệ", value: t.waiting_now, note: "tính đến lúc này" }, { label: "Thời gian trả lời", value: t.average_reply_hours, text: t.average_reply_hours == null ? undefined : `${num(t.average_reply_hours)} giờ`, note: "trung bình" }, { label: "Đã liên hệ", value: t.contact_rate, text: pct(t.contact_rate), note: `${num(t.contacted)}/${num(t.inquiries)} câu hỏi` },
        { label: "Nộp hồ sơ", value: t.application_rate, text: pct(t.application_rate), note: `${num(t.applied)} người` }, { label: "Nhập học", value: t.enrollment_rate, text: pct(t.enrollment_rate), note: `${num(t.enrolled)} người` }, { label: "Bỏ cuộc", value: t.dropped },
      ]} />
      <Pair><AgeBars title="Câu hỏi đang chờ đã bao lâu" hint="Tính đến lúc này." unit="câu hỏi" empty="Không còn câu hỏi nào đang chờ" rows={[{ label: "Chờ liên hệ", ...d.waiting_ages }]} /><InquiryMonths d={d} /></Pair>
      <Pair><Donut title="Thí sinh hỏi từ đâu" unit="câu hỏi" slices={d.by_source.map((s) => ({ key: s.source, label: INQUIRY_SOURCE[s.source] ?? s.source, value: s.inquiries, note: s.enrollment_rate == null ? undefined : `${pct(s.enrollment_rate)} đã nhập học` }))} />
        <GroupBars title="Ngành được hỏi và được nộp hồ sơ" hint="Một câu hỏi có thể chọn tới 3 ngành." first="Ngành" rows={d.by_program.map((p) => ({ label: p.program, inquiries: p.inquiries, applied: p.applied, enrolled: p.enrolled }))} series={[{ key: "inquiries", label: "Câu hỏi" }, { key: "applied", label: "Nộp hồ sơ" }, { key: "enrolled", label: "Nhập học" }]} /></Pair>
      <Quota d={d} />
      <Card title="Phễu tư vấn tuyển sinh" hint="Người gửi câu hỏi trong kỳ đã đi tới bước nào."><FunnelChart steps={d.steps} labels={ADMISSION_STEP} base="số câu hỏi" title="Phễu tư vấn tuyển sinh" /></Card>
    </>; }}</Loaded>
  );
}
/** Rows need distinct names to be told apart in a chart. */
function named<T extends { name: string }>(rows: T[]) {
  const seen = new Map<string, number>();
  return rows.map((r) => { const n = (seen.get(r.name) ?? 0) + 1; seen.set(r.name, n); return { ...r, label: n > 1 ? `${r.name} (${n})` : r.name } as { label: string } & Record<string, string | number | null>; });
}
