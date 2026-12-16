import { expect, test, type Page } from "@playwright/test";
import { selectOption } from "./select-helper";

const sample = (index = 0) => ({
  id: "instagram:sample." + index,
  name: index === 0 ? "Sample Creator" : "Sample Creator " + index,
  handle: "sample." + index,
  platform: "instagram",
  followers: 42000 - index * 100,
  engagement: 3.7,
  verified: true,
  bio: "Skincare in everyday life",
  location: "London, United Kingdom",
  profileUrl: "https://www.instagram.com/sample." + index,
  photoUrl: "/images/creator-maya.jpg",
});
const result = (offset = 0, count = 1, total = 1) => ({
  creators: Array.from({ length: count }, (_, index) => sample(offset + index)),
  total,
  nextOffset: offset + count < total ? offset + count : null,
  usage: { freeCreatorsLeft: 55, creditsCharged: 0 },
});
const quota = () => ({
  code: "usage_pricing_required",
  error:
    "Today's live discovery allowance has been reached. Saved and demo profiles are available.",
  retryAt: Date.now() + 6 * 60 * 60 * 1000,
});
async function seedLegacy(page: Page) {
  await page.addInitScript(
    (data) => {
      if (!localStorage.getItem("dubme-discovery-v1")) {
        sessionStorage.setItem(
          "dubme-draft-v1:discovery:aurelia:lookup-cache",
          JSON.stringify(data),
        );
      }
    },
    {
      filters: {
        platform: "instagram",
        market: "United Kingdom",
        keyword: "skincare",
        individualsOnly: true,
      },
      result: { ...result(0, 1, 922), nextOffset: null },
      savedAt: Date.now() - 24 * 60 * 60 * 1000,
    },
  );
}

async function searchInMarket(page: Page, market: string) {
  // No provider suggestions: the typed place is matched by name, like saved searches.
  await page.route("**/api/creator-lookup/options", (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.getByRole("button", { name: "Filters" }).click();
  const panel = page.getByRole("dialog", { name: "More filters" });
  await panel.getByRole("combobox", { name: "Location", exact: true }).fill(market);
  await page.getByRole("option", { name: new RegExp(market) }).click();
  await panel.getByRole("button", { name: "Show creators", exact: true }).click();
}

test("saved live profiles survive migration and reload, a presentation reset clears them; shortlist and campaign still work", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/creator-lookup/search", async (route) => {
    requests++;
    await route.fulfill({ status: 402, json: quota() });
  });
  await seedLegacy(page);
  await page.goto("/creators");
  const card = page
    .locator(".creator-card")
    .filter({ hasText: "Sample Creator" });
  await expect(page.locator(".creator-card")).toHaveCount(12);
  await expect(card).toHaveCount(0);
  await expect(
    page.getByRole("textbox", { name: "Search creators" }),
  ).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "Discover creators", exact: true }),
  ).toBeVisible();
  expect(requests).toBe(0);

  const input = page.getByRole("textbox", { name: "Search creators" });
  await input.focus();
  await expect(input).toHaveCSS("outline-style", "none");
  await expect(page.locator(".creator-toolbar .search-box")).toHaveCSS(
    "outline-style",
    "solid",
  );
  await input.fill("skincare");
  await searchInMarket(page, "United Kingdom");
  await expect(
    page.getByRole("button", { name: /Discover creators\s*922/ }),
  ).toBeVisible();
  expect(requests).toBe(0);
  await card.getByRole("button", { name: "View profile", exact: true }).click();
  await expect(page.locator(".lookup-profile-photo img")).toHaveCSS(
    "object-fit",
    "contain",
  );
  expect(
    await page.locator(".lookup-profile-photo").evaluate((el) => {
      const photo = el.querySelector("img")!;
      return (
        photo.getBoundingClientRect().height <=
        el.getBoundingClientRect().height
      );
    }),
  ).toBe(true);
  await page.screenshot({ path: "/private/tmp/dubme-creator-profile.png" });
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await expect(card).toContainText("42K");
  await expect(card).toContainText("3.7%");
  await expect(card).not.toContainText("Audience quality");
  await card
    .getByRole("button", { name: "Add Sample Creator to shortlist" })
    .click();
  await page.getByRole("button", { name: /Your shortlist/ }).click();
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(card).toBeVisible();
  expect(requests).toBe(0);
  await card
    .getByRole("checkbox", { name: "Select Sample Creator", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Add to campaign", exact: true })
    .click();
  await page.getByRole("combobox", { name: "Choose campaign" }).click();
  await page
    .getByRole("option")
    .filter({ hasNotText: "Select a campaign" })
    .first()
    .click();
  await page.getByRole("button", { name: "Add creators", exact: true }).click();
  await page.getByRole("button", { name: /^Creators \d+/ }).click();
  await expect(
    page.locator(".shortlist-row").filter({ hasText: "Sample Creator" }),
  ).toBeVisible();
  await page.getByLabel("Suggested fee for Sample Creator").fill("1500");
  await page.getByRole("button", { name: "Approve shortlist" }).click();
  await expect(page.locator(".recipient-list")).toContainText("Sample Creator");
  await page.getByRole("button", { name: "Presentation guide" }).click();
  await page.getByRole("button", { name: "Reset presentation data" }).click();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await page.goto("/creators");
  await expect(card).toHaveCount(0);
  await input.fill("skincare");
  await searchInMarket(page, "United Kingdom");
  // The saved search is gone with the reset, so the same search asks again.
  await expect.poll(() => requests).toBe(1);
  await expect(card).toHaveCount(0);
  // Without any discovery record the sample is seeded again, for the handoff below.
  await page.evaluate(() => localStorage.removeItem("dubme-discovery-v1"));
  await page.goto("/creators");
  await expect(card).toBeVisible();
  await page.getByRole("button", { name: /Your shortlist/ }).click();
  await expect(card).toHaveCount(0);
  await page.getByRole("button", { name: /Discover creators/ }).click();
  await card
    .getByRole("checkbox", { name: "Select Sample Creator", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Add to campaign", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Create new campaign", exact: true })
    .click();
  await expect(page).toHaveURL(/campaigns\/new/);
  await expect(page).toHaveURL(/flow=/);
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("Live creator handoff");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Generate brief", exact: true })
    .click();
  await expect(
    page.getByLabel("Creative brief", { exact: true }),
  ).toContainText("Daily Glow Serum");
  await page.getByRole("button", { name: "Approve brief & continue" }).click();
  await expect(
    page
      .locator(".wizard-creator")
      .filter({ hasText: "Sample Creator" })
      .getByRole("checkbox"),
  ).toBeChecked();
  await page.goto("/creator");
  await selectOption(
    page.getByLabel("Preview as creator"),
    "instagram:sample.0",
  );
  await expect(
    page.getByRole("combobox", { name: "Preview as creator" }),
  ).toContainText("Sample Creator");
  expect(requests).toBe(1);
});

test("explicit search uses buffered 12-card batches; quota fallback stays in one grid", async ({
  page,
}) => {
  const requests: { offset: number; keyword: string }[] = [];
  await page.route("**/api/creator-lookup/search", async (route) => {
    const body = route.request().postDataJSON();
    requests.push(body);
    if (requests.length === 1)
      await new Promise((resolve) => setTimeout(resolve, 350));
    await route.fulfill(
      body.offset >= 40
        ? { status: 402, json: quota() }
        : { status: 200, json: result(body.offset, 10, 922) },
    );
  });
  await page.goto("/creators");
  const cards = page.locator(".creator-card:not(.creator-card-skeleton)");
  await expect(cards).toHaveCount(12);
  expect(requests).toHaveLength(0);
  await expect(
    page.getByRole("button", { name: "Discover creators", exact: true }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
  await page
    .getByRole("button", { name: "Search creators", exact: true })
    .click();
  await expect(
    page.getByRole("status", { name: "Loading creators" }),
  ).toBeVisible();
  await expect(cards).toHaveCount(12);
  expect(requests.map((r) => r.offset)).toEqual([0, 10]);
  await expect(
    page.getByRole("button", { name: /Discover creators\s*922/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Show .*more/ })).toHaveCount(
    0,
  );
  for (const count of [24, 36]) {
    await page.locator(".discovery-sentinel").scrollIntoViewIfNeeded();
    await expect(cards).toHaveCount(count);
  }
  await page.locator(".discovery-sentinel").scrollIntoViewIfNeeded();
  await expect(page.locator(".discovery-notice")).toContainText(
    "Creator search is paused",
  );
  await expect(cards).toHaveCount(56);
  await expect(page.locator(".creators-grid")).toHaveCount(1);
  await expect(page.locator(".creator-card:not(:has(.creator-source-demo))")).toHaveCount(40);
  await expect(page.locator(".creator-source-demo")).toHaveCount(16);
  expect(
    await page
      .locator(".discovery-notice")
      .evaluate((el) => el.previousElementSibling?.className),
  ).toBe("creators-grid");
  expect(requests.map((r) => r.offset)).toEqual([0, 10, 20, 30, 40]);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(cards).toHaveCount(56);
  expect(requests).toHaveLength(5);
  // The tab's last search comes back from the saved results, without a request.
  await page.goto("/creators");
  await expect(cards).toHaveCount(40);
  expect(requests).toHaveLength(5);
  await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
  await page
    .getByRole("button", { name: "Search creators", exact: true })
    .click();
  await expect(page.locator(".creator-card:not(:has(.creator-source-demo))")).toHaveCount(12);
  expect(requests).toHaveLength(5);
});

test("quota on explicit search falls back to local demo creators and prevents repeated requests across workspaces", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/creator-lookup/search", async (route) => {
    requests++;
    await route.fulfill({ status: 402, json: quota() });
  });
  await page.goto("/creators");
  await expect(page.locator(".creator-card")).toHaveCount(12);
  await expect(page.locator(".creator-card").first()).toContainText(
    "Demo profile",
  );
  expect(requests).toBe(0);
  await page
    .getByRole("textbox", { name: "Search creators" })
    .fill("unmatched-keyword");
  await page
    .getByRole("button", { name: "Search creators", exact: true })
    .click();
  await expect(page.locator(".discovery-notice")).toContainText(
    "Creator search is paused",
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator(".creator-card")).toHaveCount(12);
  expect(requests).toBe(1);
  await page.locator(".workspace-switch").click();
  await page
    .locator(".workspace-popover")
    .getByRole("button", { name: "North Studio" })
    .click();
  await page.goto("/creators");
  await expect(page.locator(".creator-card")).toHaveCount(12);
  expect(requests).toBe(1);
  await page
    .getByRole("button", { name: "View Daniel Brooks", exact: true })
    .click();
  await expect(page.locator(".lookup-profile-photo img")).toHaveCSS(
    "object-fit",
    "contain",
  );
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/private/tmp/dubme-discovery-mobile.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
});

test("toolbar and every filter tab send the selected filters in one request", async ({
  page,
}) => {
  const bodies: Record<string, unknown>[] = [];
  await page.route("**/api/creator-lookup/search", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, json: result(0, 10, 10) });
  });
  const options: Record<string, { value: string; label: string; detail?: string }[]> = {
    locations: [{ value: "loc-de", label: "Germany", detail: "Country" }],
    languages: [{ value: "de", label: "German" }],
    interests: [{ value: "Beauty & Cosmetics", label: "Beauty & Cosmetics" }],
    topics: [{ value: "skin-care", label: "Skin care" }],
  };
  await page.route("**/api/creator-lookup/options", async (route) => {
    const { kind } = route.request().postDataJSON();
    await route.fulfill({ json: { items: options[kind] ?? [] } });
  });
  const pick = async (name: string, text: string, option: string) => {
    await panel.getByRole("combobox", { name, exact: true }).fill(text);
    await page.getByRole("option", { name: new RegExp(option) }).first().click();
  };
  await page.goto("/creators");
  await page
    .getByRole("textbox", { name: "Search creators" })
    .fill("morning routine, skincare");
  await page.getByRole("button", { name: "Captions", exact: true }).click();
  await selectOption(page.getByLabel("Followers filter"), "10000-50000");
  await selectOption(page.getByLabel("Average views filter"), "10000");
  await page.getByRole("button", { name: "Filters" }).click();
  const panel = page.getByRole("dialog", { name: "More filters" });

  // Creator
  await pick("Location", "Germ", "Germany");
  await pick("Language", "Ger", "German");
  await selectOption(panel.getByRole("combobox", { name: "Gender", exact: true }), "FEMALE");
  await selectOption(panel.getByRole("combobox", { name: "Age", exact: true }), "25-34");
  await selectOption(panel.getByRole("combobox", { name: "Account type", exact: true }), "CREATOR");
  await pick("Interests", "Beau", "Beauty");
  await panel.getByPlaceholder("@handle").fill("@sample.0");
  await panel.getByRole("switch", { name: "Verified only" }).click();
  await page.screenshot({ path: "/private/tmp/dubme-filters-creator.png" });

  // Audience
  await panel.getByRole("tab", { name: "Audience" }).click();
  await pick("Audience location", "Germ", "Germany");
  await selectOption(panel.getByRole("combobox", { name: "Audience location share" }), "50");
  await selectOption(panel.getByRole("combobox", { name: "Audience gender", exact: true }), "FEMALE");
  await selectOption(panel.getByRole("combobox", { name: "Audience age", exact: true }), "18-24");
  await selectOption(panel.getByRole("combobox", { name: "Real followers", exact: true }), "0.75");
  await page.screenshot({ path: "/private/tmp/dubme-filters-audience.png" });

  // Content
  await panel.getByRole("tab", { name: "Content" }).click();
  await panel.getByLabel("Bio must include all").fill("vegan, recipes");
  await panel.getByLabel("Bio must not include").fill("giveaway");
  await panel.getByLabel("Hashtags").fill("#skincare, cleanbeauty");
  await pick("Topics", "skin", "Skin care");
  await selectOption(panel.getByRole("combobox", { name: "Last posted", exact: true }), "90");
  await selectOption(panel.getByRole("combobox", { name: "Posts", exact: true }), "50");

  // Performance
  await panel.getByRole("tab", { name: "Performance" }).click();
  await selectOption(panel.getByRole("combobox", { name: "Engagement rate", exact: true }), "3");
  await selectOption(panel.getByRole("combobox", { name: "Maximum engagement", exact: true }), "20");
  await selectOption(panel.getByRole("combobox", { name: "Average likes", exact: true }), "1000");
  await selectOption(panel.getByRole("combobox", { name: "Follower growth", exact: true }), "3:10");
  await selectOption(panel.getByRole("combobox", { name: "Rank results by", exact: true }), "ENGAGEMENT_RATE");
  await panel.getByRole("button", { name: "Email", exact: true }).click();
  await panel.getByRole("button", { name: "WhatsApp", exact: true }).click();
  await panel.getByRole("switch", { name: "New creators only" }).click();
  await page.screenshot({ path: "/private/tmp/dubme-filters-performance.png" });
  await expect(panel.getByRole("tab", { name: /Creator\s*8/ })).toBeVisible();

  await panel.getByRole("button", { name: "Show creators", exact: true }).click();
  await expect(panel).toBeHidden();
  await expect(page.locator(".creator-card:not(:has(.creator-source-demo))")).toHaveCount(10);
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toEqual({
    platform: "instagram",
    market: "Germany",
    marketId: "loc-de",
    keyword: "morning routine, skincare",
    keywordScope: "captions",
    minFollowers: 10000,
    maxFollowers: 50000,
    minViews: 10000,
    individualsOnly: true,
    language: "de",
    languageName: "German",
    gender: "FEMALE",
    minAge: 25,
    maxAge: 34,
    accountType: "CREATOR",
    interests: ["Beauty & Cosmetics"],
    similarTo: "sample.0",
    verifiedOnly: true,
    audienceLocation: "Germany",
    audienceLocationId: "loc-de",
    audienceLocationPct: 50,
    audienceGender: "FEMALE",
    audienceMinAge: 18,
    audienceMaxAge: 24,
    minCredibility: 0.75,
    bioAll: "vegan, recipes",
    bioNone: "giveaway",
    hashtags: "skincare, cleanbeauty",
    topics: [{ value: "skin-care", label: "Skin care" }],
    postedWithinDays: 90,
    minPosts: 50,
    minEngagement: 3,
    maxEngagement: 20,
    minLikes: 1000,
    growthMonths: 3,
    minGrowth: 10,
    sortBy: "ENGAGEMENT_RATE",
    contacts: ["EMAIL", "WHATSAPP"],
    excludeOwned: true,
    offset: 0,
  });
  await expect(page.getByRole("button", { name: /Filters\s*25/ })).toBeVisible();
});

test("filter changes wait for search, show a pending hint, and each select can be cleared", async ({
  page,
}) => {
  const bodies: Record<string, unknown>[] = [];
  await page.route("**/api/creator-lookup/search", async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, json: result(0, 10, 10) });
  });
  await page.goto("/creators");
  const searchButton = page.locator(".toolbar-submit");
  const hint = page.locator(".discovery-pending");
  await expect(hint).toHaveCount(0);
  await selectOption(page.getByLabel("Followers filter"), "10000-50000");
  await expect(hint).toBeVisible();
  await expect(searchButton).toHaveClass(/is-pending/);
  expect(bodies).toHaveLength(0);

  // Clearing back to the default removes the pending state again.
  await page.getByRole("button", { name: "Clear Followers filter" }).click();
  await expect(
    page.getByRole("combobox", { name: "Followers filter" }),
  ).toContainText("Any followers");
  await expect(hint).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Clear Followers filter" }),
  ).toHaveCount(0);

  await selectOption(page.getByLabel("Average views filter"), "10000");
  await page.getByRole("button", { name: "Filters" }).click();
  const panel = page.getByRole("dialog", { name: "More filters" });
  await selectOption(panel.getByRole("combobox", { name: "Gender", exact: true }), "FEMALE");
  await panel.getByRole("button", { name: "Clear Gender" }).click();
  await expect(
    panel.getByRole("combobox", { name: "Gender", exact: true }),
  ).toContainText("Any gender");
  await selectOption(panel.getByRole("combobox", { name: "Age", exact: true }), "25-34");
  await page.screenshot({ path: "/private/tmp/dubme-discovery-clear.png" });
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(hint).toBeVisible();
  expect(bodies).toHaveLength(0);

  await searchButton.click();
  await expect(page.locator(".creator-card:not(:has(.creator-source-demo))")).toHaveCount(10);
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).toMatchObject({ minViews: 10000, minAge: 25, maxAge: 34 });
  expect(bodies[0]).not.toHaveProperty("gender");
  await expect(hint).toHaveCount(0);
  await expect(searchButton).not.toHaveClass(/is-pending/);
});
