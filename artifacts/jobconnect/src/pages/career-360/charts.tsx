import { ANGLES } from "@/data/career-360";

const polar = (radius: number, degrees: number): [number, number] => {
  const angle = (degrees - 90) * Math.PI / 180;
  return [Math.round(radius * Math.cos(angle) * 100) / 100, Math.round(radius * Math.sin(angle) * 100) / 100];
};
const sector = (radius: number, from: number, to: number) => {
  const [x1, y1] = polar(radius, from);
  const [x2, y2] = polar(radius, to);
  return `M0 0L${x1} ${y1}A${radius} ${radius} 0 0 1 ${x2} ${y2}Z`;
};

const OUTER = 178;
const INNER = 58;
const WHEEL_LABELS: Record<string, string[]> = {
  "ban-than": ["Bản thân", "em"], "nganh-hoc": ["Ngành", "học"], "viec-lam": ["Nghề,", "việc làm"], truong: ["Trường"],
  "trung-tuyen": ["Trúng", "tuyển"], "chi-phi": ["Chi phí"], "doi-song": ["Đời sống"], "du-phong": ["Dự", "phòng"],
};

/** Bánh xe tám góc: phần màu đậm lan từ tâm ra theo số mục em đã tìm hiểu. */
export function AngleWheel({ progress, active, onSelect }: { progress: Record<string, number>; active: string; onSelect: (id: string) => void }) {
  const done = ANGLES.filter(angle => progress[angle.id] >= 1).length;
  return (
    <svg viewBox="-200 -200 400 400" className="mx-auto block w-full max-w-[460px]" role="group" aria-label="Bánh xe tám góc nhìn" data-testid="wheel-360">
      <circle r={OUTER + 12} fill="none" stroke="#e6e8ed" strokeDasharray="2 7" />
      {ANGLES.map((angle, index) => {
        const middle = index * 45;
        const [from, to] = [middle - 21.6, middle + 21.6];
        const share = progress[angle.id] ?? 0;
        const selected = angle.id === active;
        const [x, y] = polar(122, middle);
        const [bx, by] = polar(OUTER, middle);
        const lines = WHEEL_LABELS[angle.id];
        return (
          <g key={angle.id} role="button" tabIndex={0} aria-pressed={selected} aria-label={`${angle.name}, đã xong ${Math.round(share * 100)}%`}
            onClick={() => onSelect(angle.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(angle.id); } }}
            className="c360-wedge cursor-pointer outline-none" data-active={selected} data-testid={`wheel-${angle.id}`}>
            <path d={sector(OUTER, from, to)} fill={angle.color} fillOpacity={selected ? .24 : .13} />
            <path d={sector(OUTER, from, to)} fill={angle.color} fillOpacity=".5" className="c360-fill" style={{ transform: `scale(${share ? (INNER + (OUTER - INNER) * share) / OUTER : 0})` }} />
            <path d={sector(OUTER, from, to)} fill="none" stroke={angle.color} strokeWidth={selected ? 3 : 0} strokeLinejoin="round" className="c360-ring" />
            <text x={x} y={y - (lines.length - 1) * 8 + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#141d2f" className="pointer-events-none">
              {lines.map((line, row) => <tspan key={line} x={x} dy={row ? 16 : 0}>{line}</tspan>)}
            </text>
            <circle cx={bx} cy={by} r="14" fill={share >= 1 ? angle.color : "#fff"} stroke={angle.color} strokeWidth="2" />
            <text x={bx} y={by + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill={share >= 1 ? "#fff" : "#141d2f"} className="pointer-events-none">{share >= 1 ? "✓" : index + 1}</text>
          </g>
        );
      })}
      <circle r={INNER} fill="#0b1220" />
      <text y="2" textAnchor="middle" fontSize="32" fontWeight="800" fill="#fff">{done}/8</text>
      <text y="22" textAnchor="middle" fontSize="12" fontWeight="600" fill="#c3cde0">góc đã rõ</text>
    </svg>
  );
}

export type RadarSeries = { id: string; label: string; color: string; values: (number | null)[] };

/** Biểu đồ mạng nhện; giá trị từ 0 đến 1, chỗ chưa có dữ liệu vẽ ở tâm. */
export function Radar({ axes, series, label }: { axes: string[]; series: RadarSeries[]; label: string }) {
  const step = 360 / axes.length;
  const ring = (radius: number) => axes.map((_, index) => polar(radius, index * step).join(",")).join(" ");
  return (
    <svg viewBox="-170 -132 340 264" className="mx-auto block w-full max-w-[420px]" role="img" aria-label={label}>
      {[.25, .5, .75, 1].map(level => <polygon key={level} points={ring(100 * level)} fill={level === 1 ? "#fbfcfe" : "none"} stroke="#dfe3ea" />)}
      {axes.map((axis, index) => {
        const [x, y] = polar(100, index * step);
        const [tx, ty] = polar(114, index * step);
        return (
          <g key={axis}>
            <line x2={x} y2={y} stroke="#e6e8ed" />
            <text x={tx} y={ty + 4} textAnchor={Math.abs(tx) < 8 ? "middle" : tx > 0 ? "start" : "end"} fontSize="12" fontWeight="700" fill="#39445a">{axis}</text>
          </g>
        );
      })}
      {series.map(item => {
        const points = item.values.map((value, index) => polar(100 * (value ?? 0), index * step));
        return (
          <g key={item.id}>
            <polygon points={points.map(point => point.join(",")).join(" ")} fill={item.color} fillOpacity=".16" stroke={item.color} strokeWidth="2.5" strokeLinejoin="round" />
            {points.map(([x, y], index) => item.values[index] !== null && <circle key={index} cx={x} cy={y} r="3.5" fill={item.color} stroke="#fff" strokeWidth="1.5" />)}
          </g>
        );
      })}
    </svg>
  );
}
