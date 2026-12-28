/**
 * Ghi nhận hành vi trên tin tuyển dụng. Any element with `data-job-id` counts an impression when at least half of it has been on
 * screen for a second, and a click when a link to the posting inside it is followed. The server decides what is valid and drops repeats.
 */
import { useEffect } from "react";
import { newEventId, newVisit, visitHeader } from "./visit";

export type TrackedEvent = "job_impression" | "job_view" | "job_click" | "job_share" | "apply_click";
const url = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/v2/events`;
let queue: { eventId: string; name: TrackedEvent; jobId: string }[] = [];
let timer: number | undefined;

function flush() {
  window.clearTimeout(timer);
  timer = undefined;
  while (queue.length) {
    const events = queue.splice(0, 50);
    // keepalive lets the request finish when the reader is already leaving the page.
    void fetch(url, { method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json", ...visitHeader() }, body: JSON.stringify({ events }) }).catch(() => undefined);
  }
}
export function track(name: TrackedEvent, jobId: string) {
  queue.push({ eventId: newEventId(), name, jobId });
  timer ??= window.setTimeout(flush, name === "job_impression" ? 3000 : 300);
}

const VISIBLE_MS = 1000;
/** Tells the server once per visit where the reader came from. */
export function useVisit() {
  useEffect(() => {
    const tags = newVisit();
    if (tags) void fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/v2/visits`, { method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json", ...visitHeader() }, body: JSON.stringify(tags) }).catch(() => undefined);
  }, []);
}
export function useJobTracking() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const waiting = new Map<Element, number>();
    const counted = new WeakSet<Element>();
    const seen = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        window.clearTimeout(waiting.get(target));
        waiting.delete(target);
        if (isIntersecting) waiting.set(target, window.setTimeout(() => {
          const id = (target as HTMLElement).dataset["jobId"];
          waiting.delete(target); seen.unobserve(target);
          if (id && document.contains(target)) track("job_impression", id);
        }, VISIBLE_MS));
      }
    }, { threshold: 0.5 });
    let scheduled = 0;
    const scan = () => {
      scheduled = 0;
      for (const card of document.querySelectorAll("[data-job-id]")) if (!counted.has(card)) { counted.add(card); seen.observe(card); }
    };
    const changes = new MutationObserver(() => { scheduled ||= window.setTimeout(scan, 200); });
    changes.observe(document.body, { childList: true, subtree: true });
    scan();
    const click = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      const card = link?.closest<HTMLElement>("[data-job-id]");
      if (card?.dataset["jobId"] && /\/(viec-lam|thuc-tap)\/[^/?#]+$/.test(new URL((link as HTMLAnchorElement).href).pathname)) track("job_click", card.dataset["jobId"]);
    };
    const leave = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("click", click, true);
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("pagehide", flush);
    return () => {
      seen.disconnect(); changes.disconnect(); waiting.forEach((t) => window.clearTimeout(t)); window.clearTimeout(scheduled);
      document.removeEventListener("click", click, true); document.removeEventListener("visibilitychange", leave); window.removeEventListener("pagehide", flush);
    };
  }, []);
}

/** One view of the public page of a company or a school. The server leaves out reloads, bots and the people who run it. */
export function usePageView(pageType: "company" | "school", id: number | null | undefined) {
  useEffect(() => {
    if (!id) return;
    void fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/v2/page-views`, {
      method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json", ...visitHeader() }, body: JSON.stringify({ eventId: newEventId(), pageType, id }),
    }).catch(() => undefined);
  }, [pageType, id]);
}
