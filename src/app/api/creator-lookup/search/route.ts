import type {
  LookupCreator,
  LookupPlatform,
  LookupSearchResult,
} from "@/features/creators/creator-lookup-types";

const platforms = new Set<LookupPlatform>(["instagram", "tiktok", "youtube"]);
const noStore = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: noStore });
}

function safeUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function text(value: unknown) {
  return typeof value === "string" ? value : null;
}

function number(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function creatorFromProvider(value: unknown): LookupCreator | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const platform = row.platform;
  const handle = text(row.handle);
  if (!platforms.has(platform as LookupPlatform) || !handle) return null;
  return {
    id: `${platform}:${handle.toLowerCase()}`,
    name: text(row.name) || handle,
    handle,
    platform: platform as LookupPlatform,
    followers: number(row.follower_count) ?? 0,
    engagement: number(row.engagement_rate_pct),
    verified: typeof row.is_verified === "boolean" ? row.is_verified : null,
    bio: text(row.bio),
    location: text(row.location),
    profileUrl: safeUrl(row.profile_url),
    photoUrl: safeUrl(row.photo_url),
  };
}

export async function POST(request: Request) {
  const key = process.env.CREATORLOOKUP_API_KEY;
  if (!key)
    return json(
      {
        error:
          "Live discovery is not configured. You can explore demo creators.",
        code: "not_configured",
      },
      503,
    );

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return json({ error: "Invalid search request." }, 400);
  }
  if (!input || typeof input !== "object")
    return json({ error: "Invalid search request." }, 400);
  const {
    platform,
    market,
    keyword,
    offset,
    minFollowers,
    maxFollowers,
    individualsOnly,
  } = input as Record<string, unknown>;
  if (
    !platforms.has(platform as LookupPlatform) ||
    typeof market !== "string" ||
    market.length > 80 ||
    typeof keyword !== "string" ||
    keyword.length > 80 ||
    typeof offset !== "number" ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 490 ||
    offset % 10 !== 0 ||
    (minFollowers !== undefined &&
      (!Number.isInteger(minFollowers) ||
        (minFollowers as number) < 0 ||
        (minFollowers as number) > 1_000_000_000)) ||
    (maxFollowers !== undefined &&
      (!Number.isInteger(maxFollowers) ||
        (maxFollowers as number) < 0 ||
        (maxFollowers as number) > 1_000_000_000)) ||
    (typeof minFollowers === "number" &&
      typeof maxFollowers === "number" &&
      minFollowers > maxFollowers) ||
    (individualsOnly !== undefined && typeof individualsOnly !== "boolean")
  )
    return json({ error: "Invalid search filters." }, 400);

  const filters = {
    basic: { platform, contactDetails: [] },
    ...(market.trim() ||
    minFollowers !== undefined ||
    maxFollowers !== undefined
      ? {
          creator: {
            ...(market.trim() ? { location: { name: market.trim() } } : {}),
            ...(minFollowers !== undefined || maxFollowers !== undefined
              ? {
                  audienceRange: {
                    ...(minFollowers !== undefined
                      ? { minValue: minFollowers }
                      : {}),
                    ...(maxFollowers !== undefined
                      ? { maxValue: maxFollowers }
                      : {}),
                  },
                }
              : {}),
          },
        }
      : {}),
    ...(individualsOnly ? { exclude_organizations: true } : {}),
    ...(keyword.trim()
      ? { content: { bioKeywords: { any: [keyword.trim()] } } }
      : {}),
    offset,
  };

  try {
    const response = await fetch(
      "https://creatorlookup.com/api/v1/search_creators",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(filters),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      },
    );
    if (!response.ok) {
      const rawDetail = await response.json().catch(() => ({}));
      const detail =
        rawDetail && typeof rawDetail === "object" ? rawDetail : {};
      const code =
        typeof detail.status === "string"
          ? detail.status
          : response.status === 402
            ? "usage_pricing_required"
            : response.status === 429
              ? "rate_limited"
              : "unavailable";
      const tomorrow = new Date();
      tomorrow.setUTCHours(24, 0, 0, 0);
      const retrySeconds = Number(
        response.headers.get("Retry-After") || detail.retry_after || 60,
      );
      const retryAt =
        response.status === 402
          ? tomorrow.getTime()
          : response.status === 429
            ? Date.now() +
              (Number.isFinite(retrySeconds) ? retrySeconds : 60) * 1000
            : undefined;
      const errors: Record<number, string> = {
        401: "Creator Lookup rejected the API key.",
        402:
          code === "insufficient_credits"
            ? "Live discovery is paused because the account has no remaining credits. Saved and demo profiles are available."
            : "Today's live discovery allowance has been reached. Saved and demo profiles are available.",
        403: "Creator Lookup API access is not enabled for this account.",
        429: "Creator Lookup rate limit reached. Please try again shortly.",
      };
      return json(
        {
          code,
          retryAt,
          error:
            errors[response.status] ||
            "Live discovery is temporarily unavailable. Saved and demo profiles are available.",
        },
        response.status >= 500 ? 502 : response.status,
      );
    }
    const data: unknown = await response.json();
    if (
      !data ||
      typeof data !== "object" ||
      !Array.isArray((data as Record<string, unknown>).preview_creators)
    )
      return json(
        { error: "Creator Lookup returned an unexpected response." },
        502,
      );
    const result = data as Record<string, unknown>;
    const usage =
      result.usage && typeof result.usage === "object"
        ? (result.usage as Record<string, unknown>)
        : {};
    const output: LookupSearchResult = {
      creators: (result.preview_creators as unknown[])
        .map(creatorFromProvider)
        .filter((creator): creator is LookupCreator => creator !== null),
      total: number(result.total) ?? 0,
      nextOffset: number(result.next_offset),
      usage: {
        freeCreatorsLeft: number(usage.free_creators_left),
        creditsCharged: number(usage.credits_charged) ?? 0,
      },
    };
    return json(output);
  } catch {
    return json(
      {
        error:
          "Could not reach live discovery. Saved and demo profiles are available.",
        code: "unavailable",
      },
      502,
    );
  }
}
