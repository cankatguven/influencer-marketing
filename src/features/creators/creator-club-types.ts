import type { LookupPlatform } from "./creator-lookup-types";

/**
 * A creator's public profile from influencers.club's "raw" lookup (0.03 credits): who they
 * are on one platform, without contact details, audience or performance figures.
 */
export type ClubProfile = {
  platform: LookupPlatform;
  handle: string;
  name: string | null;
  bio: string | null;
  /** The provider's copy of the profile photo. Its address stops working after 24 hours. */
  picture: string | null;
  category: string | null;
  followers: number | null;
  following: number | null;
  verified: boolean | null;
  private: boolean | null;
  business: boolean | null;
  videoCreator: boolean | null;
  links: string[];
  /** TikTok and YouTube count these on the profile; Instagram does not. */
  videos: number | null;
  totalLikes: number | null;
  totalViews: number | null;
  /** YouTube: the channel's country and when it started. */
  country: string | null;
  joined: string | null;
};

/** One recent post from influencers.club's post list (0.03 credits a page). */
export type ClubPost = {
  id: string | null;
  url: string | null;
  publishedAt: string | null;
  /** "reel", "photo", "carousel", "video"… as the platform names it. */
  type: string | null;
  caption: string | null;
  likes: number | null;
  views: number | null;
  comments: number | null;
  shares: number | null;
  /** Without "#", as written. */
  hashtags: string[];
  /** Accounts tagged in the post, lower case, without "@". */
  tagged: string[];
  /** Instagram: a pinned post stays first however old it is. */
  pinned: boolean;
  /** A still image, when the platform gives one. Addresses expire after a few days. */
  image: string | null;
  /** The video itself, when there is no still image; its first frame stands in for one. */
  video: string | null;
  location: string | null;
};

export type ClubProfileResult = { profile: ClubProfile; cost: number; creditsLeft: number | null };
export type ClubPostsResult = { posts: ClubPost[]; cost: number; creditsLeft: number | null };
