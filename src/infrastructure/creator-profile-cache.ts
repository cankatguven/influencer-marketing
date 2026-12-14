import type {
  LookupContactResult,
  LookupPostsResult,
} from "@/features/creators/creator-lookup-types";

/**
 * Browser storage for full-profile data. Posts expire after 72 hours; unlocked contact
 * details are kept, because they were paid for and re-unlocking would spend a credit.
 */
const STORAGE_KEY = "dubme-creator-profiles-v1";
const POSTS_MAX_AGE = 72 * 60 * 60 * 1000;
type Store = {
  posts: Record<string, { savedAt: number; data: LookupPostsResult }>;
  contacts: Record<string, LookupContactResult & { savedAt: number }>;
};
let memory: Store = { posts: {}, contacts: {} };

function read(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const value = JSON.parse(raw) as Store;
      if (value && typeof value === "object")
        memory = { posts: value.posts ?? {}, contacts: value.contacts ?? {} };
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

export function savedPosts(id: string) {
  const entry = read().posts[id];
  return entry && Date.now() - entry.savedAt < POSTS_MAX_AGE ? entry : null;
}

export function savePosts(id: string, data: LookupPostsResult) {
  const store = read();
  const posts = Object.fromEntries(
    Object.entries(store.posts).filter(
      ([, entry]) => Date.now() - entry.savedAt < POSTS_MAX_AGE,
    ),
  );
  write({ ...store, posts: { ...posts, [id]: { savedAt: Date.now(), data } } });
}

export function savedContact(id: string) {
  return read().contacts[id] ?? null;
}

export function saveContact(id: string, data: LookupContactResult) {
  const store = read();
  write({
    ...store,
    contacts: { ...store.contacts, [id]: { ...data, savedAt: Date.now() } },
  });
}
