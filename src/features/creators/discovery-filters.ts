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
  const similarTo = cleanHandle(filters.similarTo ?? "");
  const market = (filters.market ?? "").trim();
  const entries = Object.entries({
    ...filters,
    market,
    keyword,
    keywordScope:
      keyword && filters.keywordScope === "captions" ? "captions" : undefined,
    accountType:
      filters.platform === "instagram" ? filters.accountType : undefined,
    similarTo: similarTo || undefined,
  }).filter(([, value]) => value !== undefined && value !== "" && value !== false);
  // market and keyword stay present (possibly empty): the request contract requires them.
  return { ...Object.fromEntries(entries), market, keyword } as LookupSearchFilters;
}

export function filtersKey(filters: LookupSearchFilters) {
  const normal = normalizeFilters(filters);
  return JSON.stringify(
    Object.keys(normal)
      .sort()
      .map((key) => [
        key,
        typeof normal[key as keyof LookupSearchFilters] === "string"
          ? String(normal[key as keyof LookupSearchFilters]).toLowerCase()
          : normal[key as keyof LookupSearchFilters],
      ]),
  );
}

/** Filters that live in the "Filters" panel rather than the toolbar. */
export function advancedCount(filters: LookupSearchFilters) {
  const f = normalizeFilters(filters);
  return [
    f.market,
    f.language,
    f.gender,
    f.minAge ?? f.maxAge,
    f.minEngagement,
    f.accountType,
    f.similarTo,
    f.verifiedOnly,
    f.emailRequired,
  ].filter((value) => value !== undefined && value !== "").length;
}

export function describeFilters(filters: LookupSearchFilters) {
  const f = normalizeFilters(filters);
  const label = (list: { value: string; label: string }[], value?: string) =>
    list.find((item) => item.value === value)?.label;
  return [
    f.keyword && (f.keywordScope === "captions" ? `“${f.keyword}” in captions` : f.keyword),
    f.market,
    (f.minFollowers !== undefined || f.maxFollowers !== undefined) &&
      (f.maxFollowers === undefined
        ? `${compact(f.minFollowers!)}+ followers`
        : `${compact(f.minFollowers ?? 0)}–${compact(f.maxFollowers)} followers`),
    f.minViews !== undefined && `${compact(f.minViews)}+ avg. views`,
    label(languages, f.language),
    label(genders, f.gender),
    (f.minAge ?? f.maxAge) !== undefined &&
      `age ${label(ageRanges, formatRange(f.minAge, f.maxAge))}`,
    f.minEngagement !== undefined && `${f.minEngagement}%+ engagement`,
    f.accountType && `${label(accountTypes, f.accountType)} accounts`,
    f.similarTo && `similar to @${f.similarTo}`,
    f.verifiedOnly && "verified",
    f.emailRequired && "public email",
  ].filter(Boolean) as string[];
}
