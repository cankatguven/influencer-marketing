import { creatorLocation } from "../src/features/creators/creator-location";
import { expect, test, type Page } from "@playwright/test";
import { POST } from "../src/app/api/creator-matching/route";
import { matchingRequest } from "../src/features/campaigns/creator-matching";
import {
  normalizeMatchingResult,
  validateMatchingRequest,
} from "../src/infrastructure/creator-matching";
import { initialState } from "../src/data/seed";
import { featureFlags } from "../src/config/feature-flags";

const seed = initialState();
const tenant = seed.tenants.find((item) => item.id === seed.activeTenant)!;
const campaign = seed.campaigns.find(
  (item) => item.tenantId === tenant.id && !item.publicInfo,
)!;
const product = tenant.products.find((item) => item.id === campaign.productId)!;
const input = matchingRequest(campaign, tenant, product);
const storageKey = featureFlags.cosnovaPresentation
  ? "dubme-workspace-cosnova-v4"
  : "dubme-workspace-v3";
const raw = {
  campaign_id: null,
  items: [
    {
      platform: "instagram",
      handle: "matching.first",
      name: "First Matched Creator",
      follower_count: 42000,
      fit_score: 0.7444019281727238,
      provider_rank: 1,
      scores: { llm_relevance: 0.96, engagement: 1, internal: "never expose" },
      weights: { llm_relevance: 0.25, engagement: 0.5 },
      engagement_rate_pct: 3.7,
      location: "Berlin, Germany",
      profile_url: "https://www.instagram.com/matching.first",
      photo_url: null,
      bio: "Beauty creator",
      is_verified: true,
    },
    {
      platform: "tiktok",
      handle: "matching.second",
      name: "Second Matched Creator",
      follower_count: 25000,
      engagement_rate_pct: null,
      location: null,
    },
  ],
  search_params: {
    creator_countries: ["DE"],
    followers_from: 30000,
    followers_to: 400000,
    bio_keywords: { all: ["beauty"], any: [], none: [] },
    hashtags: [],
  },
  debug: {
    internal: "never expose",
    param_builder: { semantic: { notes: "Beauty creators in Germany." } },
  },
};
const result = normalizeMatchingResult(raw)!;

test("request contains selected brand/product and deliverables, excludes workspace records", () => {
  expect(input.brand.brand_name).toBe(tenant.name);
  expect(input.brand.product_name).toBe(product.name);
  expect(input.campaign.campaign_brief).toContain(campaign.deliverable);
  expect(input.campaign.campaign_budget).toBe(
    `${campaign.currency} ${campaign.budget}`,
  );
  expect(
    validateMatchingRequest({ ...input, members: tenant.members }),
  ).toEqual(input);
  expect(validateMatchingRequest({ ...input, campaign: {} })).toBeNull();
  expect(validateMatchingRequest({ ...input, top_n: 1000 })).toBeNull();
  expect(validateMatchingRequest({ ...input, brand: null })).toBeNull();
});

test("normalization preserves ranking, deduplicates profiles and rejects malformed results", () => {
  expect(result.creators.map((item) => item.handle)).toEqual([
    "matching.first",
    "matching.second",
  ]);
  expect(result.creators[1].engagement).toBeNull();
  expect(result.creators[0].fitScore).toBe(0.7444019281727238);
  expect(result.creators[1].fitScore).toBeNull();
  expect(result.creators[0]).toMatchObject({
    rank: 1,
    scores: { llm_relevance: 0.96, engagement: 1 },
    weights: { llm_relevance: 0.25, engagement: 0.5 },
  });
  expect(result.search).toEqual({
    notes: "Beauty creators in Germany.",
    criteria: [
      { label: "Creator country", value: "Germany" },
      { label: "Followers", value: "30,000 – 400,000" },
      { label: "Bio must include", value: "beauty" },
    ],
  });
  expect(JSON.stringify(result)).not.toContain("never expose");
  expect(result).not.toHaveProperty("debug");
  expect(result.creators[0]).not.toHaveProperty("match");
  expect(
    normalizeMatchingResult({ items: [...raw.items, raw.items[0]] })?.creators,
  ).toHaveLength(2);
  expect(normalizeMatchingResult({ items: [] })).toEqual({ creators: [] });
  expect(
    normalizeMatchingResult({ items: [{ name: "Missing identity" }] }),
  ).toBeNull();
  expect(
    normalizeMatchingResult({
      items: [{ ...raw.items[0], profile_url: "javascript:alert(1)" }],
    })?.creators[0].profileUrl,
  ).toBeNull();
});

test("server keeps bearer token private, validates before fetch and sanitizes upstream failures", async () => {
  const fetchBefore = globalThis.fetch;
  const baseBefore = process.env.CREATOR_MATCHING_API_BASE_URL;
  const tokenBefore = process.env.CREATOR_MATCHING_API_TOKEN;
  process.env.CREATOR_MATCHING_API_BASE_URL =
    "https://matching.example.test/app";
  process.env.CREATOR_MATCHING_API_TOKEN = "test-only-token";
  const calls: { url: string; options?: RequestInit }[] = [];
  let status = 200;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return Response.json(
      status === 200 ? raw : { debug: "private upstream error" },
      { status },
    );
  };
  const request = (body: unknown) =>
    new Request("http://localhost/api/creator-matching", {
      method: "POST",
      body: JSON.stringify(body),
    });
  try {
    expect((await POST(request({}))).status).toBe(400);
    expect(calls).toHaveLength(0);
    const response = await POST(request(input));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(result);
    expect(calls[0].url).toBe(
      "https://matching.example.test/app/discover-leads",
    );
    expect(new Headers(calls[0].options?.headers).get("Authorization")).toBe(
      "Bearer test-only-token",
    );
    expect(JSON.parse(calls[0].options?.body as string)).toEqual(input);
    status = 401;
    const failed = await POST(request(input));
    expect(failed.status).toBe(502);
    expect(await failed.text()).not.toMatch(
      /test-only-token|private upstream error/,
    );
    status = 404;
    const missingEndpoint = await POST(request(input));
    expect(missingEndpoint.status).toBe(502);
    expect(await missingEndpoint.json()).toMatchObject({
      code: "upstream_404",
      error: expect.stringContaining("endpoint was not found"),
    });
    globalThis.fetch = async () =>
      Response.json({ error: "Traceback: internal provider failure" });
    const upstreamError = await POST(request(input));
    expect(upstreamError.status).toBe(502);
    expect(await upstreamError.json()).toMatchObject({
      code: "upstream_error",
    });
    globalThis.fetch = async () => {
      throw new DOMException("timeout", "TimeoutError");
    };
    expect((await POST(request(input))).status).toBe(504);
  } finally {
    globalThis.fetch = fetchBefore;
    if (baseBefore === undefined)
      delete process.env.CREATOR_MATCHING_API_BASE_URL;
    else process.env.CREATOR_MATCHING_API_BASE_URL = baseBefore;
    if (tokenBefore === undefined)
      delete process.env.CREATOR_MATCHING_API_TOKEN;
    else process.env.CREATOR_MATCHING_API_TOKEN = tokenBefore;
  }
});

async function goToCreators(page: Page) {
  await page.goto(`/campaigns/${campaign.id}?tab=Creators`);
  await expect(
    page.getByRole("button", { name: "Suggest creators", exact: true }),
  ).toBeVisible();
}

test("campaign suggestions use live results, preserve fees and selection on refresh/error/reload", async ({
  page,
}) => {
  let calls = 0;
  let fail = false;
  await page.route("**/api/creator-matching", async (route) => {
    calls++;
    expect(route.request().headers()).not.toHaveProperty("authorization");
    expect(route.request().postDataJSON().brand.product_name).toBe(
      product.name,
    );
    await route.fulfill({
      status: fail ? 502 : 200,
      json: fail ? { error: "Matching temporarily unavailable." } : result,
    });
  });
  await goToCreators(page);
  expect(calls).toBe(0);
  await page
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  const suggestions = page.getByRole("region", { name: "Suggested creators" });
  await expect(suggestions.locator(".campaign-suggestion")).toHaveCount(2);
  await expect(suggestions).toContainText("Match score 74/100");
  await expect(
    suggestions.locator(".campaign-suggestion").first(),
  ).toContainText("First Matched Creator");
  await suggestions
    .locator(".campaign-suggestion")
    .first()
    .getByRole("button", { name: "Add to shortlist" })
    .click();
  await page
    .getByRole("spinbutton", { name: "Agreed fee for First Matched Creator" })
    .fill("450");
  await page.getByRole("button", { name: "Refresh suggestions" }).click();
  await expect(
    page.getByRole("button", { name: "Refresh suggestions" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("spinbutton", {
      name: "Agreed fee for First Matched Creator",
    }),
  ).toHaveValue("450");
  const credits = await page.evaluate(
    ({ storageKey, tenantId }) =>
      JSON.parse(localStorage.getItem(storageKey)!).tenants.find(
        (t: { id: string }) => t.id === tenantId,
      ).credits,
    { storageKey, tenantId: tenant.id },
  );
  fail = true;
  await page.getByRole("button", { name: "Refresh suggestions" }).click();
  await expect(suggestions.getByRole("alert")).toHaveText(
    "Matching temporarily unavailable.",
  );
  await expect(suggestions.locator(".campaign-suggestion")).toHaveCount(1);
  expect(
    await page.evaluate(
      ({ storageKey, tenantId }) =>
        JSON.parse(localStorage.getItem(storageKey)!).tenants.find(
          (t: { id: string }) => t.id === tenantId,
        ).credits,
      { storageKey, tenantId: tenant.id },
    ),
  ).toBe(credits);
  await page.reload();
  await expect(
    page.getByRole("spinbutton", {
      name: "Agreed fee for First Matched Creator",
    }),
  ).toHaveValue("450");
  await expect(suggestions.locator(".campaign-suggestion")).toHaveCount(1);
  expect(calls).toBe(3);
});

test("wizard ranks fetched creators, requires deliberate selection and fee, invalidates changed brief", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/creator-matching", (route) => {
    calls++;
    return route.fulfill({ json: result });
  });
  await page.goto("/campaigns/new");
  await page
    .getByRole("textbox", { name: "Campaign name" })
    .fill("Matching integration test");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Generate brief", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Creative brief" }),
  ).toContainText("PRODUCT FACTS");
  await page
    .getByRole("textbox", { name: "Creative brief" })
    .fill(
      "Introduce the selected product through an authentic beauty routine. Show texture in natural light, include #ad, and invite viewers to discover the brand.",
    );
  await page.getByRole("button", { name: "Approve brief & continue" }).click();
  await page.getByRole("button", { name: "Find matches", exact: true }).click();
  await expect(page.locator(".wizard-creator")).toHaveCount(2);
  await expect(page.locator(".wizard-creator").first()).toContainText(
    "First Matched Creator",
  );
  await expect(
    page.locator(".wizard-creator input[type=checkbox]:checked"),
  ).toHaveCount(0);
  await page.locator(".wizard-creator").first().getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Approve shortlist", exact: true })
    .click();
  await expect(page.locator(".form-error[role=alert]")).toContainText(
    "Enter an agreed fee",
  );
  await page
    .getByRole("spinbutton", { name: "Agreed fee for First Matched Creator" })
    .fill("450");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Creative brief" })
    .fill(
      "A different campaign for a different creative direction, with genuine product demonstration, texture shots, clear disclosure and a relevant call to action.",
    );
  await page.getByRole("button", { name: "Approve brief & continue" }).click();
  await expect(
    page.getByText("Suggestions are ranked for this brief.", { exact: false }),
  ).toHaveCount(0);
  expect(calls).toBe(1);
});

test("empty results and navigation never turn demo profiles into matching results", async ({
  page,
}) => {
  let resolve!: () => void;
  const waiting = new Promise<void>((done) => {
    resolve = done;
  });
  await page.route("**/api/creator-matching", async (route) => {
    await waiting;
    await route.fulfill({ json: result }).catch(() => {});
  });
  await goToCreators(page);
  await page
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "AI is matching creators to your campaign",
  );
  await expect(
    page.getByRole("button", { name: "Suggest creators", exact: true }),
  ).toHaveCount(0);
  await page.goto("/products");
  resolve();
  await page.goto(`/campaigns/${campaign.id}?tab=Creators`);
  await expect(
    page.getByRole("button", { name: "Suggest creators", exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/creator-matching");
  await page.route("**/api/creator-matching", (route) =>
    route.fulfill({ json: { creators: [] } }),
  );
  await page
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Suggested creators" }),
  ).toContainText("No new creators were returned");
  await expect(page.locator(".campaign-suggestion")).toHaveCount(0);
});

test("suggestions and shortlisted creators open in a side panel with the full score", async ({
  page,
}) => {
  await page.route("**/api/creator-lookup/**", (route) =>
    route.fulfill({ status: 503, json: { code: "unavailable", error: "Offline" } }),
  );
  await page.route("**/api/creator-matching", (route) =>
    route.fulfill({ json: result }),
  );
  await goToCreators(page);
  await page
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  // The whole row opens the panel, not only the name.
  await page.locator(".campaign-suggestion p").first().click({ force: true });
  const panel = page.getByRole("dialog", { name: "First Matched Creator" });
  const score = panel.getByRole("region", { name: "Match score" });
  await expect(score).toContainText("74/100");
  await expect(score).toContainText("Ranked 1 of 2");
  await expect(score).toContainText("Counts for 25% · adds 24 points");
  await expect(panel.getByRole("region", { name: "Search criteria" })).toContainText("30,000 – 400,000");
  await panel.getByRole("button", { name: "Add to shortlist" }).click();
  await expect(panel).toContainText("Not invited yet");
  await panel.getByRole("button", { name: "Close dialog" }).click();

  // The score stays with the campaign when the suggestions are gone.
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  const row = page.locator(".shortlist-row", { hasText: "First Matched Creator" });
  await expect(row).toContainText("Match score 74/100");
  await row.getByRole("button", { name: "View First Matched Creator" }).click();
  await expect(score).toContainText("adds 50 points");
  await panel.getByRole("button", { name: "View full profile" }).click();
  await expect(page).toHaveURL("/creators/" + encodeURIComponent("instagram:matching.first"));
  await page.goBack();
  await expect(page).toHaveURL(/tab=Creators/);

  // Demo creators already on the campaign open too, without an invented score.
  await page.locator(".shortlist-row .creator-open").first().click();
  await expect(page.getByRole("dialog")).toContainText("Demo profile");
  await expect(page.getByRole("dialog").getByRole("region", { name: "Match score" })).toHaveCount(0);
});

test("suggestions survive a closed tab for 72 hours and are cleared by a demo reset", async ({
  page,
  context,
}) => {
  let calls = 0;
  await context.route("**/api/creator-matching", (route) => {
    calls++;
    return route.fulfill({ json: result });
  });
  await goToCreators(page);
  await page
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  await expect(page.locator(".campaign-suggestion")).toHaveCount(2);
  await page.close();

  const next = await context.newPage();
  await next.goto(`/campaigns/${campaign.id}?tab=Creators`);
  await expect(next.locator(".campaign-suggestion")).toHaveCount(2);

  // A second open tab follows the reset.
  const other = await context.newPage();
  await other.goto(`/campaigns/${campaign.id}?tab=Creators`);
  await expect(other.locator(".campaign-suggestion")).toHaveCount(2);
  await other.getByRole("button", { name: "Presentation guide" }).click();
  await other.getByRole("button", { name: "Reset presentation data" }).click();
  await other.getByRole("button", { name: "Reset demo" }).click();
  await expect(next.locator(".campaign-suggestion")).toHaveCount(0);
  await goToCreators(other);

  // Older than 72 hours: not shown.
  await other
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  await expect(other.locator(".campaign-suggestion")).toHaveCount(2);
  await other.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("dubme-matching-v1")!);
    for (const entry of Object.values<{ savedAt: number }>(saved))
      entry.savedAt -= 73 * 60 * 60 * 1000;
    localStorage.setItem("dubme-matching-v1", JSON.stringify(saved));
  });
  await other.reload();
  await goToCreators(other);
  expect(calls).toBe(2);
});

test("a missing location comes from a single flag in the bio, or is left out", async ({
  page,
}) => {
  const base = { city: "", country: "" };
  expect(creatorLocation({ ...base, bio: "makeup artist 🇧🇷" })).toBe("Brazil (from bio)");
  expect(creatorLocation({ ...base, bio: "🇩🇪 Beauty 🇩🇪" })).toBe("Germany (from bio)");
  expect(creatorLocation({ ...base, bio: "🇩🇪🇹🇷 Beauty" })).toBe("");
  expect(creatorLocation({ ...base, bio: "🇪🇺 Beauty" })).toBe("");
  expect(creatorLocation({ city: "Berlin", country: "Germany", bio: "🇧🇷" })).toBe("Berlin, Germany");

  const [first, second] = result.creators;
  await page.route("**/api/creator-matching", (route) =>
    route.fulfill({
      json: { ...result, creators: [{ ...first, location: null, bio: "makeup artist 🇧🇷" }, second] },
    }),
  );
  await goToCreators(page);
  await page
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  const rows = page.locator(".campaign-suggestion");
  await expect(rows.first()).toContainText("Brazil (from bio)");
  await expect(rows.last()).toContainText("TikTok · 25K followers");
  await page.getByRole("button", { name: `View ${first.name}` }).click();
  await expect(page.getByRole("dialog", { name: first.name })).toContainText(
    "Brazil (from bio) · Instagram",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: `View ${second.name}` }).click();
  // The searched market is shown as a search criterion, never as the creator's location.
  await expect(
    page.getByRole("dialog", { name: second.name }).locator(".profile-heading p"),
  ).toHaveText("TikTok");
});
