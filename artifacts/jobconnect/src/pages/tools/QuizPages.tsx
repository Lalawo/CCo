import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ListChecks, RotateCcw, XCircle } from "lucide-react";
import { findQuiz, QUIZZES, quizPath } from "@/data/tools";
import type { Answers, Quiz } from "@/data/tools/types";
import { MBTI_PROFILES, scoreMbti } from "@/data/tools/mbti";
import { ENNEAGRAM_ORDER, ENNEAGRAM_PROFILES, scoreEnneagram } from "@/data/tools/enneagram";
import { DISC_ORDER, DISC_PROFILES, scoreDisc } from "@/data/tools/disc";
import { HOLLAND_ORDER, HOLLAND_PROFILES, scoreHolland } from "@/data/tools/holland";
import { IQ_QUIZ, scoreIq } from "@/data/tools/iq";
import { EQ_COMPONENTS, EQ_ORDER, scoreEq } from "@/data/tools/eq";
import { saveHollandToMap } from "@/pages/career-360/use-career-360";
import { Article, Bar, Card, Notice, ToolPage } from "./ToolLayout";

const PAGE_SIZE = 6;

export function PersonalityHubPage() {
  return (
    <ToolPage
      title="Trắc nghiệm tính cách và năng lực"
      description="Hiểu bản thân trước khi chọn ngành, chọn việc. Sáu bài trắc nghiệm miễn phí, có kết quả và diễn giải ngay sau khi hoàn thành. Câu trả lời chỉ được xử lý trên trình duyệt của bạn."
      crumbs={[{ label: "Trắc nghiệm tính cách" }]}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="quiz-list">
        {QUIZZES.map(q => (
          <Link key={q.slug} href={quizPath(q.slug)} className="group flex flex-col rounded-xl border border-[#e4e7ed] bg-white p-5 transition hover:border-[#bd1e46] hover:shadow-md" data-testid={`quiz-card-${q.slug}`}>
            <span className="w-fit rounded-full bg-[#f8f0f2] px-2.5 py-1 text-[11px] font-bold text-[#bd1e46]">{q.menuLabel}</span>
            <h2 className="mt-3 text-[15px] font-bold text-[#172235] group-hover:text-[#bd1e46]">{q.name}</h2>
            <p className="mt-1.5 flex-1 text-[13px] leading-6 text-[#5b6577]">{q.summary}</p>
            <div className="mt-4 flex items-center gap-4 text-[11px] text-[#7a8495]">
              <span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{q.items.length} câu</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Khoảng {q.minutes} phút</span>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#bd1e46]">Làm bài ngay <ArrowRight className="h-3.5 w-3.5" /></span>
          </Link>
        ))}
      </div>
      <Card className="mt-6">
        <Article sections={[
          { heading: "Nên làm bài trắc nghiệm nào?", paragraphs: ["Mỗi bài nhìn bạn từ một góc khác nhau, vì vậy kết hợp nhiều bài sẽ cho bức tranh đầy đủ hơn."], bullets: [
            "Muốn chọn ngành, chọn nghề: bắt đầu với Holland để biết nhóm sở thích nghề nghiệp, rồi xem La bàn hướng nghiệp.",
            "Muốn hiểu cách mình suy nghĩ và ra quyết định: làm bài 16 nhóm tính cách (MBTI).",
            "Muốn hiểu động lực sâu bên trong: làm bài Enneagram.",
            "Muốn cải thiện cách phối hợp trong nhóm: làm bài DISC.",
            "Chuẩn bị vòng kiểm tra năng lực khi ứng tuyển: luyện bài tư duy logic (IQ).",
            "Muốn phát triển kỹ năng quản lý cảm xúc và quan hệ: làm bài EQ.",
          ] },
          { heading: "Lưu ý khi đọc kết quả", paragraphs: ["Các bài trắc nghiệm trên là công cụ tự khám phá do CareerConnect biên soạn dựa trên các khung lý thuyết công khai. Kết quả phản ánh câu trả lời của bạn tại thời điểm làm bài, có thể thay đổi theo trải nghiệm và không phải chẩn đoán tâm lý. Hãy dùng kết quả như một gợi ý để suy ngẫm và trao đổi với thầy cô, chuyên gia hướng nghiệp."] },
        ]} />
      </Card>
    </ToolPage>
  );
}

export function QuizPage() {
  const { slug } = useParams<{ slug: string }>();
  const quiz = findQuiz(slug ?? "");
  if (!quiz) {
    return <ToolPage title="Không tìm thấy bài trắc nghiệm" description="Bài trắc nghiệm này không tồn tại hoặc đã được đổi địa chỉ." crumbs={[{ label: "Trắc nghiệm tính cách", href: "/cong-cu/trac-nghiem-tinh-cach" }]}><Link href="/cong-cu/trac-nghiem-tinh-cach" className="text-sm font-semibold text-[#bd1e46]">Xem tất cả bài trắc nghiệm</Link></ToolPage>;
  }
  return <QuizRunner key={quiz.slug} quiz={quiz} />;
}

function QuizRunner({ quiz }: { quiz: Quiz }) {
  const [stage, setStage] = useState<"intro" | "test" | "result">("intro");
  const [answers, setAnswers] = useState<Answers>({});
  const [page, setPage] = useState(0);
  const pages = Math.ceil(quiz.items.length / PAGE_SIZE);
  const pageItems = quiz.items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const answered = Object.keys(answers).length;
  const pageDone = pageItems.every(item => answers[item.id] !== undefined);

  useEffect(() => { window.scrollTo?.({ top: 0 }); }, [stage, page]);

  const restart = () => { setAnswers({}); setPage(0); setStage("test"); };

  return (
    <ToolPage
      title={quiz.name}
      description={quiz.summary}
      crumbs={[{ label: "Trắc nghiệm tính cách", href: "/cong-cu/trac-nghiem-tinh-cach" }, { label: quiz.menuLabel }]}
      hero={<div className="mt-4 flex flex-wrap gap-4 text-xs text-white/70"><span className="inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{quiz.items.length} câu hỏi</span><span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Khoảng {quiz.minutes} phút</span></div>}
    >
      <div className="mx-auto max-w-3xl">
        {stage === "intro" && (
          <Card>
            <Article sections={quiz.intro} />
            <div className="mt-5"><Notice>{quiz.disclaimer}</Notice></div>
            <button type="button" onClick={() => setStage("test")} className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#c51e4b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#a91840]" data-testid="button-start-quiz">Bắt đầu làm bài <ArrowRight className="h-4 w-4" /></button>
          </Card>
        )}

        {stage === "test" && (
          <Card>
            <div className="flex items-center justify-between text-xs text-[#5b6577]"><span>Trang {page + 1}/{pages}</span><span>Đã trả lời {answered}/{quiz.items.length}</span></div>
            <div className="mt-2 h-1.5 rounded-full bg-[#eef0f4]"><div className="h-1.5 rounded-full bg-[#bd1e46] transition-all" style={{ width: `${(answered / quiz.items.length) * 100}%` }} /></div>
            <ol className="mt-5 space-y-5" start={page * PAGE_SIZE + 1}>
              {pageItems.map((item, idx) => (
                <li key={item.id} className="rounded-lg border border-[#eef0f4] p-4" data-testid={`question-${item.id}`}>
                  <p className="text-[13px] font-semibold leading-6 text-[#172235]"><span className="mr-1 text-[#bd1e46]">{page * PAGE_SIZE + idx + 1}.</span>{"text" in item ? item.text : "Mô tả nào đúng với bạn hơn?"}</p>
                  <div className={`mt-3 grid gap-2 ${quiz.kind === "likert" ? "sm:grid-cols-5" : quiz.kind === "choice" ? "sm:grid-cols-2" : ""}`}>
                    {optionsFor(quiz, item.id).map((label, value) => {
                      const selected = answers[item.id] === value;
                      return (
                        <button key={value} type="button" onClick={() => setAnswers(a => ({ ...a, [item.id]: quiz.kind === "likert" ? value + 1 : value }))}
                          aria-pressed={quiz.kind === "likert" ? answers[item.id] === value + 1 : selected}
                          className={`rounded-md border px-3 py-2 text-left text-xs leading-5 transition ${(quiz.kind === "likert" ? answers[item.id] === value + 1 : selected) ? "border-[#bd1e46] bg-[#f8f0f2] font-semibold text-[#b21e45]" : "border-[#e2e5eb] text-[#39445a] hover:border-[#bd1e46]/50"}`}>
                          {quiz.kind === "choice" && <span className="mr-1 font-bold">{String.fromCharCode(65 + value)}.</span>}{label}
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex items-center justify-between">
              <button type="button" disabled={page === 0} onClick={() => setPage(p => p - 1)} className="inline-flex items-center gap-1 rounded-md border border-[#dfe2e9] px-3 py-2 text-xs font-semibold text-[#3c475b] disabled:opacity-40"><ArrowLeft className="h-3.5 w-3.5" />Quay lại</button>
              {page < pages - 1
                ? <button type="button" disabled={!pageDone} onClick={() => setPage(p => p + 1)} className="inline-flex items-center gap-1 rounded-md bg-[#c51e4b] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40" data-testid="button-next-page">Tiếp tục <ArrowRight className="h-3.5 w-3.5" /></button>
                : <button type="button" disabled={answered < quiz.items.length} onClick={() => setStage("result")} className="inline-flex items-center gap-1 rounded-md bg-[#c51e4b] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40" data-testid="button-submit-quiz">Xem kết quả <CheckCircle2 className="h-3.5 w-3.5" /></button>}
            </div>
            {!pageDone && <p className="mt-2 text-right text-[11px] text-[#8b94a3]">Trả lời tất cả câu trong trang để tiếp tục.</p>}
          </Card>
        )}

        {stage === "result" && (
          <div className="space-y-6" data-testid="quiz-result">
            <QuizResult quiz={quiz} answers={answers} />
            <Notice>{quiz.disclaimer}</Notice>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={restart} className="inline-flex items-center gap-1.5 rounded-md border border-[#dfe2e9] bg-white px-4 py-2 text-xs font-semibold text-[#3c475b]"><RotateCcw className="h-3.5 w-3.5" />Làm lại</button>
              <Link href="/cong-cu/trac-nghiem-tinh-cach" className="inline-flex items-center gap-1.5 rounded-md border border-[#dfe2e9] bg-white px-4 py-2 text-xs font-semibold text-[#3c475b]">Bài trắc nghiệm khác</Link>
              <Link href="/viec-lam" className="inline-flex items-center gap-1.5 rounded-md bg-[#c51e4b] px-4 py-2 text-xs font-semibold text-white">Tìm việc phù hợp <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  );
}

function optionsFor(quiz: Quiz, id: string): string[] {
  if (quiz.kind === "likert") return quiz.scaleLabels;
  if (quiz.kind === "pair") { const item = quiz.items.find(i => i.id === id)!; return [item.a.text, item.b.text]; }
  return quiz.items.find(i => i.id === id)!.options;
}

function List({ title, items }: { title: string; items: string[] }) {
  return <div><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">{title}</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-6 text-[#4a556b]">{items.map(i => <li key={i}>{i}</li>)}</ul></div>;
}

function ResultHeader({ eyebrow, title, subtitle, text }: { eyebrow: string; title: string; subtitle?: string; text: string }) {
  return (
    <Card className="bg-[#10182c] text-white">
      <p className="text-xs font-semibold uppercase tracking-wider text-white/60">{eyebrow}</p>
      <p className="mt-1 font-display text-3xl font-extrabold text-[#ff7a96]" data-testid="quiz-result-title">{title}</p>
      {subtitle && <p className="mt-1 text-sm font-semibold">{subtitle}</p>}
      <p className="mt-3 text-[13px] leading-6 text-white/80">{text}</p>
    </Card>
  );
}

function QuizResult({ quiz, answers }: { quiz: Quiz; answers: Answers }) {
  switch (quiz.slug) {
    case "mbti": return <MbtiResult answers={answers} />;
    case "enneagram": return <EnneagramResult answers={answers} />;
    case "disc": return <DiscResult answers={answers} />;
    case "holland": return <HollandResult answers={answers} />;
    case "iq": return <IqResult answers={answers} />;
    case "eq": return <EqResult answers={answers} />;
    default: return null;
  }
}

function MbtiResult({ answers }: { answers: Answers }) {
  const { type, axes } = useMemo(() => scoreMbti(answers), [answers]);
  const p = MBTI_PROFILES[type];
  return <>
    <ResultHeader eyebrow="Nhóm tính cách của bạn" title={type} subtitle={`${p.name} · ${p.group}`} text={p.summary} />
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Mức độ nghiêng về từng xu hướng</h2>
      <div className="mt-4 space-y-4">
        {axes.map(a => (
          <div key={a.left}>
            <div className="flex justify-between text-xs font-semibold"><span className={a.letter === a.left ? "text-[#bd1e46]" : "text-[#7a8495]"}>{a.left} – {a.leftName} {a.leftPct}%</span><span className={a.letter === a.right ? "text-[#bd1e46]" : "text-[#7a8495]"}>{a.rightPct}% {a.rightName} – {a.right}</span></div>
            <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-[#eef0f4]"><div className="bg-[#bd1e46]" style={{ width: `${a.leftPct}%` }} /><div className="bg-[#2f3d57]" style={{ width: `${a.rightPct}%` }} /></div>
          </div>
        ))}
      </div>
    </Card>
    <Card className="grid gap-5 sm:grid-cols-2">
      <List title="Điểm mạnh" items={p.strengths} />
      <List title="Điều cần lưu ý" items={p.watchOuts} />
      <div className="sm:col-span-2"><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">Môi trường làm việc phù hợp</h3><p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p.workStyle}</p></div>
      <div className="sm:col-span-2"><CareerChips title="Nghề nghiệp gợi ý" careers={p.careers} /></div>
    </Card>
  </>;
}

function EnneagramResult({ answers }: { answers: Answers }) {
  const { scores, primary, wingCandidates } = useMemo(() => scoreEnneagram(answers), [answers]);
  const p = ENNEAGRAM_PROFILES[primary];
  const wing = wingCandidates[0];
  return <>
    <ResultHeader eyebrow="Nhóm Enneagram nổi trội" title={`Nhóm ${primary}`} subtitle={`${p.name} · cánh gần nhất: ${wing}w (${ENNEAGRAM_PROFILES[wing].name})`} text={p.summary} />
    <Card className="grid gap-5 sm:grid-cols-2">
      <div><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">Khao khát cốt lõi</h3><p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p.coreDesire}</p></div>
      <div><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">Nỗi sợ cốt lõi</h3><p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p.coreFear}</p></div>
      <List title="Điểm mạnh" items={p.strengths} />
      <List title="Hướng phát triển" items={p.growth} />
      <div className="sm:col-span-2"><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">Trong công việc</h3><p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p.atWork}</p></div>
    </Card>
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Điểm của cả 9 nhóm</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{ENNEAGRAM_ORDER.map(t => <Bar key={t} label={`${t}. ${ENNEAGRAM_PROFILES[t].name}`} value={scores[t]} color={t === primary ? "#bd1e46" : "#2f3d57"} />)}</div>
    </Card>
  </>;
}

function DiscResult({ answers }: { answers: Answers }) {
  const { scores, primary, secondary } = useMemo(() => scoreDisc(answers), [answers]);
  const p = DISC_PROFILES[primary];
  return <>
    <ResultHeader eyebrow="Phong cách DISC nổi trội" title={primary} subtitle={`${p.name} · phong cách phụ: ${DISC_PROFILES[secondary].name}`} text={p.summary} />
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Biểu đồ bốn phong cách</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{DISC_ORDER.map(d => <Bar key={d} label={`${d} – ${DISC_PROFILES[d].name}`} value={scores[d]} color={DISC_PROFILES[d].color} />)}</div>
    </Card>
    <Card className="grid gap-5 sm:grid-cols-2">
      <List title="Điểm mạnh" items={p.strengths} />
      <List title="Điều cần lưu ý" items={p.watchOuts} />
      <div><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">Động lực</h3><p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p.motivators}</p></div>
      <div><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">Giao tiếp hiệu quả</h3><p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p.communicate}</p></div>
      <div className="sm:col-span-2"><CareerChips title="Vai trò phù hợp" careers={p.careers} /></div>
    </Card>
  </>;
}

function HollandResult({ answers }: { answers: Answers }) {
  const { scores, ranked, code } = useMemo(() => scoreHolland(answers), [answers]);
  const top = ranked.slice(0, 3);
  return <>
    <ResultHeader eyebrow="Mã Holland của bạn" title={code} subtitle={top.map(d => HOLLAND_PROFILES[d].name).join(" – ")} text={`Nhóm sở thích nổi bật nhất của bạn là ${HOLLAND_PROFILES[top[0]].name} (${HOLLAND_PROFILES[top[0]].english}). ${HOLLAND_PROFILES[top[0]].summary}`} />
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Mức độ hứng thú với sáu nhóm</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{HOLLAND_ORDER.map(d => <Bar key={d} label={`${d} – ${HOLLAND_PROFILES[d].name}`} value={scores[d]} color={HOLLAND_PROFILES[d].color} />)}</div>
    </Card>
    {top.map(d => {
      const p = HOLLAND_PROFILES[d];
      return (
        <Card key={d}>
          <h2 className="text-sm font-bold" style={{ color: p.color }}>{d} – {p.name} ({p.english})</h2>
          <p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{p.summary} Môi trường phù hợp: {p.environments}</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <List title="Đặc điểm" items={p.traits} />
            <List title="Ngành học gợi ý" items={p.majors} />
            <List title="Nghề nghiệp gợi ý" items={p.careers} />
          </div>
        </Card>
      );
    })}
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <p className="max-w-lg text-[13px] leading-6 text-[#4a556b]"><b className="text-[#172235]">Em đang chọn ngành, chọn trường?</b> Đưa mã {code} vào Bản đồ 360° để xem khối ngành nào hợp và so sánh các trường.</p>
      <Link href="/dinh-huong/ban-do-360#nganh-hop" onClick={() => saveHollandToMap(scores)} className="inline-flex items-center gap-1.5 rounded-md bg-[#c51e4b] px-4 py-2 text-xs font-semibold text-white" data-testid="link-holland-to-map">Đưa vào Bản đồ 360° <ArrowRight className="h-3.5 w-3.5" /></Link>
    </Card>
    <Card><p className="text-[13px] leading-6 text-[#4a556b]">Bước tiếp theo: xem <Link href="/cong-cu/la-ban-huong-nghiep" className="font-semibold text-[#bd1e46]">La bàn hướng nghiệp</Link> để tìm hiểu lộ trình của khối ngành có mã Holland gần với {code}.</p></Card>
  </>;
}

function IqResult({ answers }: { answers: Answers }) {
  const { correct, total, byTopic, band } = useMemo(() => scoreIq(answers), [answers]);
  return <>
    <ResultHeader eyebrow="Kết quả bài tư duy logic" title={`${correct}/${total} câu đúng`} subtitle={`Mức tham khảo: ${band.label}`} text={band.text} />
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Kết quả theo nhóm câu hỏi</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{Object.entries(byTopic).map(([t, v]) => <Bar key={t} label={`${t} (${v.correct}/${v.total})`} value={Math.round((v.correct / v.total) * 100)} />)}</div>
    </Card>
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Đáp án và lời giải</h2>
      <ol className="mt-4 space-y-4">
        {IQ_QUIZ.items.map((q, i) => {
          const ok = answers[q.id] === q.answer;
          return (
            <li key={q.id} className="rounded-lg border border-[#eef0f4] p-3">
              <p className="flex gap-2 text-[13px] font-semibold text-[#172235]">{ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2e8b57]" /> : <XCircle className="h-4 w-4 shrink-0 text-[#bd1e46]" />}<span>{i + 1}. {q.text}</span></p>
              <p className="mt-1 pl-6 text-xs text-[#5b6577]">Bạn chọn: {answers[q.id] !== undefined ? q.options[answers[q.id]] : "—"} · Đáp án đúng: <b>{q.options[q.answer]}</b></p>
              <p className="mt-1 pl-6 text-xs leading-5 text-[#4a556b]">{q.explanation}</p>
            </li>
          );
        })}
      </ol>
    </Card>
  </>;
}

function EqResult({ answers }: { answers: Answers }) {
  const { scores, ranked, overall, band } = useMemo(() => scoreEq(answers), [answers]);
  const strongest = EQ_COMPONENTS[ranked[0]];
  const weakest = EQ_COMPONENTS[ranked[ranked.length - 1]];
  return <>
    <ResultHeader eyebrow="Trí tuệ cảm xúc tổng thể" title={`${overall}/100`} subtitle={`Mức: ${band.label}`} text={band.text} />
    <Card>
      <h2 className="text-sm font-bold text-[#172235]">Năm thành phần EQ</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{EQ_ORDER.map(d => <Bar key={d} label={EQ_COMPONENTS[d].name} value={scores[d]} color={d === ranked[0] ? "#2e8b57" : "#2f3d57"} />)}</div>
    </Card>
    <Card className="grid gap-5 sm:grid-cols-2">
      <div><h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">Thế mạnh: {strongest.name}</h3><p className="mt-2 text-[13px] leading-6 text-[#4a556b]">{strongest.high}</p></div>
      <List title={`Nên rèn luyện: ${weakest.name}`} items={weakest.tips} />
    </Card>
  </>;
}

function CareerChips({ title, careers }: { title: string; careers: string[] }) {
  return (
    <div>
      <h3 className="text-xs font-bold uppercase tracking-wide text-[#7a8495]">{title}</h3>
      <div className="mt-2 flex flex-wrap gap-2">{careers.map(c => <Link key={c} href={`/viec-lam?q=${encodeURIComponent(c.split(",")[0])}`} className="rounded-full bg-[#f5f6f8] px-3 py-1.5 text-xs text-[#39445a] hover:bg-[#f8f0f2] hover:text-[#bd1e46]">{c}</Link>)}</div>
    </div>
  );
}
