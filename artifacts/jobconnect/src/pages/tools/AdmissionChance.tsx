import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, ExternalLink, Search } from "lucide-react";
import { getListSchoolsQueryKey, listAdmissionScores, useListSchools, type AdmissionScore } from "@workspace/api-client-react";
import { CUTOFF_SCHOOLS, CUTOFF_YEAR } from "@/data/admission-cutoffs/2026";
import {
  buildTriples, canPair, coreSubjects, CUTOFF_PROGRAMS, ELECTIVES, examAverageNeeded, fieldMayNeedAptitude, formatScore, graduation, GROUP_POINTS,
  matchProgram, parseScore, plain, REGION_POINTS, SUBJECT_LABELS, type CutoffProgram, type ExamScores, type Level, type Match, type PriorityGroup, type Region, type Subject,
} from "@/lib/tools/admission";
import { Article, Card, Notice, ToolPage } from "./ToolLayout";

const field = "mt-1 h-11 w-full rounded-md border border-[#dfe2e9] bg-white px-3 text-[15px] text-[#172235] outline-none focus:border-[#bd1e46] focus:ring-2 focus:ring-[#bd1e46]/15 aria-[invalid=true]:border-[#c0392b]";
const labelClass = "block text-xs font-semibold text-[#39445a]";
const PAGE = 20;

const LEVELS: Record<Level, { label: string; hint: string; chip: string }> = {
  high: { label: "Khả năng cao", hint: "Hơn điểm chuẩn từ 1,5 điểm", chip: "bg-[#e6f5ec] text-[#176a3a]" },
  fit: { label: "Vừa sức", hint: "Bằng hoặc hơn dưới 1,5 điểm", chip: "bg-[#e8f0fd] text-[#1d4f9e]" },
  reach: { label: "Thử sức", hint: "Thiếu không quá 1,5 điểm", chip: "bg-[#fff3dc] text-[#83560a]" },
  hard: { label: "Khó đậu", hint: "Thiếu hơn 1,5 điểm", chip: "bg-[#f0f1f4] text-[#4a556b]" },
};

type Form = {
  toan: string; van: string; s1: Subject; e1: string; s2: Subject; e2: string;
  region: Region; group: PriorityGroup; g10: string; g11: string; g12: string; bonus: string; gradPriority: string;
};
const EMPTY: Form = { toan: "", van: "", s1: "li", e1: "", s2: "anh", e2: "", region: "KV3", group: "none", g10: "", g11: "", g12: "", bonus: "0", gradPriority: "0" };
const EXAMPLE: Form = { ...EMPTY, toan: "7,5", van: "7", e1: "7,25", e2: "6,5", region: "KV2", g10: "7,4", g11: "7,8", g12: "8,1" };

/** Điểm chuẩn trường đã nhập và được duyệt trên hệ thống. Lỗi mạng thì công cụ vẫn chạy với bảng có sẵn. */
async function fetchPublishedCutoffs(): Promise<AdmissionScore[]> {
  const rows: AdmissionScore[] = [];
  for (let page = 1; page <= 20; page++) {
    const result = await listAdmissionScores({ type: "CUTOFF", methodCode: "THPT", page, limit: 100 });
    rows.push(...result.data);
    if (rows.length >= result.total || result.data.length === 0) break;
  }
  return rows;
}

function usePrograms(): { programs: CutoffProgram[]; schoolIds: Map<string, number> } {
  const schools = useListSchools({}, { query: { queryKey: getListSchoolsQueryKey({}) } });
  const live = useQuery({ queryKey: ["admission-chance", "published-cutoffs"], queryFn: fetchPublishedCutoffs, staleTime: 5 * 60_000, retry: 1 });
  return useMemo(() => {
    const schoolIds = new Map<string, number>();
    const byId = new Map((schools.data ?? []).map((s) => [s.id, s]));
    for (const s of schools.data ?? []) if (s.code) schoolIds.set(s.code, s.id);

    const usable = (live.data ?? []).filter((r) => r.score !== null && Number(r.scaleMaximum) === 30 && r.admissionYear >= CUTOFF_YEAR);
    const slot = (school: string | number, code: string) => `${school}|${code.replace(/^CT(?=\d)/, "")}`;
    const newest = new Map<string, number>();
    for (const r of usable) {
      const key = slot(r.schoolId, r.programCode ?? r.programId);
      newest.set(key, Math.max(newest.get(key) ?? 0, r.admissionYear));
    }
    const fromServer = usable.filter((r) => newest.get(slot(r.schoolId, r.programCode ?? r.programId)) === r.admissionYear).map((r): CutoffProgram => {
      const school = byId.get(r.schoolId);
      const code = (r.programCode ?? "").replace(/^CT(?=\d)/, "");
      const name = r.programName ?? "Chưa ghi tên ngành";
      return {
        id: r.id, schoolCode: school?.code ?? null, schoolId: r.schoolId, schoolName: r.schoolName ?? school?.name ?? "Trường", province: school?.province ?? "", code, showCode: !!code, name,
        cutoff: Number(r.score), year: r.admissionYear, combinations: r.combinationCode ? [r.combinationCode] : [], sameForAll: false,
        mustHave: coreSubjects(code, name), offsets: {}, aptitude: fieldMayNeedAptitude(code), source: r.sourceUrl ?? "",
      };
    });
    const replaced = new Set(fromServer.filter((p) => p.schoolCode && p.code).map((p) => slot(p.schoolCode!, p.code)));
    return { programs: [...fromServer, ...CUTOFF_PROGRAMS.filter((p) => !p.code || !replaced.has(slot(p.schoolCode!, p.code)))], schoolIds };
  }, [schools.data, live.data]);
}

export default function AdmissionChancePage() {
  const [form, setForm] = useState<Form>(EMPTY);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const { programs, schoolIds } = usePrograms();

  const exam = useMemo<ExamScores | null>(() => {
    const [toan, van, e1, e2] = [form.toan, form.van, form.e1, form.e2].map(parseScore);
    if (toan === null || van === null || e1 === null || e2 === null) return null;
    return { toan, van, e1: { subject: form.s1, score: e1 }, e2: { subject: form.s2, score: e2 } };
  }, [form.toan, form.van, form.e1, form.e2, form.s1, form.s2]);
  const transcript = useMemo(() => {
    const [g10, g11, g12] = [form.g10, form.g11, form.g12].map(parseScore);
    return g10 === null || g11 === null || g12 === null ? null : { g10, g11, g12 };
  }, [form.g10, form.g11, form.g12]);
  const triples = useMemo(() => (exam ? buildTriples(exam, form.region, form.group) : null), [exam, form.region, form.group]);

  const pickSubject = (slot: "s1" | "s2", value: Subject) => setForm((f) => {
    const other = slot === "s1" ? "s2" : "s1";
    // Chọn trùng môn, hoặc hai ngoại ngữ, hai môn công nghệ thì đổi môn kia sang môn đầu tiên còn hợp lệ.
    const fixed = canPair(value, f[other]) ? f[other] : ELECTIVES.find((s) => canPair(value, s))!;
    return { ...f, [slot]: value, [other]: fixed };
  });

  return (
    <ToolPage
      title="Tính điểm tốt nghiệp và khả năng đậu đại học"
      description={`Nhập điểm bốn môn thi, em sẽ biết đã đậu tốt nghiệp chưa và ngành nào, trường nào vừa sức theo điểm chuẩn ${CUTOFF_YEAR}.`}
      crumbs={[{ label: "Khả năng đậu đại học" }]}
    >
      <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="h-fit">
          <form onSubmit={(e) => e.preventDefault()} noValidate>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#172235]">Điểm thi của em</h2>
              <button type="button" onClick={() => setForm(form.toan || form.van || form.e1 || form.e2 || form.g12 ? EMPTY : EXAMPLE)} className="min-h-11 px-1 text-xs font-semibold text-[#bd1e46] underline-offset-2 hover:underline" data-testid="button-example">
                {form.toan || form.van || form.e1 || form.e2 || form.g12 ? "Xóa hết" : "Điền thử ví dụ"}
              </button>
            </div>
            <p className="text-xs leading-5 text-[#5b6577]">Chưa thi thì nhập điểm thi thử.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <ScoreInput label="Toán" value={form.toan} onChange={(v) => set("toan", v)} testId="input-toan" />
              <ScoreInput label="Ngữ văn" value={form.van} onChange={(v) => set("van", v)} testId="input-van" />
            </div>
            {([["s1", "e1", "Môn tự chọn 1"], ["s2", "e2", "Môn tự chọn 2"]] as const).map(([s, e, label]) => (
              <div key={s} className="mt-3 grid grid-cols-[minmax(0,1fr)_96px] gap-3">
                <label className={labelClass}>{label}
                  <select className={field} value={form[s]} onChange={(ev) => pickSubject(s, ev.target.value as Subject)} data-testid={`select-${s}`}>
                    {ELECTIVES.map((x) => <option key={x} value={x}>{SUBJECT_LABELS[x]}</option>)}
                  </select>
                </label>
                <ScoreInput label="Điểm" ariaLabel={`Điểm ${SUBJECT_LABELS[form[s]]}`} value={form[e]} onChange={(v) => set(e, v)} testId={`input-${e}`} />
              </div>
            ))}

            <h2 className="mt-6 text-base font-bold text-[#172235]">Ưu tiên xét đại học</h2>
            <label className={`${labelClass} mt-3`}>Khu vực
              <select className={field} value={form.region} onChange={(e) => set("region", e.target.value as Region)} data-testid="select-region">
                {(Object.keys(REGION_POINTS) as Region[]).reverse().map((r) => <option key={r} value={r}>{r}{REGION_POINTS[r] ? ` (cộng ${formatScore(REGION_POINTS[r])})` : " (không cộng)"}</option>)}
              </select>
            </label>
            <label className={`${labelClass} mt-3`}>Đối tượng
              <select className={field} value={form.group} onChange={(e) => set("group", e.target.value as PriorityGroup)} data-testid="select-group">
                <option value="none">Không thuộc diện ưu tiên</option>
                <option value="UT1">Nhóm UT1, đối tượng 01 đến 03 (cộng {formatScore(GROUP_POINTS.UT1)})</option>
                <option value="UT2">Nhóm UT2, đối tượng 04 đến 06 (cộng {formatScore(GROUP_POINTS.UT2)})</option>
              </select>
            </label>

            <h2 className="mt-6 text-base font-bold text-[#172235]">Học bạ</h2>
            <p className="text-xs leading-5 text-[#5b6577]">Điểm trung bình cả năm, dùng để tính điểm tốt nghiệp.</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              <ScoreInput label="Lớp 10" value={form.g10} onChange={(v) => set("g10", v)} testId="input-g10" />
              <ScoreInput label="Lớp 11" value={form.g11} onChange={(v) => set("g11", v)} testId="input-g11" />
              <ScoreInput label="Lớp 12" value={form.g12} onChange={(v) => set("g12", v)} testId="input-g12" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className={labelClass}>Khuyến khích
                <select className={field} value={form.bonus} onChange={(e) => set("bonus", e.target.value)}>
                  <option value="0">Không có</option><option value="1">1,0 điểm</option><option value="1.5">1,5 điểm</option><option value="2">2,0 điểm</option>
                </select>
              </label>
              <label className={labelClass}>Ưu tiên tốt nghiệp
                <select className={field} value={form.gradPriority} onChange={(e) => set("gradPriority", e.target.value)}>
                  <option value="0">Diện 1 (0)</option><option value="0.25">Diện 2 (0,25)</option><option value="0.5">Diện 3 (0,5)</option>
                </select>
              </label>
            </div>
          </form>
        </Card>

        <div className="min-w-0 space-y-6">
          <GraduationCard exam={exam} transcript={transcript} bonus={Number(form.bonus)} priority={Number(form.gradPriority)} />
          {triples ? <>
            <Card>
              <h2 className="text-base font-bold text-[#172235]">Điểm xét tuyển theo từng tổ hợp</h2>
              <ul className="mt-3 divide-y divide-[#eceef2]" data-testid="triples">
                {triples.map((t) => (
                  <li key={t.key} className="flex items-center justify-between gap-4 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#172235]">{t.codes[0] ?? "Chưa có mã phổ biến"}</p>
                      <p className="text-xs leading-5 text-[#5b6577]">{t.label}</p>
                      {!t.meetsFloor && <p className="text-xs font-semibold leading-5 text-[#a4262c]">Chưa đạt ngưỡng 15 điểm để đăng ký đại học</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-lg font-bold tabular-nums text-[#172235]">{formatScore(t.total)}</p>
                      {t.priority > 0 && <p className="text-xs tabular-nums text-[#5b6577]">{formatScore(t.raw)} + {formatScore(t.priority)} ưu tiên</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
            <Matches programs={programs} triples={triples} schoolIds={schoolIds} />
          </> : (
            <Card>
              <h2 className="text-base font-bold text-[#172235]">Ngành và trường vừa sức</h2>
              <p className="mt-2 text-sm leading-6 text-[#4a556b]">Nhập đủ điểm bốn môn thi, danh sách sẽ hiện ở đây. Hiện có điểm chuẩn {CUTOFF_YEAR} của {CUTOFF_SCHOOLS.length} trường, {CUTOFF_PROGRAMS.length} ngành và chương trình.</p>
            </Card>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <Article sections={[
            { heading: "Cách tính điểm tốt nghiệp", paragraphs: ["Điểm thi và học bạ mỗi phần chiếm 50%. Học bạ tính lớp 10 hệ số 1, lớp 11 hệ số 2, lớp 12 hệ số 3. Điểm khuyến khích cộng vào tổng bốn môn thi, điểm ưu tiên cộng sau cùng.", "Em đậu khi điểm xét từ 5,0 trở lên và không môn nào từ 1,0 trở xuống. Công cụ chưa tính trường hợp miễn thi ngoại ngữ hoặc đặc cách."] },
            { heading: "Cách tính điểm xét đại học", paragraphs: ["Lấy tổng ba môn của tổ hợp cộng điểm ưu tiên. Từ 22,5 điểm trở lên, điểm ưu tiên giảm dần. Công cụ chưa cộng điểm chứng chỉ, giải thưởng hay môn nhân hệ số vì mỗi trường quy định khác nhau.", "Người tốt nghiệp từ năm 2026 cần ba môn của tổ hợp, hoặc Toán, Ngữ văn và một môn khác, đạt từ 15 điểm chưa tính ưu tiên."] },
          ]} />
        </Card>
        <Card>
          <Article sections={[
            { heading: "Nếu em muốn học cao đẳng", paragraphs: ["Nhiều trường cao đẳng xét học bạ hoặc kết quả tốt nghiệp THPT, không lấy điểm chuẩn theo tổ hợp. Em hỏi thẳng trường về điều kiện từng ngành. Riêng Cao đẳng Giáo dục Mầm non năm 2026 có điểm sàn 17 với tổ hợp ba môn văn hóa."] },
            { heading: "Tra điểm thi chính thức", paragraphs: ["Điểm thi thật nằm trên hệ thống của Bộ GD&ĐT. Em đăng nhập bằng số CCCD và mã đăng nhập được cấp khi đăng ký thi."] },
          ]} />
          <a href="https://thisinh.thitotnghiepthpt.edu.vn/" target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#bd1e46] hover:underline">Mở trang tra điểm của Bộ<ExternalLink className="h-3.5 w-3.5" /></a>
          <h2 className="mt-4 text-base font-bold text-[#172235]">Nguồn điểm chuẩn {CUTOFF_YEAR}</h2>
          <ul className="mt-1 text-[13px]">
            {CUTOFF_SCHOOLS.map((s) => <li key={s.code} className="border-b border-[#eceef2] py-2 last:border-0"><a href={s.source} target="_blank" rel="noreferrer" className="font-semibold text-[#29364e] underline decoration-[#c9ced8] underline-offset-2 hover:text-[#bd1e46]">{s.name}</a>{s.partial && <span className="block text-xs leading-5 text-[#5b6577]">{s.partial}</span>}</li>)}
          </ul>
        </Card>
      </div>
    </ToolPage>
  );
}

function ScoreInput({ label, ariaLabel, value, onChange, testId }: { label: string; ariaLabel?: string; value: string; onChange: (v: string) => void; testId: string }) {
  const invalid = value.trim() !== "" && parseScore(value) === null;
  return (
    <label className={labelClass}>{label}
      <input inputMode="decimal" autoComplete="off" maxLength={5} placeholder="0 – 10" aria-label={ariaLabel} aria-invalid={invalid} className={`${field} tabular-nums`} value={value} onChange={(e) => onChange(e.target.value)} data-testid={testId} />
      {invalid && <span role="alert" className="mt-1 block text-[11px] font-medium text-[#a4262c]">Từ 0 đến 10</span>}
    </label>
  );
}

function GraduationCard({ exam, transcript, bonus, priority }: { exam: ExamScores | null; transcript: { g10: number; g11: number; g12: number } | null; bonus: number; priority: number }) {
  let body: ReactNode;
  if (!transcript) {
    body = <p className="mt-2 text-sm leading-6 text-[#4a556b]">Nhập điểm trung bình lớp 10, 11, 12 để tính điểm tốt nghiệp.</p>;
  } else if (!exam) {
    const needed = examAverageNeeded(transcript, bonus, priority);
    body = <p className="mt-2 text-sm leading-6 text-[#4a556b]" data-testid="graduation-needed">Với học bạ này, em cần thi trung bình <strong className="text-[#172235]">{formatScore(Math.max(needed, 1.01))} điểm mỗi môn</strong> để đậu tốt nghiệp, và không môn nào từ 1,0 trở xuống.</p>;
  } else {
    const r = graduation(exam, transcript, bonus, priority);
    body = (
      <div data-testid="graduation-result">
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-4xl font-bold tabular-nums text-[#172235]">{formatScore(r.score)}</p>
          <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${r.passed ? "bg-[#e6f5ec] text-[#176a3a]" : "bg-[#fdeaea] text-[#a4262c]"}`}>{r.passed ? <CircleCheck className="h-4 w-4" /> : <CircleAlert className="h-4 w-4" />}{r.passed ? "Đủ điểm đậu tốt nghiệp" : "Chưa đủ điểm đậu"}</p>
        </div>
        <p className="mt-2 text-sm leading-6 text-[#4a556b]">Trung bình bốn môn thi {formatScore(r.examAverage)}, học bạ ba năm {formatScore(r.transcript)}.</p>
        {r.failedSubjects.length > 0 && <p className="mt-1 text-sm font-semibold leading-6 text-[#a4262c]">Bị điểm liệt: {r.failedSubjects.join(", ")}. Mỗi môn phải trên 1,0.</p>}
        {!r.passed && r.score < 5 && <p className="mt-1 text-sm leading-6 text-[#4a556b]">Em cần thi trung bình {formatScore(examAverageNeeded(transcript, bonus, priority))} điểm mỗi môn.</p>}
      </div>
    );
  }
  return <Card><h2 className="text-base font-bold text-[#172235]">Điểm xét tốt nghiệp THPT</h2>{body}</Card>;
}

function Matches({ programs, triples, schoolIds }: { programs: CutoffProgram[]; triples: ReturnType<typeof buildTriples>; schoolIds: Map<string, number> }) {
  const [search, setSearch] = useState("");
  const [school, setSchool] = useState("");
  const [province, setProvince] = useState("");
  const [tripleKey, setTripleKey] = useState("");
  const [level, setLevel] = useState<Level>("fit");
  const [shown, setShown] = useState(PAGE);
  const activeTriple = triples.some((t) => t.key === tripleKey) ? tripleKey : "";
  const provinces = useMemo(() => [...new Set(programs.map((p) => p.province).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi")), [programs]);
  const schools = useMemo(() => [...new Set(programs.filter((p) => !province || p.province === province).map((p) => p.schoolName))].sort((a, b) => a.localeCompare(b, "vi")), [programs, province]);

  const groups = useMemo(() => {
    const words = plain(search).split(/\s+/).filter(Boolean);
    const usable = activeTriple ? triples.filter((t) => t.key === activeTriple) : triples;
    const best = new Map<string, Match>();
    for (const p of programs) {
      if ((province && p.province !== province) || (school && p.schoolName !== school)) continue;
      const text = plain(`${p.name} ${p.schoolName} ${p.showCode ? p.code : ""}`);
      if (!words.every((w) => text.includes(w))) continue;
      const m = matchProgram(p, usable);
      if (!m) continue;
      const key = `${p.schoolName}|${p.code || p.name}`;
      if (!best.has(key) || best.get(key)!.gap < m.gap) best.set(key, m);
    }
    const out: Record<Level, Match[]> = { high: [], fit: [], reach: [], hard: [] };
    for (const m of best.values()) out[m.level].push(m);
    for (const list of Object.values(out)) list.sort((a, b) => b.required - a.required || a.program.name.localeCompare(b.program.name, "vi"));
    return out;
  }, [programs, triples, activeTriple, search, school, province]);

  useEffect(() => setShown(PAGE), [search, school, province, activeTriple, level, triples]);
  const list = groups[level];
  const total = Object.values(groups).reduce((n, g) => n + g.length, 0);

  return (
    <Card>
      <h2 className="text-base font-bold text-[#172235]">Ngành và trường vừa sức</h2>
      <p className="mt-1 text-sm leading-6 text-[#4a556b]">So điểm của em với điểm chuẩn năm gần nhất. Điểm chuẩn thay đổi mỗi năm, nên đây là gợi ý để xếp nguyện vọng, không phải kết quả trúng tuyển.</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>Tìm ngành hoặc trường
          <span className="relative block"><Search className="pointer-events-none absolute left-3 top-[19px] h-4 w-4 text-[#7a8495]" /><input className={`${field} pl-9`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ví dụ: marketing" data-testid="input-search" /></span>
        </label>
        <label className={labelClass}>Tổ hợp
          <select className={field} value={activeTriple} onChange={(e) => setTripleKey(e.target.value)} data-testid="select-triple">
            <option value="">Tổ hợp có lợi nhất cho từng ngành</option>
            {triples.map((t) => <option key={t.key} value={t.key}>{t.codes[0] ? `${t.codes[0]}: ` : ""}{t.label}</option>)}
          </select>
        </label>
        <label className={labelClass}>Tỉnh, thành
          <select className={field} value={province} onChange={(e) => { setProvince(e.target.value); setSchool(""); }} data-testid="select-province">
            <option value="">Tất cả</option>{provinces.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label className={labelClass}>Trường
          <select className={field} value={school} onChange={(e) => setSchool(e.target.value)} data-testid="select-school">
            <option value="">Tất cả</option>{schools.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Mức khả năng">
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)} data-testid={`level-${l}`} className={`rounded-lg border px-3 py-2 text-left transition ${level === l ? "border-[#172235] bg-[#172235] text-white" : "border-[#dfe2e9] bg-white text-[#172235] hover:border-[#9aa3b2]"}`}>
            <span className="block text-lg font-bold tabular-nums">{groups[l].length}</span>
            <span className="block text-xs font-semibold">{LEVELS[l].label}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-[#5b6577]" aria-live="polite">{LEVELS[level].hint}.</p>

      {list.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[#d3d8e1] p-5 text-center text-sm leading-6 text-[#5b6577]" data-testid="empty">{total === 0 ? "Không có ngành nào khớp. Em thử bỏ bớt bộ lọc hoặc đổi tổ hợp." : "Không có ngành nào ở mức này. Em xem các mức khác ở trên."}</p>
      ) : (
        <ul className="mt-2 divide-y divide-[#eceef2]" data-testid="matches">
          {list.slice(0, shown).map((m) => <MatchRow key={m.program.id} match={m} schoolId={m.program.schoolId ?? (m.program.schoolCode ? schoolIds.get(m.program.schoolCode) : undefined)} />)}
        </ul>
      )}
      {list.length > shown && <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-3 min-h-11 w-full rounded-md border border-[#dfe2e9] text-sm font-semibold text-[#29364e] hover:border-[#9aa3b2]" data-testid="button-more">Xem thêm {Math.min(PAGE, list.length - shown)} trong {list.length - shown} ngành còn lại</button>}
      <div className="mt-4"><Notice>Mỗi ngành chỉ xét một số tổ hợp. Dòng nào ghi “kiểm tra tổ hợp” là nguồn không nêu, em xem lại thông tin tuyển sinh của trường trước khi đăng ký.</Notice></div>
    </Card>
  );
}

function MatchRow({ match: { program: p, triple, required, gap, level }, schoolId }: { match: Match; schoolId?: number }) {
  const notes = [
    p.combinations.length ? null : "kiểm tra tổ hợp",
    p.aptitude ? "có thể cần thi năng khiếu" : null,
    p.previous !== undefined ? `năm ${p.year - 1}: ${formatScore(p.previous)}` : null,
  ].filter(Boolean);
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold leading-5 text-[#172235]">{p.name}{p.showCode && <span className="ml-1.5 text-xs font-normal text-[#5b6577]">{p.code}</span>}</p>
        <p className="mt-0.5 text-[13px] leading-5 text-[#4a556b]">{schoolId ? <Link href={`/truong-hoc/${schoolId}`} className="hover:text-[#bd1e46] hover:underline">{p.schoolName}</Link> : p.schoolName}</p>
        <p className="mt-0.5 text-xs leading-5 text-[#5b6577]">Tính theo {triple.codes[0] ?? triple.label}{notes.length ? `, ${notes.join(", ")}` : ""}{p.source && <>. <a href={p.source} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-[#bd1e46]">Xem nguồn</a></>}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-base font-bold tabular-nums text-[#172235]">{formatScore(required)}</p>
        <p className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${LEVELS[level].chip}`}>{gap < 0.005 && gap > -0.005 ? "Bằng chuẩn" : gap > 0 ? `Hơn ${formatScore(gap)}` : `Thiếu ${formatScore(-gap)}`}</p>
        <p className="mt-0.5 text-[11px] text-[#5b6577]">Chuẩn {p.year}</p>
      </div>
    </li>
  );
}
