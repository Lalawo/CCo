/** Bảng điều khiển của trường theo vai trò: ban giám hiệu, phòng thực tập và quan hệ doanh nghiệp, tuyển sinh. */
import { Loaded } from "./CompanyReport";
import { Pair, periodText } from "./CompanyDashboard";
import { ShareButton } from "./Share";
import { MIN_PEOPLE, countFact, known, rateFact, wholeMonths, type ShareCard } from "./share-card";
import { Chapter, Hero } from "./story";
import { AgeBars, Donut, GroupBars, MonthColumns } from "./charts";
import { day, num, pct, today, useReport, type Filters, type Source } from "./data";
import { Card, FunnelChart, LensPicker, Stats, useFilters, type Lens } from "./parts";
import { ADMISSION_STEP, INQUIRY_SOURCE, INTERNSHIP_STEP, ROUTE, days, type AdmissionReport, type CareerReport, type EventReport, type InternshipReport, type SchoolOverview } from "./SchoolReport";

const LENSES: Lens[] = [
  { key: "ban-giam-hieu", label: "Ban giám hiệu", question: "Sinh viên có nơi thực tập, có việc làm không, và tuyển sinh đạt đến đâu?" },
  { key: "quan-he-doanh-nghiep", label: "Thực tập và quan hệ doanh nghiệp", question: "Còn bao nhiêu sinh viên chưa có nơi, và doanh nghiệp nào nên giữ quan hệ?" },
  { key: "tuyen-sinh", label: "Tuyển sinh", question: "Ai đang chờ trả lời, và kênh nào đưa thí sinh đến tận lúc nhập học?" },
];
type Props = { source: Source; filters: Filters; /** Set only when the reader may publish the result under this name. */ name?: string };
const useSpan = ({ source, filters }: Props) => {
  const span = { from: filters.from, to: filters.to };
  return <T,>(name: string, extra: Record<string, string | undefined> = {}) => useReport<T>(source, name, { ...span, ...extra });
};

export default function SchoolDashboard({ source, filters, state, admissionsOnly, name }: Props & { state: ReturnType<typeof useFilters>; admissionsOnly: boolean }) {
  // Admission officers have no right to the other reports, so they get no choice.
  const lenses = admissionsOnly ? LENSES.slice(2) : LENSES;
  const lens = lenses.find((l) => l.key === state.lens) ?? lenses[0]!;
  const View = lens.key === "ban-giam-hieu" ? Board : lens.key === "tuyen-sinh" ? Admission : Partnerships;
  return <div className="space-y-4"><LensPicker lenses={lenses} value={lens} state={state} /><View source={source} filters={filters} name={name} /></div>;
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

/** Totals of the whole school; one student is never recognisable in them. */
function schoolCard(d: SchoolOverview, months: InternshipReport["by_month"], name: string, schoolId?: number): ShareCard | null {
  const { internships: i, careers: c } = d, headline = countFact(i.confirmed, num(i.confirmed), "sinh viên có nơi thực tập") ?? countFact(c.hired, num(c.hired), "sinh viên được tuyển");
  return headline && {
    owner: name, period: periodText(d.period), headline, path: schoolId ? `/truong-hoc/${schoolId}` : "/truong-hoc", months: i.confirmed >= MIN_PEOPLE ? wholeMonths(months, (m) => m.confirmed, today()) : undefined,
    facts: known([rateFact(i.placement_rate, i.eligible, pct(i.placement_rate), "sinh viên đủ điều kiện đã có nơi"), i.confirmed >= MIN_PEOPLE ? countFact(c.hired, num(c.hired), "sinh viên được tuyển") : null, countFact(d.admissions.enrolled, num(d.admissions.enrolled), "người hỏi đã nhập học")]),
  };
}
function Board(props: Props) {
  const get = useSpan(props);
  const overview = get<SchoolOverview>("overview"), internships = get<InternshipReport>("internships"), careers = get<CareerReport>("careers"), admissions = get<AdmissionReport>("admissions");
  const months = internships.data?.by_month ?? [];
  return (
    <>
      <Loaded query={overview}>{(d) => { const { internships: i, careers: c, admissions: a, students: st, previous: p } = d; return <>
        <Hero label="Sinh viên có nơi thực tập" value={i.confirmed} before={p.internships.confirmed} months={months.map((m) => ({ month: m.month, value: m.confirmed }))} monthsLabel="Có nơi thực tập, theo tháng đăng ký"
          sentence={i.eligible ? `Trong ${num(i.eligible)} sinh viên đăng ký kỳ này và đủ điều kiện, ${pct(i.placement_rate)} đã có nơi được ba bên xác nhận.` : "Chưa có sinh viên nào đăng ký thực tập trong kỳ này."}
          action={props.name ? <ShareButton card={schoolCard(d, months, props.name, props.source.schoolId)} /> : undefined}
          sides={[{ label: "Sinh viên được tuyển", value: num(c.hired), note: `kỳ trước ${num(p.careers.hired)}` }, { label: "Hoàn thành thực tập", value: pct(i.completion_rate), note: "trên số đã xác nhận" },
            { label: "Người hỏi đã nhập học", value: num(a.enrolled), note: `${num(a.inquiries)} câu hỏi trong kỳ` }, { label: "Đã kích hoạt tài khoản", value: pct(st.activation_rate), note: `${num(st.activated_students)}/${num(st.total_students)} sinh viên` }]} />
        <p className="text-xs text-slate-500">Kỳ trước để so sánh: {periodText(d.previous_period)}.</p></>; }}</Loaded>
      <Chapter n={1} title="Sinh viên có nơi thực tập chưa?">
        <Pair><Loaded query={internships}>{(d) => <InternshipStatus d={d} />}</Loaded><Loaded query={internships}>{(d) => <ByMajor d={d} />}</Loaded></Pair>
      </Chapter>
      <Chapter n={2} title="Sinh viên có việc làm không?" lead="Chỉ gồm việc làm ứng tuyển trên C-Co.">
        <Pair><Loaded query={careers}>{(d) => <MonthColumns title="Việc làm của sinh viên" hint="6 tháng gần nhất. Mỗi sinh viên đếm một lần trong tháng." points={d.by_month} series={[{ key: "applied", label: "Ứng tuyển" }, { key: "hired", label: "Được tuyển" }]} />}</Loaded><Loaded query={careers}>{(d) => <GroupBars title="Việc làm theo ngành" first="Ngành" rows={d.by_major.map((m) => ({ label: m.major, applied: m.applied, hired: m.hired }))} series={[{ key: "applied", label: "Ứng tuyển" }, { key: "hired", label: "Được tuyển" }]} />}</Loaded></Pair>
      </Chapter>
      <Chapter n={3} title="Tuyển sinh đạt đến đâu?">
        <Loaded query={admissions}>{(d) => <Pair><Quota d={d} /><InquiryMonths d={d} /></Pair>}</Loaded>
      </Chapter>
    </>
  );
}

function Partnerships(props: Props) {
  const get = useSpan(props);
  const internships = get<InternshipReport>("internships"), careers = get<CareerReport>("careers"), events = get<EventReport>("activities");
  return (
    <>
      <Loaded query={internships}>{(d) => { const t = d.totals, waiting = Object.values(d.waiting_now).reduce((a, b) => a + b, 0); return <>
        <Hero label="Sinh viên đăng ký mà chưa có nơi thực tập" value={waiting} sentence={waiting ? `${num(d.waiting_now["8_14"] + d.waiting_now["15_plus"])} sinh viên đã chờ từ 8 ngày trở lên. Tính cho mọi đợt đang mở, đến lúc này.` : "Mọi sinh viên đăng ký trong các đợt đang mở đều đã có nơi."}
          sides={[{ label: "Có nơi thực tập", value: pct(t.placement_rate), note: "trên số đủ điều kiện trong kỳ" }, { label: "Thời gian tìm nơi", value: days(t.average_days_to_place) ?? "–", note: "trung bình, từ lúc đăng ký" }, { label: "Chỗ doanh nghiệp đăng nhận", value: num(t.offered_slots), note: `${num(t.offering_companies)} doanh nghiệp` }, { label: "Được nơi thực tập tuyển", value: num(t.hired_by_host), note: t.retention_rate == null ? undefined : `${pct(t.retention_rate)} số đã xác nhận` }]} />
        <Chapter n={1} title="Ai đang cần giúp tìm nơi?">
        <Pair><AgeBars title="Sinh viên chưa có nơi đã chờ bao lâu" hint="Các đợt đang mở, tính đến lúc này." unit="sinh viên" empty="Mọi sinh viên đăng ký đều đã có nơi" rows={[{ label: "Chưa có nơi", ...d.waiting_now }]} /><MonthColumns title="Đăng ký và có nơi thực tập" hint="6 tháng gần nhất, theo tháng đăng ký." points={d.by_month} series={[{ key: "registered", label: "Đăng ký" }, { key: "confirmed", label: "Có nơi, đã xác nhận" }]} /></Pair>
          <Pair><ByMajor d={d} /><Card title="Phễu thực tập" hint="Các đăng ký gửi trong kỳ, tính đến hôm nay."><FunnelChart steps={d.steps} labels={INTERNSHIP_STEP} base="số đăng ký" title="Phễu thực tập" /></Card></Pair>
        </Chapter>
        <Chapter n={2} title="Doanh nghiệp nào nên giữ quan hệ?" lead="Nơi nhận nhiều, chấm tốt và tuyển luôn sinh viên sau thực tập.">
        <Pair><GroupBars title="Doanh nghiệp tiếp nhận thực tập" first="Doanh nghiệp" rows={named(d.by_company)} series={[{ key: "confirmed", label: "Đã xác nhận" }, { key: "completed", label: "Hoàn thành" }, { key: "recommended", label: "Đề xuất tuyển" }]} note={(r) => (r.average_company_score == null ? null : `Chấm trung bình ${num(r.average_company_score as number)} điểm`)} />
          <Donut title="Sinh viên tìm nơi bằng cách nào" unit="đăng ký" slices={d.by_route.map((r) => ({ key: r.route, label: ROUTE[r.route] ?? r.route, value: r.registered, note: r.placement_rate == null ? undefined : `${pct(r.placement_rate)} đã có nơi` }))} /></Pair>
        <Stats items={[{ label: "Được đề xuất tuyển", value: t.recommendation_rate, text: pct(t.recommendation_rate), note: "trên số đã được đánh giá" }, { label: "Điểm doanh nghiệp chấm", value: t.average_company_score, note: "trung bình" }, { label: "Hoàn thành thực tập", value: t.completion_rate, text: pct(t.completion_rate), note: "trên số đã xác nhận" }]} /></Chapter>
      </>; }}</Loaded>
      <Chapter n={3} title="Ai tuyển sinh viên, và sự kiện nào kéo được người?"><Pair>
        <Loaded query={careers}>{(d) => <GroupBars title="Doanh nghiệp tuyển sinh viên của trường" first="Doanh nghiệp" rows={named(d.by_company)} series={[{ key: "applied", label: "Sinh viên ứng tuyển" }, { key: "interviewed", label: "Được mời phỏng vấn" }, { key: "hired", label: "Được tuyển" }]} />}</Loaded>
        <Loaded query={events}>{(d) => <GroupBars title="Đăng ký và số chỗ của từng sự kiện" hint="Sự kiện không giới hạn chỗ chỉ có cột đăng ký." first="Sự kiện" empty="Không có sự kiện nào có người đăng ký trong kỳ này" rows={named(d.items.map((e) => ({ ...e, name: e.title })))} series={[{ key: "registrations", label: "Đăng ký" }, { key: "capacity", label: "Số chỗ" }]} note={(r) => day(String(r.starts_at).slice(0, 10))} />}</Loaded>
      </Pair></Chapter>
    </>
  );
}

const Quota = ({ d }: { d: AdmissionReport }) => <GroupBars title="Chỉ tiêu và kết quả theo đợt" hint="Tính cho cả đợt, không theo kỳ đang chọn. Từ hồ sơ xét tuyển trường đã nhập." first="Đợt tuyển sinh" empty="Chưa nhập chỉ tiêu hoặc hồ sơ xét tuyển" rows={d.by_cycle.map((c) => ({ label: `${c.name} (${c.year})`, quota: c.quota, admitted: c.admitted, enrolled: c.enrolled, rate: c.quota_fill_rate }))} series={[{ key: "quota", label: "Chỉ tiêu" }, { key: "admitted", label: "Trúng tuyển" }, { key: "enrolled", label: "Nhập học" }]} note={(r) => (r.rate == null ? null : `Đạt ${pct(r.rate as number)} chỉ tiêu`)} />;
const InquiryMonths = ({ d }: { d: AdmissionReport }) => <MonthColumns title="Câu hỏi, nộp hồ sơ và nhập học" hint="6 tháng gần nhất, theo tháng gửi câu hỏi." points={d.by_month} series={[{ key: "inquiries", label: "Câu hỏi" }, { key: "applied", label: "Nộp hồ sơ" }, { key: "enrolled", label: "Nhập học" }]} />;

function Admission(props: Props) {
  const query = useSpan(props)<AdmissionReport>("admissions");
  return (
    <Loaded query={query}>{(d) => { const t = d.totals; return <>
      <Hero label="Câu hỏi đang chờ liên hệ" value={t.waiting_now} sentence={t.waiting_now ? `${num(d.waiting_ages["4_7"] + d.waiting_ages["8_14"] + d.waiting_ages["15_plus"])} câu hỏi đã chờ từ 4 ngày trở lên. Tính đến lúc này.` : "Không còn câu hỏi nào đang chờ."}
        sides={[{ label: "Thời gian trả lời", value: t.average_reply_hours == null ? "–" : `${num(t.average_reply_hours)} giờ`, note: "trung bình" }, { label: "Đã liên hệ", value: pct(t.contact_rate), note: `${num(t.contacted)}/${num(t.inquiries)} câu hỏi trong kỳ` }, { label: "Nộp hồ sơ", value: num(t.applied), note: t.application_rate == null ? undefined : `${pct(t.application_rate)} số câu hỏi` }, { label: "Nhập học", value: num(t.enrolled), note: t.enrollment_rate == null ? undefined : `${pct(t.enrollment_rate)} số câu hỏi` }]} />
      <Chapter n={1} title="Ai đang chờ, và thí sinh dừng ở bước nào?">
        <Pair><AgeBars title="Câu hỏi đang chờ đã bao lâu" hint="Tính đến lúc này." unit="câu hỏi" empty="Không còn câu hỏi nào đang chờ" rows={[{ label: "Chờ liên hệ", ...d.waiting_ages }]} />
          <Card title="Phễu tư vấn tuyển sinh" hint={`Người gửi câu hỏi trong kỳ đã đi tới bước nào.${t.dropped ? ` ${num(t.dropped)} người đã bỏ cuộc.` : ""}`}><FunnelChart steps={d.steps} labels={ADMISSION_STEP} base="số câu hỏi" title="Phễu tư vấn tuyển sinh" /></Card></Pair>
      </Chapter>
      <Chapter n={2} title="Kênh và ngành nào đưa thí sinh đến lúc nhập học?">
        <Pair><Donut title="Thí sinh hỏi từ đâu" unit="câu hỏi" slices={d.by_source.map((s) => ({ key: s.source, label: INQUIRY_SOURCE[s.source] ?? s.source, value: s.inquiries, note: s.enrollment_rate == null ? undefined : `${num(s.enrolled)}/${num(s.inquiries)} đã nhập học` }))} />
          <GroupBars title="Ngành được hỏi và được nộp hồ sơ" hint="Một câu hỏi có thể chọn tới 3 ngành." first="Ngành" rows={d.by_program.map((p) => ({ label: p.program, inquiries: p.inquiries, applied: p.applied, enrolled: p.enrolled }))} series={[{ key: "inquiries", label: "Câu hỏi" }, { key: "applied", label: "Nộp hồ sơ" }, { key: "enrolled", label: "Nhập học" }]} /></Pair>
      </Chapter>
      <Chapter n={3} title="Đã đủ chỉ tiêu chưa?"><Pair><Quota d={d} /><InquiryMonths d={d} /></Pair></Chapter>
    </>; }}</Loaded>
  );
}
/** Rows need distinct names to be told apart in a chart. */
function named<T extends { name: string }>(rows: T[]) {
  const seen = new Map<string, number>();
  return rows.map((r) => { const n = (seen.get(r.name) ?? 0) + 1; seen.set(r.name, n); return { ...r, label: n > 1 ? `${r.name} (${n})` : r.name } as { label: string } & Record<string, string | number | null>; });
}
