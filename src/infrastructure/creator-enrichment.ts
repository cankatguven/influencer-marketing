import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EnrichmentResult } from "@/features/creators/creator-enrichment-types";
import type { LookupPlatform } from "@/features/creators/creator-lookup-types";
import { enrichmentProfile } from "./creator-enrichment-profile";
import { number, record, type ProviderError } from "./creator-lookup-provider";

/**
 * Server-only client for the enrichment provider's full creator profile (1 credit).
 * The API key never leaves the server.
 *
 * Every paid profile is kept on the server for 30 days, the provider's own window for
 * free repeats, in memory and in the system temp folder. A profile asked for again, or
 * by two people at once, makes no second request: trial accounts are limited by
 * request count as well as by credits.
 */
const ENDPOINT = "https://api-dashboard.influencers.club/public/v2/creators/enrich/handle/full/";
const KEEP_FOR = 30 * 24 * 60 * 60 * 1000;
const FOLDER = join(tmpdir(), "dubme-creator-enrichment");

type Stored = { savedAt: number; result: Omit<EnrichmentResult, "cost"> };
type Outcome = { ok: true; result: EnrichmentResult } | { ok: false; error: ProviderError };

const shared = globalThis as typeof globalThis & {
  creatorEnrichment?: { memory: Map<string, Stored>; running: Map<string, Promise<Outcome>> };
};
// Kept on globalThis so a development reload does not forget what was paid for.
const cache = (shared.creatorEnrichment ??= { memory: new Map(), running: new Map() });

const keyOf = (platform: string, handle: string) => `${platform}-${handle.toLowerCase()}`;
const fileOf = (key: string) => join(FOLDER, key.replace(/[^a-z0-9._-]/gi, "_") + ".json");

async function stored(key: string): Promise<Stored | null> {
  const fresh = (entry: Stored | null | undefined) =>
    entry && Date.now() - entry.savedAt < KEEP_FOR ? entry : null;
  const inMemory = fresh(cache.memory.get(key));
  if (inMemory) return inMemory;
  try {
    const entry = fresh(JSON.parse(await readFile(fileOf(key), "utf8")) as Stored);
    if (entry) cache.memory.set(key, entry);
    return entry;
  } catch {
    return null;
  }
}

async function store(key: string, entry: Stored) {
  cache.memory.set(key, entry);
  try {
    await mkdir(FOLDER, { recursive: true });
    await writeFile(fileOf(key), JSON.stringify(entry));
  } catch {
    /* Memory is enough; the file only survives a restart. */
  }
}

const messages: Record<number, string> = {
  401: "Full profiles are not set up correctly.",
  402: "There are not enough credits for a full profile.",
  403: "Full profiles are not enabled for this account.",
  404: "No full profile was found for this creator. No credit was used.",
  409: "This creator's audience is still being analysed. Please try again in a minute. No credit was used.",
  429: "Full profiles are busy right now. Please try again shortly. No credit was used.",
};

async function request(key: string, platform: LookupPlatform, handle: string): Promise<Outcome> {
  const apiKey = process.env.DASHBOARD_CLUB_API_KEY;
  if (!apiKey) {
    console.warn("Full profiles need DASHBOARD_CLUB_API_KEY in .env (restart the server after adding it).");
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
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        handle,
        platform,
        include_audience_data: true,
        email_required: "preferred",
        audience_required: "preferred",
      }),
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
          error: messages[response.status] ?? "The full profile could not be loaded. No credit was used.",
          retryAt: retrySeconds > 0 ? Date.now() + retrySeconds * 1000 : undefined,
        },
      };
    }
    const profile = enrichmentProfile(data, platform, handle);
    if (!profile)
      return {
        ok: false,
        error: { status: 404, code: "creator_not_found", error: messages[404] },
      };
    const meta = record(body.meta);
    const result = { profile, creditsLeft: number(meta?.credits_left) };
    await store(key, { savedAt: Date.now(), result });
    return { ok: true, result: { ...result, cost: number(meta?.credits_cost) ?? 1 } };
  } catch {
    return {
      ok: false,
      error: { status: 502, code: "unavailable", error: "The full profile could not be reached. No credit was used." },
    };
  }
}

export async function fullProfile(platform: LookupPlatform, handle: string): Promise<Outcome> {
  const key = keyOf(platform, handle);
  const kept = await stored(key);
  if (kept) return { ok: true, result: { ...kept.result, cost: 0 } };
  let running = cache.running.get(key);
  if (!running) {
    running = request(key, platform, handle).finally(() => cache.running.delete(key));
    cache.running.set(key, running);
  }
  return running;
}
