/** One question, answered once: how it went after a result (candidate) or after a hire (employer). */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { inputClass } from "./shared";

const WORD = ["Rất không hài lòng", "Không hài lòng", "Bình thường", "Hài lòng", "Rất hài lòng"];
export default function SatisfactionPrompt({ question, privacy, given, send, busy }: {
  question: string; /** Who reads the answer. */ privacy: string; given: number | null; busy: boolean; send: (v: { score: number; comment: string | null }, done: { onSuccess: () => void; onError: (e: Error) => void }) => void;
}) {
  const { toast } = useToast(), [score, setScore] = useState(0), [comment, setComment] = useState("");
  if (given) return <section className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-700">Bạn đã trả lời: {given}/5, {WORD[given - 1]!.toLowerCase()}. Cảm ơn bạn.</section>;
  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <form onSubmit={(e) => { e.preventDefault(); if (score) send({ score, comment: comment.trim() || null }, { onSuccess: () => toast({ title: "Cảm ơn bạn đã trả lời" }), onError: (error) => toast({ title: "Không gửi được", description: error.message, variant: "destructive" }) }); }}>
        <fieldset>
          <legend className="font-bold text-slate-900">{question}</legend>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {WORD.map((word, i) => <label key={word} title={word} className={`grid h-10 w-10 cursor-pointer place-items-center rounded-lg border text-sm font-bold focus-within:ring-2 focus-within:ring-[#bd1e46] ${score === i + 1 ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-slate-300 bg-white text-slate-800"}`}>
              <input type="radio" name="score" className="sr-only" checked={score === i + 1} onChange={() => setScore(i + 1)} aria-label={`${i + 1} điểm, ${word.toLowerCase()}`} />{i + 1}</label>)}
            <span className="ml-1 text-xs text-slate-600">{score ? WORD[score - 1] : "1 là rất không hài lòng, 5 là rất hài lòng"}</span>
          </div>
        </fieldset>
        {score > 0 && <textarea aria-label="Ý kiến thêm, không bắt buộc" placeholder="Ý kiến thêm, không bắt buộc" rows={2} maxLength={500} className={`${inputClass} mt-2`} value={comment} onChange={(e) => setComment(e.target.value)} />}
        <div className="mt-2 flex flex-wrap items-center gap-3"><Button type="submit" size="sm" disabled={!score || busy}>Gửi</Button><span className="text-xs text-slate-600">{privacy}</span></div>
      </form>
    </section>
  );
}
