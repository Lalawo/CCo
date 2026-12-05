import { useSyncExternalStore } from "react";

export type SavedItemKind = "job" | "internship" | "school" | "company";

export type SavedItem = {
  id: string;
  kind: SavedItemKind;
  title: string;
  subtitle?: string;
  href: string;
};

type SavedItemsSnapshot = SavedItem[];
type SavedItemsStore = {
  items: SavedItemsSnapshot;
  subscribe: (listener: () => void) => () => void;
};

const STORAGE_KEY = "careerconnect.public-saved-items.v1";
const CHANGE_EVENT = "careerconnect:public-saved-items-change";
const VALID_KINDS: SavedItemKind[] = ["job", "internship", "school", "company"];

function sanitizeItem(value: unknown): SavedItem | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (
    typeof item.id !== "string" ||
    !item.id.trim() ||
    item.id.length > 200 ||
    typeof item.kind !== "string" ||
    !VALID_KINDS.includes(item.kind as SavedItemKind) ||
    typeof item.title !== "string" ||
    !item.title.trim() ||
    typeof item.href !== "string" ||
    !item.href.startsWith("/") ||
    item.href.startsWith("//") ||
    item.href.includes("\\") ||
    item.href.length > 2048
  ) {
    return null;
  }

  const savedItem: SavedItem = {
    id: item.id,
    kind: item.kind as SavedItemKind,
    title: item.title.slice(0, 500),
    href: item.href,
  };
  if (typeof item.subtitle === "string" && item.subtitle) {
    savedItem.subtitle = item.subtitle.slice(0, 500);
  }
  return savedItem;
}

function readItems(fallback: SavedItemsSnapshot): SavedItemsSnapshot {
  if (typeof window === "undefined") return fallback;
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (serialized === null) return [];
    const parsed: unknown = JSON.parse(serialized);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeItem).filter((item): item is SavedItem => item !== null);
  } catch {
    // Storage may be disabled or malformed. Keep the in-memory snapshot usable.
    return fallback;
  }
}

let snapshot = readItems([]);
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach(listener => listener());
}

function refreshFromStorage() {
  snapshot = readItems(snapshot);
  notifySubscribers();
}

function subscribe(listener: () => void) {
  subscribers.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener(CHANGE_EVENT, refreshFromStorage);
    window.addEventListener("storage", handleStorageEvent);
  }
  return () => {
    subscribers.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener(CHANGE_EVENT, refreshFromStorage);
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) refreshFromStorage();
}

function publish(items: SavedItemsSnapshot) {
  snapshot = items;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // Continue with browser-memory storage when persistent storage is unavailable.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  notifySubscribers();
}

function toggle(item: SavedItem) {
  const sanitized = sanitizeItem(item);
  if (!sanitized) return;
  const exists = snapshot.some(saved => saved.kind === sanitized.kind && saved.id === sanitized.id);
  publish(exists
    ? snapshot.filter(saved => saved.kind !== sanitized.kind || saved.id !== sanitized.id)
    : [...snapshot, sanitized]);
}

function remove(kind: SavedItemKind, id: string) {
  publish(snapshot.filter(item => item.kind !== kind || item.id !== id));
}

function clear() {
  publish([]);
}

const store: SavedItemsStore = {
  get items() {
    return snapshot;
  },
  subscribe,
};

/**
 * Saves public listing metadata on this browser only; it is not synced to an account.
 * remove uses the exact (kind, id) pair, for example remove("job", "123").
 */
export function useSavedItems() {
  const items = useSyncExternalStore(store.subscribe, () => store.items, () => []);
  return { items, toggle, remove, clear };
}