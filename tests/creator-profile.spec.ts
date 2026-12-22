import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { initialState } from "../src/data/seed";
import { enrichmentProfile } from "../src/infrastructure/creator-enrichment-profile";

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
const posts = {
  metrics: { avgLikes: 1800, avgViews: 24000, avgComments: 64, medianLikes: 1500, medianViews: 21000, sampled: 6 },
  source: "db",
  posts: Array.from({ length: 6 }, (_, i) => ({
    url: "https://www.instagram.com/p/" + i,
    caption: "Morning routine, part " + (i + 1),
    postedAt: "2026-12-0" + (i + 1) + "T09:00:00Z",
    likes: 1500 + i * 100,
    views: 20000 + i * 1000,
    comments: 60 + i,
    type: "reel",
    thumbnail: null,
    ad: i < 2,
    mentions: i < 3 ? ["brand.one"] : i === 3 ? ["brand.two"] : [],
  })),
  language: "de",
};

const analysis = {
  profile: { fullName: "Sample Creator", bio: "Skincare in everyday life", followers: 42000, location: "London" },
  hashtags: [
    { tag: "skincareroutine", count: 5 },
    { tag: "spf", count: 3 },
  ],
  terms: [
    { term: "barrier repair", count: 4 },
    { term: "retinol", count: 2 },
  ],
  followerBand: { min: 20000, max: 100000 },
  unavailable: null,
};

// A real full-profile response with the creator's identity replaced, as the server returns it.
const saved = JSON.parse(readFileSync(join(__dirname, "fixtures", "enrichment-full-instagram.json"), "utf8"));
const profile = { ...enrichmentProfile(saved, "instagram", "sample.creator")!, handle: "sample.0" };
const enriched = { profile, cost: 1, creditsLeft: 36 };
const seed = initialState();
const workspace = seed.tenants.find((item) => item.id === seed.activeTenant)!.name;

/** Free provider reads every live profile makes. The enrichment provider is never called. */
async function freeReads(page: Page) {
  await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
}

test("full profile: free posts and signals, then one paid unlock that fills the whole page", async ({ page }) => {
  const calls = { search: 0, posts: 0, analysis: 0, enrich: 0 };
  let similarBody: Record<string, unknown> | null = null;
  await page.route("**/api/creator-lookup/search", (route) => {
    calls.search++;
    const body = route.request().postDataJSON();
    if (body?.similarTo) similarBody = body;
    return route.fulfill({
      json: { creators: [creator], total: 1, nextOffset: null, usage: { freeCreatorsLeft: 70, creditsCharged: 0 } },
    });
  });
  await page.route("**/api/creator-lookup/posts", (route) => {
    calls.posts++;
    return route.fulfill({ json: posts });
  });
  await page.route("**/api/creator-lookup/analysis", (route) => {
    calls.analysis++;
    return route.fulfill({ json: analysis });
  });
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
  await expect(page.locator(".profile-stat-row")).toContainText("24K");
  await expect(page.locator(".profile-stat-row")).toContainText("1.8K");
  await expect(page.locator("a.profile-post")).toHaveCount(6);
  await expect(page.locator(".profile-post").first()).toContainText("Morning routine, part 1");

  // Free content signals and the follower band.
  const signals = page.getByRole("region", { name: "Content signals" });
  await expect(signals.getByText("#skincareroutine")).toBeVisible();
  await expect(signals.getByText("barrier repair")).toBeVisible();
  await expect(signals.getByRole("link", { name: "@brand.one" })).toHaveAttribute("href", "https://www.instagram.com/brand.one");
  const facts = page.locator(".profile-facts");
  await expect(facts).toContainText("20K–100K");
  await expect(facts).toContainText("Labelled as ads2 of 6 recent posts");
  await expect(facts).toContainText("Latest post6 Dec 2026");
  await expect(facts).toContainText("Posting paceAbout daily");
  await expect(facts).toContainText("Caption languageGerman");
  await expect(page.locator(".profile-post-marks").getByText("Ad", { exact: true })).toHaveCount(2);
  await expect(page.locator(".profile-post").last()).toContainText("Most viewed");

  // Locked: what the full profile adds is named, and a credit is spent only after a question.
  await expect(page.locator(".profile-locked li")).toHaveText([
    "Checked email address",
    "Phone and linked accounts",
    "Audience, growth and brands",
  ]);
  // Both panels offer the unlock; the question appears where it was asked.
  const preview = page.getByRole("region", { name: "Full profile" });
  const contact = page.locator(".profile-side");
  await expect(preview).toContainText("Brands the creator has already worked with");
  await expect(page.locator(".profile-error")).toHaveCount(0);
  await expect(contact).not.toContainText("Estimated fee");
  await expect(page.getByLabel("used 1 times")).toHaveCount(0);
  await preview.getByRole("button", { name: "Unlock full profile" }).click();
  expect(calls.enrich).toBe(0);
  await expect(preview.getByText("Use 1 credit?")).toBeVisible();
  await expect(contact.getByText("Use 1 credit?")).toHaveCount(0);
  await preview.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByText("Full profile for @sample.0 unlocked. 1 credit used.")).toBeVisible();

  // Contact and identity.
  const side = page.locator(".profile-side");
  await expect(side.getByRole("link", { name: "hello@sample.example" })).toHaveAttribute("href", "mailto:hello@sample.example");
  await expect(side).toContainText("Checked and deliverable · business address");
  await expect(side).toContainText("London, United Kingdom");
  await expect(side).toContainText("GenderFemale");
  await expect(side).toContainText("Age23–31");
  await expect(side).toContainText("LanguageGerman");
  // 21,000 typical views at €25–50 per 1,000.
  await expect(side).toContainText("Estimated fee · 1 video€530–1,050");
  await expect(side).toContainText("Estimated earnings · 90 days$100–300");
  await expect(side).toContainText("Account typeCreator");
  await expect(side).toContainText("NicheBeauty & Grooming · Makeup");
  await expect(side.getByRole("link", { name: "@sample.tt" })).toHaveAttribute("href", "https://www.tiktok.com/@sample.tt");
  await expect(side.getByRole("link", { name: "sample.example/impressum" })).toBeVisible();
  // One list of places, with the creator's own account once.
  await expect(page.locator(".profile-links").getByText("@sample.0")).toHaveCount(1);
  await expect(page.locator(".profile-hero-badges")).toContainText("Beauty & Grooming");
  await expect(page.locator(".profile-hero-badges")).toContainText("Full profile");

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
  await expect(audience).toContainText("1,000–1,5008.8%");
  await expect(audience).toContainText("1,500 or more19%");
  await expect(audience.locator(".insight-bars").first()).toContainText("Germany71%");
  await expect(audience.getByRole("img", { name: "Women 59%, Men 41%" })).toBeVisible();
  await expect(audience).toContainText("Real people71%");
  await expect(audience).toContainText("English61%");
  await expect(audience.locator(".insight-interests")).toContainText("Beauty & Grooming18%");

  // Growth and activity.
  const growth = page.getByRole("region", { name: "Growth and activity" });
  await expect(growth.getByRole("img")).toHaveAttribute("aria-label", /12 mo ago: 5.3K followers.*Now: 6.7K followers/);
  await expect(growth.locator(".insight-changes li")).toHaveText(["3 months-5.5%", "6 months+30.7%", "12 months+24.6%"]);
  await expect(growth).toContainText("Reels share100%");
  await expect(growth).toContainText("Latest reel15 Nov 2026");
  // The same typical views as the profile facts, not a second figure.
  await expect(growth).toContainText("Typical views21K");

  // Brand work, with the workspace's own brand first.
  const brands = page.getByRole("region", { name: "Brand collaborations" });
  await expect(brands.getByRole("link", { name: "@catrice.cosmetics" })).toHaveAttribute("href", "https://www.instagram.com/catrice.cosmetics");
  if (workspace === "essence") {
    await expect(brands).toContainText("Has already worked with essence.");
    await expect(brands.locator("li.is-own").first()).toContainText("essence");
  }
  await expect(brands.locator(".insight-checks")).toContainText("Has worked with brandsYes");
  await expect(brands.locator(".insight-checks")).toContainText("Promotes affiliate linksNo");
  await expect(brands.getByRole("link", { name: "@sample.friend" })).toHaveAttribute("href", "https://www.instagram.com/sample.friend");

  // How the account is set up, and how fresh the provider's data is.
  for (const fact of ["Following428", "Private accountNo", "Business accountNo", "Video creatorYes", "StreamerNo"])
    await expect(side).toContainText(fact);
  await expect(side).toContainText("Data refreshed by the provider on 22 Dec 2026.");

  // Reload: everything comes from the browser; nothing is fetched or charged again.
  await page.reload();
  await expect(side.getByRole("link", { name: "hello@sample.example" })).toBeVisible();
  await expect(audience).toContainText("Germany");
  await expect(page.locator("a.profile-post")).toHaveCount(6);
  await expect(signals.getByText("#spf")).toBeVisible();
  expect(calls).toEqual({ search: 1, posts: 1, analysis: 1, enrich: 1 });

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

test("demo creators open a full profile without provider calls", async ({ page }) => {
  let calls = 0;
  for (const path of ["**/api/creator-lookup/**", "**/api/creator-enrichment"])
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
  await freeReads(page);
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
  await freeReads(page);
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
  await freeReads(page);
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
  await freeReads(page);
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
  await freeReads(page);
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
  await freeReads(page);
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
  await freeReads(page);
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
