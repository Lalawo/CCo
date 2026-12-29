import { useRef, useState } from "react";
import { ImagePlus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getHomeHeroSlides, HOME_HERO_SLIDE_NAMES, isHeroImageSource } from "@/pages/home-content";

/** The API refuses anything longer, so uploads are scaled and compressed to stay under it. */
const MAX_IMAGE_CHARS = 1_500_000;
const MAX_WIDTH = 1600;
/** Below this width the picture turns soft on a large screen. */
const MIN_WIDTH = 1280;
/** Largest file accepted before compression. */
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const HERO_IMAGE_REQUIREMENTS = [
  "Kích thước nên dùng: 1600 × 900 px (tỉ lệ 16:9). Tối thiểu 1280 × 720 px, ảnh lớn hơn sẽ tự thu về rộng 1600 px.",
  "Định dạng: JPG, PNG hoặc WebP. Ảnh gốc tối đa 10 MB, hệ thống tự nén sang WebP chất lượng 82%, thường còn dưới 300 KB.",
  "Bố cục: phần chữ nằm ở 45% bên trái và nền bên đó được làm tối. Đặt người, sản phẩm hay logo ở nửa bên phải, tránh 20% phía dưới vì ô tìm kiếm nằm đè lên. Trên màn hình cao ảnh có thể bị cắt bớt mép phải và mép dưới.",
  "Trên điện thoại ảnh hiện thành khung 16:10, cắt giữ phần bên phải.",
];

type ImageInfo = { width: number; height: number; bytes: number | null; note?: string };

export const formatBytes = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Bytes behind a data URL, without decoding it. */
function dataUrlBytes(value: string): number {
  const base64 = value.slice(value.indexOf(",") + 1);
  return Math.floor(base64.length * 3 / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
}

/** Warnings shown under a picture so the admin knows before publishing that it will look soft or be cropped. */
export function heroImageWarnings(width: number, height: number): string[] {
  const warnings: string[] = [];
  if (width < MIN_WIDTH) warnings.push(`Ảnh rộng ${width} px, nhỏ hơn ${MIN_WIDTH} px nên sẽ bị mờ trên màn hình lớn.`);
  const ratio = width / height;
  if (Math.abs(ratio - 16 / 9) / (16 / 9) > 0.15) warnings.push(`Tỉ lệ ảnh ${ratio.toFixed(2).replace(".", ",")}:1 khác xa 16:9 (1,78:1) nên sẽ bị cắt bớt.`);
  return warnings;
}

export function heroImagesInvalid(images: readonly string[] | undefined): boolean {
  return (images ?? []).some((value) => value.trim() !== "" && !isHeroImageSource(value.trim()));
}

/** Reads a picture, scales it to at most 1600 px wide and returns it as a compressed data URL. */
async function compressImage(file: File): Promise<{ url: string; note: string }> {
  const bitmap = await createImageBitmap(file);
  const original = `${bitmap.width} × ${bitmap.height} px, ${formatBytes(file.size)}`;
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    let url = canvas.toDataURL("image/webp", quality);
    if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= MAX_IMAGE_CHARS) {
      const format = url.startsWith("data:image/webp") ? "WebP" : "JPG";
      return { url, note: `Ảnh gốc ${original}. Đã nén sang ${format} chất lượng ${Math.round(quality * 100)}%.` };
    }
  }
  throw new Error("Ảnh quá lớn kể cả sau khi nén. Hãy chọn ảnh nhỏ hơn.");
}

export function HeroImagesEditor({ value, onChange }: { value: string[] | undefined; onChange: (next: string[]) => void }) {
  const images = Array.from({ length: HOME_HERO_SLIDE_NAMES.length }, (_, index) => value?.[index] ?? "");
  const defaults = getHomeHeroSlides({ title: "", accent: "", subtitle: "" });
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<Record<string, ImageInfo>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});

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
    if (file.size > MAX_FILE_BYTES) { setError(`Ảnh ${formatBytes(file.size)} lớn hơn giới hạn 10 MB.`); return; }
    setBusy(index);
    try {
      const { url, note } = await compressImage(file);
      setNotes((current) => ({ ...current, [index]: note }));
      setAt(index, url);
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
      </div>
      <ul className="list-disc space-y-1 rounded-lg bg-[#f5f8fb] py-3 pl-7 pr-3 text-xs leading-5 text-[#4b5a6e]" data-testid="text-home-hero-image-requirements">
        {HERO_IMAGE_REQUIREMENTS.map((line) => <li key={line}>{line}</li>)}
      </ul>
      {images.map((image, index) => {
        const trimmed = image.trim();
        const invalid = trimmed !== "" && !isHeroImageSource(trimmed);
        const preview = trimmed && !invalid ? trimmed : defaults[index]?.image;
        const uploaded = trimmed.startsWith("data:");
        return (
          <div key={index} className="flex gap-3 rounded-lg border border-[#e3e8ef] p-3" data-testid={`editor-home-hero-image-${index}`}>
            <img
              src={preview}
              alt=""
              className="h-16 w-28 shrink-0 rounded-md bg-[#0b1220] object-cover"
              onLoad={(event) => {
                const { naturalWidth: width, naturalHeight: height } = event.currentTarget;
                const source = preview ?? "";
                if (info[source]?.width === width) return;
                setInfo((current) => ({ ...current, [source]: { width, height, bytes: source.startsWith("data:") ? dataUrlBytes(source) : null } }));
                // Same-site files report their size; other sites usually do not allow it.
                if (!source.startsWith("data:") && source.startsWith("/")) {
                  void fetch(source, { method: "HEAD" }).then((response) => {
                    const length = Number(response.headers.get("content-length"));
                    if (length > 0) setInfo((current) => ({ ...current, [source]: { ...current[source], bytes: length } }));
                  }).catch(() => undefined);
                }
              }}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-x-2">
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
                  className={`h-8 min-w-[min(12rem,100%)] flex-1 text-xs ${invalid ? "border-red-400" : ""}`}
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
              {!invalid && preview && info[preview] && (
                <div className="text-[11px] leading-4 text-[#5b6a7e]" data-testid={`text-home-hero-image-info-${index}`}>
                  <p>
                    Đang dùng: <b>{info[preview].width} × {info[preview].height} px</b>
                    {info[preview].bytes ? <> · <b>{formatBytes(info[preview].bytes!)}</b></> : null}
                  </p>
                  {uploaded && notes[index] && <p>{notes[index]}</p>}
                  {heroImageWarnings(info[preview].width, info[preview].height).map((warning) => <p key={warning} className="text-amber-700">{warning}</p>)}
                </div>
              )}
            </div>
          </div>
        );
      })}
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
