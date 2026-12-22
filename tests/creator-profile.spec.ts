import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { initialState } from "../src/data/seed";
import { profileFee } from "../src/features/campaigns/fee-suggestion";
import { clubPosts, clubProfile } from "../src/infrastructure/creator-club-profile";
import { enrichmentProfile } from "../src/infrastructure/creator-enrichment-profile";

/** A CreatorLookup search result: it only names the creator; its figures never reach the page. */
const creator = {
  id: "instagram:sample.0",
  name: "Sample Creator",
  handle: "sample.0",
  platform: "instagram",
  followers: 42000,
  engagement: 3.7,
  verified: true,
  bio: "Skincare in everyday life",
  location: "London, United Kingdom",
  profileUrl: "https://www.instagram.com/sample.0",
  photoUrl: "/images/creator-maya.jpg",
};

// Real influencers.club responses with the creator's identity replaced, as the server returns them.
const fixture = (name: string) => JSON.parse(readFileSync(join(__dirname, "fixtures", name), "utf8"));
const basic = { profile: { ...clubProfile(fixture("club-raw-instagram.json"), "instagram", "sample.creator")!, handle: "sample.0" }, cost: 0.03, creditsLeft: 36 };
const posts = { posts: clubPosts(fixture("club-posts-instagram.json"), "sample.0"), cost: 0.03, creditsLeft: 35.97 };
const profile = { ...enrichmentProfile(fixture("enrichment-full-instagram.json"), "instagram", "sample.creator")!, handle: "sample.0" };
const enriched = { profile, cost: 1, creditsLeft: 35 };
const seed = initialState();
const workspace = seed.tenants.find((item) => item.id === seed.activeTenant)!.name;

/**
 * What every live profile opens with: influencers.club's public profile and recent posts.
 * Picture and video addresses in the saved responses lead nowhere, so they are refused.
 */
async function clubReads(page: Page, calls?: { profile: number; posts: number }) {
  await page.route("https://example.com/**", (route) => route.abort());
  await page.route("**/api/creator-club/profile", (route) => {
    if (calls) calls.profile++;
    return route.fulfill({ json: basic });
  });
  await page.route("**/api/creator-club/posts", (route) => {
    if (calls) calls.posts++;
    return route.fulfill({ json: posts });
  });
}

test("a live profile comes from influencers.club alone: profile and posts, then one paid unlock", async ({ page }) => {
  const calls = { search: 0, profile: 0, posts: 0, enrich: 0, lookup: 0 };
  let similarBody: Record<string, unknown> | null = null;
  await page.route("**/api/creator-lookup/search", (route) => {
    calls.search++;
    const body = route.request().postDataJSON();
    if (body?.similarTo) similarBody = body;
    return route.fulfill({
      json: { creators: [creator], total: 1, nextOffset: null, usage: { freeCreatorsLeft: 70, creditsCharged: 0 } },
    });
  });
  // CreatorLookup's per-creator reads are not used by this page.
  for (const path of ["posts", "analysis", "contact", "details", "unlocked"])
    await page.route(`**/api/creator-lookup/${path}`, (route) => {
      calls.lookup++;
      return route.abort();
    });
  await clubReads(page, calls);
  await page.route("**/api/creator-enrichment", (route) => {
    calls.enrich++;
    expect(route.request().postDataJSON()).toEqual({ platform: "instagram", handle: "sample.0", mode: "unlock" });
    return route.fulfill({ json: enriched });
  });

  await page.goto("/creators");
  await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
  await page.getByRole("button", { name: "Search creators", exact: true }).click();
  const card = page.locator(".creator-card").filter({ hasText: "Sample Creator" });
  await card.getByRole("button", { name: "View profile", exact: true }).click();
  await page.getByRole("button", { name: "View full profile" }).click();

  await expect(page).toHaveURL(/\/creators\/instagram%3Asample\.0$/);
  await expect(page.getByRole("heading", { name: "Sample Creator", level: 1 })).toBeVisible();
  // influencers.club's figures, worked out from the 11 recent posts; the pinned one is left out.
  await expect(page.locator(".profile-stat-row > div")).toHaveText([
    "5.5MFollowers",
    "1.26%Engagement",
    "3MAvg. views",
    "67.6KAvg. likes",
    "1.2KAvg. comments",
  ]);
  const hero = page.locator(".profile-hero");
  await expect(hero).toContainText("Lifestyle, food and makeup");
  // Nothing of the search result's own figures.
  await expect(page.locator("main")).not.toContainText("Skincare in everyday life");
  await expect(page.locator("main")).not.toContainText("London");
  await expect(page.locator(".profile-stat-row")).not.toContainText("42K");

  // Twelve recent posts, six at first; the pinned one marked, and the most viewed recent post.
  const cards = page.locator("a.profile-post");
  await expect(cards).toHaveCount(6);
  await expect(cards.first()).toContainText("Sample caption 1");
  await expect(cards.first().locator(".profile-post-marks")).toHaveText("Pinned");
  await expect(page.locator('a.profile-post[href$="SAMPLE06"] .profile-post-marks')).toHaveText("Most viewed");
  await expect(page.locator(".profile-panel header").first()).toContainText("Averages from the last 11 posts, pinned left out");
  // Reels have no still image: the video's first frame is asked for instead.
  await expect(cards.first().locator("video, svg").first()).toBeAttached();
  // The rest are already loaded: opening them asks nothing of the provider.
  await page.getByRole("button", { name: "See 6 more posts" }).click();
  await expect(cards).toHaveCount(12);
  await expect(cards.last()).toContainText("Sample caption 12");
  await page.getByRole("button", { name: "Show fewer posts" }).click();
  await expect(cards).toHaveCount(6);

  // Content signals from the posts.
  const signals = page.getByRole("region", { name: "Content signals" });
  await expect(signals.getByRole("link", { name: "@sample.friend2" })).toHaveAttribute("href", "https://www.instagram.com/sample.friend2");
  await expect(signals.getByLabel("used 3 times")).toBeVisible();
  await expect(signals).toContainText("#SHEGLAM2");
  await expect(signals).not.toContainText("Frequent terms");

  // The profile: public facts from influencers.club and what the posts show.
  const side = page.locator(".profile-side");
  for (const fact of [
    "PlatformInstagram",
    "Following709",
    "Platform verifiedYes",
    "Private accountNo",
    "Business accountYes",
    "Video creatorYes",
    "Latest post21 Dec 2026",
    "Posting paceAbout daily",
    "Median views2.8M",
    "Median likes58.1K",
    "Median comments441",
  ])
    await expect(side).toContainText(fact);
  await expect(side).not.toContainText("Size band");
  await expect(side.getByRole("link", { name: "sample.example/offer" })).toBeVisible();
  await expect(side.getByRole("link", { name: "linktr.ee/samplecreator" })).toBeVisible();
  await expect(side).toContainText("From influencers.club: the public profile and recent posts, kept here for 3 days.");

  // Locked: what the full profile adds is named, and a credit is spent only after a question.
  await expect(page.locator(".profile-locked li")).toHaveText([
    "Checked email address",
    "Phone and linked accounts",
    "Audience, growth and brands",
  ]);
  const preview = page.getByRole("region", { name: "Full profile" });
  await expect(preview).toContainText("Brands the creator has already worked with");
  await expect(page.locator(".profile-error")).toHaveCount(0);
  await expect(side).not.toContainText("Estimated fee");
  await preview.getByRole("button", { name: "Unlock full profile" }).click();
  expect(calls.enrich).toBe(0);
  await expect(preview.getByText("Use 1 credit?")).toBeVisible();
  await expect(side.getByText("Use 1 credit?")).toHaveCount(0);
  await preview.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByText("Full profile for @sample.0 unlocked. 1 credit used.")).toBeVisible();

  // Contact and identity.
  await expect(side.getByRole("link", { name: "hello@sample.example" })).toHaveAttribute("href", "mailto:hello@sample.example");
  await expect(side).toContainText("Checked and deliverable · business address");
  await expect(side).toContainText("LocationGermany");
  await expect(side).toContainText("GenderFemale");
  await expect(side).toContainText("Age23–31");
  await expect(side).toContainText("LanguageGerman");
  // The fee follows the typical views of the recent posts.
  const fee = profileFee({ views: 2763918, followers: 5460912 }, "instagram")!;
  await expect(side).toContainText(`Estimated fee · ${fee.work}${fee.range ?? "On request"}`);
  await expect(side).toContainText("Estimated earnings · 90 days$100–300");
  await expect(side).toContainText("Account typeCreator");
  await expect(side).toContainText("NicheBeauty & Grooming · Makeup");
  await expect(side).toContainText("StreamerNo");
  await expect(side.getByRole("link", { name: "@sample.tt" })).toHaveAttribute("href", "https://www.tiktok.com/@sample.tt");
  await expect(side.getByRole("link", { name: "sample.example/impressum" })).toBeVisible();
  // One list of places, with the creator's own account once; the bio links move into it.
  await expect(page.locator(".profile-links").getByText("@sample.0")).toHaveCount(1);
  await expect(side.getByText("Links in bio")).toHaveCount(0);
  await expect(page.locator(".profile-hero-badges")).toContainText("Beauty & Grooming");
  await expect(page.locator(".profile-hero-badges")).toContainText("Full profile");
  await expect(side).toContainText("Data refreshed by the provider on 22 Dec 2026.");

  // Audience.
  const audience = page.getByRole("region", { name: "Audience" });
  await expect(audience.locator(".insight-tile")).toHaveText([
    /Audience quality78\/100High share of genuine followers/,
    /Top countryGermany71% of followers/,
    /Core age group25–3443% of followers/,
    /Reachable audience81%Follow 1,500 accounts or fewer/,
  ]);
  const ageGender = audience.locator(".insight-age-gender");
  await expect(ageGender).toContainText("25–3425% · 18%");
  await expect(ageGender.getByRole("img", { name: "25–34: women 25%, men 18%" })).toBeVisible();
  await expect(audience).toContainText("Under 50052%");
  await expect(audience).toContainText("1,500 or more19%");
  await expect(audience.getByRole("img", { name: "Women 59%, Men 41%" })).toBeVisible();
  await expect(audience).toContainText("Real people71%");
  await expect(audience.locator(".insight-interests")).toContainText("Beauty & Grooming18%");

  // Growth and activity: the latest post and typical views come from the recent posts.
  const growth = page.getByRole("region", { name: "Growth and activity" });
  await expect(growth.getByRole("img")).toHaveAttribute("aria-label", /12 mo ago: 5.3K followers/);
  await expect(growth.locator(".insight-changes li")).toHaveText(["3 months-5.5%", "6 months+30.7%", "12 months+24.6%"]);
  await expect(growth).toContainText("Latest post21 Dec 2026");
  await expect(growth).toContainText("Latest reel15 Nov 2026");
  await expect(growth).toContainText("Typical views2.8M");

  // Brand work, with the workspace's own brand first.
  const brands = page.getByRole("region", { name: "Brand collaborations" });
  await expect(brands.getByRole("link", { name: "@catrice.cosmetics" })).toHaveAttribute("href", "https://www.instagram.com/catrice.cosmetics");
  if (workspace === "essence") {
    await expect(brands).toContainText("Has already worked with essence.");
    await expect(brands.locator("li.is-own").first()).toContainText("essence");
  }
  await expect(brands.locator(".insight-checks")).toContainText("Has worked with brandsYes");
  await expect(brands.getByRole("link", { name: "@sample.friend" })).toHaveAttribute("href", "https://www.instagram.com/sample.friend");

  // Reload: everything comes from the browser; nothing is fetched or charged again.
  await page.reload();
  await expect(side.getByRole("link", { name: "hello@sample.example" })).toBeVisible();
  await expect(audience).toContainText("Germany");
  await expect(cards).toHaveCount(6);
  await expect(signals).toContainText("#SHEGLAM");
  expect(calls).toEqual({ search: 1, profile: 1, posts: 1, enrich: 1, lookup: 0 });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(audience).toContainText("Germany");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 900 });

  // "Find similar creators" runs exactly one lookalike search on the discovery page.
  await page.getByRole("button", { name: "Find similar creators" }).click();
  await expect(page).toHaveURL(/\/creators\?platform=instagram/);
  await expect.poll(() => calls.search).toBe(2);
  expect(similarBody).toMatchObject({ platform: "instagram", similarTo: "sample.0", keyword: "" });
  await expect(page.locator(".discovery-pending")).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(calls.search).toBe(2);
});

test("when influencers.club cannot read a creator, the page says so and makes nothing up", async ({ page }) => {
  await page.route("**/api/creator-club/profile", (route) =>
    route.fulfill({
      status: 404,
      json: { code: "creator_not_found", error: "influencers.club has no profile for this creator. No credit was used." },
    }),
  );
  await page.route("**/api/creator-club/posts", (route) =>
    route.fulfill({
      status: 422,
      json: {
        code: "creator_private",
        error: "This account is private or restricted, so its posts cannot be read. No credit was used.",
      },
    }),
  );
  await page.goto("/creators/instagram%3Asample.0");
  await expect(page.getByRole("heading", { name: "@sample.0", level: 1 })).toBeVisible();
  await expect(page.locator(".profile-stat-row > div").first()).toHaveText("—Followers");
  await expect(page.locator(".profile-panel").first()).toContainText("This account is private or restricted");
  await expect(page.locator(".profile-side")).toContainText("influencers.club has no profile for this creator.");
  await expect(page.locator("a.profile-post")).toHaveCount(0);
});

test("demo creators open a full profile without provider calls", async ({ page }) => {
  let calls = 0;
  for (const path of ["**/api/creator-lookup/**", "**/api/creator-club/**", "**/api/creator-enrichment"])
    await page.route(path, (route) => {
      calls++;
      return route.abort();
    });
  await page.goto("/creators/maya");
  await expect(page.getByRole("heading", { name: "Maya Chen", level: 1 })).toBeVisible();
  await expect(page.getByText("Post insights are not available for demo profiles.")).toBeVisible();
  await expect(page.getByText("Demo creators are contacted through campaign invitations.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Unlock full profile" })).toHaveCount(0);
  expect(calls).toBe(0);
});

test("a thin full profile shows what it has, and says plainly what it lacks", async ({ page }) => {
  await clubReads(page);
  const thin = {
    ...profile,
    email: null,
    emailStatus: "no_email",
    emailType: null,
    age: null,
    income: null,
    accounts: [],
    links: [],
    brands: [],
    growth: [],
    audience: null,
    partnerships: { brandDeals: null, paidPartnership: null, affiliateLinks: null, merch: null },
  };
  await page.route("**/api/creator-enrichment", (route) => route.fulfill({ json: { profile: thin, cost: 0, creditsLeft: 36 } }));
  await page.goto("/creators/instagram%3Asample.0");
  const side = page.locator(".profile-side");
  await side.getByRole("button", { name: "Unlock full profile" }).click();
  await side.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByText("Full profile for @sample.0 unlocked. No credit was needed.")).toBeVisible();
  await expect(side).toContainText("EmailNot available");
  await expect(side).not.toContainText("Estimated earnings");
  await expect(side).not.toContainText("Age");
  await expect(page.getByRole("region", { name: "Audience" })).toContainText("No audience analysis is available");
  await expect(page.getByRole("region", { name: "Brand collaborations" })).toContainText("No brand collaborations were found");
  await expect(page.locator(".insight-checks")).toHaveCount(0);
  // Without past follower counts there is no chart, but the activity figures stay.
  const growth = page.getByRole("region", { name: "Growth and activity" });
  await expect(growth.getByRole("img")).toHaveCount(0);
  await expect(growth).toContainText("Posts per month5");
});

test("contact details can be copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await clubReads(page);
  await page.route("**/api/creator-enrichment", (route) => route.fulfill({ json: enriched }));
  await page.goto("/creators/instagram%3Asample.0");
  const side = page.locator(".profile-side");
  await side.getByRole("button", { name: "Unlock full profile" }).click();
  await side.getByRole("button", { name: "Unlock", exact: true }).click();
  await page.getByRole("button", { name: "Copy hello@sample.example" }).click();
  await expect(page.getByText("Email address copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("hello@sample.example");
});

test("a creator the provider does not know costs nothing and is not offered again", async ({ page }) => {
  let calls = 0;
  await clubReads(page);
  await page.route("**/api/creator-enrichment", (route) => {
    calls++;
    return route.fulfill({
      status: 404,
      json: { code: "creator_not_found", error: "No full profile was found for this creator. No credit was used." },
    });
  });
  await page.goto("/creators/instagram%3Asample.0");
  const side = page.locator(".profile-side");
  await side.getByRole("button", { name: "Unlock full profile" }).click();
  await side.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(side.getByRole("alert")).toHaveText("No full profile was found for this creator. No credit was used.");
  await expect(side.getByRole("button", { name: "Unlock full profile" })).toBeDisabled();
  // The insights panel says the same, and its button is off too.
  const preview = page.getByRole("region", { name: "Full profile" });
  await expect(preview).toContainText("No full profile was found for this creator.");
  await expect(preview.getByRole("button", { name: "Unlock full profile" })).toBeDisabled();
  expect(calls).toBe(1);
});

test("without the provider key the reason shows beside the button that was used, and nothing is charged", async ({ page }) => {
  await clubReads(page);
  // Mocked: a test never reaches the real provider, whatever key the server has.
  await page.route("**/api/creator-enrichment", (route) =>
    route.fulfill({
      status: 503,
      json: { code: "not_configured", error: "Full profiles are not set up yet. No credit was used." },
    }),
  );
  await page.goto("/creators/instagram%3Asample.0");
  const preview = page.getByRole("region", { name: "Full profile" });
  await preview.getByRole("button", { name: "Unlock full profile" }).click();
  await preview.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(preview.locator(".profile-error")).toHaveText("Full profiles are not set up yet. No credit was used.");
  await expect(page.locator(".profile-side").getByRole("alert")).toHaveText(
    "Full profiles are not set up yet. No credit was used.",
  );
  await expect(preview.getByRole("button", { name: "Unlock full profile" })).toBeEnabled();
});

test("a profile saved by an earlier version opens, and a refresh brings what it lacks", async ({ page }) => {
  await clubReads(page);
  // Saved before tagged accounts, account flags and the newer audience figures existed.
  const { flags, following, lastReel, tagged, ...rest } = profile;
  const { ageGender, reachability, ...audience } = profile.audience!;
  void [flags, following, lastReel, tagged, ageGender, reachability];
  const old = { ...rest, audience };
  await page.addInitScript((data) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem(
      "dubme-creator-profiles-v1",
      JSON.stringify({ enrichments: { "instagram:sample.0": { savedAt: Date.now(), data } } }),
    );
  }, old);
  const modes: string[] = [];
  await page.route("**/api/creator-enrichment", (route) => {
    const mode = route.request().postDataJSON().mode;
    modes.push(mode);
    return mode === "cached"
      ? route.fulfill({ status: 404, json: { code: "not_cached", error: "No complete copy." } })
      : route.fulfill({ json: { ...enriched, cost: 0 } });
  });
  await page.goto("/creators/instagram%3Asample.0");
  const side = page.locator(".profile-side");
  const brands = page.getByRole("region", { name: "Brand collaborations" });
  await expect(side.getByRole("link", { name: "hello@sample.example" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Audience" })).toContainText("Germany");
  await expect(brands.getByText("Tagged in posts")).toHaveCount(0);
  // Only the quiet check ran; nothing is asked of the provider without a click.
  await expect.poll(() => modes).toEqual(["cached"]);
  await expect(side).toContainText("Saved before newer details were added.");

  await side.getByRole("button", { name: "Refresh profile" }).click();
  await expect(page.getByText("Full profile for @sample.0 refreshed. No credit was needed.")).toBeVisible();
  await expect(brands.getByRole("link", { name: "@sample.friend" })).toBeVisible();
  await expect(side.getByRole("button", { name: "Refresh profile" })).toHaveCount(0);
  expect(modes).toEqual(["cached", "refresh"]);

  // The refreshed copy is saved complete: no check on the next visit.
  await page.reload();
  await expect(brands.getByRole("link", { name: "@sample.friend" })).toBeVisible();
  await expect(side.getByRole("button", { name: "Refresh profile" })).toHaveCount(0);
  expect(modes).toEqual(["cached", "refresh"]);
});

test("an unlock survives leaving the page, and is never started twice", async ({ page }) => {
  let calls = 0;
  let finish = () => {};
  const done = new Promise<void>((resolve) => (finish = resolve));
  await clubReads(page);
  await page.route("**/api/creator-enrichment", async (route) => {
    calls++;
    await done;
    return route.fulfill({ json: enriched });
  });
  await page.goto("/creators/instagram%3Asample.0");
  const side = page.locator(".profile-side");
  await side.getByRole("button", { name: "Unlock full profile" }).click();
  await side.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByText("You can keep browsing")).toBeVisible();

  // Leave while it runs, then come back: still running, and no second unlock is offered.
  await page.getByRole("link", { name: "Back to creators" }).click();
  await expect(page).toHaveURL(/\/creators$/);
  await page.goBack();
  await expect(page.getByText("You can keep browsing")).toBeVisible();
  await expect(page.getByRole("button", { name: "Unlock full profile" })).toHaveCount(0);

  finish();
  await expect(side.getByRole("link", { name: "hello@sample.example" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Audience" })).toContainText("Germany");
  expect(calls).toBe(1);
});

test("coming back from a profile shows the same search again, without a new request", async ({ page }) => {
  let searches = 0;
  await page.route("**/api/creator-lookup/search", (route) => {
    searches++;
    return route.fulfill({
      json: { creators: [creator], total: 1, nextOffset: null, usage: { freeCreatorsLeft: 70, creditsCharged: 0 } },
    });
  });
  await clubReads(page);
  await page.goto("/creators");
  const box = page.getByRole("textbox", { name: "Search creators" });
  const card = page.locator(".creator-card").filter({ hasText: "Sample Creator" });
  await box.fill("skincare");
  await page.getByRole("button", { name: "Search creators", exact: true }).click();
  await card.getByRole("button", { name: "View profile", exact: true }).click();
  await page.getByRole("button", { name: "View full profile" }).click();
  await expect(page.getByRole("heading", { name: "Sample Creator", level: 1 })).toBeVisible();

  await page.getByRole("link", { name: "Back to creators" }).click();
  await expect(card).toBeVisible();
  await expect(page.locator(".creator-card")).toHaveCount(1);
  await expect(box).toHaveValue("skincare");
  await expect(page.locator(".discovery-pending")).toHaveCount(0);

  // The browser's own Back button works the same way.
  await card.getByRole("button", { name: "View profile", exact: true }).click();
  await page.getByRole("button", { name: "View full profile" }).click();
  await expect(page).toHaveURL(/\/creators\/instagram/);
  await page.goBack();
  await expect(card).toBeVisible();
  await expect(box).toHaveValue("skincare");
  expect(searches).toBe(1);

  // A link that asks for another search is not overridden.
  await page.goto("/creators?search=travel");
  await expect(box).toHaveValue("travel");
  await expect(card).toHaveCount(0);
});
