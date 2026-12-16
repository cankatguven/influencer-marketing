export type LookupPlatform = "instagram" | "tiktok" | "youtube";
export type LookupGender = "MALE" | "FEMALE";
export type LookupAccountType = "CREATOR" | "BUSINESS" | "PERSONAL";

export type LookupSearchFilters = {
  platform: LookupPlatform;
  market: string;
  /** Comma-separated terms; matched against bios, or captions when `keywordScope` is "captions". */
  keyword: string;
  keywordScope?: "bio" | "captions";
  minFollowers?: number;
  maxFollowers?: number;
  minViews?: number;
  individualsOnly?: boolean;
  /** ISO 639-1 code. */
  language?: string;
  gender?: LookupGender;
  minAge?: number;
  maxAge?: number;
  verifiedOnly?: boolean;
  /** Instagram only; ignored by the provider on other platforms. */
  accountType?: LookupAccountType;
  /** Minimum engagement rate in percent. */
  minEngagement?: number;
  /** Seed handle without @; results are ranked by similarity. */
  similarTo?: string;
  /** @deprecated kept for saved searches; normalized into `contacts`. */
  emailRequired?: boolean;

  /** Provider location id from search_locations; `market` holds its display name. */
  marketId?: string;
  /** Display name for `language`. */
  languageName?: string;
  /** Instagram interest names from search_interests. */
  interests?: string[];
  /** Topic values from search_topics, with their display names. */
  topics?: { value: string; label: string }[];
  /** Comma-separated; Instagram and TikTok only. */
  hashtags?: string;
  /** Comma-separated bio terms that must all appear / must not appear. */
  bioAll?: string;
  bioNone?: string;
  /** Only creators who posted within this many days. */
  postedWithinDays?: number;
  minPosts?: number;
  minLikes?: number;
  maxEngagement?: number;
  /** Minimum follower growth (%) over `growthMonths` (1–6). */
  minGrowth?: number;
  growthMonths?: number;
  /** YouTube only. */
  contentType?: LookupContentType;
  sortBy?: LookupSortBy;
  /** Hide creators already unlocked in the Creator Lookup account. */
  excludeOwned?: boolean;
  /** Contact channels a creator must list publicly. */
  contacts?: LookupContact[];

  audienceLocation?: string;
  audienceLocationId?: string;
  audienceLocationPct?: number;
  audienceGender?: LookupGender;
  audienceGenderPct?: number;
  audienceMinAge?: number;
  audienceMaxAge?: number;
  audienceAgePct?: number;
  audienceLanguage?: string;
  audienceLanguageName?: string;
  audienceLanguagePct?: number;
  /** 0–1 share of real followers; Instagram and TikTok only. */
  minCredibility?: number;
  /** Handle whose audience the results should resemble. */
  audienceLike?: string;
};

export type LookupContentType = "VIDEOS" | "SHORTS" | "STREAMS";
export type LookupSortBy =
  | "FOLLOWER_COUNT"
  | "ENGAGEMENT_RATE"
  | "AVERAGE_VIEWS"
  | "AVERAGE_LIKES"
  | "FOLLOWER_GROWTH";
export type LookupContact =
  | "EMAIL"
  | "PHONE"
  | "WHATSAPP"
  | "TELEGRAM"
  | "LINKTREE";

/** Values for searchable filter pickers (locations, languages, interests, topics). */
export type LookupOptionKind = "locations" | "languages" | "interests" | "topics";
export type LookupOption = { value: string; label: string; detail?: string };

export type LookupPost = {
  url: string | null;
  caption: string | null;
  postedAt: string | null;
  likes: number | null;
  views: number | null;
  comments: number | null;
  type: string | null;
  thumbnail: string | null;
  /** The caption labels the post as an ad. Missing in results saved before this was read. */
  ad?: boolean;
  /** Accounts mentioned in the caption, lower case and without @. */
  mentions?: string[];
};
export type LookupPostsResult = {
  metrics: {
    avgLikes: number | null;
    avgViews: number | null;
    avgComments: number | null;
    medianLikes: number | null;
    medianViews: number | null;
    medianComments?: number | null;
    sampled: number;
  } | null;
  posts: LookupPost[];
  /** ISO code of the caption language, when it is clear. */
  language?: string | null;
  source: "db" | "live" | null;
};
export type LookupContactResult = {
  fullName: string | null;
  email: string | null;
  totalAudience: number | null;
  country: string | null;
  charged: boolean;
  alreadyOwned: boolean;
  /** Provider job for this unlock; reads the enriched profile for free. */
  historyId?: string | null;
  /** Enrichment keeps filling the profile for about a minute after unlocking. */
  enrichmentRunning?: boolean;
};
/** Already unlocked creators by "platform:handle" id. */
export type LookupUnlocked = {
  creators: Record<string, { historyId: string; unlockedAt: number }>;
};
export type LookupContentAnalysis = {
  profile: {
    fullName: string | null;
    bio: string | null;
    followers: number | null;
    location: string | null;
  } | null;
  hashtags: { tag: string; count: number }[];
  terms: { term: string; count: number }[];
  followerBand: { min: number; max: number } | null;
  /** Set when the provider found no posts or bio for this creator. */
  unavailable: string | null;
};
export type LookupProfileDetails =
  | { status: "processing" }
  | {
      status: "complete";
      fullName: string | null;
      emails: string[];
      phone: string | null;
      gender: string | null;
      language: string | null;
      city: string | null;
      state: string | null;
      country: string | null;
      niche: string | null;
      totalAudience: number | null;
      totalReach: number | null;
      accounts: { platform: string; handle: string; url: string | null }[];
      links: string[];
      /** The provider's stored profile, flattened for display. */
      fields: { label: string; value: string }[];
      /** Phone, gender and language could not be read this time; worth asking again. */
      partial?: boolean;
    };

export type LookupCreator = {
  id: string;
  name: string;
  handle: string;
  platform: LookupPlatform;
  followers: number;
  engagement: number | null;
  verified: boolean | null;
  bio: string | null;
  location: string | null;
  profileUrl: string | null;
  photoUrl: string | null;
};

export type LookupSearchResult = {
  creators: LookupCreator[];
  total: number;
  nextOffset: number | null;
  usage: {
    freeCreatorsLeft: number | null;
    creditsCharged: number;
  };
};

export type LookupSearchError = {
  error: string;
  code: string;
  retryAt?: number;
};
