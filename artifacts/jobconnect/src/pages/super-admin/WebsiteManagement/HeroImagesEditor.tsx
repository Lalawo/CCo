import { useRef, useState } from "react";
import { ImagePlus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getHomeHeroSlides, HOME_HERO_SLIDE_NAMES, isHeroImageSource } from "@/pages/home-content";

/** The API refuses anything longer, so uploads are scaled and compressed to stay under it. */
const MAX_IMAGE_CHARS = 1_500_000;
const MAX_WIDTH = 1600;

export function heroImagesInvalid(images: readonly string[] | undefined): boolean {
  return (images ?? []).some((value) => value.trim() !== "" && !isHeroImageSource(value.trim()));
}

/** Reads a picture, scales it to at most 1600 px wide and returns it as a compressed data URL. */
async function compressImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    let url = canvas.toDataURL("image/webp", quality);
    if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= MAX_IMAGE_CHARS) return url;
  }
  throw new Error("Ảnh quá lớn kể cả sau khi nén. Hãy chọn ảnh nhỏ hơn.");
}

export function HeroImagesEditor({ value, onChange }: { value: string[] | undefined; onChange: (next: string[]) => void }) {
  const images = Array.from({ length: HOME_HERO_SLIDE_NAMES.length }, (_, index) => value?.[index] ?? "");
  const defaults = getHomeHeroSlides({ title: "", accent: "", subtitle: "" });
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setAt = (index: number, next: string) => {
    const updated = images.map((item, itemIndex) => itemIndex === index ? next : item);
    // Trailing empty entries carry no information, so the saved list stays short.
    while (updated.length && !updated[updated.length - 1]) updated.pop();
    onChange(updated);
  };

  const upload = async (index: number, file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setError("Chỉ nhận ảnh JPG, PNG hoặc WebP."); return; }
    setBusy(index);
    try {
      setAt(index, await compressImage(file));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không đọc được ảnh.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3" data-testid="editor-home-hero-images">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-[#25334a]">Ảnh nền các slide</span>
        <span className="text-xs text-[#718095]">Ảnh ngang, nên 1600 × 900. Phần chữ nằm bên trái nên chủ thể ảnh đặt bên phải.</span>
      </div>
      {images.map((image, index) => {
        const trimmed = image.trim();
        const invalid = trimmed !== "" && !isHeroImageSource(trimmed);
        const preview = trimmed && !invalid ? trimmed : defaults[index]?.image;
        const uploaded = trimmed.startsWith("data:");
        return (
          <div key={index} className="flex gap-3 rounded-lg border border-[#e3e8ef] p-3" data-testid={`editor-home-hero-image-${index}`}>
            <img src={preview} alt="" className="h-16 w-28 shrink-0 rounded-md bg-[#0b1220] object-cover" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[#25334a]">{HOME_HERO_SLIDE_NAMES[index]}</span>
                <span className="text-[11px] text-[#8490a0]">{!trimmed ? "Ảnh mặc định" : uploaded ? "Ảnh đã tải lên" : "Ảnh từ đường dẫn"}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Input
                  aria-label={`Đường dẫn ảnh ${HOME_HERO_SLIDE_NAMES[index]}`}
                  placeholder="https://… hoặc để trống dùng ảnh mặc định"
                  value={uploaded ? "" : image}
                  disabled={uploaded}
                  onChange={(event) => setAt(index, event.target.value)}
                  className={`h-8 min-w-[12rem] flex-1 text-xs ${invalid ? "border-red-400" : ""}`}
                  data-testid={`input-home-hero-image-${index}`}
                />
                <input ref={(node) => { inputs.current[index] = node; }} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { void upload(index, event.target.files?.[0]); event.target.value = ""; }} />
                <Button type="button" size="sm" variant="outline" className="h-8" disabled={busy !== null} onClick={() => inputs.current[index]?.click()} data-testid={`button-upload-home-hero-image-${index}`}>
                  <ImagePlus className="mr-1.5 h-3.5 w-3.5" /> {busy === index ? "Đang nén…" : "Tải ảnh lên"}
                </Button>
                {trimmed && (
                  <Button type="button" size="sm" variant="ghost" className="h-8" onClick={() => setAt(index, "")} data-testid={`button-reset-home-hero-image-${index}`}>
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Mặc định
                  </Button>
                )}
              </div>
              {invalid && <p className="text-xs text-red-600">Đường dẫn phải bắt đầu bằng https:// hoặc /.</p>}
            </div>
          </div>
        );
      })}
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
