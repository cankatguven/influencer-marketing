/** UI drafts live only in this browser tab, separate from committed workspace data. */
const prefix = "forma-draft-v1:";
const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();

export function subscribeDrafts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readDraft<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  if (!cache.has(key)) {
    let value = fallback;
    try {
      const saved = sessionStorage.getItem(prefix + key);
      if (saved !== null) value = JSON.parse(saved);
    } catch {
      /* Blocked/full storage still supports in-memory navigation. */
    }
    cache.set(key, value);
  }
  return cache.get(key) as T;
}

export function writeDraft<T>(key: string, value: T) {
  cache.set(key, value);
  try {
    sessionStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {
    /* Memory fallback. */
  }
  listeners.forEach((listener) => listener());
}

export function clearSessionDrafts() {
  cache.clear();
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    /* Memory already cleared. */
  }
  listeners.forEach((listener) => listener());
}
