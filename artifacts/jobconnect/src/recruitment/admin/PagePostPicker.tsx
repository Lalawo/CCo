import { useState } from "react";
import { AlertTriangle, CalendarClock, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ErrorNote, Spinner, inputClass } from "../shared";
import { usePageDrafts, useSocialActions, type PageDrafts, type PagePosting } from "../social";

/** Three AI versions side by side: the admin picks one, may edit it, and only that one goes to the Page. */
export default function PagePostPicker({ posting, pageReady, onClose }: { posting: PagePosting; pageReady: boolean; onClose: () => void }) {
  const drafts = usePageDrafts(posting.publicId);
  const { writeDrafts } = useSocialActions();
  const writing = writeDrafts.isPending || Boolean(drafts.data?.busy);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chọn bài đăng Fanpage</DialogTitle>
          <DialogDescription>{posting.title} · {posting.owner}</DialogDescription>
        </DialogHeader>
        {writing ? <Spinner label="AI đang soạn 3 mẫu, thường mất dưới một phút…" />
          : drafts.isLoading ? <Spinner />
          : !drafts.data ? <ErrorNote error={drafts.error} onRetry={() => drafts.refetch()} />
          : <Choice key={JSON.stringify(drafts.data.versions)} drafts={drafts.data} posting={posting} pageReady={pageReady} error={writeDrafts.error?.message ?? null} onWrite={() => writeDrafts.mutate(posting.publicId)} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function Choice({ drafts, posting, pageReady, error, onWrite, onClose }: { drafts: PageDrafts; posting: PagePosting; pageReady: boolean; error: string | null; onWrite: () => void; onClose: () => void }) {
  const { publish } = useSocialActions();
  const { toast } = useToast();
  const options = drafts.versions.length ? drafts.versions : [{ label: "Mẫu có sẵn", text: drafts.standard, warnings: [] }];
  const [picked, setPicked] = useState<number | null>(drafts.versions.length ? null : 0);
  const [texts, setTexts] = useState(options.map((o) => o.text));
  const text = picked === null ? "" : texts[picked]!.trim();
  const send = (when: "now" | "queue") => publish.mutate({ publicId: posting.publicId, text, when }, {
    onSuccess: () => { toast({ title: when === "now" ? "Đã đăng lên Fanpage" : "Đã xếp lịch đăng", description: posting.title }); onClose(); },
    onError: (e) => toast({ title: when === "now" ? "Chưa đăng được" : "Chưa xếp lịch được", description: e.message, variant: "destructive" }),
  });
  const problem = error ?? (drafts.versions.length ? null : drafts.error);
  return (
    <>
      {problem && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{problem}</p>}
      {!drafts.versions.length && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
          <p className="min-w-0 flex-1 basis-56">{drafts.configured ? "Tin này chưa có mẫu do AI soạn." : <>Để AI soạn 3 mẫu, hãy thêm biến môi trường <code>ANTHROPIC_API_KEY</code> trên máy chủ. Trong lúc chờ, bạn vẫn đăng được mẫu có sẵn.</>}</p>
          {drafts.configured && <Button size="sm" onClick={onWrite}><Sparkles className="mr-1 h-4 w-4" />Soạn 3 mẫu</Button>}
        </div>
      )}
      <div role="radiogroup" aria-label="Mẫu bài đăng" className={options.length > 1 ? "grid gap-3 md:grid-cols-3" : ""}>
        {options.map((o, i) => (
          <div key={o.label} className={`flex min-w-0 flex-col rounded-2xl border p-3 ${picked === i ? "border-[#bd1e49] ring-2 ring-[#bd1e49]/20" : "border-slate-200"}`}>
            <label className="flex cursor-pointer items-center gap-2 font-bold text-slate-900">
              <input type="radio" name="page-post" className="h-4 w-4 accent-[#bd1e49]" checked={picked === i} onChange={() => setPicked(i)} />{o.label}
            </label>
            {picked === i
              ? <textarea aria-label={`Nội dung ${o.label}`} maxLength={3000} rows={14} className={`${inputClass} mt-2 flex-1`} value={texts[i]} onChange={(e) => setTexts((t) => t.map((v, j) => (j === i ? e.target.value : v)))} />
              : <button type="button" tabIndex={-1} className="mt-2 flex flex-1 items-start text-left text-sm text-slate-700" onClick={() => setPicked(i)}><span className="min-w-0 whitespace-pre-line [overflow-wrap:anywhere]">{texts[i]}</span></button>}
            {o.warnings.map((w) => ({ ...w, found: w.found.filter((f) => texts[i]!.includes(f)) })).filter((w) => w.found.length).map((w) => (
              <p key={w.note} className="mt-2 flex items-start gap-1.5 text-sm text-amber-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{w.note}: {w.found.join(", ")}</p>
            ))}
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
        <p className="mb-1 font-medium text-slate-900">Tự thêm ở cuối bài</p>
        <p className="whitespace-pre-line [overflow-wrap:anywhere]">{drafts.tail}</p>
      </div>
      {!pageReady && <p className="text-sm text-amber-700">Chưa kết nối Fanpage nên chưa đăng được. Xem các bước ở tab Fanpage.</p>}
      <DialogFooter className="gap-2 sm:justify-between sm:space-x-0">
        {drafts.versions.length > 0 ? <Button variant="ghost" disabled={publish.isPending || !drafts.configured} onClick={onWrite}><Sparkles className="mr-1 h-4 w-4" />Soạn lại 3 mẫu khác</Button> : <span />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" disabled={!pageReady || text.length < 20 || publish.isPending} onClick={() => send("queue")}><CalendarClock className="mr-1 h-4 w-4" />Xếp lịch đăng</Button>
          <Button disabled={!pageReady || text.length < 20 || publish.isPending} onClick={() => send("now")}><Send className="mr-1 h-4 w-4" />{publish.isPending ? "Đang gửi…" : "Đăng mẫu đã chọn"}</Button>
        </div>
      </DialogFooter>
    </>
  );
}
