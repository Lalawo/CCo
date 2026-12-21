import { useState } from "react";
import { brandColors } from "@/components/public/BrandAvatar";

const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 11);

/**
 * Ảnh khuôn viên trường dưới logo trên thẻ trường. Trường đã tải ảnh thì hiện ảnh thật;
 * chưa có (hoặc ảnh lỗi) thì vẽ một khuôn viên minh họa theo màu của biểu trưng để thẻ nào cũng có hình.
 */
export default function SchoolCover({ name, src, className = "aspect-[16/9]" }: { name: string; src?: string | null; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) {
    return (
      <div className={`${className} relative w-full overflow-hidden rounded-xl bg-[#eef1f5]`}>
        <img src={src} alt={`Khuôn viên ${name}`} loading="lazy" onError={() => setBroken(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
      </div>
    );
  }

  const seed = hash(name);
  const [from, to] = brandColors(name);
  const id = `sc-${seed}`;
  const wings = 3 + (seed % 3);          // số gian mỗi bên
  const towerHigh = seed % 2 === 0;       // có tháp giữa hay không
  const trees = [12 + (seed % 10), 88 - ((seed >> 3) % 10)];

  return (
    <div className={`${className} relative w-full overflow-hidden rounded-xl`} role="img" aria-label={`Hình minh họa khuôn viên ${name}`}>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]" aria-hidden>
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={from} stopOpacity=".22" />
            <stop offset="1" stopColor={to} stopOpacity=".08" />
          </linearGradient>
          <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="#f7f8fa" />
        <rect width="320" height="180" fill={`url(#${id}-sky)`} />
        <circle cx={40 + (seed % 220)} cy={34} r={16} fill="#fff" opacity=".8" />
        {/* Đồi phía sau */}
        <path d="M0 132 C60 108 120 118 170 112 S270 100 320 116 V180 H0Z" fill={to} opacity=".16" />
        {/* Toà nhà chính */}
        <g>
          <rect x="70" y="84" width="180" height="62" rx="3" fill={`url(#${id}-b)`} opacity=".9" />
          <path d="M60 86 L160 56 L260 86Z" fill={from} />
          {towerHigh && <rect x="146" y="38" width="28" height="30" fill={from} />}
          {towerHigh && <path d="M142 40 L160 26 L178 40Z" fill={to} />}
          {Array.from({ length: wings * 2 }).map((_, i) => {
            const x = 80 + i * (160 / (wings * 2));
            return <rect key={i} x={x} y="96" width={160 / (wings * 2) - 8} height="16" rx="2" fill="#fff" opacity=".75" />;
          })}
          <rect x="146" y="116" width="28" height="30" rx="2" fill="#fff" opacity=".9" />
        </g>
        {/* Sân và lối đi */}
        <rect y="146" width="320" height="34" fill={to} opacity=".18" />
        <path d="M150 146 L170 146 L196 180 L124 180Z" fill="#fff" opacity=".7" />
        {trees.map((pct, i) => (
          <g key={i} transform={`translate(${(pct / 100) * 320} 0)`}>
            <rect x="-2" y="128" width="4" height="20" fill="#475467" opacity=".5" />
            <circle cx="0" cy="122" r="14" fill={i === 0 ? from : to} opacity=".55" />
          </g>
        ))}
      </svg>
      <span className="absolute bottom-2 right-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-[#667085]">Ảnh minh họa</span>
    </div>
  );
}
