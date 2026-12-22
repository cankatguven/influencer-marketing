import type {
  CreatorEnrichment,
  EnrichmentAccount,
  Share,
} from "@/features/creators/creator-enrichment-types";
import type { LookupPlatform } from "@/features/creators/creator-lookup-types";
import { number, pageUrl, record, safeUrl, text } from "./creator-lookup-provider";

/**
 * Turns the enrichment provider's full-profile response into a `CreatorEnrichment`.
 * Pure, so it can be checked against a saved response without calling the provider.
 */
type Row = Record<string, unknown>;

const ageOrder = ["13-17", "18-24", "25-34", "35-44", "45-54", "45-60", "45-64", "55-64", "65-", "65+"];

function list(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function bool(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

/** `[{ value, weight }]` into shares, largest first, without empty or impossible rows. */
function shares(value: unknown, limit = 10): Share[] {
  return list(value)
    .map((item) => {
      const row = record(item);
      const label = text(row?.value) ?? text(row?.name);
      const share = number(row?.weight);
      return label && share != null && share > 0 && share <= 1 ? { label, share } : null;
    })
    .filter((item): item is Share => item !== null)
    .sort((a, b) => b.share - a.share)
    .slice(0, limit);
}

function nested(value: unknown, key: string, limit = 10) {
  return list(value)
    .map((item) => {
      const row = record(item);
      const [main] = shares([item], 1);
      return main ? { ...main, sub: shares(row?.[key], 3) } : null;
    })
    .filter((item): item is Share & { sub: Share[] } => item !== null)
    .sort((a, b) => b.share - a.share)
    .slice(0, limit);
}

/** Stored links often have no scheme: "linktr.ee/example". */
function link(value: unknown) {
  const raw = text(value)?.trim();
  if (!raw) return null;
  return pageUrl(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
}

/** The same page, whatever its "www", query or trailing slash. */
function page(url: string) {
  const { hostname, pathname } = new URL(url);
  return (hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "")).toLowerCase();
}

function links(...sources: unknown[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of sources.flatMap(list)) {
    const url = link(typeof value === "string" ? value : record(value)?.url);
    if (!url || seen.has(page(url))) continue;
    seen.add(page(url));
    out.push(url);
  }
  return out.slice(0, 8);
}

function accounts(value: unknown, platform: string, handle: string): EnrichmentAccount[] {
  return list(value)
    .map((item) => {
      const row = record(item);
      const key = text(row?.platform)?.toLowerCase();
      const name = text(row?.handle)?.replace(/^@/, "");
      if (!key || !name) return null;
      if (key === platform && name.toLowerCase() === handle.toLowerCase()) return null;
      return { platform: key, handle: name, url: link(row?.url) };
    })
    .filter((item): item is EnrichmentAccount => item !== null);
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]) {
  return allowed.includes(value as T) ? (value as T) : null;
}

function percent(value: unknown) {
  const n = number(value);
  return n != null && n >= 0 && n <= 100 ? n : null;
}

function hashtags(row: Row) {
  const counted = list(row.hashtags_count)
    .map((item) => {
      const tag = text(record(item)?.name)?.replace(/^#/, "");
      const count = number(record(item)?.count);
      return tag && count != null ? { tag, count } : null;
    })
    .filter((item): item is { tag: string; count: number } => item !== null);
  if (counted.length) return counted.slice(0, 15);
  return list(row.hashtags)
    .map((tag) => text(tag)?.replace(/^#/, ""))
    .filter((tag): tag is string => !!tag)
    .slice(0, 15)
    .map((tag) => ({ tag, count: 1 }));
}

function growth(value: unknown) {
  const row = record(value);
  if (!row) return [];
  return [3, 6, 9, 12]
    .map((months) => ({
      months,
      percent: number(row[`last_${months}_months_percent`]),
      followers: number(row[`followers_count_${months}_months_ago`]),
    }))
    .filter((item) => item.percent != null || item.followers != null);
}

/** Shares keyed by age group, for one gender. */
function byAge(value: unknown) {
  return new Map(shares(value, 12).map((item) => [item.label, item.share]));
}

function ageGender(female: unknown, male: unknown) {
  const women = byAge(female);
  const men = byAge(male);
  return [...new Set([...women.keys(), ...men.keys()])]
    .sort((a, b) => ageOrder.indexOf(a) - ageOrder.indexOf(b))
    .map((label) => ({ label, female: women.get(label) ?? 0, male: men.get(label) ?? 0 }));
}

/** "0-500", "500-1000", "1500-": in bracket order, not by size. */
function reachability(value: unknown) {
  return shares(value, 10).sort((a, b) => (parseInt(a.label, 10) || 0) - (parseInt(b.label, 10) || 0));
}

function tagged(value: unknown, own: string, brands: string[]) {
  const skip = new Set([own.toLowerCase(), ...brands.map((b) => b.toLowerCase())]);
  const out: string[] = [];
  for (const item of list(value)) {
    const handle = text(record(item)?.handle ?? item)?.replace(/^@/, "");
    if (!handle || skip.has(handle.toLowerCase())) continue;
    skip.add(handle.toLowerCase());
    out.push(handle);
  }
  return out.slice(0, 15);
}

function audience(value: unknown): CreatorEnrichment["audience"] {
  const row = record(value);
  if (!row) return null;
  const credibility = record(row.audience_credibility);
  const score = number(credibility?.score);
  const result = {
    countries: shares(row.audience_countries, 6),
    cities: shares(row.audience_cities, 5),
    languages: shares(row.audience_languages, 4),
    ages: shares(row.audience_age_brackets).sort(
      (a, b) => ageOrder.indexOf(a.label) - ageOrder.indexOf(b.label),
    ),
    genders: shares(row.audience_genders, 2),
    ageGender: ageGender(row.audience_female_per_age, row.audience_male_per_age),
    reachability: reachability(row.audience_reachability),
    interests: nested(row.audience_interests, "sub_interests", 8),
    credibility: credibility
      ? {
          score: score != null && score >= 0 && score <= 100 ? score : null,
          level: oneOf(credibility.class, ["low", "normal", "best"] as const),
          types: shares(credibility.audience_types, 4),
        }
      : null,
  };
  const empty =
    !result.countries.length && !result.ages.length && !result.genders.length && !result.credibility;
  return empty ? null : result;
}

/** Where each platform keeps what the page shows. */
function platformFigures(platform: LookupPlatform, row: Row) {
  if (platform === "instagram") {
    const reels = record(row.reels);
    return {
      name: text(row.full_name),
      bio: text(row.biography),
      avgViews: number(reels?.avg_views),
      medianViews: number(reels?.median_views),
      videoShare: percent(reels?.reels_percent) ?? percent(row.reels_percent_last_12_posts),
      postsPerMonth: number(row.posting_frequency_recent_months),
    };
  }
  if (platform === "tiktok")
    return {
      name: text(row.display_name) ?? text(row.full_name),
      bio: text(row.biography),
      avgViews: number(row.avg_plays),
      medianViews: number(row.median_plays),
      videoShare: null,
      postsPerMonth: number(row.posting_frequency_recent_months) ?? number(row.posting_frequency),
    };
  return {
    name: text(row.title),
    bio: text(row.description),
    avgViews: number(row.avg_views),
    medianViews: number(row.median_views_long),
    videoShare: percent(row.shorts_percent),
    postsPerMonth: number(row.posting_frequency_recent_months) ?? number(row.posts_per_month),
  };
}

export function enrichmentProfile(
  data: unknown,
  platform: LookupPlatform,
  handle: string,
): CreatorEnrichment | null {
  const result = record(record(data)?.result);
  const row = record(result?.[platform]);
  if (!result || !row) return null;
  const figures = platformFigures(platform, row);
  const age = record(result.age_group);
  const ageMin = number(age?.min);
  const ageMax = number(age?.max);
  const income = record(row.income);
  const incomeMin = number(income?.min);
  const incomeMax = number(income?.max);
  const emailStatus = oneOf(result.email_status, ["valid", "invalid", "unknown", "no_email"] as const);
  const email = text(result.email);
  const own = text(row.handle)?.replace(/^@/, "") ?? handle;
  const brands = [
    ...new Set(list(row.brands_found).map((b) => text(b)?.replace(/^@/, "")).filter((b): b is string => !!b)),
  ];

  return {
    platform,
    handle: own,
    refreshedAt: text(record(record(data)?.meta)?.refreshed_at),
    name: figures.name,
    bio: figures.bio,
    picture: safeUrl(row.profile_picture),
    category: text(row.category),
    location: text(result.location),
    language: text(result.speaking_language),
    gender: text(result.gender),
    age: ageMin != null && ageMax != null && ageMin <= ageMax ? { min: ageMin, max: ageMax } : null,
    accountType: oneOf(result.profile_type, ["creator", "business"] as const),
    verified: bool(row.is_verified),
    flags: {
      private: bool(row.is_private),
      business: bool(row.is_business_account),
      videoCreator: bool(row.is_video_creator),
      streamer: bool(row.is_streamer),
    },
    email: email && emailStatus !== "invalid" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null,
    emailStatus,
    emailType: oneOf(result.email_type, ["personal_email", "business_email", "role_based_email"] as const),
    phone: text(result.contact_phone_number) ?? text(row.contact_phone_number),
    links: links(result.links_in_bio, row.links_in_bio, result.other_links),
    accounts: accounts(result.connected_platforms, platform, own),
    followers: number(row.followers_count),
    following: number(row.following_count),
    engagement: number(row.engagement_percent),
    avgLikes: number(row.avg_likes),
    avgComments: number(row.avg_comments),
    medianLikes: number(row.median_likes),
    medianComments: number(row.median_comments),
    avgViews: figures.avgViews,
    medianViews: figures.medianViews,
    postsPerMonth: figures.postsPerMonth,
    lastPost: text(row.most_recent_post_date),
    lastReel: platform === "instagram" ? text(record(row.reels)?.last_post_date) : null,
    videoShare: figures.videoShare,
    growth: growth(row.creator_follower_growth),
    niches: nested(row.niches, "sub_niches", 3),
    brands,
    tagged: tagged(row.tagged, own, brands),
    hashtags: hashtags(row),
    income:
      incomeMin != null && incomeMax != null && incomeMax > 0
        ? { min: incomeMin, max: incomeMax, currency: text(income?.currency) ?? "USD" }
        : null,
    partnerships: {
      brandDeals: bool(result.has_brand_deals),
      paidPartnership: bool(result.has_paid_partnership) ?? bool(row.has_paid_partnership),
      affiliateLinks: bool(result.promotes_affiliate_links) ?? bool(row.promotes_affiliate_links),
      merch: bool(result.has_merch),
    },
    audience: audience(row.audience),
  };
}
