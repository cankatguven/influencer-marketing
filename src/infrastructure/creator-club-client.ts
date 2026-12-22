import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { record, type ProviderError } from "./creator-lookup-provider";

/**
 * Server-only access to influencers.club: one request helper with the provider's refusals
 * in plain words, and a cache that keeps each response so it is never bought twice.
 * The API key never leaves the server.
 */
const BASE = "https://api-dashboard.influencers.club/public/v2/";

export type ClubResponse = { ok: true; data: unknown; meta: Record<string, unknown> } | { ok: false; error: ProviderError };

/** What each refusal means for the person waiting; a 404 is worded by the caller. */
const refusals: Record<number, string> = {
  401: "influencers.club is not set up correctly.",
  402: "There are not enough influencers.club credits.",
  403: "This is not enabled for the influencers.club account.",
  409: "This creator's audience is still being analysed. Please try again in a minute. No credit was used.",
  422: "This account is private or restricted, so its posts cannot be read. No credit was used.",
  429: "influencers.club is busy right now. Please try again shortly. No credit was used.",
};

export async function clubRequest(
  path: string,
  payload: Record<string, unknown>,
  notFound: string,
): Promise<ClubResponse> {
  const apiKey = process.env.DASHBOARD_CLUB_API_KEY;
  if (!apiKey) {
    console.warn("influencers.club needs DASHBOARD_CLUB_API_KEY in .env (restart the server after adding it).");
    return {
      ok: false,
      error: {
        status: 503,
        code: "not_configured",
        error: "Full profiles are not set up yet. No credit was used.",
      },
    };
  }
  try {
    const response = await fetch(BASE + path, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
    const data: unknown = await response.json().catch(() => ({}));
    const body = record(data) ?? {};
    if (!response.ok) {
      const retrySeconds = Number(response.headers.get("Retry-After") || body.retry_after || 0);
      return {
        ok: false,
        error: {
          status: response.status >= 500 ? 502 : response.status,
          code: typeof body.error_code === "string" ? body.error_code : "unavailable",
          error:
            response.status === 404
              ? notFound
              : (refusals[response.status] ?? "influencers.club could not answer. No credit was used."),
          retryAt: retrySeconds > 0 ? Date.now() + retrySeconds * 1000 : undefined,
        },
      };
    }
    return { ok: true, data, meta: record(body.meta) ?? {} };
  } catch {
    return {
      ok: false,
      error: { status: 502, code: "unavailable", error: "influencers.club could not be reached. No credit was used." },
    };
  }
}

/**
 * Responses kept in memory and in the system temp folder, for as long as the caller says,
 * with one request at a time per key. Kept on globalThis so a development reload does not
 * forget what was paid for.
 */
export function clubCache<T extends { savedAt: number }>(name: string, folderName = `dubme-creator-club-${name}`) {
  const shared = globalThis as typeof globalThis & {
    creatorClubCache?: Record<string, { memory: Map<string, unknown>; running: Map<string, Promise<unknown>> }>;
  };
  const caches = (shared.creatorClubCache ??= {});
  const cache = (caches[name] ??= { memory: new Map(), running: new Map() });
  const folder = join(tmpdir(), folderName);
  const fileOf = (key: string) => join(folder, key.replace(/[^a-z0-9._-]/gi, "_") + ".json");

  return {
    async get(key: string, keepFor: number): Promise<T | null> {
      const fresh = (entry: T | null | undefined) => (entry && Date.now() - entry.savedAt < keepFor ? entry : null);
      const inMemory = fresh(cache.memory.get(key) as T | undefined);
      if (inMemory) return inMemory;
      try {
        const entry = fresh(JSON.parse(await readFile(fileOf(key), "utf8")) as T);
        if (entry) cache.memory.set(key, entry);
        return entry;
      } catch {
        return null;
      }
    },
    async set(key: string, entry: T) {
      cache.memory.set(key, entry);
      try {
        await mkdir(folder, { recursive: true });
        await writeFile(fileOf(key), JSON.stringify(entry));
      } catch {
        /* Memory is enough; the file only survives a restart. */
      }
    },
    /** Joins a request already running for this key instead of starting a second one. */
    once<R>(key: string, run: () => Promise<R>): Promise<R> {
      let running = cache.running.get(key) as Promise<R> | undefined;
      if (!running) {
        running = run().finally(() => cache.running.delete(key));
        cache.running.set(key, running);
      }
      return running;
    },
  };
}

export const clubKey = (platform: string, handle: string) => `${platform}-${handle.toLowerCase()}`;
