/** Thị trường nhân lực, nguồn ứng viên, người tuyển dụng, marketing, ba chỉ số tổng hợp và báo cáo đã lưu (phần G). */
import { useState, type FormEvent } from "react";
import { useLocation, useSearch } from "wouter";
import { Bookmark, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Field, LEVEL_LABEL, inputClass } from "../shared";
import { Loaded } from "./CompanyReport";
import { REGION_LABEL, million } from "./DimensionReport";
import { Donut, GroupBars } from "./charts";
import { SOURCE_LABEL, day, num, pct, today, useReport, vnd, type DimensionFilters, type Filters, type Source } from "./data";
import { SinceNote, Two, rateItem } from "./growth";
import {
  DEGREE, EXPERIENCE, INDEX, INDEX_PART, MARKET_BY, MATCH_BAND, useListActions, type Acquisition, type Balance, type Channel, type Indexes, type Market, type MarketBy, type MarketGroup, type MarketingCost, type Recruiters, type SavedReport, type Skills, type Talent,
} from "./market-data";
import { BarList, Card, DataTable, NoData, RankedChart, Stats, TrendChart, type FilterState } from "./parts";

const span = (f: Filters) => ({ from: f.from, to: f.to });
const signed = (n: number | null) => (n == null ? "–" : `${n > 0 ? "+" : ""}${pct(n)}`);

// ── Thị trường ──
const nameOf = (by: MarketBy, g: MarketGroup) => g.name ?? (by === "region" ? REGION_LABEL[g.key] : by === "level" ? LEVEL_LABEL[g.key as keyof typeof LEVEL_LABEL] : undefined) ?? "Khác";
export function MarketTab({ source, about, state }: { source: Source; about: DimensionFilters; state: FilterState }) {
  const by = (Object.keys(MARKET_BY) as MarketBy[]).find((k) => k === state.get("theo")) ?? "job_industry";
  const narrowed = { job_industry_id: about.job_industry_id, level: about.level, job_province_id: about.job_province_id, region: about.region };
  const query = useReport<Market>(source, "market/balance", { ...narrowed, by }), skills = useReport<Skills>(source, "market/skills", narrowed);
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Số liệu là tình hình lúc này, không theo kỳ. Ứng viên tiếp cận được là người đang mở tìm việc, không ẩn hồ sơ và có dùng C-Co trong 30 ngày.</p>
      <Loaded query={query}>{(d) => { const r = d.rules, first = MARKET_BY[d.by]; return <>
        {d.total ? <MarketStats t={d.total} r={r} /> : <Card title="Cung và cầu"><p className="text-sm text-slate-600">Với bộ lọc này có chưa đến {r.min_employers} đơn vị đăng tin, nên số liệu không hiện để giữ kín kế hoạch tuyển của họ. Hãy chọn nhóm rộng hơn.</p></Card>}
        <Card title="Xem theo" action={<select aria-label="Chia thị trường theo" className={`${inputClass} !w-auto`} value={d.by} onChange={(e) => state.set({ theo: e.target.value })}>{Object.entries(MARKET_BY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}>
          <p className="text-sm text-slate-600">Một người có thể tìm việc ở nhiều ngành hoặc nhiều tỉnh, nên cộng các nhóm lại có thể lớn hơn tổng số ứng viên.{d.hidden_groups > 0 && ` Có ${num(d.hidden_groups)} nhóm không hiện vì chưa đến ${r.min_employers} đơn vị đăng tin.`}</p></Card>
        <Two>
          <GroupBars title={`Chỗ tuyển và ứng viên theo ${first.toLowerCase()}`} first={first} rows={d.items.map((g) => ({ label: nameOf(d.by, g), openings: g.openings, reachable_candidates: g.reachable_candidates }))} series={[{ key: "openings", label: "Chỗ cần tuyển" }, { key: "reachable_candidates", label: "Ứng viên tiếp cận được" }]} empty="Chưa có tin hoặc ứng viên nào" />
          <RankedChart title="Nơi khó tuyển nhất" hint={`Chỉ số cạnh tranh từ 0 đến 100, càng cao càng khó tuyển; 50 là một ứng viên cho mỗi chỗ. Cần ít nhất ${r.min_openings} chỗ và ${r.min_candidates} ứng viên.`} rows={d.items} item={(g) => ({ key: g.key, label: nameOf(d.by, g) })} empty="Chưa nhóm nào đủ số lượng để tính" measures={[{ key: "competition", label: "Chỉ số cạnh tranh", unit: "điểm", value: (g) => g.competition ?? 0, format: num }]} />
        </Two>
        <Card title={`Cung, cầu và lương theo ${first.toLowerCase()}`} hint={`Lương theo tin cần ít nhất ${r.min_salary_jobs} tin ghi lương; lương mong muốn cần ít nhất ${r.min_salary_candidates} ứng viên.`}><DataTable rows={d.items} rowKey={(g) => g.key} empty="Chưa có tin hoặc ứng viên nào" columns={[
          { label: first, value: (g) => <span className="font-semibold text-slate-900">{nameOf(d.by, g)}</span> }, { label: "Chỗ tuyển", value: (g) => num(g.openings) }, { label: "Ứng viên", value: (g) => num(g.reachable_candidates) }, { label: "Ứng viên mỗi chỗ", value: (g) => num(g.candidates_per_opening) },
          { label: "Cạnh tranh", value: (g) => num(g.competition) }, { label: "Lương theo tin", value: (g) => million(g.salary_median) }, { label: "Lương mong muốn", value: (g) => million(g.expected_salary_median) }, { label: "Chênh lệch", value: (g) => signed(g.salary_gap) },
        ]} /></Card>
        <Two>
          <Donut title="Kinh nghiệm của ứng viên" hint="Ứng viên tiếp cận được lúc này." unit="người" keepOrder slices={d.supply.by_experience.map((x) => ({ key: x.key, label: EXPERIENCE[x.key] ?? x.key, value: x.candidates }))} empty="Chưa có ứng viên nào" />
          <Card title="Học vấn của ứng viên" hint="Bằng cao nhất ghi trong hồ sơ."><BarList items={d.supply.by_degree.map((x) => ({ key: x.key, label: DEGREE[x.key] ?? x.key, value: x.candidates }))} unit="người" empty="Chưa có ứng viên nào" /></Card>
        </Two>
      </>; }}</Loaded>
      <Loaded query={skills}>{(d) => <>
        <GroupBars title="Kỹ năng được cần nhiều nhất" hint="Số chỗ của các tin yêu cầu kỹ năng đó, cạnh số ứng viên tiếp cận được có kỹ năng." first="Kỹ năng" limit={12} rows={d.items.map((s) => ({ label: s.name, openings: s.openings, candidates: s.candidates }))} series={[{ key: "openings", label: "Chỗ cần tuyển" }, { key: "candidates", label: "Ứng viên có kỹ năng" }]} empty="Chưa có kỹ năng nào đủ số đơn vị đăng tin" />
        <Card title="Khoảng cách kỹ năng" hint="Số dương là còn thiếu người. Tối đa 50 kỹ năng."><DataTable rows={d.items} rowKey={(s) => s.slug} empty="Chưa có kỹ năng nào đủ số đơn vị đăng tin" columns={[{ label: "Kỹ năng", value: (s) => <span className="font-semibold text-slate-900">{s.name}</span> }, { label: "Tin yêu cầu", value: (s) => num(s.jobs) }, { label: "Chỗ cần tuyển", value: (s) => num(s.openings) }, { label: "Ứng viên có kỹ năng", value: (s) => num(s.candidates) }, { label: "Khoảng cách", value: (s) => `${s.gap > 0 ? "+" : ""}${num(s.gap)}` }]} /></Card>
      </>}</Loaded>
    </div>
  );
}
const MarketStats = ({ t, r }: { t: Balance; r: Market["rules"] }) => (
  <Card title="Cung và cầu"><Stats items={[
    { label: "Chỗ cần tuyển", value: t.openings, note: `${num(t.jobs)} tin đang hiển thị` }, { label: "Ứng viên tiếp cận được", value: t.reachable_candidates }, { label: "Ứng viên mỗi chỗ tuyển", value: t.candidates_per_opening },
    { label: "Chỉ số cạnh tranh", value: t.competition, note: t.competition == null ? `cần ít nhất ${r.min_openings} chỗ và ${r.min_candidates} ứng viên` : "thang 0 đến 100, càng cao càng khó tuyển" },
    { label: "Lương trung vị theo tin", value: t.salary_median, text: vnd(t.salary_median), note: `${num(t.salary_jobs)} tin ghi lương` }, { label: "Lương mong muốn trung vị", value: t.expected_salary_median, text: vnd(t.expected_salary_median), note: `${num(t.expecting_candidates)} ứng viên ghi mức mong muốn` },
    { label: "Chênh lệch kỳ vọng lương", value: t.salary_gap, text: signed(t.salary_gap), note: "mong muốn so với lương theo tin" },
  ]} /></Card>
);

// ── Nguồn ứng viên ──
export function TalentSection({ source, filters }: { source: Source; filters: Partial<Filters> & Record<string, string | undefined> }) {
  const query = useReport<Talent>(source, "talent", { ...filters, basis: undefined });
  return <Loaded query={query}>{(d) => <>
    <SinceNote recorded={d.recorded} what="Lượt tìm ứng viên và điểm phù hợp" />
    <Two>
      <Donut title="Mức phù hợp của hồ sơ" hint={`Điểm máy chấm hồ sơ với tin, chốt lúc nộp. ${d.match_scores.scored < d.match_scores.applications ? `${num(d.match_scores.applications - d.match_scores.scored)} hồ sơ trong kỳ chưa có điểm.` : ""}`} unit="hồ sơ" keepOrder slices={d.match_scores.bands.map((b) => ({ key: b.key, label: MATCH_BAND[b.key]!, value: b.applications }))} empty="Chưa có hồ sơ nào được chấm điểm trong kỳ" />
      <Card title="Tìm và gợi ý ứng viên"><Stats columns="sm:grid-cols-2" items={[
        ...(d.searches ? [{ label: "Lượt tìm ứng viên", value: d.searches.total, note: d.searches.total ? `${num(d.searches.without_result)} lượt không có kết quả` : undefined }] : []), ...(d.profiles_viewed ? [{ label: "Hồ sơ đã xem", value: d.profiles_viewed.profiles, note: `${num(d.profiles_viewed.views)} lượt mở` }] : []),
        rateItem("Tuyển được nhờ gợi ý, lời mời", d.suggested_hires, "người được tuyển"), rateItem("Người quay lại ứng tuyển", d.returning_applicants, "người ứng tuyển"),
      ]} /></Card>
    </Two>
  </>}</Loaded>;
}
const ROLE: Record<string, string> = { OWNER: "Chủ sở hữu", ADMIN: "Quản trị", RECRUITER: "Tuyển dụng", HIRING_MANAGER: "Quản lý phòng ban", VIEWER: "Chỉ xem" };
export function RecruitersTab({ source, filters }: { source: Source; filters: Filters }) {
  const query = useReport<Recruiters>(source, "recruiters", span(filters));
  return <Loaded query={query}>{(d) => <>
    <SinceNote recorded={d.recorded} what="Lượt tìm ứng viên" />
    <p className="flex gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"><Users aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />{d.only_own ? "Bạn đang xem số của riêng mình. Chủ sở hữu và quản trị của doanh nghiệp xem được cả nhóm." : "Số việc đã làm trên C-Co, không phải đánh giá chất lượng công việc. Mỗi thành viên khác chỉ xem được số của chính họ."}</p>
    {!d.only_own && <RankedChart title="Khối lượng công việc" rows={d.items} item={(r) => ({ key: String(r.user_id), label: r.full_name })} measures={[{ key: "applications", label: "Hồ sơ đã xử lý", unit: "hồ sơ", value: (r) => r.applications }, { key: "interviews", label: "Lịch phỏng vấn", unit: "lịch", value: (r) => r.interviews }, { key: "invitations", label: "Lời mời đã gửi", unit: "lời mời", value: (r) => r.invitations }, { key: "searches", label: "Lượt tìm ứng viên", unit: "lượt", value: (r) => r.searches }]} />}
    <Card title={d.only_own ? "Hoạt động của bạn" : "Hoạt động từng người"} hint="Hồ sơ đã xử lý là hồ sơ người đó đã mở, đổi bước, chấm điểm, liên hệ, ghi chú hoặc hẹn phỏng vấn."><DataTable rows={d.items} rowKey={(r) => r.user_id} columns={[
      { label: "Thành viên", value: (r) => <><span className="font-semibold text-slate-900">{r.full_name}</span><span className="block text-xs text-slate-500">{ROLE[r.role] ?? r.role}{r.last_active_on && `, dùng gần nhất ${day(r.last_active_on)}`}</span></> },
      { label: "Ngày hoạt động", value: (r) => num(r.active_days) }, { label: "Hồ sơ đã xử lý", value: (r) => num(r.applications) }, { label: "Lời mời", value: (r) => num(r.invitations) }, { label: "Lịch phỏng vấn", value: (r) => num(r.interviews) }, { label: "Lượt tìm", value: (r) => num(r.searches) },
    ]} /></Card>
  </>}</Loaded>;
}

// ── Marketing ──
export function MarketingTab({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<Acquisition>(root, "acquisition", span(filters));
  const channel = [{ label: "Lượt ghé", value: (c: Channel) => num(c.visits) }, { label: "Đăng ký", value: (c: Channel) => num(c.signups) }, { label: "Đăng ký trên lượt ghé", value: (c: Channel) => pct(c.signup_rate) }, { label: "Chi phí", value: (c: Channel) => vnd(c.cost) }, { label: "Mỗi đăng ký", value: (c: Channel) => vnd(c.cost_per_signup) }];
  return (
    <div className="space-y-4">
      <Loaded query={query}>{(d) => { const t = d.totals; return <>
        <SinceNote recorded={d.recorded} what="Lượt ghé website và nguồn đăng ký" />
        <Card title="Người đến với C-Co" hint="Một lượt ghé là một trình duyệt trong một ngày từ một nguồn. Không tính bot và quản trị nền tảng."><Stats columns="sm:grid-cols-3" items={[
          { label: "Lượt ghé website", value: t.visits, before: d.previous?.visits }, { label: "Tài khoản mới", value: t.signups, before: d.previous?.signups }, { label: "Đăng ký trên lượt ghé", value: t.signup_rate, text: pct(t.signup_rate), note: "chỉ tính tài khoản đã biết nguồn" },
          { label: "Chi phí marketing", value: t.cost, text: vnd(t.cost), note: t.cost == null ? "chưa nhập khoản chi nào trong kỳ" : undefined }, { label: "Chi phí mỗi đăng ký", value: t.cost_per_signup, text: vnd(t.cost_per_signup) }, rateItem("Đăng ký qua giới thiệu", t.referred, "tài khoản mới"),
        ]} /></Card>
        <Two><TrendChart title="Lượt ghé website" points={d.points} unit={d.unit} field="visits" /><TrendChart title="Tài khoản mới" points={d.points} unit={d.unit} field="signups" /></Two>
        <RankedChart title="Nguồn mang lại người dùng" rows={d.by_source} item={(c) => ({ key: c.source, label: SOURCE_LABEL[c.source] ?? c.source })} measures={[{ key: "signups", label: "Đăng ký", unit: "tài khoản", value: (c) => c.signups }, { key: "visits", label: "Lượt ghé", unit: "lượt ghé", value: (c) => c.visits }]} />
        <Card title="Theo nguồn"><DataTable rows={d.by_source} rowKey={(c) => c.source} columns={[{ label: "Nguồn", value: (c) => <span className="font-semibold text-slate-900">{SOURCE_LABEL[c.source] ?? c.source}</span> }, ...channel]} /></Card>
        <Card title="Theo chiến dịch" hint="Đọc từ utm_campaign của đường dẫn. Hãy gắn utm_source, utm_medium và utm_campaign vào mọi đường dẫn quảng cáo."><DataTable rows={d.by_campaign} rowKey={(c) => c.campaign} empty="Chưa có lượt ghé nào từ đường dẫn có utm_campaign" columns={[{ label: "Chiến dịch", value: (c) => <><span className="font-semibold text-slate-900">{c.campaign}</span><span className="block text-xs text-slate-500">{c.sources.map((s) => SOURCE_LABEL[s] ?? s).join(", ")}</span></> }, ...channel]} /></Card>
        <Card title="Hiệu quả tìm kiếm trên Google"><p className="text-sm text-slate-600">Lượt hiển thị, lượt bấm và vị trí trên Google nằm trong Google Search Console. C-Co chưa được cấp quyền đọc tài khoản đó, nên phần này chưa có số.</p></Card>
      </>; }}</Loaded>
      <MarketingCosts root={root} filters={filters} />
    </div>
  );
}
function MarketingCosts({ root, filters }: { root: Source; filters: Filters }) {
  const query = useReport<{ items: MarketingCost[] }>(root, "marketing-costs", span(filters)), actions = useListActions<Omit<MarketingCost, "id">>(root, "marketing-costs");
  const { toast } = useToast(), blank = { category: "marketing", source: "facebook", campaign: "", amount: "", spent_on: today(), note: "" }, [form, setForm] = useState(blank);
  const fail = (e: Error) => toast({ title: "Không lưu được", description: e.message, variant: "destructive" });
  function add(e: FormEvent) {
    e.preventDefault();
    const amount = Number(form.amount.replace(/\D/g, ""));
    if (!amount) { toast({ title: "Nhập số tiền", variant: "destructive" }); return; }
    actions.add.mutate({ category: form.category as MarketingCost["category"], source: form.source, campaign: form.campaign.trim(), amount, spent_on: form.spent_on, note: form.note.trim() || null }, { onSuccess: () => { setForm({ ...blank, category: form.category, source: form.source }); toast({ title: "Đã ghi khoản chi" }); }, onError: fail });
  }
  return (
    <Card title="Chi phí của C-Co trong kỳ" hint="Chi phí marketing dùng để tính chi phí mỗi đăng ký. Chi phí bán hàng chỉ dùng để tính chi phí có một khách trả phí mới.">
      <form onSubmit={add} className="mb-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-3 lg:grid-cols-4">
        <Field label="Loại"><select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="marketing">Marketing</option><option value="sales">Bán hàng</option></select></Field>
        <Field label="Nguồn"><select className={inputClass} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{Object.entries(SOURCE_LABEL).filter(([k]) => k !== "unknown").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Chiến dịch"><input className={inputClass} maxLength={100} placeholder="Giống utm_campaign" value={form.campaign} onChange={(e) => setForm({ ...form, campaign: e.target.value })} /></Field>
        <Field label="Số tiền (đồng)" required><input inputMode="numeric" className={inputClass} value={form.amount} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "").slice(0, 12)); setForm({ ...form, amount: n ? num(n) : "" }); }} /></Field>
        <Field label="Ngày chi" required><input type="date" required max={today()} className={inputClass} value={form.spent_on} onChange={(e) => setForm({ ...form, spent_on: e.target.value })} /></Field>
        <Field label="Ghi chú"><input className={inputClass} maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
        <div className="flex items-end"><Button type="submit" className="w-full" disabled={actions.add.isPending}>Ghi khoản chi</Button></div>
      </form>
      <Loaded query={query}>{(d) => <DataTable rows={d.items} rowKey={(c) => c.id} empty="Chưa ghi khoản chi nào trong kỳ này" columns={[
        { label: "Khoản chi", value: (c) => <><span className="font-semibold text-slate-900">{c.category === "sales" ? "Bán hàng" : SOURCE_LABEL[c.source] ?? c.source}{c.campaign && ` · ${c.campaign}`}</span>{c.note && <span className="block text-xs text-slate-500">{c.note}</span>}</> }, { label: "Ngày chi", value: (c) => day(c.spent_on) }, { label: "Số tiền", value: (c) => vnd(c.amount) },
        { label: "Xóa", value: (c) => <button type="button" aria-label={`Xóa khoản chi ${vnd(c.amount)} ngày ${day(c.spent_on)}`} className="text-slate-500 hover:text-red-600" onClick={() => { if (window.confirm("Xóa khoản chi này?")) actions.remove.mutate(c.id, { onError: fail }); }}><Trash2 className="h-4 w-4" /></button> },
      ]} />}</Loaded>
    </Card>
  );
}

// ── Ba chỉ số tổng hợp ──
export function IndexCards({ root, filters }: { root: Source; filters: Partial<Filters> }) {
  const query = useReport<Indexes>(root, "indexes", { from: filters.from, to: filters.to });
  return <Loaded query={query}>{(d) => <Card title="Ba chỉ số tổng hợp" hint={`Thang 0 đến 100, tính trên 12 tháng ${day(d.period.from)} – ${day(d.period.to)}. Trọng số là giả định ban đầu của C-Co, chỉ dùng nội bộ, không dùng để xếp hạng công khai.`}>
    <div className="grid gap-3 lg:grid-cols-3">{d.items.map((x) => { const missing = x.parts.filter((p) => p.value == null); return (
      <div key={x.key} className="rounded-xl border border-slate-200 p-3.5">
        <h3 className="text-sm font-bold text-slate-900">{INDEX[x.key][0]}</h3><p className="text-xs text-slate-500">{INDEX[x.key][1]}</p>
        <p className="mt-2">{x.score == null ? <NoData>Chưa đủ dữ liệu để tính điểm</NoData> : <><b className="text-3xl text-slate-900">{num(x.score)}</b><span className="text-sm text-slate-500"> trên 100</span></>}</p>
        <ul className="mt-3 space-y-2.5 text-sm">{x.parts.map((p) => { const [label, unit] = INDEX_PART[p.key] ?? [p.key, ""]; return (
          <li key={p.key}><div className="flex justify-between gap-2"><span className="text-slate-800">{label}</span><b className="shrink-0 tabular-nums text-slate-900">{num(p.value)}</b></div>
            <span aria-hidden className="mt-1 block h-2 rounded bg-slate-100"><span className="block h-full rounded bg-[#bd1e46]" style={{ width: `${p.value ?? 0}%` }} /></span>
            <span className="text-xs text-slate-500">{p.value == null ? `Mới có ${num(p.subjects)} ${unit}, cần ít nhất ${d.min_subjects}` : `Trọng số ${num(p.used_weight || p.weight * 100)}%, tính trên ${num(p.subjects)} ${unit}`}</span></li>); })}</ul>
        {x.reweighted && <p className="mt-2 text-xs text-slate-600">Thiếu “{INDEX_PART[missing[0]!.key]?.[0]}”, nên trọng số được chia lại cho các phần còn lại.</p>}
      </div>); })}</div>
    <p className="mt-3 text-xs text-slate-500">Tốc độ lấp đầy lấy mốc {d.fill_target_days} ngày là đúng hạn.</p>
  </Card>}</Loaded>;
}

// ── Báo cáo đã lưu ──
/** Keeps the address of the report on screen: its tab, period and filters. */
export function SavedReports({ source }: { source: Source }) {
  const search = useSearch(), [path, navigate] = useLocation(), { toast } = useToast();
  const query = useReport<{ can_save: boolean; items: SavedReport[] }>(source, "reports", {}), actions = useListActions<{ name: string; query: string; shared: boolean }>(source, "reports");
  const [open, setOpen] = useState(false), [name, setName] = useState(""), [shared, setShared] = useState(false);
  if (!query.data?.can_save) return null;
  const fail = (e: Error) => toast({ title: "Không lưu được báo cáo", description: e.message, variant: "destructive" });
  function save(e: FormEvent) {
    e.preventDefault();
    actions.add.mutate({ name: name.trim(), query: search, shared }, { onSuccess: () => { setName(""); setShared(false); toast({ title: "Đã lưu báo cáo" }); }, onError: fail });
  }
  return (
    <div className="relative print:hidden" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <Button type="button" size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}><Bookmark className="mr-1.5 h-4 w-4" />Báo cáo đã lưu{query.data.items.length ? ` (${num(query.data.items.length)})` : ""}</Button>
      {open && <div className="absolute left-0 top-full z-20 mt-1 w-[calc(100vw-2.5rem)] max-w-sm rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg">
        {query.data.items.length ? <ul className="mb-3 max-h-60 space-y-1 overflow-y-auto">{query.data.items.map((r) => (
          <li key={r.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50">
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { setOpen(false); navigate(`${path}${r.query ? `?${r.query}` : ""}`); }}><span className="block break-words font-semibold text-slate-900">{r.name}</span>{r.shared && <span className="block text-xs text-slate-500">{r.own ? "Bạn chia sẻ với cả nhóm" : `${r.owner_name} chia sẻ`}</span>}</button>
            {r.can_delete && <button type="button" aria-label={`Xóa báo cáo ${r.name}`} className="shrink-0 text-slate-500 hover:text-red-600" onClick={() => { if (window.confirm(`Xóa báo cáo “${r.name}”?`)) actions.remove.mutate(r.id, { onError: fail }); }}><Trash2 className="h-4 w-4" /></button>}
          </li>))}</ul> : <p className="mb-3 text-slate-600">Chưa lưu báo cáo nào.</p>}
        <form onSubmit={save} className="space-y-2 border-t border-slate-200 pt-3">
          <Field label="Lưu màn hình và bộ lọc đang xem"><input className={inputClass} required minLength={2} maxLength={80} placeholder="Tên báo cáo" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <label className="flex items-center gap-2 text-slate-700"><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />Chia sẻ với những người cùng quản lý</label>
          <Button type="submit" size="sm" disabled={actions.add.isPending}>Lưu báo cáo</Button>
        </form>
      </div>}
    </div>
  );
}
