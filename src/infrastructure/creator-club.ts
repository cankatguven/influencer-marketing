import type { ClubPostsResult, ClubProfileResult } from "@/features/creators/creator-club-types";
import type { LookupPlatform } from "@/features/creators/creator-lookup-types";
import { clubCache, clubKey, clubRequest } from "./creator-club-client";
import { clubPosts, clubProfile } from "./creator-club-profile";
import { number, type ProviderError } from "./creator-lookup-provider";

/**
 * The parts of influencers.club a creator page opens with: the public profile ("raw",
 * 0.03 credits) and the first page of recent posts (0.03 credits). Neither is free to ask
 * for again, so each response is kept on the server for 72 hours, the same as recent posts
 * elsewhere, and read again from there.
 */
const KEEP_FOR = 72 * 60 * 60 * 1000;

type Stored = { savedAt: number; raw: unknown; creditsLeft: number | null };
type Outcome<T> = { ok: true; result: T } | { ok: false; error: ProviderError };

const profiles = clubCache<Stored>("raw");
const postLists = clubCache<Stored>("posts");

/** Asks once per key, keeps the response, and reads it with `read`. */
async function kept<T>(
  cache: ReturnType<typeof clubCache<Stored>>,
  key: string,
  ask: () => ReturnType<typeof clubRequest>,
  read: (raw: unknown) => T | null,
  notFound: ProviderError,
): Promise<Outcome<{ data: T; cost: number; creditsLeft: number | null }>> {
  const saved = await cache.get(key, KEEP_FOR);
  const reading = saved ? read(saved.raw) : null;
  if (saved && reading) return { ok: true, result: { data: reading, cost: 0, creditsLeft: saved.creditsLeft } };
  return cache.once(key, async () => {
    const response = await ask();
    if (!response.ok) return response;
    const data = read(response.data);
    if (!data) return { ok: false, error: notFound };
    const creditsLeft = number(response.meta.credits_left);
    await cache.set(key, { savedAt: Date.now(), raw: response.data, creditsLeft });
    return { ok: true, result: { data, cost: number(response.meta.credits_cost) ?? 0.03, creditsLeft } };
  });
}

const NO_PROFILE = "influencers.club has no profile for this creator. No credit was used.";

export async function publicProfile(platform: LookupPlatform, handle: string): Promise<Outcome<ClubProfileResult>> {
  const outcome = await kept(
    profiles,
    clubKey(platform, handle),
    () => clubRequest("creators/enrich/handle/raw/", { handle, platform }, NO_PROFILE),
    (raw) => clubProfile(raw, platform, handle),
    { status: 404, code: "creator_not_found", error: NO_PROFILE },
  );
  return outcome.ok
    ? { ok: true, result: { profile: outcome.result.data, cost: outcome.result.cost, creditsLeft: outcome.result.creditsLeft } }
    : outcome;
}

export async function recentPosts(platform: LookupPlatform, handle: string): Promise<Outcome<ClubPostsResult>> {
  const outcome = await kept(
    postLists,
    clubKey(platform, handle),
    () => clubRequest("creators/content/posts/", { handle, platform }, NO_PROFILE),
    // An empty list is an answer too: the provider does not charge for it.
    (raw) => clubPosts(raw, handle),
    { status: 404, code: "creator_not_found", error: NO_PROFILE },
  );
  return outcome.ok
    ? { ok: true, result: { posts: outcome.result.data, cost: outcome.result.cost, creditsLeft: outcome.result.creditsLeft } }
    : outcome;
}
