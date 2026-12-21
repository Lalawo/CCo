import { useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "careerconnect:admissions-demo-mode:v1";
const listeners = new Set<() => void>();
let memoryMode: boolean | null = null;
let memoryOnly = false;
/**
 * ADS-11: with no explicit choice, public admissions pages show real data as soon as the platform has any published
 * cycle, season or score; the demo is only the fallback for an empty database. An explicit choice always wins.
 */
let defaultDemo = true;
let availability: Promise<void> | null = null;

function storedChoice(): boolean | null {
  if (typeof window === "undefined" || memoryOnly) return memoryMode;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "server" ? false : stored === "demo" ? true : null;
  } catch {
    return memoryMode;
  }
}

export function getAdmissionsDemoMode(): boolean {
  return storedChoice() ?? defaultDemo;
}

/** Sets the default used when the visitor has not chosen; exported for tests. */
export function setAdmissionsDefaultFromAvailability(hasPublishedData: boolean): void {
  const next = !hasPublishedData;
  if (next === defaultDemo) return;
  defaultDemo = next;
  listeners.forEach(listener => listener());
}

export function loadAdmissionsAvailability(fetcher: typeof fetch = fetch): Promise<void> {
  availability ??= fetcher("/api/v2/admissions/availability")
    .then(response => (response.ok ? response.json() : null))
    .then((body: { hasPublishedData?: boolean } | null) => { if (body) setAdmissionsDefaultFromAvailability(!!body.hasPublishedData); })
    .catch(() => { availability = null; });
  return availability;
}

export function setAdmissionsDemoMode(enabled: boolean): void {
  memoryMode = enabled;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "demo" : "server");
    memoryOnly = false;
  } catch {
    memoryOnly = true;
  }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      memoryOnly = false;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAdmissionsDemoMode(): boolean {
  useEffect(() => { if (storedChoice() === null) void loadAdmissionsAvailability(); }, []);
  return useSyncExternalStore(subscribe, getAdmissionsDemoMode, () => true);
}