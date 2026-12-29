/** Rules, words and drawing of the pictures a reader may post outside C-Co. Nothing is sent anywhere: the reader downloads or shares it. */
export type Fact = { value: string; label: string };
export type ShareCard = {
  /** Whose result it is. */ owner: string; period: string; headline: Fact; facts: Fact[]; /** Whole months only. */ months?: { label: string; value: number }[];
  /** The page people are sent to. */ path: string;
};

/** Fewer people than this and colleagues could work out who they are. */
export const MIN_PEOPLE = 5;
/** A share of fewer cases than this says little and would look like a boast. */
export const MIN_CASES = 20;
export const countFact = (n: number | null | undefined, value: string, label: string): Fact | null => (n != null && n >= MIN_PEOPLE ? { value, label } : null);
export const rateFact = (rate: number | null | undefined, cases: number, value: string, label: string): Fact | null => (rate != null && cases >= MIN_CASES ? { value, label } : null);
export const known = (facts: (Fact | null)[]): Fact[] => facts.filter((f): f is Fact => !!f).slice(0, 3);
/** The month under way always looks like a drop, so it is left out; small months are too, for the same reason as MIN_PEOPLE. */
export function wholeMonths<T extends { month: string }>(points: T[], value: (p: T) => number, today: string) {
  const months = points.filter((p) => p.month < today.slice(0, 7)).map((p) => ({ label: `T${Number(p.month.slice(5))}`, value: value(p) }));
  return months.length >= 3 && months.every((m) => m.value === 0 || m.value >= MIN_PEOPLE) && months.some((m) => m.value) ? months : undefined;
}

export const shareLink = (origin: string, path: string) => `${origin}${path}?utm_medium=share&utm_campaign=the-ket-qua`;
export const captionOf = (c: ShareCard, link: string) =>
  `${c.owner} (${c.period}): ${c.headline.value} ${c.headline.label}.${c.facts.length ? ` Cụ thể: ${c.facts.map((f) => `${f.value} ${f.label}`).join(", ")}.` : ""}\n${link}`;

export const FORMATS = [
  { key: "vuong", label: "Bài đăng", width: 1080, height: 1080 }, { key: "ngang", label: "Ảnh ngang", width: 1200, height: 630 }, { key: "doc", label: "Tin dọc", width: 1080, height: 1920 },
] as const;
export type Format = (typeof FORMATS)[number];

const FONT = "'Be Vietnam Pro', system-ui, sans-serif", NAVY = "#141d2f", RED = "#ba1c3d", PALE = "#f7d9e0";
/** Splits at spaces so every line fits; the last line allowed is cut with an ellipsis. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, most: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= width || !line) line = next; else { lines.push(line); line = word; }
  }
  lines.push(line);
  if (lines.length <= most) return lines;
  let last = lines[most - 1]!;
  while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
  return [...lines.slice(0, most - 1), `${last}…`];
}

export function drawCard(canvas: HTMLCanvasElement, c: ShareCard, f: Format) {
  const { width: w, height: h } = f, ctx = canvas.getContext("2d")!, wide = w > h, tall = h > 1500, pad = wide ? 56 : 80, s = wide ? 0.75 : tall ? 1.12 : 1;
  canvas.width = w; canvas.height = h;
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = "left") => { ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "alphabetic"; ctx.fillText(value, x, y); };
  /** Shrinks a single line until it fits. */
  const fit = (value: string, x: number, y: number, size: number, weight: number, color: string, most: number) => { let n = size; do { ctx.font = `${weight} ${n}px ${FONT}`; n -= 2; } while (ctx.measureText(value).width > most && n > 14); text(value, x, y, n + 2, weight, color); };

  const foot = Math.round(150 * s), body = h - foot;
  ctx.fillStyle = RED; ctx.fillRect(0, 0, w, body);
  ctx.fillStyle = NAVY; ctx.fillRect(0, body, w, foot);

  // Mark and owner
  const mark = 60 * s, top = tall ? 230 : pad;
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect(pad, top, mark, mark, 14 * s); ctx.fill();
  ctx.save(); ctx.translate(pad, top); ctx.scale(mark / 64, mark / 64); ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.stroke(new Path2D("M22 25v-4.5A4.5 4.5 0 0 1 26.5 16h11a4.5 4.5 0 0 1 4.5 4.5V25M18 23h28a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V28a5 5 0 0 1 5-5M13 33h38M27 32v5h10v-5")); ctx.restore();
  const beside = pad + mark + 20 * s, line = wide ? w * 0.56 - pad : w - pad * 2;
  fit(c.owner, beside, top + mark * 0.44, 32 * s, 700, "#fff", (wide ? w - pad * 2 : line) - mark - 20 * s);
  text(c.period, beside, top + mark * 0.98, 25 * s, 500, PALE);

  // The one number
  const big = wide ? 190 : tall ? 360 : 290, y = wide ? 330 : tall ? (c.months ? 720 : 900) : 470;
  fit(c.headline.value, pad - 6, y, big, 800, "#fff", line);
  ctx.font = `700 ${(wide ? 60 : 54) * s}px ${FONT}`;
  const label = wrap(ctx, c.headline.label, line, 2), step = (wide ? 74 : 68) * s;
  label.forEach((l, i) => text(l, pad, y + step * (i + 1.25), (wide ? 60 : 54) * s, 700, "#fff"));

  // Months: beside the number on a wide picture, below it otherwise
  const under = y + step * (label.length + 1.25);
  const factsTop = wide ? 0 : body - (tall ? 260 : 175);
  if (c.months) {
    const x0 = wide ? w * 0.6 : pad, x1 = w - pad, bottom = wide ? (c.facts.length ? 330 : body - 80) : factsTop - (tall ? 150 : 85), height = Math.max(0, bottom - (wide ? 150 : under + (tall ? 60 : 20)));
    const most = Math.max(...c.months.map((m) => m.value)), slot = (x1 - x0) / c.months.length, bar = Math.min(slot * 0.62, 84);
    if (height > 60) c.months.forEach((m, i) => {
      const x = x0 + slot * i + (slot - bar) / 2, tallness = m.value ? Math.max(4, (m.value / most) * (height - 34 * s)) : 0, last = i === c.months!.length - 1;
      ctx.fillStyle = last ? "#fff" : "rgba(255,255,255,.42)"; ctx.beginPath(); ctx.roundRect(x, bottom - tallness, bar, tallness, [8 * s, 8 * s, 0, 0]); ctx.fill();
      text(m.value.toLocaleString("vi-VN"), x + bar / 2, bottom - tallness - 10 * s, 24 * s, 700, "#fff", "center");
      text(m.label, x + bar / 2, bottom + 32 * s, 24 * s, 500, PALE, "center");
    });
  }
  // Up to three facts
  c.facts.forEach((fact, i) => {
    const x0 = wide ? w * 0.6 : pad, room = wide ? w - pad - x0 : (w - pad * 2) / c.facts.length;
    if (wide) {
      const each = c.months ? room / c.facts.length : room, x = c.months ? x0 + each * i : x0, fy = c.months ? 420 : 200 + i * 108;
      fit(fact.value, x, fy, c.months ? 34 : 50, 800, "#fff", each - 16);
      ctx.font = `500 ${c.months ? 17 : 23}px ${FONT}`;
      wrap(ctx, fact.label, each - 14, c.months ? 2 : 1).forEach((l, n) => text(l, x, fy + (c.months ? 26 + n * 22 : 34), c.months ? 17 : 23, 500, PALE));
      return;
    }
    const x = x0 + room * i;
    if (i) { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x - 18, factsTop, 2, 120 * s); }
    fit(fact.value, x + (i ? 6 : 0), factsTop + 48 * s, 50 * s, 800, "#fff", room - 40);
    ctx.font = `500 ${24 * s}px ${FONT}`;
    wrap(ctx, fact.label, room - 36, 2).forEach((l, n) => text(l, x + (i ? 6 : 0), factsTop + (88 + n * 31) * s, 24 * s, 500, PALE));
  });
  text("CareerConnect.vn", pad, body + foot * 0.6, 38 * s, 800, "#fff");
  text("Số liệu ghi nhận trên C-Co", w - pad, body + foot * 0.59, 24 * s, 500, "#b6becb", "right");
}
