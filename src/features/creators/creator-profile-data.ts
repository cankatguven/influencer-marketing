import {
  saveAnalysis,
  saveClubPosts,
  saveClubProfile,
  saveEnrichment,
  savePosts,
} from "@/infrastructure/creator-profile-cache";
import type { ClubPostsResult, ClubProfileResult } from "./creator-club-types";
import type { EnrichmentMode, EnrichmentResult } from "./creator-enrichment-types";
import type {
  LookupContentAnalysis,
  LookupPlatform,
  LookupPostsResult,
} from "./creator-lookup-types";

export type Ref = { platform: LookupPlatform; handle: string };
export type Failure = { error: string; code?: string };

/** Live Creator Lookup ids are "platform:handle"; demo creators have plain ids. */
export function lookupRef(id: string): Ref | null {
  const [platform, handle] = id.split(":");
  return ["instagram", "tiktok", "youtube"].includes(platform) && handle
    ? { platform: platform as LookupPlatform, handle }
    : null;
}

export async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw {
      error: (data as { error?: string }).error || "Something went wrong.",
      code: (data as { code?: string }).code,
    } satisfies Failure;
  return data as T;
}

/** One request per creator and source at a time, however many times an effect runs. */
export const inFlight = new Map<string, Promise<unknown>>();
export function once<T>(key: string, run: () => Promise<T>) {
  let request = inFlight.get(key) as Promise<T> | undefined;
  if (!request) {
    request = run().finally(() => inFlight.delete(key));
    inFlight.set(key, request);
  }
  return request;
}

export const loadPosts = (id: string, ref: Ref) =>
  once("posts:" + id, () =>
    post<LookupPostsResult>("/api/creator-lookup/posts", ref).then((data) => {
      savePosts(id, data);
      return data;
    }),
  );

export const loadAnalysis = (id: string, ref: Ref) =>
  once("analysis:" + id, () =>
    post<LookupContentAnalysis>("/api/creator-lookup/analysis", ref).then((data) => {
      saveAnalysis(id, data);
      return data;
    }),
  );

/** influencers.club's public profile and recent posts (0.03 credits each; kept 72 hours). */
export const loadClubProfile = (id: string, ref: Ref) =>
  once("club-profile:" + id, () =>
    post<ClubProfileResult>("/api/creator-club/profile", ref).then((data) => {
      saveClubProfile(id, data.profile);
      return data;
    }),
  );

export const loadClubPosts = (id: string, ref: Ref) =>
  once("club-posts:" + id, () =>
    post<ClubPostsResult>("/api/creator-club/posts", ref).then((data) => {
      saveClubPosts(id, data.posts);
      return data;
    }),
  );

/**
 * The full profile (1 credit the first time). It keeps running when the page is left, a
 * profile opened meanwhile joins it, and it is saved at once because it is paid for.
 */
export const enrichKey = (id: string) => "enrich:" + id;
export const loadEnrichment = (id: string, ref: Ref, mode: EnrichmentMode = "unlock") =>
  // A quiet check for a saved copy never holds up, or joins, a real request.
  once(mode === "cached" ? enrichKey(id) + ":cached" : enrichKey(id), () =>
    post<EnrichmentResult>("/api/creator-enrichment", { ...ref, mode }).then((data) => {
      saveEnrichment(id, data.profile, !data.outdated);
      return data;
    }),
  );
