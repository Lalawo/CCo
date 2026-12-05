import { useSyncExternalStore } from "react";

const STORAGE_KEY = "careerconnect:admissions-demo-mode:v1";
const listeners = new Set<() => void>();
let memoryMode = true;
let memoryOnly = false;

export function getAdmissionsDemoMode(): boolean {
  if (typeof window === "undefined" || memoryOnly) return memoryMode;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "server";
  } catch {
    return memoryMode;
  }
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
  return useSyncExternalStore(subscribe, getAdmissionsDemoMode, () => true);
}