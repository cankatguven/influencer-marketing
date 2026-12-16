import type {
  LookupSearchFilters,
  LookupSearchResult,
  LookupSearchError,
} from "@/features/creators/creator-lookup-types";
import { filtersKey } from "@/features/creators/discovery-filters";
import { readDraft } from "./session-drafts";

export type DiscoverySnapshot = {
  tenantId: string;
  filters: LookupSearchFilters;
  result: LookupSearchResult;
  savedAt: number;
};

const STORAGE_KEY = "dubme-discovery-v1";
const MAX_AGE = 72 * 60 * 60 * 1000;
type Cache = { snapshots: DiscoverySnapshot[]; cooldown?: LookupSearchError };
let memory: Cache = { snapshots: [] };

function validSnapshot(value: unknown): value is DiscoverySnapshot {
  if (!value || typeof value !== "object") return false;
  const row = value as DiscoverySnapshot;
  return (
    typeof row.savedAt === "number" &&
    typeof row.filters?.keyword === "string" &&
    Array.isArray(row.result?.creators) &&
    typeof row.result.total === "number"
  );
}

function read(): Cache {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const value = JSON.parse(stored) as Cache;
      if (Array.isArray(value.snapshots)) memory = value;
    }
  } catch {
    /* Keep the in-memory copy when storage is unavailable. */
  }
  return {
    ...memory,
    snapshots: memory.snapshots.filter(
      (s) => validSnapshot(s) && Date.now() - s.savedAt < MAX_AGE,
    ),
  };
}

function write(cache: Cache) {
  memory = cache;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    /* Memory fallback. */
  }
}

const queryKey = filtersKey;

export function saveDiscovery(snapshot: DiscoverySnapshot) {
  const cache = read();
  write({
    ...cache,
    snapshots: [
      snapshot,
      ...cache.snapshots.filter(
        (s) =>
          s.tenantId !== snapshot.tenantId ||
          queryKey(s.filters) !== queryKey(snapshot.filters),
      ),
    ].slice(0, 12),
  });
}

export function restoreDiscovery(
  tenantId: string,
  filters?: LookupSearchFilters,
) {
  // Preserve successful searches from the previous session-only implementation.
  const legacy = readDraft<Omit<DiscoverySnapshot, "tenantId"> | null>(
    `discovery:${tenantId}:lookup-cache`,
    null,
  );
  if (validSnapshot(legacy)) {
    const existing = read().snapshots.find(
      (s) =>
        s.tenantId === tenantId &&
        queryKey(s.filters) === queryKey(legacy.filters),
    );
    if (!existing || existing.savedAt < legacy.savedAt)
      saveDiscovery({ ...legacy, tenantId });
  }
  const snapshots = read().snapshots;
  const matching = snapshots.filter(
    (s) => !filters || queryKey(s.filters) === queryKey(filters),
  );
  return (
    matching.find((s) => s.tenantId === tenantId) ??
    (filters ? matching[0] : undefined) ??
    null
  );
}

/** Demo reset. A running quota pause stays, because the provider still applies it. */
export function clearDiscovery() {
  write({ ...read(), snapshots: [] });
}

export function discoveryCooldown() {
  const cooldown = read().cooldown;
  return cooldown?.retryAt && cooldown.retryAt > Date.now() ? cooldown : null;
}

export function saveDiscoveryCooldown(cooldown?: LookupSearchError) {
  write({ ...read(), cooldown });
}

/** Finds a creator in any saved discovery result (used by the full profile page). */
export function findDiscoveredCreator(id: string) {
  for (const snapshot of read().snapshots) {
    const match = snapshot.result.creators.find((creator) => creator.id === id);
    if (match) return match;
  }
  return null;
}
