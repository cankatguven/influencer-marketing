/**
 * A starting offer for a creator: what their posts are usually worth at market price,
 * plus the rest of the work. Plain arithmetic, so the same creator always gets the same
 * figure and it can be explained.
 */

/**
 * Euro per 1,000 views, as published for the German market: OMR, "Influencer Preisliste",
 * May 2026, https://omr.com/de/reviews/contenthub/influencer-preisliste
 */
const PER_THOUSAND = {
  video: [25, 50],
  youtube: [60, 100],
  post: [20, 30],
} as const;
/** Our own assumptions, to be adjusted with real deals. */
const MINIMUM = 150; // For one published video or post, however few people see it.
const UGC = [150, 300] as const; // A video for the brand's own channels: the work, not the reach.
const STORY_SHARE = 0.15; // One Story compared with one video.
const USUAL_REACH = 0.1; // Views per follower, only when a creator's views are not known.

type Kind = keyof typeof PER_THOUSAND | "story" | "ugc";
export type FeeSuggestion = {
  amount: number;
  low: number;
  high: number;
  /** Where the figure comes from, in a few words. */
  basis: string;
};

/** "1 TikTok video + 2 Instagram Stories" as countable work. Unclear text counts as one video. */
export function workIn(deliverable: string, ugcCampaign = false): { kind: Kind; count: number }[] {
  const work = deliverable
    .split(/\s*[+,&]\s*|\s+(?:and|plus)\s+/i)
    .flatMap((part) => {
      const kind: Kind | null = /\bstor(?:y|ies)\b/i.test(part)
        ? "story"
        : /\bugc\b/i.test(part)
          ? "ugc"
          : /\byoutube\b(?!\s+shorts?)/i.test(part)
            ? "youtube"
            : /\b(?:reels?|videos?|tiktoks?|shorts?|lives?)\b/i.test(part)
              ? "video"
              : /\b(?:posts?|carousels?|photos?|images?)\b/i.test(part)
                ? "post"
                : null;
      if (!kind) return [];
      const count = Math.min(Math.max(Number(part.match(/^\s*(\d{1,2})\s*[x×]?\s/)?.[1] ?? 1), 1), 20);
      return [{ kind: ugcCampaign && kind !== "story" ? ("ugc" as const) : kind, count }];
    });
  return work.length ? work : [{ kind: ugcCampaign ? "ugc" : "video", count: 1 }];
}

/** Prices people would actually offer: 390, 1,250 or 14,200. */
function round(value: number) {
  const step = value < 1000 ? 10 : value < 5000 ? 50 : 100;
  return Math.round(value / step) * step;
}

const compactNumber = (value: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);

/**
 * `views` is what a typical recent post reaches (the median, so one viral post does not
 * raise the price), or null when it is not known.
 */
export function suggestFee(
  { views, followers }: { views: number | null; followers: number },
  deliverable: string,
  ugcCampaign = false,
): FeeSuggestion | null {
  const work = workIn(deliverable, ugcCampaign);
  const published = work.some(({ kind }) => kind !== "ugc");
  if (published && views == null && !followers) return null;
  const reach = views ?? followers * USUAL_REACH;
  let floored = published;
  const price = (end: 0 | 1) =>
    work.reduce((sum, { kind, count }) => {
      if (kind === "ugc") return sum + UGC[end] * count;
      const market = (reach / 1000) * PER_THOUSAND[kind === "story" ? "video" : kind][end];
      if (market > MINIMUM) floored = false;
      return sum + Math.max(market, MINIMUM) * count * (kind === "story" ? STORY_SHARE : 1);
    }, 0);
  const [low, high] = [price(0), price(1)];
  return {
    amount: round((low + high) / 2),
    low: round(low),
    high: round(high),
    basis: !published
      ? "Paid per video, not by reach"
      : `${views == null ? "Rough, from follower count" : `${compactNumber(views)} typical views`}${floored ? ", minimum for this work" : ""}`,
  };
}

/** Above this, creators negotiate through their management and a formula says little. */
const INDIVIDUAL = 50_000;

/** The estimate on a creator's profile, for one video; no range when it is far too high to mean much. */
export function profileFee(reach: { views: number | null; followers: number }, platform: string) {
  const youtube = platform === "youtube";
  const fee = suggestFee(reach, youtube ? "1 YouTube video" : "1 video");
  if (!fee) return null;
  const euro = (value: number) => value.toLocaleString("en-US");
  return {
    work: "1 video",
    range: fee.high > INDIVIDUAL ? null : fee.low === fee.high ? `From €${euro(fee.low)}` : `€${euro(fee.low)}–${euro(fee.high)}`,
  };
}
