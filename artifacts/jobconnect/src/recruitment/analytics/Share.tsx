/** "Tạo ảnh chia sẻ": shows exactly what will leave C-Co, then lets the reader save it, send it on, or copy the words. */
import { useEffect, useRef, useState } from "react";
import { Copy, Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { FORMATS, MIN_PEOPLE, captionOf, drawCard, shareLink, type Format, type ShareCard } from "./share-card";

const fileOf = (canvas: HTMLCanvasElement, f: Format) => new Promise<File>((done, fail) => canvas.toBlob((blob) => (blob ? done(new File([blob], `c-co-ket-qua-${f.key}.png`, { type: "image/png" })) : fail(new Error("Trình duyệt không tạo được ảnh."))), "image/png"));

/** `card` is null while the figures are too small to publish; the button then says why instead of disappearing. */
export function ShareButton({ card, why = `Cần ít nhất ${MIN_PEOPLE} người để tạo ảnh, tránh lộ danh tính.`, tone = "dark" }: { card: ShareCard | null; why?: string; tone?: "dark" | "light" }) {
  const [open, setOpen] = useState(false);
  if (!card) return <p className={`max-w-60 text-xs print:hidden ${tone === "dark" ? "text-slate-300" : "text-slate-500"}`}>Chưa tạo được ảnh chia sẻ. {why}</p>;
  return <>
    <Button type="button" size="sm" variant={tone === "dark" ? "secondary" : "outline"} className="print:hidden" onClick={() => setOpen(true)}><Share2 className="mr-1.5 h-4 w-4" />Tạo ảnh chia sẻ</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">{open && <Editor card={card} />}</DialogContent></Dialog>
  </>;
}

function Editor({ card }: { card: ShareCard }) {
  const canvas = useRef<HTMLCanvasElement>(null), [format, setFormat] = useState<Format>(FORMATS[0]), { toast } = useToast();
  const link = shareLink(window.location.origin, card.path), caption = captionOf(card, link);
  useEffect(() => {
    let live = true;
    const draw = () => { if (live && canvas.current) drawCard(canvas.current, card, format); };
    draw();
    // Weights the page has not used yet arrive a moment later.
    void Promise.all(["500", "700", "800"].map((w) => document.fonts.load(`${w} 40px 'Be Vietnam Pro'`, "Tuyển được 0123"))).then(draw, () => {});
    return () => { live = false; };
  }, [card, format]);
  const fail = (e: unknown) => { if ((e as Error)?.name !== "AbortError") toast({ title: "Không thực hiện được", description: (e as Error)?.message, variant: "destructive" }); };
  async function save() {
    try {
      const file = await fileOf(canvas.current!, format), a = document.createElement("a");
      a.href = URL.createObjectURL(file); a.download = file.name; a.click(); window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } catch (e) { fail(e); }
  }
  const canShare = typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] });
  return (
    <>
      <DialogHeader><DialogTitle>Ảnh chia sẻ kết quả</DialogTitle><DialogDescription>Chỉ gồm số tổng đang thấy trong ảnh, không có tên người nào. C-Co không tự đăng, bạn chọn nơi đăng.</DialogDescription></DialogHeader>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Khổ ảnh">{FORMATS.map((f) => (
        <button key={f.key} type="button" aria-pressed={f.key === format.key} onClick={() => setFormat(f)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${f.key === format.key ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-slate-300 bg-white text-slate-700"}`}>{f.label}</button>))}</div>
      <canvas ref={canvas} role="img" aria-label={`${card.owner}, ${card.period}: ${card.headline.value} ${card.headline.label}`} className="mx-auto block max-h-[46vh] max-w-full rounded-lg border border-slate-200" />
      <p className="whitespace-pre-line break-words rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{caption}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void save()}><Download className="mr-1.5 h-4 w-4" />Tải ảnh</Button>
        {canShare && <Button type="button" variant="outline" onClick={() => void fileOf(canvas.current!, format).then((file) => navigator.share({ files: [file], text: caption })).catch(fail)}><Share2 className="mr-1.5 h-4 w-4" />Gửi qua ứng dụng</Button>}
        <Button type="button" variant="outline" onClick={() => void navigator.clipboard.writeText(caption).then(() => toast({ title: "Đã sao chép lời giới thiệu" }), fail)}><Copy className="mr-1.5 h-4 w-4" />Sao chép lời giới thiệu</Button>
      </div>
    </>
  );
}
