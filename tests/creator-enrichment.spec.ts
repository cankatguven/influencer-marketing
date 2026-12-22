import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { POST } from "../src/app/api/creator-enrichment/route";
import { upgradeEnrichment } from "../src/features/creators/creator-enrichment-shape";
import { enrichmentProfile } from "../src/infrastructure/creator-enrichment-profile";

// A real full-profile response with the creator's identity replaced. The provider is never called.
const saved = JSON.parse(readFileSync(join(__dirname, "fixtures", "enrichment-full-instagram.json"), "utf8"));

test("a full-profile response becomes the page's profile, with nothing invented", () => {
  const profile = enrichmentProfile(saved, "instagram", "sample.creator")!;
  expect(profile).toMatchObject({
    platform: "instagram",
    handle: "sample.creator",
    name: "Sample Creator ✨",
    location: "Germany",
    language: "de",
    gender: "female",
    age: { min: 23, max: 31 },
    accountType: "creator",
    verified: false,
    email: "hello@sample.example",
    emailStatus: "valid",
    emailType: "business_email",
    phone: null,
    followers: 6654,
    engagement: 2.11,
    avgViews: 13605.5,
    medianViews: 3971,
    videoShare: 100,
    postsPerMonth: 5,
    lastPost: "2026-12-20",
    income: { min: 100, max: 300, currency: "USD" },
    partnerships: { brandDeals: true, merch: true, affiliateLinks: false },
    following: 428,
    flags: { private: false, business: false, videoCreator: true, streamer: false },
    lastReel: "2026-11-15",
    refreshedAt: "2026-12-22T06:16:43Z",
  });
  // Tagged accounts leave out the creator and the brands already listed.
  expect(profile.tagged).toEqual(["sample.friend"]);
  // The creator's own account is not repeated among the others; links are listed once.
  expect(profile.accounts).toEqual([
    { platform: "tiktok", handle: "sample.tt", url: "https://www.tiktok.com/@sample.tt" },
  ]);
  expect(profile.links).toEqual(["https://sample.example/impressum"]);
  expect(profile.niches[0]).toMatchObject({ label: "Beauty & Grooming", sub: [{ label: "Makeup" }, { label: "Skincare" }] });
  expect(profile.brands).toContain("catrice.cosmetics");
  expect(profile.hashtags[0]).toEqual({ tag: "schminke", count: 3 });
  expect(profile.growth.map((g) => g.months)).toEqual([3, 6, 9, 12]);
  expect(profile.growth[3]).toEqual({ months: 12, percent: 24.59, followers: 5341 });

  const audience = profile.audience!;
  expect(audience.countries[0]).toEqual({ label: "Germany", share: 0.7102 });
  // Ages read youngest first, whatever order they arrive in.
  expect(audience.ages.map((a) => a.label)).toEqual(["13-17", "18-24", "25-34", "35-44", "45-60"]);
  expect(audience.genders.map((g) => g.label)).toEqual(["female", "male"]);
  expect(audience.credibility).toMatchObject({ score: 78.26, level: "best" });
  expect(audience.credibility!.types[0]).toEqual({ label: "real_person", share: 0.7106 });
  expect(audience.interests[0].sub[0]).toEqual({ label: "Makeup", share: 0.1412 });
  // Brackets read in their own order, not by size.
  expect(audience.reachability.map((r) => r.label)).toEqual(["0-500", "500-1000", "1000-1500", "1500+"]);
  expect(audience.ageGender.map((r) => r.label)).toEqual(["13-17", "18-24", "25-34", "35-44", "45-60"]);
  expect(audience.ageGender[2]).toEqual({ label: "25-34", female: 0.2506, male: 0.1823 });
});

test("a thin response leaves the gaps empty", () => {
  const thin = {
    result: {
      email: "not-an-email",
      email_status: "invalid",
      instagram: { handle: "thin", followers_count: 900, audience: null, brands_found: null },
    },
  };
  const profile = enrichmentProfile(thin, "instagram", "thin")!;
  expect(profile).toMatchObject({ followers: 900, email: null, emailStatus: "invalid", audience: null, income: null, age: null });
  expect(profile.brands).toEqual([]);
  expect(profile.growth).toEqual([]);
  expect(profile).toMatchObject({ following: null, lastReel: null, tagged: [] });
  expect(profile.flags).toEqual({ private: null, business: null, videoCreator: null, streamer: null });
  expect(enrichmentProfile({ result: { instagram: null } }, "instagram", "x")).toBeNull();
});

test("the route charges once, keeps the profile, and explains refusals without a charge", async () => {
  const realFetch = globalThis.fetch;
  const realKey = process.env.DASHBOARD_CLUB_API_KEY;
  const calls: unknown[] = [];
  process.env.DASHBOARD_CLUB_API_KEY = "test-key";
  const ask = (handle: string) =>
    POST(new Request("http://localhost/api/creator-enrichment", {
      method: "POST",
      body: JSON.stringify({ platform: "instagram", handle }),
    }));
  try {
    // A handle no other run has used, so the server's saved profiles do not answer for it.
    const handle = `route.check.${Date.now()}`;
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      calls.push(JSON.parse(String(init.body)));
      return Response.json(saved);
    }) as typeof fetch;
    const first = await (await ask(handle)).json();
    expect(first.cost).toBe(1);
    expect(first.profile.audience.countries[0].label).toBe("Germany");
    expect(calls[0]).toMatchObject({ platform: "instagram", handle, include_audience_data: true });
    const again = await (await ask(handle.toUpperCase())).json();
    expect(again.cost).toBe(0);
    expect(calls).toHaveLength(1);

    globalThis.fetch = (async () =>
      Response.json({ error: "Not found", error_code: "creator_not_found" }, { status: 404 })) as typeof fetch;
    const missing = await ask(`missing.${Date.now()}`);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ code: "creator_not_found", error: expect.stringContaining("No credit was used") });

    expect((await ask("bad handle!")).status).toBe(400);
  } finally {
    globalThis.fetch = realFetch;
    process.env.DASHBOARD_CLUB_API_KEY = realKey;
  }
});

test("a profile saved by an earlier version opens with the newer fields empty", () => {
  const current = enrichmentProfile(saved, "instagram", "sample.creator")!;
  const { flags, following, lastReel, tagged, ...rest } = current;
  const { ageGender, reachability, ...audience } = current.audience!;
  void [flags, following, lastReel, tagged, ageGender, reachability];
  const old = upgradeEnrichment({ ...rest, audience })!;
  expect(old).toMatchObject({ following: null, lastReel: null, tagged: [], email: "hello@sample.example" });
  expect(old.flags).toEqual({ private: null, business: null, videoCreator: null, streamer: null });
  expect(old.audience).toMatchObject({ ageGender: [], reachability: [], countries: current.audience!.countries });
  expect(upgradeEnrichment(null)).toBeNull();
  expect(upgradeEnrichment({ email: "x" })).toBeNull();
});

test("the server reads its saved response again, and only refreshes an old copy when asked", async () => {
  const realFetch = globalThis.fetch;
  const realKey = process.env.DASHBOARD_CLUB_API_KEY;
  let calls = 0;
  process.env.DASHBOARD_CLUB_API_KEY = "test-key";
  const ask = (handle: string, mode?: string) =>
    POST(new Request("http://localhost/api/creator-enrichment", {
      method: "POST",
      body: JSON.stringify({ platform: "instagram", handle, mode }),
    }));
  globalThis.fetch = (async () => {
    calls++;
    return Response.json(saved);
  }) as typeof fetch;
  try {
    // A copy saved now is read again in full, without the provider.
    const fresh = `shape.check.${Date.now()}`;
    expect((await ask(fresh)).status).toBe(200);
    const cached = await (await ask(fresh, "cached")).json();
    expect(cached).toMatchObject({ cost: 0 });
    expect(cached.outdated).toBeUndefined();
    expect(cached.profile.tagged).toEqual(["sample.friend"]);
    expect(calls).toBe(1);

    // An earlier version kept only its reading of the response.
    const old = `old.check.${Date.now()}`;
    const reading = enrichmentProfile(saved, "instagram", old)!;
    const { tagged, ...rest } = reading;
    void tagged;
    const shared = globalThis as typeof globalThis & {
      creatorClubCache: Record<string, { memory: Map<string, unknown> }>;
    };
    shared.creatorClubCache.full.memory.set(`instagram-${old}`, {
      savedAt: Date.now(),
      result: { profile: rest, creditsLeft: 30 },
    });
    // Opening it is still free, and says what it lacks.
    const opened = await (await ask(old)).json();
    expect(opened).toMatchObject({ cost: 0, outdated: true, profile: { tagged: [] } });
    // A quiet check never reaches the provider.
    const check = await ask(old, "cached");
    expect(check.status).toBe(404);
    expect(await check.json()).toMatchObject({ code: "not_cached" });
    expect(calls).toBe(1);
    // A refresh does, once; afterwards the full copy answers.
    const refreshed = await (await ask(old, "refresh")).json();
    expect(refreshed.profile.tagged).toEqual(["sample.friend"]);
    expect(calls).toBe(2);
    expect((await (await ask(old, "cached")).json()).profile.tagged).toEqual(["sample.friend"]);
    expect(calls).toBe(2);
  } finally {
    globalThis.fetch = realFetch;
    process.env.DASHBOARD_CLUB_API_KEY = realKey;
  }
});
