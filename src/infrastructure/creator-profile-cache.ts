import { ENRICHMENT_SHAPE, upgradeEnrichment } from "@/features/creators/creator-enrichment-shape";
import type { ClubPost, ClubProfile } from "@/features/creators/creator-club-types";
import type { CreatorEnrichment } from "@/features/creators/creator-enrichment-types";
import type {
  LookupContactResult,
  LookupContentAnalysis,
  LookupPostsResult,
  LookupProfileDetails,
} from "@/features/creators/creator-lookup-types";

/**
 * Browser storage for full-profile data. Recent posts expire after 72 hours; content
 * insights stay until the demo is reset, so a match keeps its explanation. Unlocked contact details,
 * the enriched profile and full profiles are kept, because they were paid for and
 * unlocking again could spend a credit.
 */
const STORAGE_KEY = "dubme-creator-profiles-v1";
const MAX_AGE = 72 * 60 * 60 * 1000;
const MAX_ANALYSES = 200;
type Entry<T> = { savedAt: number; data: T };
type Store = {
  posts: Record<string, Entry<LookupPostsResult>>;
  analyses: Record<string, Entry<LookupContentAnalysis>>;
  contacts: Record<string, LookupContactResult & { savedAt: number }>;
  details: Record<string, Entry<LookupProfileDetails>>;
  /** `shape` is missing on profiles saved before shapes were counted. */
  enrichments: Record<string, Entry<CreatorEnrichment> & { shape?: number }>;
  /** influencers.club's public profile and recent posts; paid for, kept 72 hours. */
  clubProfiles: Record<string, Entry<ClubProfile>>;
  clubPosts: Record<string, Entry<ClubPost[]>>;
};
let memory: Store = {
  posts: {},
  analyses: {},
  contacts: {},
  details: {},
  enrichments: {},
  clubProfiles: {},
  clubPosts: {},
};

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
          enrichments: value.enrichments ?? {},
          clubProfiles: value.clubProfiles ?? {},
          clubPosts: value.clubPosts ?? {},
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
  // Results saved before captions were read for ads and mentions are read again, for free.
  const current = entry?.data.posts.every((item) => item.mentions);
  return current && Date.now() - entry.savedAt < MAX_AGE ? entry : null;
}

export function savePosts(id: string, data: LookupPostsResult) {
  const store = read();
  write({ ...store, posts: { ...fresh(store.posts), [id]: { savedAt: Date.now(), data } } });
}

export function savedAnalysis(id: string) {
  return read().analyses[id] ?? null;
}

export function saveAnalysis(id: string, data: LookupContentAnalysis) {
  const store = read();
  write({
    ...store,
    analyses: Object.fromEntries(
      Object.entries({ ...store.analyses, [id]: { savedAt: Date.now(), data } })
        .sort(([, a], [, b]) => b.savedAt - a.savedAt)
        .slice(0, MAX_ANALYSES),
    ),
  });
}

export function savedClubProfile(id: string) {
  const entry = read().clubProfiles[id];
  return entry && Date.now() - entry.savedAt < MAX_AGE ? entry : null;
}

export function saveClubProfile(id: string, data: ClubProfile) {
  const store = read();
  write({ ...store, clubProfiles: { ...fresh(store.clubProfiles), [id]: { savedAt: Date.now(), data } } });
}

export function savedClubPosts(id: string) {
  const entry = read().clubPosts[id];
  return entry && Date.now() - entry.savedAt < MAX_AGE ? entry : null;
}

export function saveClubPosts(id: string, data: ClubPost[]) {
  const store = read();
  write({ ...store, clubPosts: { ...fresh(store.clubPosts), [id]: { savedAt: Date.now(), data } } });
}

/** Demo reset: what can be read again for free goes; what was paid for stays. */
export function clearCreatorInsights() {
  write({ ...read(), posts: {}, analyses: {} });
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

/** A saved full profile; `outdated` when it was saved before newer fields were added. */
export function savedEnrichment(id: string) {
  const entry = read().enrichments[id];
  const data = upgradeEnrichment(entry?.data);
  if (!entry || !data) return null;
  return { savedAt: entry.savedAt, data, outdated: (entry.shape ?? 1) < ENRICHMENT_SHAPE };
}

export function saveEnrichment(id: string, data: CreatorEnrichment, complete = true) {
  const store = read();
  const shape = complete ? ENRICHMENT_SHAPE : 1;
  write({ ...store, enrichments: { ...store.enrichments, [id]: { savedAt: Date.now(), data, shape } } });
}
