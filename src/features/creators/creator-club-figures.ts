import { creatorActivity } from "./creator-activity";
import type { ClubPost } from "./creator-club-types";

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const known = (values: (number | null)[]) => values.filter((value): value is number => value != null);

/**
 * The figures a creator page shows, worked out from influencers.club's recent posts.
 * A pinned post stays first however old it is, so it is left out of every figure.
 */
export function clubFigures(posts: ClubPost[], followers: number | null) {
  const recent = posts.some((post) => !post.pinned) ? posts.filter((post) => !post.pinned) : posts;
  const likes = known(recent.map((post) => post.likes));
  const views = known(recent.map((post) => post.views));
  const comments = known(recent.map((post) => post.comments));
  const interactions = known(
    recent.map((post) => (post.likes != null ? post.likes + (post.comments ?? 0) : null)),
  );
  const perPost = average(interactions);

  const tags = new Map<string, { label: string; count: number }>();
  for (const post of posts)
    for (const tag of new Set(post.hashtags.map((t) => t.toLowerCase()))) {
      const label = post.hashtags.find((t) => t.toLowerCase() === tag)!;
      const entry = tags.get(tag) ?? { label, count: 0 };
      entry.count++;
      tags.set(tag, entry);
    }

  const activity = creatorActivity(
    recent.map((post) => ({
      url: post.url,
      caption: post.caption,
      postedAt: post.publishedAt,
      likes: post.likes,
      views: post.views,
      comments: post.comments,
      type: post.type,
      thumbnail: post.image,
      mentions: post.tagged,
    })),
  );

  return {
    /** How many posts the figures come from, and how many pinned ones were left out. */
    sampled: recent.length,
    pinned: posts.length - recent.length,
    avgLikes: average(likes),
    avgViews: average(views),
    avgComments: average(comments),
    medianLikes: median(likes),
    medianViews: median(views),
    medianComments: median(comments),
    /** Likes and comments per post against followers, in percent. */
    engagement: perPost != null && followers ? (perPost / followers) * 100 : null,
    hashtags: [...tags.values()].sort((a, b) => b.count - a.count).slice(0, 15),
    latest: activity.latest,
    rhythm: activity.rhythm,
    /** The most viewed of the recent posts, by its address. */
    topUrl: activity.top?.url ?? null,
    /** Accounts tagged in the posts, most often first. */
    tagged: activity.mentions,
  };
}
