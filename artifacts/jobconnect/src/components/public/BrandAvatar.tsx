import { useState } from "react";

/**
 * A logo when one was uploaded; otherwise a generated emblem (hue and shape from the name) so every
 * company and school card has a recognisable picture instead of a bare letter.
 */
/* Muted, close-hue pairs: varied like real company logos, never neon. */
const PALETTE: [string, string][] = [
  ["#2f6db5", "#5b93d3"], ["#2c7f86", "#5aa7ab"], ["#3b8260", "#6fb08d"], ["#a8712a", "#cf9c54"],
  ["#4a5f8a", "#7b90b8"], ["#a9573f", "#cd8a70"], ["#1f6f9c", "#559fc4"], ["#5f7a3a", "#92ab66"],
];

const hash = (text: string) => [...text.replace(/^\[Mẫu\]\s*/, "")].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

export function initialsOf(name: string, max = 2) {
  const words = name.replace(/^\[Mẫu\]\s*/, "")
    .replace(/^(công ty|cty|tập đoàn)\s+(tnhh|cổ phần|cp)?\s*/i, "")
    .replace(/^(trường\s+)?(đại học|cao đẳng|học viện)\s*/i, "")
    .split(/\s+/).filter((word) => word && !/^(và|của|-|–)$/i.test(word));
  return words.slice(0, max).map((word) => word[0]?.toLocaleUpperCase("vi")).join("") || "C";
}

export function brandColors(name: string) {
  return PALETTE[hash(name) % PALETTE.length];
}

export default function BrandAvatar({ name, src, kind = "company", label, className = "h-14 w-14", rounded = "rounded-2xl" }: {
  name: string; src?: string | null; kind?: "company" | "school"; label?: string; className?: string; rounded?: string;
}) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) {
    return <span className={`${className} ${rounded} flex shrink-0 items-center justify-center overflow-hidden border border-black/5 bg-white shadow-sm`}>
      <img src={src} alt={`Logo ${name}`} loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-contain p-1.5" />
    </span>;
  }
  const seed = hash(name);
  const [from, to] = brandColors(name);
  const text = label ?? initialsOf(name, kind === "school" ? 3 : 2);
  const id = `ba-${seed}`;
  const size = text.length > 2 ? 30 : 38;
  return (
    <span className={`${className} ${kind === "school" ? "" : rounded} relative flex shrink-0 items-center justify-center overflow-hidden ${kind === "school" ? "" : "shadow-[0_8px_20px_-10px_rgba(15,23,42,.55)] ring-2 ring-white"}`} role="img" aria-label={`Biểu trưng ${name}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>
          <clipPath id={`${id}-c`}>{kind === "school"
            ? <path d="M50 3 92 16v34c0 24-18 40-42 47C26 90 8 74 8 50V16Z" />
            : <rect width="100" height="100" />}</clipPath>
        </defs>
        <g clipPath={`url(#${id}-c)`}>
          <rect width="100" height="100" fill={`url(#${id}-g)`} />
          {/* Each emblem gets its own soft geometry so neighbouring cards don't look identical. */}
          <circle cx={20 + (seed % 60)} cy={10 + ((seed >> 4) % 30)} r={26 + (seed % 14)} fill="#fff" opacity=".16" />
          <circle cx={80 - ((seed >> 2) % 40)} cy={90} r={30} fill="#000" opacity=".10" />
          {kind === "school" && <path d="M8 66h84" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />}
        </g>
        {kind === "school" && <path d="M50 3 92 16v34c0 24-18 40-42 47C26 90 8 74 8 50V16Z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" />}
        <text x="50" y={kind === "school" ? 54 : 52} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontFamily="'Be Vietnam Pro', system-ui, sans-serif" fontWeight="800" fontSize={size} letterSpacing="-1">{text}</text>
        {kind === "school" && <path d="M38 78c4-3 8-4 12-4s8 1 12 4" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" />}
      </svg>
    </span>
  );
}
