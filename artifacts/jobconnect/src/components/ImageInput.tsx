import { useId, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const KINDS = {
  logo: { size: 512, type: "image/webp", hint: "Ảnh vuông, nền sáng, từ 200×200.", frame: "h-20 w-20", fit: "object-contain p-1.5" },
  cover: { size: 1600, type: "image/jpeg", hint: "Ảnh ngang, nên từ 1200×400.", frame: "h-20 w-40", fit: "object-cover" },
} as const;

/** The addresses the API accepts: our own pictures, or an https address. */
export const isImageAddress = (value: string) => /^https:\/\/.+\..+/.test(value) || /^\/(api\/(v2\/images\/|companies\/\d+\/logo)|logos\/)/.test(value);

/** Shrinks the picture first, so a phone photo uploads fast and its location data stays on the device. */
async function shrink(file: File, { size, type }: { size: number; type: string }): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => { throw new Error("Không đọc được ảnh này. Hãy chọn ảnh PNG, JPG hoặc WebP."); });
  const scale = Math.min(1, size / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const pen = canvas.getContext("2d")!;
  if (type === "image/jpeg") { pen.fillStyle = "#fff"; pen.fillRect(0, 0, canvas.width, canvas.height); }
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.88));
  if (!blob) throw new Error("Trình duyệt không xử lý được ảnh này.");
  return blob;
}

async function upload(file: File, kind: keyof typeof KINDS): Promise<string> {
  const response = await fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/v2/images`, {
    method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/octet-stream" }, body: await shrink(file, KINDS[kind]),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Chưa tải được ảnh lên. Hãy thử lại.");
  return body.url;
}

/** Picks a logo or cover picture from the device, or takes a pasted https address. */
export default function ImageInput({ kind, label, value, onChange, error, disabled, hint }: {
  kind: keyof typeof KINDS; label: string; value: string; onChange: (value: string) => void; error?: string; disabled?: boolean; hint?: string;
}) {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [broken, setBroken] = useState("");
  const { frame, fit } = KINDS[kind];
  const message = problem || error || (value && broken === value ? "Không mở được ảnh ở địa chỉ này." : "");

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setProblem("");
    try { onChange(await upload(file, kind)); }
    catch (e) { setProblem(e instanceof Error ? e.message : "Chưa tải được ảnh lên."); }
    finally { setBusy(false); if (picker.current) picker.current.value = ""; }
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`} data-testid={`image-input-${kind}`}>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-medium text-slate-700">{label}</p>
      <div className="flex items-center gap-3">
        <div className={`${frame} flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-300`}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" />
            : value && broken !== value ? <img src={value} alt={`${label} đang dùng`} onError={() => setBroken(value)} className={`h-full w-full ${fit}`} />
              : <ImagePlus className="h-6 w-6" />}
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" disabled={disabled || busy} onChange={(e) => void pick(e.target.files?.[0])} />
          <Button type="button" size="sm" variant="outline" disabled={disabled || busy} onClick={() => picker.current?.click()}>{busy ? "Đang tải…" : value ? "Đổi ảnh" : "Chọn ảnh"}</Button>
          {value && <Button type="button" size="sm" variant="ghost" disabled={disabled || busy} onClick={() => { setProblem(""); onChange(""); }}><Trash2 className="mr-1 h-4 w-4" />Bỏ ảnh</Button>}
        </div>
      </div>
      <input aria-label={`${label}: dán đường dẫn ảnh`} className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#bd1e49] disabled:bg-slate-50"
        inputMode="url" maxLength={500} placeholder="Hoặc dán đường dẫn https://" disabled={disabled || busy} value={value.startsWith("/") ? "" : value} onChange={(e) => { setProblem(""); onChange(e.target.value.trim()); }} />
      {message ? <p role="alert" className="mt-1 text-xs text-red-600">{message}</p> : <p className="mt-1 text-xs text-slate-500">{hint ?? KINDS[kind].hint}</p>}
    </div>
  );
}
