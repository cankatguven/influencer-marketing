import type { LookupPlatform } from "@/features/creators/creator-lookup-types";

const platforms = new Set<LookupPlatform>(["instagram", "tiktok", "youtube"]);
const languageCode = /^[a-z]{2,3}$/;
const handlePattern = /^[A-Za-z0-9._-]{1,64}$/;
const contactChannels = ["EMAIL", "PHONE", "WHATSAPP", "TELEGRAM", "LINKTREE"] as const;
const sortValues = [
  "FOLLOWER_COUNT",
  "ENGAGEMENT_RATE",
  "AVERAGE_VIEWS",
  "AVERAGE_LIKES",
  "FOLLOWER_GROWTH",
] as const;

/** Thrown for any invalid field; the request is rejected as a whole. */
class Invalid extends Error {}

function terms(value: unknown, max = 10) {
  if (value === undefined || value === "") return [];
  if (typeof value !== "string" || value.length > 300) throw new Invalid();
  return [
    ...new Set(
      value
        .split(",")
        .map((term) => term.trim())
        .filter(Boolean),
    ),
  ].slice(0, max);
}

/** Validates the app's filter shape and maps it to the provider's search_creators body. */
export function providerFilters(input: unknown, now = Date.now()) {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  try {
    const int = (key: string, min: number, max: number) => {
      const value = raw[key];
      if (value === undefined) return undefined;
      if (!Number.isInteger(value) || (value as number) < min || (value as number) > max)
        throw new Invalid();
      return value as number;
    };
    const num = (key: string, min: number, max: number) => {
      const value = raw[key];
      if (value === undefined) return undefined;
      if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max)
        throw new Invalid();
      return value;
    };
    const bool = (key: string) => {
      const value = raw[key];
      if (value === undefined) return undefined;
      if (typeof value !== "boolean") throw new Invalid();
      return value;
    };
    const oneOf = <T extends string>(key: string, allowed: readonly T[]) => {
      const value = raw[key];
      if (value === undefined || value === "") return undefined;
      if (!allowed.includes(value as T)) throw new Invalid();
      return value as T;
    };
    const str = (key: string, max: number, pattern?: RegExp) => {
      const value = raw[key];
      if (value === undefined || value === "") return undefined;
      if (typeof value !== "string" || value.length > max) throw new Invalid();
      const clean = value.trim();
      if (pattern && clean && !pattern.test(clean)) throw new Invalid();
      return clean || undefined;
    };
    const handle = (key: string) => {
      const value = raw[key];
      if (value === undefined || value === "") return undefined;
      if (typeof value !== "string") throw new Invalid();
      const clean = value.trim().replace(/^@/, "");
      if (clean && !handlePattern.test(clean)) throw new Invalid();
      return clean || undefined;
    };
    const range = (min?: number, max?: number) => {
      if (min !== undefined && max !== undefined && min > max) throw new Invalid();
      return min === undefined && max === undefined
        ? undefined
        : {
            ...(min !== undefined ? { minValue: min } : {}),
            ...(max !== undefined ? { maxValue: max } : {}),
          };
    };
    const pct = (key: string) => int(key, 1, 100);

    const platform = raw.platform as LookupPlatform;
    if (!platforms.has(platform)) throw new Invalid();
    const offset = raw.offset;
    if (!Number.isInteger(offset) || (offset as number) < 0 || (offset as number) > 490 || (offset as number) % 10)
      throw new Invalid();
    if (typeof raw.market !== "string" || typeof raw.keyword !== "string") throw new Invalid();
    const market = str("market", 120);
    const marketId = str("marketId", 120);
    const keyword = terms(raw.keyword);
    const scope = oneOf("keywordScope", ["bio", "captions"] as const);
    const bioAll = terms(raw.bioAll);
    const bioNone = terms(raw.bioNone);
    const hashtags = terms(raw.hashtags, 20).map((tag) => tag.replace(/^#/, ""));
    if (hashtags.some((tag) => !/^[\p{L}\p{N}_]{1,60}$/u.test(tag))) throw new Invalid();
    const language = str("language", 3, languageCode);
    const gender = oneOf("gender", ["MALE", "FEMALE"] as const);
    const accountType = oneOf("accountType", ["CREATOR", "BUSINESS", "PERSONAL"] as const);
    const contentType = oneOf("contentType", ["VIDEOS", "SHORTS", "STREAMS"] as const);
    const sortBy = oneOf("sortBy", sortValues);
    const interests = raw.interests;
    if (
      interests !== undefined &&
      (!Array.isArray(interests) ||
        interests.length > 10 ||
        interests.some((v) => typeof v !== "string" || !v.trim() || v.length > 80))
    )
      throw new Invalid();
    const topics = raw.topics;
    if (
      topics !== undefined &&
      (!Array.isArray(topics) ||
        topics.length > 10 ||
        topics.some(
          (t) =>
            !t ||
            typeof t !== "object" ||
            typeof (t as Record<string, unknown>).value !== "string" ||
            !((t as Record<string, string>).value.trim()) ||
            (t as Record<string, string>).value.length > 120,
        ))
    )
      throw new Invalid();
    const contacts = raw.contacts;
    if (
      contacts !== undefined &&
      (!Array.isArray(contacts) ||
        contacts.some((c) => !contactChannels.includes(c as (typeof contactChannels)[number])))
    )
      throw new Invalid();
    const postedWithin = int("postedWithinDays", 1, 730);
    const growthMonths = int("growthMonths", 1, 6);
    const minGrowth = int("minGrowth", 1, 1000);
    if ((growthMonths === undefined) !== (minGrowth === undefined)) throw new Invalid();
    const audienceLocation = str("audienceLocation", 120);
    const audienceLocationId = str("audienceLocationId", 120);
    const audienceLanguage = str("audienceLanguage", 3, languageCode);
    const audienceGender = oneOf("audienceGender", ["MALE", "FEMALE"] as const);
    const audienceAge = range(int("audienceMinAge", 13, 100), int("audienceMaxAge", 13, 100));
    const minCredibility = num("minCredibility", 0, 1);

    const contactList = [
      ...new Set([
        ...((contacts as string[] | undefined) ?? []),
        ...(bool("emailRequired") ? ["EMAIL"] : []),
      ]),
    ];
    const followerRange = range(int("minFollowers", 0, 1_000_000_000), int("maxFollowers", 0, 1_000_000_000));
    const ageRange = range(int("minAge", 13, 100), int("maxAge", 13, 100));
    const similarTo = handle("similarTo");
    const audienceLike = handle("audienceLike");
    const instagram = platform === "instagram";
    const social = platform !== "youtube";

    const creator = {
      ...(marketId
        ? { location: { id: marketId, ...(market ? { display_name: market } : {}) } }
        : market
          ? { location: { name: market } }
          : {}),
      ...(followerRange ? { audienceRange: followerRange } : {}),
      ...(language ? { language: { code: language } } : {}),
      ...(gender ? { gender: { code: gender } } : {}),
      ...(ageRange ? { age: ageRange } : {}),
      ...(bool("verifiedOnly") ? { verified: { value: true } } : {}),
      ...(accountType && instagram ? { accountType: { types: [accountType] } } : {}),
      ...(interests?.length && instagram ? { interests: { values: interests } } : {}),
      ...(similarTo ? { lookalikeCreators: similarTo } : {}),
    };
    const audience = {
      ...(audienceLocationId || audienceLocation
        ? {
            location: {
              ...(audienceLocationId ? { id: audienceLocationId } : { name: audienceLocation }),
              percentage: pct("audienceLocationPct") ?? 20,
            },
          }
        : {}),
      ...(audienceGender
        ? { gender: { code: audienceGender, percentage: pct("audienceGenderPct") ?? 50 } }
        : {}),
      ...(audienceAge
        ? { age: { ...audienceAge, percentage: pct("audienceAgePct") ?? 30 } }
        : {}),
      ...(audienceLanguage
        ? { language: { code: audienceLanguage, percentage: pct("audienceLanguagePct") ?? 30 } }
        : {}),
      ...(minCredibility !== undefined && social
        ? { audienceCredibilityScore: minCredibility }
        : {}),
      ...(audienceLike ? { audienceLookalike: audienceLike } : {}),
    };
    const views = int("minViews", 0, 1_000_000_000);
    const likes = int("minLikes", 0, 1_000_000_000);
    const engagement = range(num("minEngagement", 0, 100), num("maxEngagement", 0, 100));
    const performance = {
      ...(views !== undefined ? { averageViews: { minValue: views } } : {}),
      ...(likes !== undefined ? { averageLikes: { minValue: likes } } : {}),
      ...(engagement ? { engagementRate: engagement } : {}),
      ...(minGrowth !== undefined
        ? { audienceGrowth: { interval: growthMonths, percentage: minGrowth } }
        : {}),
      ...(contentType && platform === "youtube" ? { contentType } : {}),
    };
    const minPosts = int("minPosts", 0, 100_000);
    const bioKeywords = {
      ...(keyword.length && scope !== "captions" ? { any: keyword } : {}),
      ...(bioAll.length ? { all: bioAll } : {}),
      ...(bioNone.length ? { none: bioNone } : {}),
    };
    const content = {
      ...(Object.keys(bioKeywords).length ? { bioKeywords } : {}),
      ...(keyword.length && scope === "captions"
        ? { captionKeywords: { keywords: keyword } }
        : {}),
      ...(hashtags.length && social ? { hashtags } : {}),
      ...(topics?.length
        ? { topics: (topics as { value: string }[]).map((t) => t.value.trim()) }
        : {}),
      ...(postedWithin !== undefined
        ? {
            mostRecentPosts: new Date(now - postedWithin * 86_400_000)
              .toISOString()
              .slice(0, 10),
          }
        : {}),
      ...(minPosts !== undefined ? { minPostCount: minPosts } : {}),
    };
    return {
      basic: {
        platform,
        contactDetails: contactList,
        ...(sortBy ? { sortBy } : {}),
      },
      ...(Object.keys(creator).length ? { creator } : {}),
      ...(Object.keys(audience).length ? { audience } : {}),
      ...(Object.keys(content).length ? { content } : {}),
      ...(Object.keys(performance).length ? { performance } : {}),
      ...(bool("individualsOnly") ? { exclude_organizations: true } : {}),
      ...(bool("excludeOwned") ? { exclude_owned: true } : {}),
      offset,
    };
  } catch (cause) {
    if (cause instanceof Invalid) return null;
    throw cause;
  }
}

