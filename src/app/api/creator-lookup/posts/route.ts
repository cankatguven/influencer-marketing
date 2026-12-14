import type {
  LookupPost,
  LookupPostsResult,
} from "@/features/creators/creator-lookup-types";
import {
  callProvider,
  creatorRef,
  errorResponse,
  json,
  number,
  safeUrl,
  text,
} from "@/infrastructure/creator-lookup-provider";

/**
 * Recent posts and averages. Stored posts are free; a live fetch counts toward the
 * provider's live-refresh allowance, so only the default six posts are requested.
 */
export async function POST(request: Request) {
  const ref = await creatorRef(request);
  if (!ref) return json({ error: "Invalid creator." }, 400);
  const result = await callProvider(
    "get_creator_posts",
    { ...ref, limit: 6, caption_chars: 300 },
    {
      422: "Posts are not available for this profile.",
      429: "Post insights are busy right now. Please try again later.",
    },
  );
  if (!result.ok) return errorResponse(result.error);
  const data = result.data;
  const metrics =
    data.metrics && typeof data.metrics === "object"
      ? (data.metrics as Record<string, unknown>)
      : null;
  const posts = (Array.isArray(data.posts) ? data.posts : [])
    .map((value): LookupPost | null => {
      if (!value || typeof value !== "object") return null;
      const row = value as Record<string, unknown>;
      return {
        url: safeUrl(row.url),
        caption: text(row.caption),
        postedAt: text(row.posted_at),
        likes: number(row.likes),
        views: number(row.views),
        comments: number(row.comments),
        type: text(row.post_type),
        thumbnail: safeUrl(row.thumbnail),
      };
    })
    .filter((post): post is LookupPost => post !== null);
  const output: LookupPostsResult = {
    metrics: metrics
      ? {
          avgLikes: number(metrics.avg_likes),
          avgViews: number(metrics.avg_views),
          avgComments: number(metrics.avg_comments),
          medianLikes: number(metrics.median_likes),
          medianViews: number(metrics.median_views),
          sampled: number(metrics.sampled) ?? posts.length,
        }
      : null,
    posts,
    source: data.source === "db" || data.source === "live" ? data.source : null,
  };
  return json(output);
}
