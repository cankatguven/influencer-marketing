import { compact } from "@/lib/model";
import type { LookupSearchFilters } from "./creator-lookup-types";

/** Range presets are encoded as "min-max"; an empty bound means open-ended. */
export const followerRanges = [
  { value: "", label: "Any followers" },
  { value: "1000-10000", label: "1K–10K followers" },
  { value: "10000-50000", label: "10K–50K followers" },
  { value: "50000-100000", label: "50K–100K followers" },
  { value: "100000-500000", label: "100K–500K followers" },
  { value: "500000-", label: "500K+ followers" },
];
export const viewMinimums = [
  { value: "", label: "Any avg. views" },
  { value: "1000", label: "1K+ avg. views" },
  { value: "10000", label: "10K+ avg. views" },
  { value: "50000", label: "50K+ avg. views" },
  { value: "100000", label: "100K+ avg. views" },
  { value: "500000", label: "500K+ avg. views" },
];
export const markets = [
  "",
  "United Kingdom",
  "Germany",
  "Austria",
  "Switzerland",
  "France",
];
export const languages = [
  { value: "", label: "Any language" },
  { value: "en", label: "English" },
  { value: "de", label: "German" },
  { value: "fr", label: "French" },
  { value: "it", label: "Italian" },
  { value: "es", label: "Spanish" },
  { value: "nl", label: "Dutch" },
  { value: "tr", label: "Turkish" },
];
export const genders = [
  { value: "", label: "Any gender" },
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
];
export const ageRanges = [
  { value: "", label: "Any age" },
  { value: "18-24", label: "18–24" },
  { value: "25-34", label: "25–34" },
  { value: "35-44", label: "35–44" },
  { value: "45-", label: "45+" },
];
export const engagementMinimums = [
  { value: "", label: "Any engagement" },
  { value: "1", label: "1%+" },
  { value: "2", label: "2%+" },
  { value: "3", label: "3%+" },
  { value: "5", label: "5%+" },
];
export const accountTypes = [
  { value: "", label: "Any account" },
  { value: "CREATOR", label: "Creator" },
  { value: "BUSINESS", label: "Business" },
  { value: "PERSONAL", label: "Personal" },
];

export const likeMinimums = [
  { value: "", label: "Any avg. likes" },
  { value: "500", label: "500+" },
  { value: "1000", label: "1K+" },
  { value: "5000", label: "5K+" },
  { value: "10000", label: "10K+" },
  { value: "50000", label: "50K+" },
];
export const engagementMaximums = [
  { value: "", label: "No maximum" },
  { value: "5", label: "Up to 5%" },
  { value: "10", label: "Up to 10%" },
  { value: "20", label: "Up to 20%" },
];
export const postedWithin = [
  { value: "", label: "Any time" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 3 months" },
  { value: "180", label: "Last 6 months" },
  { value: "365", label: "Last year" },
];
export const postMinimums = [
  { value: "", label: "Any post count" },
  { value: "20", label: "20+ posts" },
  { value: "50", label: "50+ posts" },
  { value: "100", label: "100+ posts" },
  { value: "300", label: "300+ posts" },
];
/** Encoded as "months:percent". */
export const growthOptions = [
  { value: "", label: "Any growth" },
  { value: "1:5", label: "5%+ in the last month" },
  { value: "3:10", label: "10%+ in 3 months" },
  { value: "6:20", label: "20%+ in 6 months" },
];
export const contentTypes = [
  { value: "", label: "All content" },
  { value: "VIDEOS", label: "Videos" },
  { value: "SHORTS", label: "Shorts" },
  { value: "STREAMS", label: "Live streams" },
];
export const sortOptions = [
  { value: "", label: "Most followers" },
  { value: "ENGAGEMENT_RATE", label: "Highest engagement" },
  { value: "AVERAGE_VIEWS", label: "Most avg. views" },
  { value: "AVERAGE_LIKES", label: "Most avg. likes" },
  { value: "FOLLOWER_GROWTH", label: "Fastest growing" },
];
export const contactOptions = [
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "TELEGRAM", label: "Telegram" },
  { value: "LINKTREE", label: "Linktree" },
] as const;
export const credibilityOptions = [
  { value: "", label: "Any" },
  { value: "0.6", label: "60%+ real followers" },
  { value: "0.75", label: "75%+ real followers" },
  { value: "0.85", label: "85%+ real followers" },
];
export const audienceShares = [
  { value: "10", label: "10%+" },
  { value: "20", label: "20%+" },
  { value: "30", label: "30%+" },
  { value: "50", label: "50%+" },
  { value: "70", label: "70%+" },
];
export const audienceAgeRanges = [
  { value: "", label: "Any age" },
  { value: "13-17", label: "13–17" },
  { value: "18-24", label: "18–24" },
  { value: "25-34", label: "25–34" },
  { value: "35-44", label: "35–44" },
  { value: "45-64", label: "45–64" },
];

export function parseRange(value: string) {
  const [min, max] = value.split("-");
  return {
    min: min ? Number(min) : undefined,
    max: max ? Number(max) : undefined,
  };
}
export function formatRange(min?: number, max?: number) {
  return min === undefined && max === undefined ? "" : `${min ?? ""}-${max ?? ""}`;
}

export function splitKeywords(value: string) {
  return [
    ...new Set(
      value
        .split(",")
        .map((term) => term.trim())
        .filter(Boolean),
    ),
  ].slice(0, 10);
}

export function cleanHandle(value: string) {
  return value.trim().replace(/^@/, "");
}

/** Drops empty values so equal searches share one cache entry and one request body. */
export function normalizeFilters(filters: LookupSearchFilters): LookupSearchFilters {
  const keyword = splitKeywords(filters.keyword ?? "").join(", ");
  const market = (filters.market ?? "").trim();
  const list = (value?: string) => splitKeywords(value ?? "").join(", ") || undefined;
  const platform = filters.platform;
  const contacts = [
    ...new Set([
      ...(filters.contacts ?? []),
      ...(filters.emailRequired ? (["EMAIL"] as const) : []),
    ]),
  ].sort();
  const entries = Object.entries({
    ...filters,
    market,
    keyword,
    marketId: market ? filters.marketId : undefined,
    keywordScope:
      keyword && filters.keywordScope === "captions" ? "captions" : undefined,
    languageName: filters.language ? filters.languageName : undefined,
    accountType: platform === "instagram" ? filters.accountType : undefined,
    interests:
      platform === "instagram" && filters.interests?.length
        ? [...filters.interests].sort()
        : undefined,
    topics: filters.topics?.length
      ? [...filters.topics].sort((a, b) => a.value.localeCompare(b.value))
      : undefined,
    hashtags:
      platform !== "youtube"
        ? list(filters.hashtags?.replace(/#/g, ""))
        : undefined,
    bioAll: list(filters.bioAll),
    bioNone: list(filters.bioNone),
    contentType: platform === "youtube" ? filters.contentType : undefined,
    minCredibility: platform !== "youtube" ? filters.minCredibility : undefined,
    similarTo: cleanHandle(filters.similarTo ?? "") || undefined,
    audienceLike: cleanHandle(filters.audienceLike ?? "") || undefined,
    emailRequired: undefined,
    contacts: contacts.length ? contacts : undefined,
    audienceLocation: filters.audienceLocation?.trim() || undefined,
    audienceLocationId: filters.audienceLocation?.trim()
      ? filters.audienceLocationId
      : undefined,
    audienceLocationPct: filters.audienceLocation?.trim()
      ? filters.audienceLocationPct
      : undefined,
    audienceGenderPct: filters.audienceGender
      ? filters.audienceGenderPct
      : undefined,
    audienceAgePct:
      (filters.audienceMinAge ?? filters.audienceMaxAge) !== undefined
        ? filters.audienceAgePct
        : undefined,
    audienceLanguageName: filters.audienceLanguage
      ? filters.audienceLanguageName
      : undefined,
    audienceLanguagePct: filters.audienceLanguage
      ? filters.audienceLanguagePct
      : undefined,
    growthMonths: filters.minGrowth !== undefined ? filters.growthMonths : undefined,
    minGrowth: filters.growthMonths !== undefined ? filters.minGrowth : undefined,
  }).filter(
    ([, value]) =>
      value !== undefined &&
      value !== "" &&
      value !== false &&
      !(Array.isArray(value) && value.length === 0),
  );
  // market and keyword stay present (possibly empty): the request contract requires them.
  return { ...Object.fromEntries(entries), market, keyword } as LookupSearchFilters;
}

export function filtersKey(filters: LookupSearchFilters) {
  const normal = normalizeFilters(filters) as Record<string, unknown>;
  return JSON.stringify(
    Object.keys(normal)
      .sort()
      // Display-only names never change what the provider returns.
      .filter((key) => !/Name$/.test(key))
      .map((key) => [
        key,
        typeof normal[key] === "string"
          ? String(normal[key]).toLowerCase()
          : normal[key],
      ]),
  );
}

/** Panel filters grouped by tab, for the "Filters" badge and per-tab counts. */
export function panelCounts(filters: LookupSearchFilters) {
  const f = normalizeFilters(filters);
  const count = (values: unknown[]) =>
    values.filter((value) => value !== undefined && value !== "").length;
  const creator = count([
    f.market,
    f.language,
    f.gender,
    f.minAge ?? f.maxAge,
    f.accountType,
    f.interests,
    f.similarTo,
    f.verifiedOnly,
  ]);
  const audience = count([
    f.audienceLocation,
    f.audienceGender,
    f.audienceMinAge ?? f.audienceMaxAge,
    f.audienceLanguage,
    f.minCredibility,
    f.audienceLike,
  ]);
  const content = count([
    f.bioAll,
    f.bioNone,
    f.hashtags,
    f.topics,
    f.postedWithinDays,
    f.minPosts,
    f.contentType,
  ]);
  const performance = count([
    f.minEngagement,
    f.maxEngagement,
    f.minLikes,
    f.minGrowth,
    f.sortBy,
    f.contacts,
    f.excludeOwned,
  ]);
  return {
    creator,
    audience,
    content,
    performance,
    total: creator + audience + content + performance,
  };
}

export function advancedCount(filters: LookupSearchFilters) {
  return panelCounts(filters).total;
}

export function describeFilters(filters: LookupSearchFilters) {
  const f = normalizeFilters(filters);
  const label = (list: readonly { value: string; label: string }[], value?: string) =>
    list.find((item) => item.value === value)?.label;
  const pct = (value?: number) => (value ? `${value}%+ ` : "");
  return [
    f.keyword && (f.keywordScope === "captions" ? `“${f.keyword}” in captions` : f.keyword),
    f.bioAll && `bio has all of: ${f.bioAll}`,
    f.bioNone && `bio excludes: ${f.bioNone}`,
    f.market,
    (f.minFollowers !== undefined || f.maxFollowers !== undefined) &&
      (f.maxFollowers === undefined
        ? `${compact(f.minFollowers!)}+ followers`
        : `${compact(f.minFollowers ?? 0)}–${compact(f.maxFollowers)} followers`),
    f.minViews !== undefined && `${compact(f.minViews)}+ avg. views`,
    f.minLikes !== undefined && `${compact(f.minLikes)}+ avg. likes`,
    f.languageName ?? label(languages, f.language),
    label(genders, f.gender),
    (f.minAge ?? f.maxAge) !== undefined &&
      `age ${label(ageRanges, formatRange(f.minAge, f.maxAge)) ?? formatRange(f.minAge, f.maxAge)}`,
    f.minEngagement !== undefined && `${f.minEngagement}%+ engagement`,
    f.maxEngagement !== undefined && `≤${f.maxEngagement}% engagement`,
    f.accountType && `${label(accountTypes, f.accountType)} accounts`,
    f.interests?.length && f.interests.join(", "),
    f.topics?.length && f.topics.map((t) => t.label).join(", "),
    f.hashtags && f.hashtags.split(", ").map((t) => "#" + t).join(" "),
    f.postedWithinDays && `active in ${label(postedWithin, String(f.postedWithinDays))?.toLowerCase() ?? `${f.postedWithinDays} days`}`,
    f.minPosts && `${f.minPosts}+ posts`,
    f.minGrowth && label(growthOptions, `${f.growthMonths}:${f.minGrowth}`),
    f.contentType && label(contentTypes, f.contentType),
    f.similarTo && `similar to @${f.similarTo}`,
    f.verifiedOnly && "verified",
    f.contacts?.length &&
      `has ${f.contacts.map((c) => label(contactOptions, c)).join(" + ")}`,
    f.excludeOwned && "new to you",
    f.audienceLocation && `audience ${pct(f.audienceLocationPct ?? 20)}in ${f.audienceLocation}`,
    f.audienceGender &&
      `audience ${pct(f.audienceGenderPct ?? 50)}${f.audienceGender === "FEMALE" ? "female" : "male"}`,
    (f.audienceMinAge ?? f.audienceMaxAge) !== undefined &&
      `audience ${pct(f.audienceAgePct ?? 30)}aged ${label(audienceAgeRanges, formatRange(f.audienceMinAge, f.audienceMaxAge))}`,
    f.audienceLanguage &&
      `audience ${pct(f.audienceLanguagePct ?? 30)}${f.audienceLanguageName ?? f.audienceLanguage}`,
    f.minCredibility !== undefined && `${Math.round(f.minCredibility * 100)}%+ real followers`,
    f.audienceLike && `audience like @${f.audienceLike}`,
    f.sortBy && `ranked by ${label(sortOptions, f.sortBy)?.toLowerCase()}`,
  ].filter(Boolean) as string[];
}
