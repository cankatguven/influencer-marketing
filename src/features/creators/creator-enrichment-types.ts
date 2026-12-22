import type { LookupPlatform } from "./creator-lookup-types";

/** One part of a whole, as a fraction between 0 and 1. */
export type Share = { label: string; share: number };

export type EnrichmentAccount = { platform: string; handle: string; url: string | null };

/**
 * A creator's full profile from the enrichment provider: identity, contact, performance,
 * growth, audience and brand work. Every field may be missing; nothing is guessed.
 */
export type CreatorEnrichment = {
  platform: LookupPlatform;
  handle: string;
  /** When the provider last refreshed this record (ISO). */
  refreshedAt: string | null;

  name: string | null;
  bio: string | null;
  /** The provider's copy of the profile photo. Its address stops working after 24 hours. */
  picture: string | null;
  category: string | null;
  location: string | null;
  /** ISO 639-1 code of the language the creator speaks. */
  language: string | null;
  gender: string | null;
  age: { min: number; max: number } | null;
  accountType: "creator" | "business" | null;
  verified: boolean | null;
  /** How the account is set up on the platform. */
  flags: {
    private: boolean | null;
    business: boolean | null;
    videoCreator: boolean | null;
    streamer: boolean | null;
  };

  email: string | null;
  emailStatus: "valid" | "invalid" | "unknown" | "no_email" | null;
  emailType: "personal_email" | "business_email" | "role_based_email" | null;
  phone: string | null;
  links: string[];
  /** The creator's accounts on other platforms. */
  accounts: EnrichmentAccount[];

  followers: number | null;
  /** Accounts the creator follows. */
  following: number | null;
  /** In percent: 2 means 2%. */
  engagement: number | null;
  avgLikes: number | null;
  avgComments: number | null;
  medianLikes: number | null;
  medianComments: number | null;
  /** Reel, video or play views, whichever the platform counts. */
  avgViews: number | null;
  medianViews: number | null;
  postsPerMonth: number | null;
  lastPost: string | null;
  /** Instagram only: the date of the latest reel. */
  lastReel: string | null;
  /** Share of recent posts that are reels or shorts, in percent. */
  videoShare: number | null;

  /** Follower change over the last 3, 6, 9 and 12 months. */
  growth: { months: number; percent: number | null; followers: number | null }[];
  niches: (Share & { sub: Share[] })[];
  /** Brand accounts the creator worked with, newest detections included. */
  brands: string[];
  /** Accounts tagged in the creator's recent posts. */
  tagged: string[];
  hashtags: { tag: string; count: number }[];
  /** Estimated earnings over the last 90 days. */
  income: { min: number; max: number; currency: string } | null;
  partnerships: {
    brandDeals: boolean | null;
    paidPartnership: boolean | null;
    affiliateLinks: boolean | null;
    merch: boolean | null;
  };

  audience: {
    countries: Share[];
    cities: Share[];
    languages: Share[];
    /** In age order, youngest first. */
    ages: Share[];
    genders: Share[];
    /** Women and men in each age group, as shares of the whole audience; youngest first. */
    ageGender: { label: string; female: number; male: number }[];
    /**
     * How many accounts the followers themselves follow, in brackets such as "0-500", in
     * bracket order. Followers of fewer accounts see more of what they follow.
     */
    reachability: Share[];
    interests: (Share & { sub: Share[] })[];
    credibility: { score: number | null; level: "low" | "normal" | "best" | null; types: Share[] } | null;
  } | null;
};

export type EnrichmentResult = {
  profile: CreatorEnrichment;
  /** Credits this request used; 0 when the profile was already paid for. */
  cost: number;
  creditsLeft: number | null;
  /** Saved before newer fields were added: what it predates is missing, not absent. */
  outdated?: boolean;
};

/**
 * "unlock" uses a saved copy if there is one, else asks the provider. "cached" never asks
 * the provider. "refresh" asks the provider unless a complete copy is saved.
 */
export type EnrichmentMode = "unlock" | "cached" | "refresh";
