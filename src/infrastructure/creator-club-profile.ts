import type { ClubPost, ClubProfile } from "@/features/creators/creator-club-types";
import type { LookupPlatform } from "@/features/creators/creator-lookup-types";
import { number, pageUrl, record, safeUrl, text } from "./creator-lookup-provider";

/**
 * Reads influencers.club's "raw" profile and post list into what the creator page shows.
 * Pure, so it can be checked against saved responses without calling the provider.
 */

function list(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function bool(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

/** Stored links often have no scheme: "linktr.ee/example". */
function link(value: unknown) {
  const raw = text(value)?.trim();
  if (!raw) return null;
  return pageUrl(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
}

function links(value: unknown) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list(value)) {
    const url = link(item);
    if (!url) continue;
    const { hostname, pathname } = new URL(url);
    const page = (hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "")).toLowerCase();
    if (seen.has(page)) continue;
    seen.add(page);
    out.push(url);
  }
  return out.slice(0, 8);
}

export function clubProfile(data: unknown, platform: LookupPlatform, handle: string): ClubProfile | null {
  const row = record(record(record(data)?.result)?.[platform]);
  if (!row) return null;
  return {
    platform,
    handle: text(row.handle)?.replace(/^@/, "") ?? handle,
    name: text(row.full_name) ?? text(row.display_name) ?? text(row.title),
    bio: text(row.biography) ?? text(row.description),
    picture: safeUrl(row.profile_picture),
    category: text(row.category),
    followers: number(row.followers_count),
    following: number(row.following_count),
    verified: bool(row.is_verified),
    private: bool(row.is_private),
    business: bool(row.is_business_account),
    videoCreator: bool(row.is_video_creator),
    links: links(row.links_in_bio),
    videos: number(row.videos_count),
    totalLikes: number(row.likes_count),
    totalViews: number(row.views_count),
    country: text(row.country),
    joined: text(row.published_at),
  };
}

function handles(value: unknown) {
  return list(value)
    .map((item) => text(typeof item === "string" ? item : record(item)?.handle)?.replace(/^@/, "").toLowerCase())
    .filter((item): item is string => !!item);
}

/** The first still image of a post, or failing that its video. */
function media(row: Record<string, unknown>) {
  const items = list(row.media).map(record);
  const photo = items.find((item) => item?.media_type === "photo")?.url;
  const video = items.find((item) => item?.media_type === "video")?.url;
  const image = safeUrl(row.image_url) ?? safeUrl(row.thumbnail_url) ?? safeUrl(photo);
  return { image, video: image ? null : (safeUrl(video) ?? safeUrl(row.video_url)) };
}

export function clubPosts(data: unknown, handle: string): ClubPost[] {
  const own = handle.toLowerCase();
  return list(record(data)?.result)
    .map((item) => {
      const row = record(item);
      if (!row) return null;
      const tagged = [...new Set([...handles(row.tagged_handles), ...handles(row.coauthors)])].filter((h) => h !== own);
      return {
        id: text(row.post_id),
        url: safeUrl(row.url),
        publishedAt: text(row.published_at),
        type: text(row.post_type),
        caption: text(row.text),
        likes: number(row.likes_count) ?? number(row.reactions_count),
        views: number(row.views_count),
        comments: number(row.comments_count),
        shares: number(row.shares_count),
        hashtags: list(row.hashtags)
          .map((tag) => text(tag)?.replace(/^#/, ""))
          .filter((tag): tag is string => !!tag),
        tagged,
        pinned: row.is_pinned === true,
        ...media(row),
        location: text(record(row.location)?.name),
      } satisfies ClubPost;
    })
    .filter((item): item is ClubPost => item !== null);
}
