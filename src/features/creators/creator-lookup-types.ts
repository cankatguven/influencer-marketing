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
  emailRequired?: boolean;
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
