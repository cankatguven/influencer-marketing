import { expect, test } from "@playwright/test";
import { profileFee, suggestFee, workIn } from "../src/features/campaigns/fee-suggestion";

const reel = "1 Instagram Reel";

test("deliverables become countable work", () => {
  expect(workIn("1 TikTok video + 2 Instagram Stories")).toEqual([{ kind: "video", count: 1 }, { kind: "story", count: 2 }]);
  expect(workIn("1 TikTok video or Instagram Reel + Stories")).toEqual([{ kind: "video", count: 1 }, { kind: "story", count: 1 }]);
  expect(workIn("2 UGC videos · 30 seconds each")).toEqual([{ kind: "ugc", count: 2 }]);
  expect(workIn("Reel of 30 seconds")).toEqual([{ kind: "video", count: 1 }]);
  expect(workIn("1 YouTube video and 2 YouTube Shorts")).toEqual([{ kind: "youtube", count: 1 }, { kind: "video", count: 2 }]);
  expect(workIn("2 videos", true)).toEqual([{ kind: "ugc", count: 2 }]);
  expect(workIn("Creator event")).toEqual([{ kind: "video", count: 1 }]);
});

test("the fee follows typical views, not follower count", () => {
  // 10,300 views at €25–50 per 1,000.
  expect(suggestFee({ views: 10_300, followers: 900_000 }, reel)).toEqual({
    amount: 390, low: 260, high: 520, basis: "10.3K typical views",
  });
  expect(suggestFee({ views: 10_300, followers: 5_000 }, reel)?.amount).toBe(390);
});

test("a small reach still pays for the work, and says so", () => {
  expect(suggestFee({ views: 1_900, followers: 124_700 }, reel)).toEqual({
    amount: 150, low: 150, high: 150, basis: "1.9K typical views, minimum for this work",
  });
  expect(suggestFee({ views: 1_900, followers: 124_700 }, "1 TikTok video + 2 Instagram Stories")?.amount).toBe(200);
});

test("without views the estimate is marked as rough, and without any size there is none", () => {
  expect(suggestFee({ views: null, followers: 200_000 }, reel)).toMatchObject({ low: 500, high: 1000, basis: "Rough, from follower count" });
  expect(suggestFee({ views: null, followers: 0 }, reel)).toBeNull();
});

test("content for the brand's own channels is paid per video", () => {
  const fee = { amount: 450, low: 300, high: 600, basis: "Paid per video, not by reach" };
  expect(suggestFee({ views: 5_000_000, followers: 1 }, "2 UGC videos · 30 seconds each", true)).toEqual(fee);
  expect(suggestFee({ views: null, followers: 0 }, "2 UGC videos")).toEqual(fee);
});

test("a profile shows a range, and no formula price for the very largest creators", () => {
  expect(profileFee({ views: 21_000, followers: 90_000 }, "tiktok")?.range).toBe("€530–1,050");
  expect(profileFee({ views: 800, followers: 9_000 }, "instagram")?.range).toBe("From €150");
  expect(profileFee({ views: 15_000_000, followers: 50_000_000 }, "instagram")).toEqual({ work: "1 video", range: null });
  expect(profileFee({ views: null, followers: 0 }, "instagram")).toBeNull();
});
