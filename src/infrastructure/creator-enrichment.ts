import { upgradeEnrichment } from "@/features/creators/creator-enrichment-shape";
import type {
  CreatorEnrichment,
  EnrichmentMode,
  EnrichmentResult,
} from "@/features/creators/creator-enrichment-types";
import type { LookupPlatform } from "@/features/creators/creator-lookup-types";
import { clubCache, clubKey, clubRequest } from "./creator-club-client";
import { enrichmentProfile } from "./creator-enrichment-profile";
import { number, type ProviderError } from "./creator-lookup-provider";

/**
 * The full creator profile from influencers.club (1 credit).
 *
 * Every paid profile is kept on the server for 30 days, the provider's own window for
 * free repeats. A profile asked for again, or by two people at once, makes no second
 * request: trial accounts are limited by request count as well as by credits.
 *
 * The provider's own response is kept, not just the page's reading of it, so a page that
 * learns to show more reads it again without a new request.
 */
const PATH = "creators/enrich/handle/full/";
const KEEP_FOR = 30 * 24 * 60 * 60 * 1000;
const NOT_FOUND = "No full profile was found for this creator. No credit was used.";

type Stored = {
  savedAt: number;
  /** The provider's response, read again on every use. */
  raw?: unknown;
  creditsLeft?: number | null;
  /** Kept by earlier versions instead of `raw`: a reading that predates newer fields. */
  result?: { profile: CreatorEnrichment; creditsLeft: number | null };
};
type Outcome = { ok: true; result: EnrichmentResult } | { ok: false; error: ProviderError };

// The folder of earlier versions, so profiles paid for before stay found.
const cache = clubCache<Stored>("full", "dubme-creator-enrichment");

async function request(key: string, platform: LookupPlatform, handle: string): Promise<Outcome> {
  const response = await clubRequest(
    PATH,
    { handle, platform, include_audience_data: true, email_required: "preferred", audience_required: "preferred" },
    NOT_FOUND,
  );
  if (!response.ok) return response;
  const profile = enrichmentProfile(response.data, platform, handle);
  if (!profile) return { ok: false, error: { status: 404, code: "creator_not_found", error: NOT_FOUND } };
  const creditsLeft = number(response.meta.credits_left);
  await cache.set(key, { savedAt: Date.now(), raw: response.data, creditsLeft });
  return { ok: true, result: { profile, creditsLeft, cost: number(response.meta.credits_cost) ?? 1 } };
}

/** A saved copy, read with today's reading; `outdated` when only an old reading was kept. */
function fromStore(entry: Stored, platform: LookupPlatform, handle: string): EnrichmentResult | null {
  if (entry.raw !== undefined) {
    const profile = enrichmentProfile(entry.raw, platform, handle);
    return profile ? { profile, creditsLeft: entry.creditsLeft ?? null, cost: 0 } : null;
  }
  const profile = upgradeEnrichment(entry.result?.profile);
  return profile ? { profile, creditsLeft: entry.result?.creditsLeft ?? null, cost: 0, outdated: true } : null;
}

const notCached: ProviderError = {
  status: 404,
  code: "not_cached",
  error: "This server has no complete copy of the profile.",
};

export async function fullProfile(
  platform: LookupPlatform,
  handle: string,
  mode: EnrichmentMode = "unlock",
): Promise<Outcome> {
  const key = clubKey(platform, handle);
  const kept = await cache.get(key, KEEP_FOR);
  const saved = kept ? fromStore(kept, platform, handle) : null;
  if (saved && (!saved.outdated || mode === "unlock")) return { ok: true, result: saved };
  if (mode === "cached") return { ok: false, error: notCached };
  return cache.once(key, () => request(key, platform, handle));
}
