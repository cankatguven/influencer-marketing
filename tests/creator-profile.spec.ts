import { expect, test } from "@playwright/test";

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
const historyId = "0f1e2d3c-4b5a-4978-8a9b-0c1d2e3f4a5b";
const details = {
  status: "complete",
  fullName: "Samantha Creator",
  emails: ["sam@example.com", "collabs@example.com"],
  phone: "+44 20 7946 0000",
  gender: "FEMALE",
  language: "en",
  city: "London",
  state: "England",
  country: "United Kingdom",
  niche: "Beauty",
  totalAudience: 63000,
  totalReach: 58000,
  accounts: [
    { platform: "instagram", handle: "sample.0", url: "https://www.instagram.com/sample.0" },
    { platform: "tiktok", handle: "sample.tt", url: "https://www.tiktok.com/@sample.tt" },
  ],
  links: ["https://sample.example/shop"],
  fields: [
    { label: "Stats · Tiktok · Followers", value: "21000" },
    { label: "Bio link", value: "https://sample.example/shop" },
    { label: "All platform ids · Tiktok", value: "6943656953722782725" },
  ],
  partial: false,
};

// Nothing is unlocked on the account unless a test says so; the provider is never called.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/creator-lookup/unlocked", (route) =>
    route.fulfill({ json: { creators: {} } }),
  );
});

test("full profile: posts, content signals, and a paid unlock that fills in the full profile", async ({
  page,
}) => {
  const calls = { search: 0, posts: 0, analysis: 0, contact: 0, details: 0 };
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
  await page.route("**/api/creator-lookup/contact", (route) => {
    calls.contact++;
    return route.fulfill({
      json: {
        fullName: "Sam Creator",
        email: "sam@example.com",
        totalAudience: 51000,
        country: "United Kingdom",
        charged: true,
        alreadyOwned: false,
        historyId,
        enrichmentRunning: false,
      },
    });
  });
  await page.route("**/api/creator-lookup/details", (route) => {
    calls.details++;
    expect(route.request().postDataJSON()).toEqual({ platform: "instagram", handle: "sample.0", historyId });
    return route.fulfill({ json: details });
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
  const profile = page.locator(".profile-facts");
  await expect(profile).toContainText("20K–100K");
  await expect(profile).toContainText("Labelled as ads2 of 6 recent posts");
  await expect(profile).toContainText("Latest post6 Dec 2026");
  await expect(profile).toContainText("Posting paceAbout daily");
  await expect(profile).toContainText("Caption languageGerman");
  await expect(page.locator(".profile-post-marks").getByText("Ad", { exact: true })).toHaveCount(2);
  await expect(page.locator(".profile-post").last()).toContainText("Most viewed");

  // Locked view promises only what is certain, and asks before spending a credit.
  await expect(page.locator(".profile-locked li")).toHaveText(["Email address"]);
  await expect(page.locator(".profile-side")).not.toContainText("Estimated fee");
  await expect(page.getByRole("region", { name: "Content signals" })).toContainText(/From the last \d+ posts and the bio/);
  await expect(page.getByLabel("used 1 times")).toHaveCount(0);
  await page.getByRole("button", { name: "Unlock contact details" }).click();
  expect(calls.contact).toBe(0);
  await expect(page.getByText("Use 1 credit?")).toBeVisible();
  await page.screenshot({ path: "/private/tmp/dubme-profile-locked.png", fullPage: true });
  await page.getByRole("button", { name: "Unlock", exact: true }).click();

  // Everything the unlock brought appears together.
  await expect(page.getByRole("link", { name: "collabs@example.com" })).toBeVisible();
  await expect(page.getByRole("link", { name: "sam@example.com" })).toBeVisible();
  await expect(page.getByRole("link", { name: "+44 20 7946 0000" })).toHaveAttribute("href", "tel:+442079460000");
  const facts = page.locator(".profile-side");
  await expect(facts).toContainText("Samantha Creator");
  await expect(facts).toContainText("London, England, United Kingdom");
  await expect(facts).toContainText("Female");
  await expect(facts).toContainText("English");
  await expect(facts).toContainText("63K");
  await expect(facts).toContainText("58K");
  // 21,000 typical views at €25–50 per 1,000.
  await expect(facts).toContainText("Estimated fee · 1 video€530–1,050");
  await expect(page.locator(".profile-hero-badges")).toContainText("Beauty");
  await expect(page.getByRole("link", { name: "@sample.tt" })).toHaveAttribute("href", "https://www.tiktok.com/@sample.tt");
  await expect(page.getByRole("link", { name: "sample.example/shop" })).toBeVisible();
  // One list of places, with the creator's own account once.
  await expect(page.locator(".profile-links").getByText("@sample.0")).toHaveCount(1);
  await page.getByText("Full stored profile").click();
  await expect(page.locator(".profile-raw-grid")).toContainText("Stats · Tiktok · Followers");
  await expect(page.locator(".profile-raw-grid")).not.toContainText("platform ids");
  await page.screenshot({ path: "/private/tmp/dubme-profile-full.png", fullPage: true });
  expect(calls).toMatchObject({ contact: 1, details: 1 });

  // Reload: everything comes from the browser cache; nothing is fetched or charged again.
  await page.reload();
  await expect(page.getByRole("link", { name: "collabs@example.com" })).toBeVisible();
  await expect(page.locator("a.profile-post")).toHaveCount(6);
  await expect(signals.getByText("#spf")).toBeVisible();
  expect(calls).toEqual({ search: 1, posts: 1, analysis: 1, contact: 1, details: 1 });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/private/tmp/dubme-profile-mobile.png", fullPage: true });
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
  await page.route("**/api/creator-lookup/**", (route) => {
    calls++;
    return route.abort();
  });
  await page.goto("/creators/maya");
  await expect(page.getByRole("heading", { name: "Maya Chen", level: 1 })).toBeVisible();
  await expect(page.getByText("Post insights are not available for demo profiles.")).toBeVisible();
  await expect(page.getByText("Demo creators are contacted through campaign invitations.")).toBeVisible();
  expect(calls).toBe(0);
});

test("an unlock with little public data opens at once, without empty promises", async ({ page }) => {
  await page.clock.install();
  let checks = 0;
  const sparse = {
    ...details,
    fullName: "Sample Creator",
    emails: ["sam@example.com"],
    phone: null, gender: null, language: null, city: null, state: null, niche: null,
    country: "DE",
    totalAudience: null, totalReach: null,
    accounts: [details.accounts[0]],
    links: [],
    fields: [{ label: "All usernames · Instagram", value: "sample.0" }],
  };
  await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
  await page.route("**/api/creator-lookup/contact", (route) =>
    route.fulfill({
      json: {
        fullName: "Sample Creator", email: "sam@example.com", totalAudience: 42000, country: "DE",
        charged: true, alreadyOwned: false, historyId, enrichmentRunning: true,
      },
    }),
  );
  await page.route("**/api/creator-lookup/details", (route) => {
    checks++;
    return route.fulfill({
      json: checks === 1 ? { ...sparse, accounts: [], fields: [] } : { ...sparse, links: ["https://www.whatsapp.com/channel/0029Vb"] },
    });
  });
  await page.goto("/creators/instagram%3Asample.0");
  await page.getByRole("button", { name: "Unlock contact details" }).click();
  await page.getByRole("button", { name: "Unlock", exact: true }).click();

  const side = page.locator(".profile-side");
  await expect(side.getByRole("link", { name: "sam@example.com" })).toBeVisible();
  await expect(side).toContainText("Germany");
  await expect(side.getByText(/Gathering|Getting the contact/)).toHaveCount(0);
  await expect(side.getByText(/Phone|Niche/)).toHaveCount(0);
  await expect(page.getByText("Full stored profile")).toHaveCount(0);
  expect(checks).toBe(1);

  // The page is complete at once: nothing spins while the rest is looked up.
  await expect(side.getByRole("link", { name: "@sample.0" })).toBeVisible();
  await expect(side).toContainText("Opening this profile again is free.");
  await expect(side.getByRole("status")).toHaveCount(0);

  // What was found meanwhile joins quietly, and the finished record ends the checks.
  await page.clock.runFor(5_000);
  await expect(side.getByRole("link", { name: "Open channel" })).toBeVisible();
  await expect(side).toContainText("WhatsApp channel");
  expect(checks).toBe(2);
  await page.clock.runFor(300_000);
  expect(checks).toBe(2);
});

test("a creator already unlocked on the account opens unlocked on a new device", async ({ page }) => {
  const calls = { unlocked: 0, contact: 0, details: 0 };
  await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
  await page.route("**/api/creator-lookup/unlocked", (route) => {
    calls.unlocked++;
    return route.fulfill({
      json: { creators: { "instagram:sample.0": { historyId, unlockedAt: Date.UTC(2026, 11, 1, 12) } } },
    });
  });
  await page.route("**/api/creator-lookup/contact", (route) => {
    calls.contact++;
    return route.abort();
  });
  await page.route("**/api/creator-lookup/details", (route) => {
    calls.details++;
    expect(route.request().postDataJSON()).toMatchObject({ historyId });
    return route.fulfill({ json: details });
  });
  await page.goto("/creators/instagram%3Asample.0");
  const side = page.locator(".profile-side");
  await expect(side.getByRole("link", { name: "sam@example.com" })).toBeVisible();
  await expect(side).toContainText("Unlocked 1 Dec 2026");
  await expect(page.locator(".profile-hero-badges")).toContainText("Unlocked");
  await expect(page.getByRole("button", { name: "Unlock contact details" })).toHaveCount(0);

  // Kept in this browser from now on.
  await page.reload();
  await expect(side.getByRole("link", { name: "sam@example.com" })).toBeVisible();
  expect(calls).toEqual({ unlocked: 1, contact: 0, details: 1 });
});

test("a profile saved incomplete completes itself, and keeps what it had", async ({ page }) => {
  let checks = 0;
  await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
  await page.route("**/api/creator-lookup/details", (route) => {
    checks++;
    return route.fulfill({
      json: { ...details, phone: null, country: "DE", city: null, state: null, links: ["http://studio.example/contact"] },
    });
  });
  await page.addInitScript(([id, old]) => {
    if (localStorage.getItem("dubme-creator-profiles-v1")) return;
    const savedAt = Date.UTC(2026, 11, 10);
    localStorage.setItem("dubme-creator-profiles-v1", JSON.stringify({
      posts: {}, analyses: {},
      contacts: { "instagram:sample.0": { savedAt, fullName: null, email: "sam@example.com", totalAudience: null, country: null, charged: true, alreadyOwned: false, historyId: id, enrichmentRunning: true } },
      details: { "instagram:sample.0": { savedAt, data: old } },
    }));
  }, [historyId, { ...details, partial: undefined, country: null, city: null, state: null, links: [] }] as const);
  await page.goto("/creators/instagram%3Asample.0");
  const side = page.locator(".profile-side");
  await expect(side).toContainText("Germany");
  await expect(side.getByRole("link", { name: "studio.example/contact" })).toHaveAttribute("href", "http://studio.example/contact");
  await expect(side.getByRole("link", { name: "+44 20 7946 0000" })).toBeVisible();
  await page.reload();
  await expect(side).toContainText("Germany");
  expect(checks).toBe(1);
});

test("contact details can be copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
  await page.route("**/api/creator-lookup/unlocked", (route) =>
    route.fulfill({ json: { creators: { "instagram:sample.0": { historyId, unlockedAt: Date.UTC(2026, 11, 1) } } } }),
  );
  await page.route("**/api/creator-lookup/details", (route) => route.fulfill({ json: details }));
  await page.goto("/creators/instagram%3Asample.0");
  await page.getByRole("button", { name: "Copy collabs@example.com" }).click();
  await expect(page.getByText("Email address copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("collabs@example.com");
});

for (const failing of ["unlocked", "details"])
  test(`unlocking still works when the ${failing} check fails`, async ({ page }) => {
    await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
    await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
    await page.route("**/api/creator-lookup/unlocked", (route) =>
      route.fulfill(
        failing === "unlocked"
          ? { status: 502, json: { error: "Unavailable." } }
          : { json: { creators: { "instagram:sample.0": { historyId, unlockedAt: Date.now() } } } },
      ),
    );
    await page.route("**/api/creator-lookup/details", (route) =>
      route.fulfill({ status: 502, json: { error: "Unavailable." } }),
    );
    await page.goto("/creators/instagram%3Asample.0");
    await expect(page.getByRole("button", { name: "Unlock contact details" })).toBeVisible();
    await expect(page.locator(".profile-side").getByRole("alert")).toHaveCount(0);
  });

test("the email does not wait for the rest, and an unlock survives leaving the page", async ({ page }) => {
  let contacts = 0;
  let finishUnlock = () => {};
  let finishDetails = () => {};
  const unlocked = new Promise<void>((resolve) => (finishUnlock = resolve));
  const detailed = new Promise<void>((resolve) => (finishDetails = resolve));
  await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
  await page.route("**/api/creator-lookup/contact", async (route) => {
    contacts++;
    await unlocked;
    return route.fulfill({
      json: {
        fullName: "Sample Creator", email: "sam@example.com", totalAudience: 42000, country: "DE",
        charged: true, alreadyOwned: false, historyId, enrichmentRunning: false,
      },
    });
  });
  await page.route("**/api/creator-lookup/details", async (route) => {
    await detailed;
    return route.fulfill({ json: details });
  });
  await page.goto("/creators/instagram%3Asample.0");
  await page.getByRole("button", { name: "Unlock contact details" }).click();
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByText("You can keep browsing")).toBeVisible();

  // Leave while it runs, then come back: still running, and no second unlock is offered.
  await page.getByRole("link", { name: "Back to creators" }).click();
  await expect(page).toHaveURL(/\/creators$/);
  await page.goBack();
  await expect(page.getByText("You can keep browsing")).toBeVisible();
  await expect(page.getByRole("button", { name: "Unlock contact details" })).toHaveCount(0);

  finishUnlock();
  const side = page.locator(".profile-side");
  await expect(side.getByRole("link", { name: "sam@example.com" })).toBeVisible();
  await expect(page.getByText("Contact details for @sample.0 unlocked. 1 credit used.")).toBeVisible();
  await expect(side.getByRole("link", { name: "collabs@example.com" })).toHaveCount(0);
  finishDetails();
  await expect(side.getByRole("link", { name: "collabs@example.com" })).toBeVisible();
  expect(contacts).toBe(1);
});

test("coming back from a profile shows the same search again, without a new request", async ({ page }) => {
  let searches = 0;
  await page.route("**/api/creator-lookup/search", (route) => {
    searches++;
    return route.fulfill({
      json: { creators: [creator], total: 1, nextOffset: null, usage: { freeCreatorsLeft: 70, creditsCharged: 0 } },
    });
  });
  await page.route("**/api/creator-lookup/posts", (route) => route.fulfill({ json: posts }));
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: analysis }));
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
