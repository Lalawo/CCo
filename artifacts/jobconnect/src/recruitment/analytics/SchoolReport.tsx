/** Thống kê nghiệp vụ của một trường: thực tập, việc làm sinh viên, tuyển sinh, tin và sự kiện. Used by the school and by platform admins. */
import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft, Download } from "lucide-react";
import { SCHOOL_ADMIN_ROUTES } from "@/components/layout/school-admin-navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PageTitle, inputClass } from "../shared";
import { day, exportWorkbook, num, pct, useReport, vnd, type Counts, type Filters, type FunnelStep, type Head, type JobRow, type Overview, type Source, type Span } from "./data";
import { Loaded, PeriodStats } from "./CompanyReport";
import { Discussion, SchoolBenchmark } from "./PartnerReport";
import { SchoolPageViews, TargetsTab } from "./growth";
import { SavedReports } from "./market";
import { OutcomesTab } from "./outcomes";
import SchoolDashboard from "./SchoolDashboard";
import type { Ages } from "./charts";
import { BasisSwitch, Card, DataTable, FilterBar, FunnelChart, JobsTable, RankedChart, Stats, Tabs, TrackingNote, useFilters } from "./parts";

type Nullable = number | null;
type Internships = Record<"registered" | "eligible" | "found_place" | "confirmed" | "evaluated" | "completed" | "withdrawn" | "ineligible" | "awaiting_check" | "unplaced" | "recommended", number>
  & Record<"average_final_score" | "average_company_score" | "average_days_to_place" | "average_stipend" | "placement_rate" | "completion_rate" | "recommendation_rate", Nullable>;
export type InternshipReport = {
  totals: Internships & { hired_by_host: number; retention_rate: Nullable; offered_slots: number; offering_companies: number }; steps: FunnelStep[];
  by_route: (Internships & { route: string })[]; by_major: (Internships & { major: string })[]; by_term: (Internships & { term_id: string; name: string })[];
  by_company: { company_id: number | null; name: string; found_place: number; confirmed: number; completed: number; average_company_score: Nullable; recommended: number }[];
  by_month: { month: string; registered: number; confirmed: number }[]; waiting_now: Ages;
};
type Careers = Record<"applications" | "applied" | "interviewed" | "offered" | "hired" | "started", number> & { average_time_to_hire: Nullable; hire_rate: Nullable };
export type CareerReport = {
  basis: string; totals: Careers & { students_with_profile: number; applications_per_applicant: Nullable }; steps: FunnelStep[];
  by_major: (Careers & { major: string; students_with_profile: number })[]; by_graduation_year: (Careers & { graduation_year: number | null })[]; by_company: (Careers & { company_id: number; name: string })[];
  by_month: { month: string; applied: number; interviewed: number; hired: number }[];
};
type Admissions = Record<"inquiries" | "replied" | "contacted" | "appointment" | "applied" | "admitted" | "enrolled" | "dropped", number> & Record<"average_reply_hours" | "contact_rate" | "application_rate" | "enrollment_rate", Nullable>;
export type AdmissionReport = {
  totals: Admissions & { waiting_now: number }; steps: FunnelStep[]; by_source: (Admissions & { source: string })[]; by_program: (Admissions & { program: string })[];
  by_cycle: { id: string; name: string; year: number; quota: Nullable; applications: number; admitted: number; enrolled: number; admission_rate: Nullable; enrollment_rate: Nullable; quota_fill_rate: Nullable }[];
  waiting_ages: Ages; by_month: { month: string; inquiries: number; contacted: number; applied: number; enrolled: number }[];
};
type EventTotals = { events: number; registrations: number; registrants: number; attended: Nullable; attendance_rate: Nullable; checked_events: number; fill_rate: Nullable };
export type EventReport = { totals: EventTotals; items: { event_id: string; title: string; event_type: string; starts_at: string; capacity: Nullable; registrations: number; attended: Nullable; attendance_rate: Nullable; fill_rate: Nullable }[] };
type Headline = { internships: Internships; careers: Careers; admissions: Admissions; events: EventTotals; postings: Counts };
export type SchoolStudents = Record<"total_students" | "activated_students" | "students_with_profile" | "verified_educations" | "pending_verifications" | "verified_in_period", number> & { activation_rate: Nullable };
export type SchoolOverview = Headline & { period: Span; previous_period: Span; students: SchoolStudents; previous: Headline };
export type SchoolRow = { school_id: number; name: string; province: string | null; managed: boolean; students: SchoolStudents; internships: Internships; careers: Careers; admissions: Admissions };

export const INTERNSHIP_STEP = { registered: "Đăng ký thực tập", eligible: "Đủ điều kiện", found_place: "Có nơi thực tập", confirmed: "Ba bên xác nhận", evaluated: "Doanh nghiệp đánh giá", completed: "Hoàn thành, có điểm" };
export const CAREER_STEP = { students_with_profile: "Có hồ sơ trên C-Co", applied: "Đã ứng tuyển", interviewed: "Được mời phỏng vấn", offered: "Nhận offer", hired: "Được tuyển", started: "Đã đi làm" };
export const ADMISSION_STEP = { inquiries: "Gửi câu hỏi tư vấn", contacted: "Đã liên hệ", applied: "Nộp hồ sơ", admitted: "Trúng tuyển", enrolled: "Nhập học" };
export const ROUTE: Record<string, string> = { apply: "Ứng tuyển tin trên C-Co", self_arranged: "Sinh viên tự liên hệ", school_assigned: "Trường phân bổ" };
export const INQUIRY_SOURCE: Record<string, string> = { school_page: "Trang trường", program_page: "Trang ngành", compare: "So sánh điểm", scores: "Tra cứu điểm chuẩn", other: "Khác hoặc chưa rõ" };
const EVENT_TYPE: Record<string, string> = { job_fair: "Ngày hội việc làm", career_talk: "Hướng nghiệp", workshop: "Hội thảo", admission: "Tư vấn tuyển sinh", internship: "Thực tập", open_day: "Ngày mở", other: "Khác" };
export const days = (n: Nullable) => (n == null ? undefined : `${num(n)} ngày`);
const strong = (text: ReactNode) => <span className="font-semibold text-slate-900">{text}</span>;

export default function SchoolReport({ source, name, base, admissionsOnly = false, back }: { source: Source; name?: string; base: string; admissionsOnly?: boolean; back?: { href: string; label: string } }) {
  const state = useFilters();
  const { filters, set, periodQuery } = state;
  const { toast } = useToast();
  // Only platform admins compare a school with the others.
  const partnerId = /^\/admin\/analytics\/school\/(\d+)$/.exec(source.root)?.[1];
  const tabs: [string, string][] = admissionsOnly ? [["vai-tro", "Bảng điều khiển"], ["tuyen-sinh", "Chi tiết tuyển sinh"]]
    : [["vai-tro", "Dành cho bạn"], ["tong-quan", "Tổng quan"], ...(partnerId ? [["trao-doi", "Báo cáo trao đổi"]] as [string, string][] : []), ["thuc-tap", "Thực tập"], ["viec-lam", "Việc làm sinh viên"], ["tot-nghiep", "Sau tốt nghiệp"], ["tuyen-sinh", "Tuyển sinh"], ["tin", "Tin của trường"], ["su-kien", "Sự kiện"], ["trang", "Trang của trường"], ["muc-tieu", "Mục tiêu"]];
  const tab = tabs.some(([key]) => key === state.tab) ? state.tab! : tabs[0]![0];
  const options = useReport<{ company: { name: string }; terms: { id: string; name: string }[] }>(source, "filters", {}, !admissionsOnly);
  const span = { from: filters.from, to: filters.to };

  async function download() {
    try {
      const get = <T,>(query: { data: T | undefined }) => query.data;
      const [i, c, a] = await Promise.all([internships.refetch(), careers.refetch(), admissions.refetch()]);
      const [interns, jobs, leads] = [get(i), get(c), get(a)];
      const rows = (steps: FunnelStep[], labels: Record<string, string>) => steps.map((s) => [labels[s.step] ?? s.step, s.count, s.percent_of_first ?? null, s.drop_off_rate]);
      const columns = ["Bước", "Số lượng", "So với bước đầu (%)", "Rơi so với bước trước (%)"];
      const sheets = [
        interns && { name: "Phễu thực tập", columns, rows: rows(interns.steps, INTERNSHIP_STEP) },
        interns && { name: "Thực tập theo ngành", columns: ["Ngành", "Đăng ký", "Đủ điều kiện", "Đã xác nhận", "Hoàn thành", "Tỷ lệ có nơi (%)", "Điểm trung bình"], rows: interns.by_major.map((r) => [r.major, r.registered, r.eligible, r.confirmed, r.completed, r.placement_rate, r.average_final_score]) },
        jobs && { name: "Phễu việc làm", columns, rows: rows(jobs.steps, CAREER_STEP) },
        jobs && { name: "Việc làm theo ngành", columns: ["Ngành", "Có hồ sơ", "Ứng tuyển", "Phỏng vấn", "Offer", "Được tuyển", "Tỷ lệ được tuyển (%)"], rows: jobs.by_major.map((r) => [r.major, r.students_with_profile, r.applied, r.interviewed, r.offered, r.hired, r.hire_rate]) },
        leads && { name: "Phễu tuyển sinh", columns, rows: rows(leads.steps, ADMISSION_STEP) },
        leads && { name: "Đợt tuyển sinh", columns: ["Đợt", "Năm", "Chỉ tiêu", "Hồ sơ", "Trúng tuyển", "Nhập học", "Đạt chỉ tiêu (%)"], rows: leads.by_cycle.map((r) => [r.name, r.year, r.quota, r.applications, r.admitted, r.enrolled, r.quota_fill_rate]) },
      ].filter((s): s is Exclude<typeof s, undefined> => !!s);
      if (!sheets.length) throw new Error("Chưa tải được số liệu. Hãy thử lại.");
      await exportWorkbook(`thong-ke-truong_${filters.from}_${filters.to}`, sheets);
    } catch (e) { toast({ title: "Không xuất được tệp", description: e instanceof Error ? e.message : undefined, variant: "destructive" }); }
  }
  const search = new URLSearchParams(window.location.search);
  const term = search.get("dot") || undefined;
  const internships = useReport<InternshipReport>(source, "internships", { ...span, term_id: term }, tab === "thuc-tap" || tab === "trao-doi");
  const careers = useReport<CareerReport>(source, "careers", { ...span, basis: filters.basis }, tab === "viec-lam" || tab === "trao-doi");
  const admissions = useReport<AdmissionReport>(source, "admissions", span, tab === "tuyen-sinh" || tab === "trao-doi");

  return (
    <div className="mx-auto max-w-[1400px]">
      {back && <Link href={`${back.href}&${periodQuery}`} className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-slate-600 print:hidden hover:text-slate-900"><ArrowLeft className="h-4 w-4" />{back.label}</Link>}
      <PageTitle title={back ? options.data?.company.name ?? "Thống kê trường" : "Thống kê của trường"} subtitle={back ? undefined : name}
        actions={!admissionsOnly && <Button variant="outline" size="sm" className="print:hidden" onClick={() => void download()}><Download className="mr-1.5 h-4 w-4" />Xuất Excel</Button>} />
      <FilterBar state={state} bySource={false}>
        {tab === "thuc-tap" && !!options.data?.terms.length && <select aria-label="Đợt thực tập" className={`${inputClass} !w-auto max-w-[260px]`} value={term ?? ""} onChange={(e) => set({ dot: e.target.value })}>
          <option value="">Mọi đợt, theo ngày đăng ký</option>{options.data.terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>}
        {!admissionsOnly && <SavedReports source={source} />}
      </FilterBar>
      <Tabs tabs={tabs} value={tab} onChange={(key) => set({ muc: key === tabs[0]![0] ? undefined : key })} />
      {tab === "vai-tro" && <SchoolDashboard source={source} filters={filters} state={state} admissionsOnly={admissionsOnly} name={back ? undefined : name} />}
      {tab === "tong-quan" && <OverviewTab source={source} filters={filters} open={(muc) => set({ muc })} />}
      {tab === "trao-doi" && partnerId && (
        <Discussion filters={filters}>
          <Headlines source={source} filters={filters} />
          <Loaded query={internships}>{(d) => <Card title="Phễu thực tập" hint="Các đăng ký gửi trong kỳ, tính đến hôm nay."><FunnelChart steps={d.steps} labels={INTERNSHIP_STEP} base="số đăng ký" title="Phễu thực tập" /></Card>}</Loaded>
          <Loaded query={careers}>{(d) => <Card title="Phễu việc làm" hint="Mỗi sinh viên đếm một lần ở mỗi bước, chỉ gồm việc làm trên C-Co."><FunnelChart steps={d.steps} labels={CAREER_STEP} base="số có hồ sơ" title="Phễu việc làm" /></Card>}</Loaded>
          <Loaded query={admissions}>{(d) => <Card title="Phễu tư vấn tuyển sinh"><FunnelChart steps={d.steps} labels={ADMISSION_STEP} base="số câu hỏi" title="Phễu tư vấn tuyển sinh" /></Card>}</Loaded>
          <SchoolBenchmark schoolId={partnerId} filters={filters} />
          <Loaded query={careers}>{(d) => <CareerChart d={d} />}</Loaded>
          <Loaded query={internships}>{(d) => <HostsChart d={d} />}</Loaded>
        </Discussion>)}
      {tab === "thuc-tap" && <Loaded query={internships}>{(d) => <InternshipsTab d={d} wholeTerm={!!term} />}</Loaded>}
      {tab === "viec-lam" && <div className="space-y-4"><BasisSwitch state={state} /><Loaded query={careers}>{(d) => <CareersTab d={d} />}</Loaded></div>}
      {tab === "tot-nghiep" && <div className="space-y-4"><OutcomesTab source={source} state={state} record={!back && <Button asChild size="sm" variant="outline"><Link href={`${SCHOOL_ADMIN_ROUTES.careerOutcomes}?muc=tot-nghiep`}>Ghi kết quả</Link></Button>} /></div>}
      {tab === "tuyen-sinh" && <Loaded query={admissions}>{(d) => <AdmissionsTab d={d} />}</Loaded>}
      {tab === "tin" && <PostingsTab source={source} filters={filters} base={base} periodQuery={periodQuery} />}
      {tab === "trang" && <SchoolPageViews source={source} filters={filters} />}
      {tab === "muc-tieu" && <TargetsTab source={source} />}
      {tab === "su-kien" && <EventsTab source={source} filters={filters} />}
    </div>
  );
}

/** The few figures to open a conversation with. */
function Headlines({ source, filters }: { source: Source; filters: Filters }) {
  const query = useReport<SchoolOverview>(source, "overview", { from: filters.from, to: filters.to });
  return <Loaded query={query}>{(d) => <Card title="Kết quả chính" hint={`So với kỳ trước, ${day(d.previous_period.from)} – ${day(d.previous_period.to)}.`}><Stats columns="sm:grid-cols-3 print:grid-cols-3" items={[
    { label: "Sinh viên có hồ sơ trên C-Co", value: d.students.students_with_profile, note: "tính đến lúc này" }, { label: "Đăng ký thực tập", value: d.internships.registered, before: d.previous.internships.registered }, { label: "Có nơi thực tập, đã xác nhận", value: d.internships.confirmed, before: d.previous.internships.confirmed },
    { label: "Sinh viên ứng tuyển việc làm", value: d.careers.applied, before: d.previous.careers.applied }, { label: "Sinh viên được tuyển", value: d.careers.hired, before: d.previous.careers.hired }, { label: "Câu hỏi tuyển sinh", value: d.admissions.inquiries, before: d.previous.admissions.inquiries },
  ]} /></Card>}</Loaded>;
}
const CareerChart = ({ d }: { d: CareerReport }) => <RankedChart title="Việc làm theo ngành" rows={d.by_major} item={(r) => ({ key: r.major, label: r.major })} measures={[
  { key: "applied", label: "Sinh viên ứng tuyển", unit: "sinh viên ứng tuyển", value: (r) => r.applied }, { key: "interviewed", label: "Được mời phỏng vấn", unit: "sinh viên", value: (r) => r.interviewed }, { key: "hired", label: "Được tuyển", unit: "sinh viên được tuyển", value: (r) => r.hired }]} />;
const HostsChart = ({ d }: { d: InternshipReport }) => <RankedChart title="Doanh nghiệp tiếp nhận thực tập" rows={d.by_company} item={(r) => ({ key: String(r.company_id ?? r.name), label: r.name })} measures={[
  { key: "confirmed", label: "Đã xác nhận", unit: "sinh viên đã xác nhận", value: (r) => r.confirmed }, { key: "found_place", label: "Sinh viên nhận", unit: "sinh viên", value: (r) => r.found_place }, { key: "completed", label: "Hoàn thành", unit: "sinh viên hoàn thành", value: (r) => r.completed }]} />;
const MajorsChart = ({ d }: { d: InternshipReport }) => <RankedChart title="Thực tập theo ngành" rows={d.by_major} item={(r) => ({ key: r.major, label: r.major })} measures={[
  { key: "registered", label: "Đăng ký", unit: "đăng ký", value: (r) => r.registered }, { key: "confirmed", label: "Đã xác nhận", unit: "sinh viên đã xác nhận", value: (r) => r.confirmed }, { key: "completed", label: "Hoàn thành", unit: "sinh viên hoàn thành", value: (r) => r.completed }]} />;
const INQUIRY_MEASURES = [{ key: "inquiries", label: "Câu hỏi", unit: "câu hỏi", value: (r: Admissions) => r.inquiries }, { key: "applied", label: "Nộp hồ sơ", unit: "người nộp hồ sơ", value: (r: Admissions) => r.applied }, { key: "enrolled", label: "Nhập học", unit: "người nhập học", value: (r: Admissions) => r.enrolled }];

function OverviewTab({ source, filters, open }: { source: Source; filters: Filters; open: (tab: string) => void }) {
  const query = useReport<SchoolOverview>(source, "overview", { from: filters.from, to: filters.to });
  const more = (tab: string) => <button type="button" onClick={() => open(tab)} className="text-xs font-semibold text-[#bd1e46] hover:underline">Xem chi tiết</button>;
  return (
    <Loaded query={query}>{(d) => <>
      <p className="text-sm text-slate-600">Kỳ trước để so sánh: {day(d.previous_period.from)} – {day(d.previous_period.to)}.</p>
      <Card title="Sinh viên" hint="Tính đến lúc này."><Stats items={[
        { label: "Sinh viên trường đã khai", value: d.students.total_students }, { label: "Đã kích hoạt tài khoản", value: d.students.activated_students, note: d.students.activation_rate == null ? undefined : `${pct(d.students.activation_rate)} số sinh viên đã khai` },
        { label: "Có hồ sơ trên C-Co", value: d.students.students_with_profile, note: "gồm người tự khai học tại trường" }, { label: "Chờ xác thực học vấn", value: d.students.pending_verifications },
      ]} /></Card>
      <Card title="Thực tập" hint="Theo các đăng ký gửi trong kỳ, tính đến hôm nay." action={more("thuc-tap")}><Stats items={[
        { label: "Đăng ký thực tập", value: d.internships.registered, before: d.previous.internships.registered }, { label: "Có nơi, đã xác nhận", value: d.internships.confirmed, before: d.previous.internships.confirmed },
        { label: "Tỷ lệ có nơi thực tập", value: d.internships.placement_rate, text: pct(d.internships.placement_rate) }, { label: "Chưa có nơi", value: d.internships.unplaced },
      ]} /></Card>
      <Card title="Việc làm sinh viên" hint="Việc làm ứng tuyển qua C-Co, phát sinh trong kỳ. Không phải kết quả khảo sát toàn khóa." action={more("viec-lam")}><Stats items={[
        { label: "Sinh viên ứng tuyển", value: d.careers.applied, before: d.previous.careers.applied }, { label: "Được mời phỏng vấn", value: d.careers.interviewed, before: d.previous.careers.interviewed },
        { label: "Được tuyển", value: d.careers.hired, before: d.previous.careers.hired }, { label: "Đã đi làm", value: d.careers.started, before: d.previous.careers.started },
      ]} /></Card>
      <Card title="Tuyển sinh" hint="Theo các câu hỏi tư vấn nhận trong kỳ." action={more("tuyen-sinh")}><Stats items={[
        { label: "Câu hỏi tư vấn", value: d.admissions.inquiries, before: d.previous.admissions.inquiries }, { label: "Đã liên hệ", value: d.admissions.contacted, before: d.previous.admissions.contacted },
        { label: "Nộp hồ sơ", value: d.admissions.applied, before: d.previous.admissions.applied }, { label: "Nhập học", value: d.admissions.enrolled, before: d.previous.admissions.enrolled },
      ]} /></Card>
      <Card title="Tin tuyển dụng và sự kiện của trường" hint="Phát sinh trong kỳ." action={more("tin")}><Stats items={[
        { label: "Lượt xem tin", value: d.postings.total_views }, { label: "Hồ sơ nộp vào tin của trường", value: d.postings.total_applications, before: d.previous.postings.total_applications },
        { label: "Sự kiện diễn ra", value: d.events.events, before: d.previous.events.events }, { label: "Lượt đăng ký sự kiện", value: d.events.registrations, before: d.previous.events.registrations },
      ]} /></Card>
    </>}</Loaded>
  );
}

function InternshipsTab({ d, wholeTerm }: { d: InternshipReport; wholeTerm: boolean }) {
  const t = d.totals;
  const columns = [
    { label: "Đăng ký", value: (r: Internships) => num(r.registered) }, { label: "Đủ điều kiện", value: (r: Internships) => num(r.eligible) }, { label: "Đã xác nhận", value: (r: Internships) => num(r.confirmed) }, { label: "Chưa có nơi", value: (r: Internships) => num(r.unplaced) },
    { label: "Hoàn thành", value: (r: Internships) => num(r.completed) }, { label: "Tỷ lệ có nơi", value: (r: Internships) => pct(r.placement_rate) }, { label: "Điểm trung bình", value: (r: Internships) => num(r.average_final_score) },
  ];
  return (
    <>
      <Card title="Phễu thực tập" hint={wholeTerm ? "Mọi đăng ký của đợt đã chọn, không phụ thuộc kỳ thống kê. Tính đến hôm nay." : "Các đăng ký gửi trong kỳ, tính đến hôm nay."}><FunnelChart steps={d.steps} labels={INTERNSHIP_STEP} base="số đăng ký" title="Phễu thực tập" /></Card>
      <Card title="Chất lượng và tiến độ"><Stats items={[
        { label: "Tỷ lệ có nơi thực tập", value: t.placement_rate, text: pct(t.placement_rate), note: "đã xác nhận ÷ đủ điều kiện" }, { label: "Tỷ lệ hoàn thành", value: t.completion_rate, text: pct(t.completion_rate), note: "đã có điểm ÷ đã xác nhận" },
        { label: "Thời gian tìm được nơi", value: t.average_days_to_place, text: days(t.average_days_to_place), note: "từ đăng ký đến khi ba bên xác nhận" }, { label: "Điểm thực tập trung bình", value: t.average_final_score, note: "điểm đã công bố" },
        { label: "Điểm doanh nghiệp chấm", value: t.average_company_score }, { label: "Doanh nghiệp muốn tuyển", value: t.recommendation_rate, text: pct(t.recommendation_rate), note: "đề xuất tuyển ÷ số phiếu đánh giá" },
        { label: "Được nơi thực tập tuyển", value: t.hired_by_host, note: t.retention_rate == null ? undefined : `${pct(t.retention_rate)} số đã xác nhận` }, { label: "Phụ cấp trung bình", value: t.average_stipend, text: vnd(t.average_stipend), note: "mỗi tháng, nơi có phụ cấp" },
        { label: "Chờ kiểm tra điều kiện", value: t.awaiting_check }, { label: "Không đủ điều kiện", value: t.ineligible }, { label: "Đã rút đăng ký", value: t.withdrawn }, { label: "Chỉ tiêu doanh nghiệp nhận", value: t.offered_slots, note: `${num(t.offering_companies)} doanh nghiệp` },
      ]} /></Card>
      <div className="grid gap-4 lg:grid-cols-2"><MajorsChart d={d} /><HostsChart d={d} /></div>
      <Card title="Theo ngành"><DataTable rows={d.by_major} rowKey={(r) => r.major} columns={[{ label: "Ngành", value: (r) => strong(r.major) }, ...columns]} /></Card>
      <Card title="Theo đợt"><DataTable rows={d.by_term} rowKey={(r) => r.term_id} columns={[{ label: "Đợt thực tập", value: (r) => strong(r.name) }, ...columns]} /></Card>
      <Card title="Theo cách tìm nơi thực tập"><DataTable rows={d.by_route} rowKey={(r) => r.route} columns={[{ label: "Cách tìm", value: (r) => strong(ROUTE[r.route] ?? r.route) }, ...columns]} /></Card>
      <Card title="Doanh nghiệp tiếp nhận"><DataTable rows={d.by_company} rowKey={(r) => r.company_id ?? r.name} columns={[
        { label: "Doanh nghiệp", value: (r) => strong(r.name) }, { label: "Sinh viên", value: (r) => num(r.found_place) }, { label: "Đã xác nhận", value: (r) => num(r.confirmed) }, { label: "Hoàn thành", value: (r) => num(r.completed) },
        { label: "Điểm chấm trung bình", value: (r) => num(r.average_company_score) }, { label: "Đề xuất tuyển", value: (r) => num(r.recommended) },
      ]} /></Card>
    </>
  );
}

function CareersTab({ d }: { d: CareerReport }) {
  const t = d.totals;
  const columns = [
    { label: "Ứng tuyển", value: (r: Careers) => num(r.applied) }, { label: "Phỏng vấn", value: (r: Careers) => num(r.interviewed) }, { label: "Offer", value: (r: Careers) => num(r.offered) },
    { label: "Được tuyển", value: (r: Careers) => num(r.hired) }, { label: "Đã đi làm", value: (r: Careers) => num(r.started) }, { label: "Tỷ lệ được tuyển", value: (r: Careers) => pct(r.hire_rate) },
  ];
  return (
    <>
      <Card title="Phễu việc làm" hint="Mỗi sinh viên đếm một lần ở mỗi bước. Chỉ gồm tin việc làm trên C-Co, không gồm thực tập và việc tìm được bên ngoài."><FunnelChart steps={d.steps} labels={CAREER_STEP} base="số có hồ sơ" title="Phễu việc làm" /></Card>
      <Card title="Mức độ ứng tuyển"><Stats items={[
        { label: "Tỷ lệ được tuyển", value: t.hire_rate, text: pct(t.hire_rate), note: "sinh viên được tuyển ÷ sinh viên ứng tuyển" }, { label: "Tổng hồ sơ đã nộp", value: t.applications },
        { label: "Hồ sơ mỗi sinh viên", value: t.applications_per_applicant }, { label: "Thời gian được tuyển", value: t.average_time_to_hire, text: days(t.average_time_to_hire), note: "từ lúc nộp hồ sơ" },
      ]} /></Card>
      <CareerChart d={d} />
      <Card title="Theo ngành"><DataTable rows={d.by_major} rowKey={(r) => r.major} columns={[{ label: "Ngành", value: (r) => strong(r.major) }, { label: "Có hồ sơ", value: (r) => num(r.students_with_profile) }, ...columns]} /></Card>
      <Card title="Theo năm tốt nghiệp"><DataTable rows={d.by_graduation_year} rowKey={(r) => r.graduation_year ?? 0} columns={[{ label: "Năm tốt nghiệp", value: (r) => strong(r.graduation_year ?? "Chưa khai") }, ...columns]} /></Card>
      <Card title="Doanh nghiệp tuyển sinh viên của trường"><DataTable rows={d.by_company} rowKey={(r) => r.company_id} columns={[{ label: "Doanh nghiệp", value: (r) => strong(r.name) }, { label: "Hồ sơ", value: (r) => num(r.applications) }, ...columns]} /></Card>
    </>
  );
}

function AdmissionsTab({ d }: { d: AdmissionReport }) {
  const t = d.totals;
  const columns = [
    { label: "Câu hỏi", value: (r: Admissions) => num(r.inquiries) }, { label: "Đã liên hệ", value: (r: Admissions) => num(r.contacted) }, { label: "Nộp hồ sơ", value: (r: Admissions) => num(r.applied) },
    { label: "Trúng tuyển", value: (r: Admissions) => num(r.admitted) }, { label: "Nhập học", value: (r: Admissions) => num(r.enrolled) }, { label: "Tỷ lệ nhập học", value: (r: Admissions) => pct(r.enrollment_rate) },
  ];
  return (
    <>
      <Card title="Phễu tư vấn tuyển sinh" hint="Người gửi câu hỏi trong kỳ đã đi tới bước nào. Người bỏ cuộc vẫn được tính ở các bước đã qua."><FunnelChart steps={d.steps} labels={ADMISSION_STEP} base="số câu hỏi" title="Phễu tư vấn tuyển sinh" /></Card>
      <Card title="Chất lượng tư vấn"><Stats items={[
        { label: "Đang chờ liên hệ", value: t.waiting_now, note: "tính đến lúc này" }, { label: "Đã trả lời trên C-Co", value: t.replied }, { label: "Thời gian trả lời", value: t.average_reply_hours, text: t.average_reply_hours == null ? undefined : `${num(t.average_reply_hours)} giờ`, note: "trung bình" },
        { label: "Tỷ lệ đã liên hệ", value: t.contact_rate, text: pct(t.contact_rate) }, { label: "Đã hẹn tư vấn", value: t.appointment }, { label: "Tỷ lệ nộp hồ sơ", value: t.application_rate, text: pct(t.application_rate) }, { label: "Tỷ lệ nhập học", value: t.enrollment_rate, text: pct(t.enrollment_rate) }, { label: "Bỏ cuộc", value: t.dropped },
      ]} /></Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <RankedChart title="Nguồn câu hỏi" rows={d.by_source} measures={INQUIRY_MEASURES} item={(r) => ({ key: r.source, label: INQUIRY_SOURCE[r.source] ?? r.source })} />
        <RankedChart title="Ngành được hỏi nhiều" rows={d.by_program} measures={INQUIRY_MEASURES} item={(r) => ({ key: r.program, label: r.program })} />
      </div>
      <Card title="Câu hỏi đến từ đâu"><DataTable rows={d.by_source} rowKey={(r) => r.source} columns={[{ label: "Nguồn", value: (r) => strong(INQUIRY_SOURCE[r.source] ?? r.source) }, ...columns]} /></Card>
      <Card title="Ngành được quan tâm" hint="Một câu hỏi có thể chọn tới 3 ngành."><DataTable rows={d.by_program} rowKey={(r) => r.program} columns={[{ label: "Ngành", value: (r) => strong(r.program) }, ...columns]} /></Card>
      <Card title="Hồ sơ xét tuyển theo đợt" hint="Từ hồ sơ xét tuyển trường đã nhập vào hệ thống, nộp trong kỳ."><DataTable rows={d.by_cycle} rowKey={(r) => r.id} empty="Trường chưa tạo đợt tuyển sinh" columns={[
        { label: "Đợt", value: (r) => <>{strong(r.name)}<span className="block text-xs text-slate-500">{r.year}</span></> }, { label: "Chỉ tiêu", value: (r) => num(r.quota) }, { label: "Hồ sơ", value: (r) => num(r.applications) }, { label: "Trúng tuyển", value: (r) => num(r.admitted) },
        { label: "Nhập học", value: (r) => num(r.enrolled) }, { label: "Tỷ lệ trúng tuyển", value: (r) => pct(r.admission_rate) }, { label: "Đạt chỉ tiêu", value: (r) => pct(r.quota_fill_rate) },
      ]} /></Card>
    </>
  );
}

function PostingsTab({ source, filters, base, periodQuery }: { source: Source; filters: Filters; base: string; periodQuery: string }) {
  const own = { ...source, root: `${source.root}/recruitment` };
  const span = { from: filters.from, to: filters.to };
  const overview = useReport<Overview>(own, "overview", span);
  const jobs = useReport<Head & { items: JobRow[] }>(own, "jobs", span);
  return (
    <>
      <Loaded query={jobs}>{(d) => <><TrackingNote head={d} /><Card title="Tin tuyển dụng và thực tập do trường đăng" hint="Cách tính giống thống kê của doanh nghiệp." action={<Button asChild size="sm" variant="outline"><Link href={`${base}/jobs?${periodQuery}`}>Phễu, tỷ lệ và đối soát</Link></Button>}>
        <JobsTable jobs={d.items} link={(j, text) => <Link href={`${base}/jobs/${j.job_id}?${periodQuery}`} className="hover:underline">{text}</Link>} /></Card></>}</Loaded>
      <div className="mt-4"><Loaded query={overview}>{(d) => <PeriodStats data={d} />}</Loaded></div>
    </>
  );
}

function EventsTab({ source, filters }: { source: Source; filters: Filters }) {
  const query = useReport<EventReport>(source, "activities", { from: filters.from, to: filters.to });
  return (
    <Loaded query={query}>{(d) => <>
      <Card title="Sự kiện của trường"><Stats columns="sm:grid-cols-3" items={[
        { label: "Sự kiện diễn ra", value: d.totals.events }, { label: "Lượt đăng ký mới", value: d.totals.registrations }, { label: "Người đăng ký", value: d.totals.registrants },
        { label: "Lấp đầy chỗ", value: d.totals.fill_rate, text: pct(d.totals.fill_rate), note: "sự kiện có giới hạn chỗ" }, { label: "Người đến dự", value: d.totals.attended, note: d.totals.attended == null ? "điểm danh ở mục Sự kiện, danh sách đăng ký" : `ở ${num(d.totals.checked_events)} sự kiện có điểm danh` }, { label: "Tỷ lệ đến dự", value: d.totals.attendance_rate, text: pct(d.totals.attendance_rate), note: "đến dự ÷ đăng ký, chỉ sự kiện có điểm danh" },
      ]} /></Card>
      <Card title="Từng sự kiện"><DataTable rows={d.items} rowKey={(e) => e.event_id} empty="Không có sự kiện nào diễn ra trong kỳ này" columns={[
        { label: "Sự kiện", value: (e) => <>{strong(e.title)}<span className="block text-xs text-slate-500">{EVENT_TYPE[e.event_type] ?? e.event_type}</span></> },
        { label: "Ngày", left: true, value: (e) => new Date(e.starts_at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) }, { label: "Đăng ký", value: (e) => num(e.registrations) }, { label: "Số chỗ", value: (e) => num(e.capacity) }, { label: "Lấp đầy", value: (e) => pct(e.fill_rate) }, { label: "Đến dự", value: (e) => num(e.attended) }, { label: "Tỷ lệ đến dự", value: (e) => pct(e.attendance_rate) },
      ]} /></Card>
    </>}</Loaded>
  );
}
