export type LookupPlatform = "instagram" | "tiktok" | "youtube";

export type LookupSearchFilters = {
  platform: LookupPlatform;
  market: string;
  keyword: string;
  minFollowers?: number;
  maxFollowers?: number;
  individualsOnly?: boolean;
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
