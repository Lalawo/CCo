import { lazy, type ComponentType, type LazyExoticComponent } from "react";

type Load<T> = () => Promise<{ default: T }>;
const loaders = new WeakMap<object, () => Promise<unknown>>();
const RELOADED_AT = "careerconnect.page-reloaded-at";

/**
 * After a deployment the file names of the pages change, so a tab opened earlier asks for files that are gone.
 * One reload fetches the new version. The time guard stops a loop when the file is missing for another reason.
 */
function reloadOnce(error: unknown): Promise<never> {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT) ?? 0) < 30_000) throw error;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  } catch {
    return Promise.reject(error);
  }
  window.location.reload();
  return new Promise<never>(() => undefined);
}

/** A page whose code is downloaded the first time it is shown. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPage<T extends ComponentType<any>>(load: Load<T>): LazyExoticComponent<T> {
  const component = lazy(() => load().catch(reloadOnce));
  loaders.set(component, load);
  return component;
}

/** Downloads these pages once the browser has nothing better to do, so opening them later is immediate. */
export function preloadWhenIdle(pages: object[]) {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const run = async () => {
    // One after the other, to leave the connection free for what the reader is doing.
    for (const page of pages) await loaders.get(page)?.().catch(() => undefined);
  };
  const start = () => window.setTimeout(() => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => void run());
    else void run();
  }, 2000);
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
