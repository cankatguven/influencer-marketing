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

const languageCode = /^[a-z]{2}$/;
const handlePattern = /^[A-Za-z0-9._-]{1,60}$/;

function optionalInt(value: unknown, min: number, max: number) {
  if (value === undefined) return undefined;
  return Number.isInteger(value) &&
    (value as number) >= min &&
    (value as number) <= max
    ? (value as number)
    : null;
}

function optionalBool(value: unknown) {
  if (value === undefined) return undefined;
  return typeof value === "boolean" ? value : null;
}

function optionalEnum<T extends string>(value: unknown, allowed: readonly T[]) {
  if (value === undefined || value === "") return undefined;
  return allowed.includes(value as T) ? (value as T) : null;
}

function keywords(value: string) {
  return [
    ...new Set(
      value
        .split(",")
        .map((term) => term.trim())
        .filter(Boolean),
    ),
  ].slice(0, 10);
}

/** Validates the app's filter shape and maps it to the provider's search_creators body. */
function providerFilters(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const platform = raw.platform as LookupPlatform;
  const { market, keyword, offset } = raw;
  const scope = optionalEnum(raw.keywordScope, ["bio", "captions"] as const);
  const minFollowers = optionalInt(raw.minFollowers, 0, 1_000_000_000);
  const maxFollowers = optionalInt(raw.maxFollowers, 0, 1_000_000_000);
  const minViews = optionalInt(raw.minViews, 0, 1_000_000_000);
  const minAge = optionalInt(raw.minAge, 13, 100);
  const maxAge = optionalInt(raw.maxAge, 13, 100);
  const minEngagement = optionalInt(raw.minEngagement, 0, 100);
  const gender = optionalEnum(raw.gender, ["MALE", "FEMALE"] as const);
  const accountType = optionalEnum(raw.accountType, [
    "CREATOR",
    "BUSINESS",
    "PERSONAL",
  ] as const);
  const individualsOnly = optionalBool(raw.individualsOnly);
  const verifiedOnly = optionalBool(raw.verifiedOnly);
  const emailRequired = optionalBool(raw.emailRequired);
  const language = raw.language;
  const similarTo =
    typeof raw.similarTo === "string"
      ? raw.similarTo.trim().replace(/^@/, "")
      : raw.similarTo;
  if (
    !platforms.has(platform) ||
    typeof market !== "string" ||
    market.length > 80 ||
    typeof keyword !== "string" ||
    keyword.length > 200 ||
    typeof offset !== "number" ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 490 ||
    offset % 10 !== 0 ||
    [
      scope,
      minFollowers,
      maxFollowers,
      minViews,
      minAge,
      maxAge,
      minEngagement,
      gender,
      accountType,
      individualsOnly,
      verifiedOnly,
      emailRequired,
    ].includes(null) ||
    (minFollowers !== undefined &&
      maxFollowers !== undefined &&
      minFollowers! > maxFollowers!) ||
    (minAge !== undefined && maxAge !== undefined && minAge! > maxAge!) ||
    (language !== undefined &&
      language !== "" &&
      (typeof language !== "string" || !languageCode.test(language))) ||
    (similarTo !== undefined &&
      similarTo !== "" &&
      (typeof similarTo !== "string" || !handlePattern.test(similarTo)))
  )
    return null;

  const terms = keywords(keyword);
  const creator = {
    ...(market.trim() ? { location: { name: market.trim() } } : {}),
    ...(minFollowers !== undefined || maxFollowers !== undefined
      ? {
          audienceRange: {
            ...(minFollowers !== undefined ? { minValue: minFollowers } : {}),
            ...(maxFollowers !== undefined ? { maxValue: maxFollowers } : {}),
          },
        }
      : {}),
    ...(language ? { language: { code: language } } : {}),
    ...(gender ? { gender: { code: gender } } : {}),
    ...(minAge !== undefined || maxAge !== undefined
      ? {
          age: {
            ...(minAge !== undefined ? { minValue: minAge } : {}),
            ...(maxAge !== undefined ? { maxValue: maxAge } : {}),
          },
        }
      : {}),
    ...(verifiedOnly ? { verified: { value: true } } : {}),
    ...(accountType && platform === "instagram"
      ? { accountType: { types: [accountType] } }
      : {}),
    ...(similarTo ? { lookalikeCreators: similarTo } : {}),
  };
  const performance = {
    ...(minViews !== undefined ? { averageViews: { minValue: minViews } } : {}),
    ...(minEngagement !== undefined
      ? { engagementRate: { minValue: minEngagement } }
      : {}),
  };
  const content = terms.length
    ? scope === "captions"
      ? { captionKeywords: { keywords: terms } }
      : { bioKeywords: { any: terms } }
    : null;
  return {
    basic: { platform, contactDetails: emailRequired ? ["EMAIL"] : [] },
    ...(Object.keys(creator).length ? { creator } : {}),
    ...(Object.keys(performance).length ? { performance } : {}),
    ...(content ? { content } : {}),
    ...(individualsOnly ? { exclude_organizations: true } : {}),
    offset,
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
  const filters = providerFilters(input);
  if (!filters) return json({ error: "Invalid search filters." }, 400);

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
