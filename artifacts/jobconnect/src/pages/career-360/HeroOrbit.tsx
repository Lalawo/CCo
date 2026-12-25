import { useEffect, useRef } from "react";
import { Building2, GraduationCap, Home, LifeBuoy, Target, UserRound, Wallet, Briefcase } from "lucide-react";
import { ANGLES } from "@/data/career-360";
import { LAND_HEIGHT, LAND_WIDTH, landMask } from "./globe-land";

const ICONS = [UserRound, GraduationCap, Briefcase, Building2, Target, Wallet, Home, LifeBuoy] as const;

const WIDTH = 420;
const HEIGHT = 340;
const GLOBE = 164;
const GLOBE_PIXELS = GLOBE * 2;
/** Một vòng tự quay của địa cầu, tính bằng giây. */
const SPIN = 48;
/** Kinh độ ở giữa khi mở trang: Việt Nam. */
const START_LONGITUDE = 106;
const AXIS_TILT = (14 * Math.PI) / 180;

/** Mỗi vệ tinh một quỹ đạo, bay cùng chiều địa cầu quay: bán trục dài, bán trục ngắn, góc nghiêng (độ), giây mỗi vòng, vị trí đầu (phần của vòng). */
const ORBITS = [
  { rx: 186, ry: 60, tilt: -6, period: 30, start: 0.31 },
  { rx: 176, ry: 66, tilt: 20, period: 26, start: 0.97 },
  { rx: 168, ry: 60, tilt: -34, period: 24, start: 0.96 },
  { rx: 156, ry: 64, tilt: 52, period: 21, start: 0.16 },
  { rx: 190, ry: 78, tilt: 8, period: 34, start: 0.39 },
  { rx: 150, ry: 62, tilt: -62, period: 19, start: 0.52 },
  { rx: 180, ry: 72, tilt: -20, period: 28, start: 0.06 },
  { rx: 164, ry: 70, tilt: 36, period: 23, start: 0.51 },
] as const;

function position(orbit: (typeof ORBITS)[number], seconds: number) {
  const turn = (orbit.start - seconds / orbit.period) * Math.PI * 2;
  const tilt = (orbit.tilt * Math.PI) / 180;
  const x = orbit.rx * Math.cos(turn);
  const y = orbit.ry * Math.sin(turn);
  return { x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt), depth: Math.sin(turn) };
}

/** Chuẩn bị sẵn vĩ độ, kinh độ và độ sáng của từng điểm ảnh, để mỗi khung hình chỉ còn việc tra bảng. */
function createGlobe(context: CanvasRenderingContext2D) {
  const size = GLOBE_PIXELS;
  const radius = size / 2;
  const land = landMask();
  const image = context.createImageData(size, size);
  const points: { at: number; row: number; column: number; light: number; rim: number; alpha: number }[] = [];
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = (px + 0.5 - radius) / radius;
    const y = (radius - py - 0.5) / radius;
    const distance = Math.hypot(x, y);
    if (distance >= 1) continue;
    const z = Math.sqrt(1 - distance * distance);
    const north = y * Math.cos(AXIS_TILT) + z * Math.sin(AXIS_TILT);
    const front = z * Math.cos(AXIS_TILT) - y * Math.sin(AXIS_TILT);
    points.push({
      at: (py * size + px) * 4,
      row: 89.5 - (Math.asin(north) * 180) / Math.PI,
      column: (Math.atan2(x, front) * 180) / Math.PI + 179.5,
      light: 0.34 + 0.8 * Math.max(0, -0.5 * x + 0.5 * y + 0.7 * z),
      rim: Math.pow(1 - z, 3) * 0.55,
      alpha: Math.min(1, (1 - distance) * radius) * 255,
    });
  }
  const cell = (row: number, column: number) => land[Math.min(LAND_HEIGHT - 1, Math.max(0, row)) * LAND_WIDTH + ((column % LAND_WIDTH) + LAND_WIDTH) % LAND_WIDTH];

  return (seconds: number) => {
    const longitude = START_LONGITUDE - (seconds / SPIN) * 360;
    for (const point of points) {
      const column = point.column + longitude;
      const c = Math.floor(column), r = Math.floor(point.row);
      const cx = column - c, ry = point.row - r;
      const mix = (cell(r, c) * (1 - cx) + cell(r, c + 1) * cx) * (1 - ry) + (cell(r + 1, c) * (1 - cx) + cell(r + 1, c + 1) * cx) * ry;
      const ground = Math.min(1, Math.max(0, (mix - 0.35) / 0.3));
      const ice = Math.min(1, Math.max(0, (Math.abs(point.row - 89.5) - 62) / 10));
      const lit = point.light;
      image.data[point.at] = (18 + ground * (66 + ice * 140)) * lit + 120 * point.rim;
      image.data[point.at + 1] = (92 + ground * (86 + ice * 52)) * lit + 190 * point.rim;
      image.data[point.at + 2] = (190 - ground * (96 - ice * 146)) * lit + 255 * point.rim;
      image.data[point.at + 3] = point.alpha;
    }
    context.putImageData(image, 0, 0);
  };
}

function OrbitLines({ half }: { half: "back" | "front" }) {
  return (
    <svg viewBox={`${-WIDTH / 2} ${-HEIGHT / 2} ${WIDTH} ${HEIGHT}`} className="absolute inset-0 h-full w-full overflow-visible" style={{ zIndex: half === "back" ? 0 : 20 }}>
      {ORBITS.map(({ rx, ry, tilt }, index) => (
        <path key={tilt} d={`M ${-rx} 0 A ${rx} ${ry} 0 0 ${half === "back" ? 1 : 0} ${rx} 0`} transform={`rotate(${tilt})`} fill="none" stroke={ANGLES[index].color} strokeWidth={1.2} strokeOpacity={half === "back" ? 0.35 : 0.75} />
      ))}
    </svg>
  );
}

/** Địa cầu tự quay với tám góc là tám vệ tinh; chỉ để trang trí nên trình đọc màn hình bỏ qua. */
export function HeroOrbit() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const satellites = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!root.current || !context) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let drawGlobe: ReturnType<typeof createGlobe> | undefined;
    let frame = 0, seconds = 0, last = 0, globeAt = -1, visible = false;

    const draw = () => {
      ORBITS.forEach((orbit, index) => {
        const node = satellites.current[index];
        if (!node) return;
        const { x, y, depth } = position(orbit, seconds);
        node.style.transform = `translate(${x}px, ${y}px) scale(${0.84 + 0.16 * depth})`;
        node.style.zIndex = String(depth < 0 ? 5 : 30 + Math.round(depth * 10));
        node.style.filter = `brightness(${0.85 + 0.15 * depth})`;
      });
      // Địa cầu quay chậm nên chỉ cần vẽ lại khoảng 30 lần mỗi giây.
      if (globeAt < 0 || seconds - globeAt > 0.03) { drawGlobe ??= createGlobe(context); drawGlobe(seconds); globeAt = seconds; }
    };
    const tick = (now: number) => {
      seconds += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!visible) return;
      draw();
      if (still.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    // Dừng hẳn khi hình bị ẩn hoặc đã cuộn qua.
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(root.current);
    still.addEventListener("change", update);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); still.removeEventListener("change", update); };
  }, []);

  return (
    <div ref={root} aria-hidden data-testid="hero-globe" className="relative isolate mx-auto -mb-24 hidden lg:block" style={{ width: WIDTH, height: HEIGHT }}>
      <OrbitLines half="back" />
      <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_60px_rgba(84,160,255,.5)]" style={{ width: GLOBE, height: GLOBE }}>
        <canvas ref={canvas} width={GLOBE_PIXELS} height={GLOBE_PIXELS} className="h-full w-full" />
      </div>
      <OrbitLines half="front" />
      <p className="absolute inset-0 z-[25] flex items-center justify-center font-display text-[42px] font-extrabold tracking-[-.05em] text-white [text-shadow:0_2px_14px_rgba(5,16,40,.85)]">360°</p>
      {ANGLES.map((angle, index) => {
        const Icon = ICONS[index];
        const { x, y, depth } = position(ORBITS[index], 0);
        return (
          <span key={angle.id} ref={(node) => { satellites.current[index] = node; }} className="absolute left-1/2 top-1/2 h-0 w-0" style={{ transform: `translate(${x}px, ${y}px) scale(${0.84 + 0.16 * depth})`, zIndex: depth < 0 ? 5 : 30 }}>
            <span className="absolute flex -translate-x-1/2 -translate-y-1/2 -rotate-12 items-center">
              <i className="c360-panel" /><i className="h-[2px] w-[4px] bg-white/70" />
              <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/70 text-white shadow-lg" style={{ background: angle.color }}><Icon className="h-[17px] w-[17px] rotate-12" /></span>
              <i className="h-[2px] w-[4px] bg-white/70" /><i className="c360-panel" />
            </span>
          </span>
        );
      })}
    </div>
  );
}
