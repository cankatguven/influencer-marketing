import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { POST as postsRoute } from "../src/app/api/creator-club/posts/route";
import { POST as profileRoute } from "../src/app/api/creator-club/profile/route";
import { clubFigures } from "../src/features/creators/creator-club-figures";
import { clubPosts, clubProfile } from "../src/infrastructure/creator-club-profile";

// Real influencers.club responses with the creator's identity replaced. The provider is never called.
const fixture = (name: string) => JSON.parse(readFileSync(join(__dirname, "fixtures", name), "utf8"));
const raw = fixture("club-raw-instagram.json");
const postList = fixture("club-posts-instagram.json");

test("the public profile reads into the page's profile, with nothing invented", () => {
  const profile = clubProfile(raw, "instagram", "sample.creator")!;
  expect(profile).toMatchObject({
    platform: "instagram",
    handle: "sample.creator",
    name: "Sample Creator",
    category: null,
    followers: 5460912,
    following: 709,
    verified: true,
    private: false,
    business: true,
    videoCreator: true,
    // Instagram counts none of these on the profile.
    videos: null,
    totalLikes: null,
    country: null,
  });
  // Links without a scheme still open.
  expect(profile.links).toEqual([
    "https://sample.example/offer?utm_source=influencer",
    "https://linktr.ee/samplecreator",
  ]);
  expect(clubProfile({ result: { instagram: null } }, "instagram", "x")).toBeNull();
});

test("recent posts read into cards, with the creator left out of the tagged accounts", () => {
  const posts = clubPosts(postList, "sample.creator");
  expect(posts).toHaveLength(12);
  expect(posts[0]).toMatchObject({ pinned: true, type: "reel", views: 19514770, image: null });
  // Reels have no still image; the video stands in for one.
  expect(posts[0].video).toBe("https://example.com/media/01.mp4");
  expect(posts[2].hashtags).toEqual(["SHEGLAM", "SHEGLAMPrimer", "SHEGLAMGoodGripPrimer"]);
  const group = posts.find((post) => post.tagged.length > 3)!;
  expect(group.tagged).not.toContain("sample.creator");
  expect(clubPosts({ result: [] }, "x")).toEqual([]);
});

test("the page's figures come from the recent posts, without the pinned one", () => {
  const figures = clubFigures(clubPosts(postList, "sample.creator"), 5460912);
  expect(figures).toMatchObject({ sampled: 11, pinned: 1, medianLikes: 58127, medianViews: 2763918, medianComments: 441 });
  expect(figures.avgViews).toBeCloseTo(2965136.45, 1);
  expect(figures.engagement).toBeCloseTo(1.26, 2);
  // The pinned post has the most views of all, but the most viewed recent post is marked.
  expect(figures.topUrl).toBe("https://instagram.com/p/SAMPLE06");
  expect(figures.tagged[0]).toEqual({ handle: "sample.friend2", count: 3 });
  // "#SHEGLAM" and "#sheglam" are one tag, named as first written.
  expect(figures.hashtags[0]).toEqual({ label: "SHEGLAM", count: 2 });
  expect(figures.rhythm).toBe("About daily");
  // Nothing to read from, nothing made up.
  expect(clubFigures([], null)).toMatchObject({ sampled: 0, avgLikes: null, engagement: null, latest: null });
});

test("the routes ask once, keep the answer, and explain refusals without a charge", async () => {
  const realFetch = globalThis.fetch;
  const realKey = process.env.DASHBOARD_CLUB_API_KEY;
  const paths: string[] = [];
  const ask = (route: (request: Request) => Promise<Response>, handle: string) =>
    route(
      new Request("http://localhost/api/creator-club", {
        method: "POST",
        body: JSON.stringify({ platform: "instagram", handle }),
      }),
    );
  process.env.DASHBOARD_CLUB_API_KEY = "test-key";
  try {
    // Handles no other run has used, so the server's saved answers do not reply for them.
    const handle = `club.check.${Date.now()}`;
    globalThis.fetch = (async (url: string) => {
      paths.push(new URL(url).pathname);
      return Response.json(url.includes("/content/posts/") ? postList : raw);
    }) as typeof fetch;
    const profile = await (await ask(profileRoute, handle)).json();
    expect(profile).toMatchObject({ cost: 0.03, profile: { followers: 5460912 } });
    const posts = await (await ask(postsRoute, handle)).json();
    expect(posts.posts).toHaveLength(12);
    expect(paths).toEqual(["/public/v2/creators/enrich/handle/raw/", "/public/v2/creators/content/posts/"]);
    // Asked again: from the server's copy, no charge.
    expect((await (await ask(profileRoute, handle.toUpperCase())).json()).cost).toBe(0);
    expect((await (await ask(postsRoute, handle)).json()).cost).toBe(0);
    expect(paths).toHaveLength(2);

    globalThis.fetch = (async () =>
      Response.json({ error_code: "creator_private" }, { status: 422 })) as typeof fetch;
    const hidden = await ask(postsRoute, `private.${Date.now()}`);
    expect(hidden.status).toBe(422);
    expect(await hidden.json()).toMatchObject({ code: "creator_private", error: expect.stringContaining("No credit was used") });

    globalThis.fetch = (async () => Response.json({ error_code: "creator_not_found" }, { status: 404 })) as typeof fetch;
    expect(await (await ask(profileRoute, `missing.${Date.now()}`)).json()).toMatchObject({
      code: "creator_not_found",
      error: "influencers.club has no profile for this creator. No credit was used.",
    });

    delete process.env.DASHBOARD_CLUB_API_KEY;
    expect((await ask(profileRoute, `nokey.${Date.now()}`)).status).toBe(503);
    expect((await ask(profileRoute, "bad handle!")).status).toBe(400);
  } finally {
    globalThis.fetch = realFetch;
    process.env.DASHBOARD_CLUB_API_KEY = realKey;
  }
});
