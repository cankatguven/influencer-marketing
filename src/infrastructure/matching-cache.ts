import type { MatchingResult } from "@/features/campaigns/creator-matching";

/**
 * Creator suggestions, kept in this browser for 72 hours so closing a tab does not
 * cost another search. Resetting the demo clears them.
 */
type SavedMatching = { signature: string; result: MatchingResult; savedAt: number };

const STORAGE_KEY = "dubme-matching-v1";
const MAX_AGE = 72 * 60 * 60 * 1000;
const MAX_ENTRIES = 20;
let entries: Record<string, SavedMatching> | null = null;
let watching = false;
const listeners = new Set<() => void>();

function valid(value: unknown): value is SavedMatching {
  const entry = value as SavedMatching | null;
  return (
    typeof entry?.signature === "string" &&
    typeof entry.savedAt === "number" &&
    Array.isArray(entry.result?.creators)
  );
}

const fresh = (entry: SavedMatching) => Date.now() - entry.savedAt < MAX_AGE;

function read() {
  if (entries) return entries;
  entries = {};
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    entries = Object.fromEntries(
      Object.entries(stored ?? {}).filter(
        (pair): pair is [string, SavedMatching] => valid(pair[1]),
      ),
    );
  } catch {
    /* Blocked or damaged storage: continue in memory. */
  }
  return entries;
}

/** Another tab saved or cleared suggestions. */
function onStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  entries = null;
  listeners.forEach((listener) => listener());
}

export function subscribeMatching(listener: () => void) {
  // One permanent browser listener, so changes from other tabs are never missed.
  if (!watching) {
    watching = true;
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function savedMatching(key: string) {
  const entry = read()[key];
  return entry && fresh(entry) ? entry : null;
}

export function saveMatching(
  key: string,
  signature: string,
  result: MatchingResult,
) {
  entries = Object.fromEntries(
    Object.entries({
      ...read(),
      [key]: { signature, result, savedAt: Date.now() },
    })
      .filter(([, entry]) => fresh(entry))
      .sort(([, a], [, b]) => b.savedAt - a.savedAt)
      .slice(0, MAX_ENTRIES),
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* Memory fallback. */
  }
  listeners.forEach((listener) => listener());
}

export function clearMatching() {
  entries = {};
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* Memory already cleared. */
  }
  listeners.forEach((listener) => listener());
}
