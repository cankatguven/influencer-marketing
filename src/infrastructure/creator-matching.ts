import type {
  MatchingRequest,
  MatchingResult,
} from "@/features/campaigns/creator-matching";
import type { MatchTargets } from "@/domain/types";
import type { LookupPlatform } from "@/features/creators/creator-lookup-types";

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Local input contract. The upstream service may accept less context. */
export function validateMatchingRequest(
  value: unknown,
): MatchingRequest | null {
  const input = object(value);
  const campaign = object(input?.campaign);
  const brand = object(input?.brand);
  if (!input || !campaign || !brand) return null;
  const campaignFields = [
    "campaign_name",
    "campaign_type",
    "country",
    "campaign_duration",
    "campaign_budget",
    "campaign_brief",
  ] as const;
  const brandFields = [
    "brand_name",
    "industry",
    "brand_knowledge",
    "brand_operating_markets",
    "product_name",
    "product_category",
    "product_facts_approved_claims",
  ] as const;
  for (const [record, fields] of [
    [campaign, campaignFields],
    [brand, brandFields],
  ] as const) {
    for (const field of fields) {
      if (
        typeof record[field] !== "string" ||
        (record[field] as string).length > 20000
      )
        return null;
    }
  }
  if (
    !campaign.campaign_name?.toString().trim() ||
    !campaign.country?.toString().trim() ||
    !campaign.campaign_brief?.toString().trim() ||
    !brand.brand_name?.toString().trim() ||
    !brand.product_name?.toString().trim()
  )
    return null;
  if (
    !["Fixed campaign", "UGC campaign"].includes(
      campaign.campaign_type as string,
    )
  )
    return null;
  if (
    !Number.isInteger(input.top_n) ||
    (input.top_n as number) < 1 ||
    (input.top_n as number) > 10
  )
    return null;
  return {
    campaign: Object.fromEntries(
      campaignFields.map((field) => [field, campaign[field]]),
    ) as MatchingRequest["campaign"],
    brand: Object.fromEntries(
      brandFields.map((field) => [field, brand[field]]),
    ) as MatchingRequest["brand"],
    top_n: input.top_n as number,
  };
}

const text = (value: unknown) => (typeof value === "string" ? value : null);
const number = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;
function safeUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Creator Lookup profile fields; preserve the service's ranking, never invent match percentages. */
export function normalizeMatchingResult(value: unknown): MatchingResult | null {
  const data = object(value);
  if (!data || !Array.isArray(data.items)) return null;
  const creators: MatchingResult["creators"] = [];
  const seen = new Set<string>();
  for (const item of data.items) {
    const row = object(item);
    if (!row) return null;
    const platform = text(row.platform)?.toLowerCase() as
      LookupPlatform | undefined;
    const handle = text(row.handle)?.replace(/^@/, "").trim();
    if (
      !platform ||
      !["instagram", "tiktok", "youtube"].includes(platform) ||
      !handle
    )
      return null;
    const id = `${platform}:${handle.toLowerCase()}`;
    if (seen.has(id)) continue;
    seen.add(id);
    creators.push({
      id,
      name: text(row.name) || handle,
      handle,
      platform,
      followers: number(row.follower_count) ?? 0,
      engagement: number(row.engagement_rate_pct),
      verified: typeof row.is_verified === "boolean" ? row.is_verified : null,
      bio: text(row.bio),
      location: text(row.location),
      profileUrl: safeUrl(row.profile_url),
      photoUrl: safeUrl(row.photo_url),
      fitScore:
        typeof row.fit_score === "number" &&
        Number.isFinite(row.fit_score) &&
        row.fit_score >= 0 &&
        row.fit_score <= 1
          ? row.fit_score
          : null,
      rank: number(row.provider_rank),
      scores: fractions(row.scores),
      weights: fractions(row.weights),
    });
  }
  const search = searchSummary(data);
  return { creators, ...(search && { search }) };
}

/** Keeps only named values from 0 to 1. */
function fractions(value: unknown) {
  return Object.fromEntries(
    Object.entries(object(value) ?? {}).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" && entry[1] >= 0 && entry[1] <= 1,
    ),
  );
}

/** Picks the readable search settings. The rest of the debug output stays on the server. */
function searchSummary(data: Record<string, unknown>): MatchingResult["search"] {
  const params = object(data.search_params);
  if (!params) return undefined;
  const debug = object(data.debug);
  const semantic = object(object(debug?.param_builder)?.semantic);
  const bio = object(params.bio_keywords);
  const list = (value: unknown) =>
    (Array.isArray(value) ? value : [value])
      .filter((item) => typeof item === "string" || typeof item === "number")
      .join(", ");
  const strings = (value: unknown) =>
    (Array.isArray(value) ? value : []).filter(
      (item): item is string => typeof item === "string" && item.trim() !== "",
    );
  const countryNames = (value: unknown) =>
    strings(value).map((code) => (/^[A-Z]{2}$/.test(code) ? (regions.of(code) ?? code) : code));
  const countries = (value: unknown) => countryNames(value).join(", ");
  const range = (from: unknown, to: unknown, unit = "") => {
    const [low, high] = [from, to].map((value) =>
      number(value) === null ? "" : (value as number).toLocaleString("en-US") + unit,
    );
    return low && high ? `${low} – ${high}` : low ? `From ${low}` : high ? `Up to ${high}` : "";
  };
  const criteria = [
    ["Platforms", list(params.platforms)],
    ["Creator country", countries(params.creator_countries)],
    ["Audience country", countries(params.audience_countries)],
    ["Audience gender", list(params.audience_gender)],
    ["Audience age", list(params.audience_age)],
    ["Followers", range(params.followers_from, params.followers_to)],
    ["Engagement", range(params.engagement_from, params.engagement_to, "%")],
    ["Bio must include", list(bio?.all)],
    ["Bio may include", list(bio?.any)],
    ["Bio must not include", list(bio?.none)],
    ["Caption keywords", list(params.caption_keywords)],
    ["Hashtags", list(params.hashtags)],
    ["Topics", list(params.topics)],
    ["Companies", params.exclude_organizations === true ? "Excluded" : ""],
    ["Profiles scored by AI", list(debug?.llm_candidates_scored)],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => ({ label, value }));
  // A search that finds too little is repeated with fewer filters.
  const used = object(debug?.creatorlookup_search)?.filters_used;
  const countryNotFiltered =
    Array.isArray(used) && used.some((filters) => !object(object(object(filters)?.creator)?.location));
  const targets = {
    followers: [number(params.followers_from), number(params.followers_to)],
    engagement: [number(params.engagement_from), number(params.engagement_to)],
    countries: countryNames(params.creator_countries),
    ...(countryNotFiltered && { countryNotFiltered }),
    keywords: [...strings(bio?.all), ...strings(bio?.any)],
  } satisfies MatchTargets;
  return { notes: text(semantic?.notes), criteria, targets };
}
const regions = new Intl.DisplayNames(["en"], { type: "region" });
