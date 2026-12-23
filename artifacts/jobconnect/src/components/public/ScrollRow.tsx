import { useEffect, useRef, type HTMLAttributes } from "react";
import { useLocation } from "wouter";

/**
 * A row of chips or tabs. On phones it stays on one line and scrolls sideways, with the current item
 * (aria-current / aria-pressed / aria-selected) brought into view; from `sm` up it wraps unless `nowrap` is set.
 */
export default function ScrollRow({ nowrap, className = "", children, ...rest }: HTMLAttributes<HTMLDivElement> & { nowrap?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [location] = useLocation();
  useEffect(() => {
    const row = ref.current;
    const current = row?.querySelector<HTMLElement>('[aria-current="page"], [aria-current="true"], [aria-pressed="true"], [aria-selected="true"]');
    if (!row || !current || row.scrollWidth <= row.clientWidth) return;
    const offset = current.getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollLeft += offset - (row.clientWidth - current.offsetWidth) / 2;
  }, [location]);
  return (
    <div ref={ref} className={`flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0 ${nowrap ? "" : "sm:flex-wrap sm:overflow-visible"} ${className}`} {...rest}>
      {children}
    </div>
  );
}
