import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, Check, RotateCcw, Sparkles } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { safeContentUrl, usePublishedDesignContent } from "@/lib/design-content";
import { publicationLabel, publicContentQueryState, withPublicationFields } from "@/lib/content-publication";
import { DiscoveryFrame, isApprovedPublishedRecord, PublishedPreviews } from "./shared";
import { CareerLibrarySection } from "../career-library/CareerLibraryPage";
import { hasIncompleteQuestionPool as hasIncompleteEditorialPool, selectBalancedQuestionPool } from "./question-pool";

const profiles = {
  R: { name: "Thực tế", description: "Thích làm việc với công cụ, thiết bị, vật liệu hoặc tạo ra kết quả hữu hình.", color: "bg-[#e6f1ed] text-[#28715d]", paths: ["Kỹ thuật & công nghệ", "Sản xuất & vận hành"] },
  I: { name: "Nghiên cứu", description: "Tò mò về cách sự vật vận hành; thích phân tích, tìm bằng chứng và giải bài toán.", color: "bg-[#e7eef8] text-[#365f99]", paths: ["Dữ liệu & công nghệ", "Khoa học & nghiên cứu"] },
  A: { name: "Nghệ thuật", description: "Thích biểu đạt ý tưởng, thử nghiệm và tạo ra sản phẩm mang dấu ấn riêng.", color: "bg-[#f7e8ef] text-[#a13b67]", paths: ["Thiết kế & truyền thông", "Nội dung sáng tạo"] },
  S: { name: "Xã hội", description: "Có năng lượng khi lắng nghe, hướng dẫn, hỗ trợ hoặc cùng người khác tiến bộ.", color: "bg-[#e7f2f4] text-[#337080]", paths: ["Giáo dục & cộng đồng", "Chăm sóc & dịch vụ"] },
  E: { name: "Quản lý", description: "Thích chủ động, thuyết phục, tổ chức nguồn lực và biến ý tưởng thành hành động.", color: "bg-[#fff0df] text-[#a85a19]", paths: ["Kinh doanh & phát triển", "Quản trị & khởi nghiệp"] },
  C: { name: "Nghiệp vụ", description: "Ưa sự rõ ràng, chính xác; thích tổ chức thông tin và làm việc theo hệ thống.", color: "bg-[#f0ecf8] text-[#72559a]", paths: ["Tài chính & nghiệp vụ", "Vận hành & quản trị dữ liệu"] },
} as const;
type Code = keyof typeof profiles;
const profileCodes = Object.keys(profiles) as Code[];
const builtInQuestions: { id: string; code: Code; text: string }[] = [
  { id: "builtin-r1", code: "R", text: "Tôi muốn tự tay lắp ráp, sửa chữa hoặc vận hành thiết bị." }, { id: "builtin-r2", code: "R", text: "Tôi thích hoạt động thực hành hơn chỉ đọc lý thuyết." },
  { id: "builtin-i1", code: "I", text: "Tôi thường đặt câu hỏi vì sao và tìm cách kiểm chứng câu trả lời." }, { id: "builtin-i2", code: "I", text: "Tôi thích phân tích dữ liệu, tìm quy luật hoặc giải câu đố khó." },
  { id: "builtin-a1", code: "A", text: "Tôi thích tạo nội dung, hình ảnh, âm thanh hoặc ý tưởng mới." }, { id: "builtin-a2", code: "A", text: "Tôi muốn có không gian thử những cách thể hiện khác nhau." },
  { id: "builtin-s1", code: "S", text: "Tôi thấy có ý nghĩa khi giúp ai đó học được điều mới." }, { id: "builtin-s2", code: "S", text: "Tôi thích lắng nghe và phối hợp để mọi người cùng giải quyết vấn đề." },
  { id: "builtin-e1", code: "E", text: "Tôi sẵn lòng trình bày ý tưởng và rủ người khác cùng thực hiện." }, { id: "builtin-e2", code: "E", text: "Tôi thích đặt mục tiêu, sắp xếp công việc và theo dõi kết quả." },
  { id: "builtin-c1", code: "C", text: "Tôi thích sắp xếp tài liệu, con số hoặc quy trình cho thật rõ ràng." }, { id: "builtin-c2", code: "C", text: "Tôi thường để ý lỗi nhỏ và muốn hoàn thành việc theo từng bước." },
];

function Questionnaire() {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"questions" | "results">("questions");
  const [submittedResult, setSubmittedResult] = useState<{ code: Code; score: number }[]>([]);
  const contentQuery = usePublishedDesignContent("self-discovery");
  const { records } = contentQuery;
  const publicationState = publicContentQueryState(contentQuery);
  const publicRecords = useMemo(() => records.filter(isApprovedPublishedRecord).map(withPublicationFields), [records]);
  const questions = useMemo(() => selectBalancedQuestionPool(publicRecords, builtInQuestions, profileCodes), [publicRecords]);
  const hasIncompleteQuestionPool = useMemo(() => hasIncompleteEditorialPool(publicRecords, profileCodes), [publicRecords]);
  const questionSignature = useMemo(() => questions.map(question => `${question.id}:${question.code}:${question.text}`).join("|"), [questions]);
  useEffect(() => {
    setAnswers({});
    setStep(0);
    setMode("questions");
    setSubmittedResult([]);
  }, [questionSignature]);
  const rankAnswers = (answerSet: Record<string, number>) => {
    const totals: Record<Code, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    questions.forEach(question => { totals[question.code] += answerSet[question.id] ?? 0; });
    return (Object.keys(totals) as Code[]).filter(code => questions.some(question => question.code === code)).map(code => ({ code, score: totals[code] })).sort((a, b) => b.score - a.score);
  };
  const current = questions[Math.min(step, questions.length - 1)];
  const answered = questions.filter(question => typeof answers[question.id] === "number").length;
  const allRequiredAnswered = questions.every(question => typeof answers[question.id] === "number");
  const resultContent = publicRecords.filter(record => (!record.metadata.contentType || record.metadata.contentType === "question") && (Object.keys(profiles) as Code[]).includes(record.metadata.category as Code) && mode === "results" && submittedResult.slice(0, 3).some(result => result.code === record.metadata.category));
  const choose = (score: number) => setAnswers(previous => ({ ...previous, [current.id]: score }));
  const reset = () => { setAnswers({}); setStep(0); setMode("questions"); setSubmittedResult([]); };
  const submitAnswers = () => {
    if (!allRequiredAnswered) return;
    setSubmittedResult(rankAnswers(answers));
    setMode("results");
  };
  return <PublicLayout><DiscoveryFrame eyebrow="Khám phá bản thân" title="Điều gì khiến bạn thấy hứng thú?" intro="Một bài tự khám phá sở thích theo khung RIASEC. Không phải bài kiểm tra năng lực, chẩn đoán hay lời khuyên nghề nghiệp chuyên môn. Câu trả lời chỉ nằm trong phiên trình duyệt này.">
    {mode === "questions" ? <div className="mx-auto max-w-3xl rounded-3xl border border-[#e3e8ee] bg-white p-5 shadow-[0_18px_50px_-40px_rgba(23,34,53,.38)] sm:p-9">
       <div className="mb-7 flex items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#ba1c36]">Câu {step + 1} / {questions.length}</p><p className="mt-1 text-sm text-[#738093]">Chọn mức độ bạn thấy giống mình</p></div><span className="rounded-full bg-[#f3f5f7] px-3 py-1.5 text-xs font-semibold">{answered} đã trả lời</span></div>
      <div className="mb-8 h-2 overflow-hidden rounded-full bg-[#edf0f3]"><div className="h-full rounded-full bg-[#ba1c36] transition-all" style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      <h2 className="min-h-20 text-xl font-bold leading-8 sm:text-2xl" data-testid="text-question">{current.text}</h2>
      <div className="mt-7 grid grid-cols-5 gap-2 sm:gap-3">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" data-testid={`button-answer-${n}`} aria-pressed={answers[current.id] === n} onClick={() => choose(n)} className={`rounded-2xl border px-1 py-4 text-center transition sm:py-5 ${answers[current.id] === n ? "border-[#ba1c36] bg-[#fff3f3] text-[#a81830] shadow-sm" : "border-[#e2e7ed] hover:border-[#c8a2a8]"}`}><span className="block text-lg font-bold">{n}</span><span className="mt-1 block text-[10px] leading-4 text-[#758195] sm:text-xs">{["Không giống", "Ít giống", "Phân vân", "Khá giống", "Rất giống"][n - 1]}</span></button>)}</div>
       <div className="mt-8 flex items-center justify-between border-t border-[#edf0f3] pt-5"><button type="button" data-testid="button-question-back" disabled={step === 0} onClick={() => setStep(s => Math.max(0, s - 1))} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#526176] disabled:opacity-40"><ArrowLeft className="h-4 w-4" /> Câu trước</button>{step === questions.length - 1 ? <button type="button" data-testid="button-question-next" disabled={!allRequiredAnswered} onClick={submitAnswers} className="inline-flex items-center gap-2 rounded-xl bg-[#172235] px-5 py-3 text-sm font-bold text-white hover:bg-[#263952] disabled:cursor-not-allowed disabled:opacity-40">Xem kết quả <ArrowRight className="h-4 w-4" /></button> : <button type="button" data-testid="button-question-next" disabled={!answers[current.id]} onClick={() => setStep(s => Math.min(questions.length - 1, s + 1))} className="inline-flex items-center gap-2 rounded-xl bg-[#172235] px-5 py-3 text-sm font-bold text-white hover:bg-[#263952] disabled:cursor-not-allowed disabled:opacity-40">Tiếp theo <ArrowRight className="h-4 w-4" /></button>}</div>
     </div> : <section className="rounded-3xl bg-[#172235] p-6 text-white sm:p-9" data-testid="discovery-results">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#ffc27d]"><Sparkles className="h-4 w-4" />Kết quả tham khảo</p><h2 className="mt-2 text-2xl font-bold">Sở thích nổi bật của bạn</h2></div><button onClick={reset} data-testid="button-reset-questionnaire" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold hover:bg-white/10"><RotateCcw className="h-4 w-4" /> Làm lại</button></div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#c8d1dc]">Điểm chỉ tóm tắt câu trả lời trong lần này; các nhóm gần nhau đều đáng cân nhắc. Hãy xem đây là gợi ý để tự tìm hiểu, không phải kết luận về khả năng hay ngành phù hợp.</p>
       <div className="mt-6 grid gap-3 md:grid-cols-3">{submittedResult.slice(0, 3).map((item, index) => <article key={item.code} className={`rounded-2xl p-5 ${index === 0 ? "bg-white text-[#172235]" : "border border-white/15 bg-white/[.06]"}`} data-testid={`result-profile-${item.code}`}><div className="flex items-center justify-between"><span className={`rounded-full px-3 py-1 text-xs font-bold ${profiles[item.code].color}`}>{profiles[item.code].name}</span><strong className="text-xl">{item.score}<span className="ml-1 text-xs font-medium opacity-60">/{questions.filter(question => question.code === item.code).length * 5}</span></strong></div><p className="mt-3 text-sm leading-6 opacity-80">{profiles[item.code].description}</p><p className="mt-3 text-xs font-semibold opacity-70">Có thể tìm hiểu: {profiles[item.code].paths.join(" · ")}</p></article>)}</div>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/dinh-huong/nganh-nghe" className="inline-flex items-center gap-2 rounded-xl bg-[#f2a64a] px-5 py-3 text-sm font-bold text-[#172235] hover:bg-[#ffc27d]">Khám phá ngành nghề <ArrowRight className="h-4 w-4" /></Link><Link href="/dinh-huong/chon-nganh" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">Tìm chương trình học <ArrowRight className="h-4 w-4" /></Link></div>
      {resultContent.length > 0 && <div className="mt-8 border-t border-white/15 pt-6"><h3 className="font-bold">Hướng dẫn được xuất bản</h3><div className="mt-3 grid gap-3 md:grid-cols-2">{resultContent.map(record => <article key={record.id} className="rounded-xl bg-white p-4 text-[#172235]"><span className="inline-flex rounded-full bg-[#fff3e8] px-2 py-1 text-[10px] font-bold text-[#a85a19]">{publicationLabel(record, "editorial")}</span><h4 className="mt-2 font-bold">{record.title}</h4><p className="mt-1 text-sm text-[#657286]">{record.summary}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6">{record.body}</p>{record.sourceUrl && safeContentUrl(record.sourceUrl) && <a target="_blank" rel="noopener noreferrer" href={safeContentUrl(record.sourceUrl)} className="mt-2 inline-block text-sm font-semibold text-[#ba1c36]">Nguồn tham khảo</a>}</article>)}</div></div>}
       <button onClick={() => { setStep(0); setMode("questions"); }} data-testid="button-change-answers" className="mt-5 text-sm font-semibold text-[#ffc27d] underline underline-offset-4">Quay lại thay đổi câu trả lời</button>
    </section>}
     <div className="mt-7 rounded-2xl border border-[#f0dfc8] bg-[#fffaf3] p-4 text-sm leading-6 text-[#765c3d]"><Check className="mr-2 inline h-4 w-4" />Bài tham khảo giáo dục, không lưu hồ sơ hay định danh cá nhân. Bạn có thể quay lại bất kỳ câu nào để điều chỉnh.</div>
     {publicationState.loading && <p role="status" className="mt-3 rounded-xl border border-[#dfe5ec] bg-white p-3 text-xs text-[#687589]">Đang tải câu hỏi/tài liệu đã xuất bản; bài RIASEC tham khảo vẫn sẵn sàng.</p>}
     {publicationState.error && <p role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{publicationState.error}{publicationState.retry && <button type="button" onClick={publicationState.retry} className="ml-2 font-bold underline">Thử tải lại</button>}</p>}
      {hasIncompleteQuestionPool && <p role="status" className="mt-3 rounded-xl border border-[#dfe5ec] bg-white p-3 text-xs leading-5 text-[#687589]">Bộ câu hỏi đã xuất bản chưa đủ cân bằng giữa sáu nhóm; bài đánh giá đang dùng bộ câu hỏi tham khảo đầy đủ. Bài viết thư viện không tham gia chấm điểm.</p>}
    <PublishedPreviews kinds="self-discovery" title="Tài liệu khám phá bản thân" />
     <CareerLibrarySection section="self" />
  </DiscoveryFrame></PublicLayout>;
}

export default Questionnaire;