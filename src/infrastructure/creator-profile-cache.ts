import type {
  LookupContactResult,
  LookupContentAnalysis,
  LookupPostsResult,
  LookupProfileDetails,
} from "@/features/creators/creator-lookup-types";

/**
 * Browser storage for full-profile data. Posts and content insights expire after 72
 * hours. Unlocked contact details and the enriched profile are kept, because they
 * were paid for and unlocking again could spend a credit.
 */
const STORAGE_KEY = "dubme-creator-profiles-v1";
const MAX_AGE = 72 * 60 * 60 * 1000;
type Entry<T> = { savedAt: number; data: T };
type Store = {
  posts: Record<string, Entry<LookupPostsResult>>;
  analyses: Record<string, Entry<LookupContentAnalysis>>;
  contacts: Record<string, LookupContactResult & { savedAt: number }>;
  details: Record<string, Entry<LookupProfileDetails>>;
};
let memory: Store = { posts: {}, analyses: {}, contacts: {}, details: {} };

function read(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const value = JSON.parse(raw) as Partial<Store>;
      if (value && typeof value === "object")
        memory = {
          posts: value.posts ?? {},
          analyses: value.analyses ?? {},
          contacts: value.contacts ?? {},
          details: value.details ?? {},
        };
    }
  } catch {
    /* Memory fallback. */
  }
  return memory;
}

function write(store: Store) {
  memory = store;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* Memory fallback. */
  }
}

function fresh<T>(entries: Record<string, Entry<T>>) {
  return Object.fromEntries(
    Object.entries(entries).filter(([, entry]) => Date.now() - entry.savedAt < MAX_AGE),
  );
}

export function savedPosts(id: string) {
  const entry = read().posts[id];
  return entry && Date.now() - entry.savedAt < MAX_AGE ? entry : null;
}

export function savePosts(id: string, data: LookupPostsResult) {
  const store = read();
  write({ ...store, posts: { ...fresh(store.posts), [id]: { savedAt: Date.now(), data } } });
}

export function savedAnalysis(id: string) {
  const entry = read().analyses[id];
  return entry && Date.now() - entry.savedAt < MAX_AGE ? entry : null;
}

export function saveAnalysis(id: string, data: LookupContentAnalysis) {
  const store = read();
  write({
    ...store,
    analyses: { ...fresh(store.analyses), [id]: { savedAt: Date.now(), data } },
  });
}

export function savedContact(id: string) {
  return read().contacts[id] ?? null;
}

export function saveContact(id: string, data: LookupContactResult, savedAt = Date.now()) {
  const store = read();
  write({
    ...store,
    contacts: { ...store.contacts, [id]: { ...data, savedAt } },
  });
}

export function savedDetails(id: string) {
  return read().details[id] ?? null;
}

export function saveDetails(id: string, data: LookupProfileDetails) {
  const store = read();
  write({ ...store, details: { ...store.details, [id]: { savedAt: Date.now(), data } } });
}
