import type { LookupPost } from "./creator-lookup-types";

const DAY = 24 * 60 * 60 * 1000;

/** The usual gap between posts; a pinned old post or one long break does not change it. */
function rhythm(times: number[]) {
  if (times.length < 4) return null;
  const gaps = times.slice(1).map((time, i) => (times[i] - time) / DAY).sort((a, b) => a - b);
  const middle = Math.floor(gaps.length / 2);
  const gap = gaps.length % 2 ? gaps[middle] : (gaps[middle - 1] + gaps[middle]) / 2;
  if (gap <= 0.6) return "Several a day";
  if (gap <= 1.3) return "About daily";
  if (gap <= 7.5) return `About ${Math.max(1, Math.round(7 / gap))} a week`;
  if (gap <= 31) return `About ${Math.max(1, Math.round(30 / gap))} a month`;
  return "Less than one a month";
}

/** What the recent posts say about a creator's activity and brand work. */
export function creatorActivity(posts: LookupPost[]) {
  const times = posts
    .map((item) => (item.postedAt ? Date.parse(item.postedAt) : NaN))
    .filter((time) => !Number.isNaN(time))
    .sort((a, b) => b - a);
  const viewed = posts.filter((item) => item.views != null);
  const top = [...viewed].sort((a, b) => b.views! - a.views!)[0];
  const read = posts.filter((item) => item.ad !== undefined);
  const accounts = new Map<string, number>();
  for (const item of posts)
    for (const handle of item.mentions ?? []) accounts.set(handle, (accounts.get(handle) ?? 0) + 1);
  return {
    latest: times[0] ?? null,
    rhythm: rhythm(times),
    /** Only worth pointing out when there is something to compare it with. */
    top: viewed.length >= 3 ? top : null,
    ads: read.length ? { count: read.filter((item) => item.ad).length, of: read.length } : null,
    mentions: [...accounts]
      .map(([handle, count]) => ({ handle, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12),
  };
}
