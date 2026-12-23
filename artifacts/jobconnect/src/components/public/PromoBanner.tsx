import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "wouter";
import { ArrowRight, Calculator, Megaphone, Sparkles } from "lucide-react";
import type { PromoBanner as PromoBannerData } from "@/data/promo-banners";
import "./PromoBanner.css";

const ICONS = { megaphone: Megaphone, sparkles: Sparkles, calculator: Calculator };

/** Index of the word on show; stays on the first word for reduced motion and while the tab is hidden. */
function useRotatingIndex(count: number, intervalMs = 2200) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (count < 2 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((value) => (value + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [count, intervalMs]);
  return index;
}

/**
 * An animated ad banner: the background drifts between three colours, the headline cycles through a few words,
 * decorative chips float and a light sweeps across the button. Everything is CSS, so it costs no script time,
 * and all of it stops for people who ask their system for reduced motion.
 */
export default function PromoBanner({ banner, layout = "wide" }: { banner: PromoBannerData; layout?: "wide" | "tall" }) {
  const Icon = ICONS[banner.icon];
  const style = {
    "--cc-promo-a": banner.colors[0],
    "--cc-promo-b": banner.colors[1],
    "--cc-promo-c": banner.colors[2],
  } as CSSProperties;
  const tall = layout === "tall";
  const wordIndex = useRotatingIndex(banner.rotating.length);

  return (
    <Link
      href={banner.cta.href}
      className={`cc-promo group relative isolate flex overflow-hidden rounded-[24px] text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,.7)] ${tall ? "flex-col p-5" : "flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center"}`}
      style={style}
      aria-label={`${banner.lead} ${banner.rotating[0]} ${banner.cta.label}`}
      data-testid={`promo-banner-${banner.id}`}
    >
      <span aria-hidden className="cc-promo-orb absolute -right-10 -top-16 -z-10 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
      <span aria-hidden className="cc-promo-orb absolute -bottom-20 left-1/3 -z-10 h-48 w-48 rounded-full blur-2xl [animation-delay:-3s]" style={{ background: banner.colors[2], opacity: 0.45 }} />
      <span aria-hidden className="absolute inset-0 -z-10 opacity-[.09] [background-image:radial-gradient(white_1px,transparent_1.4px)] [background-size:22px_22px]" />

      <div className={`relative min-w-0 ${tall ? "" : "flex-1"}`}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[.14em] ring-1 ring-white/20 backdrop-blur">
          <Icon className="h-3.5 w-3.5" /> {banner.tag}
        </span>
        <p className={`mt-3 font-display font-extrabold leading-tight tracking-[-.03em] ${tall ? "text-[22px]" : "text-[24px] sm:text-[32px]"}`}>
          {banner.lead}{" "}
          <span key={wordIndex} aria-hidden className="cc-promo-word inline-block whitespace-nowrap" style={{ color: banner.accent }}>{banner.rotating[wordIndex]}</span>
          <span className="sr-only">{banner.rotating[0]}</span>
        </p>
        <p className={`mt-2 text-white/80 ${tall ? "text-[13px] leading-5" : "max-w-xl text-sm leading-6 sm:text-[15px]"}`}>{banner.description}</p>
      </div>

      <div className={`relative flex shrink-0 ${tall ? "mt-4 flex-col gap-3" : "flex-col items-start gap-4 md:items-end"}`}>
        <div className={`flex-wrap gap-2 ${tall ? "hidden" : "flex"}`} aria-hidden>
          {banner.chips.map((chip, index) => (
            <span key={chip} className="cc-float rounded-full bg-white/12 px-3 py-1 text-xs font-semibold ring-1 ring-white/25 backdrop-blur" style={{ animationDelay: `${index * -2.2}s` }}>{chip}</span>
          ))}
        </div>
        <span className={`cc-promo-cta relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-lg transition group-hover:-translate-y-0.5 ${tall ? "w-full" : ""}`}>
          {banner.cta.label} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
