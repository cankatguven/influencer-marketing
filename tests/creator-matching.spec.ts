import type { MatchDetails, MatchTargets } from "../src/domain/types";
import { creatorLocation } from "../src/features/creators/creator-location";
import { expect, test, type Page } from "@playwright/test";
import { selectOption } from "./select-helper";
import { POST } from "../src/app/api/creator-matching/route";
import { matchingRequest } from "../src/features/campaigns/creator-matching";
import { explainMatch, matchEvidence } from "../src/features/campaigns/match-summary";
import { rankWithSearchLocation, withSearchLocation } from "../src/features/campaigns/search-location";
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
// What a typical recent post reaches; suggested fees are based on it. The provider is never called.
const typicalViews = 10_000;
test.beforeEach(async ({ page }) => {
  await page.route("**/api/creator-lookup/posts", (route) =>
    route.fulfill({
      json: { metrics: { avgLikes: 1, avgViews: 90_000, avgComments: 1, medianLikes: 1, medianViews: typicalViews, sampled: 10 }, posts: [], source: "db" },
    }),
  );
});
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

// Scores as the service returned them for a real profile without a stated location.
const scored = {
  fitScore: 0.744,
  rank: 1,
  scores: { bio_relevance: 0.667, engagement: 1, followers: 0.453, llm_relevance: 0.96, location: 0.3, provider_quality: 1 },
  weights: { bio_relevance: 0.048, engagement: 0.286, followers: 0.238, llm_relevance: 0.238, location: 0.143, provider_quality: 0.048 },
};
const profile = {
  source: "lookup" as const, platform: "Instagram" as const, handle: "matching.first", followers: 97027, engagement: 2.79, lookupEngagement: 2.79,
  city: "", country: "", bio: "Your daily dose of Beauty & makeups",
};
const targets = {
  followers: [30000, 400000] as [number, number],
  engagement: [2, 15] as [number, number],
  countries: ["Germany"],
  keywords: ["beauty", "makeup"],
};
const mascara = { name: "Lash Princess Mascara", category: "Beauty" };
const captions = (hashtags: Record<string, number>) => ({
  profile: null,
  hashtags: Object.entries(hashtags).map(([tag, count]) => ({ tag, count })),
  terms: [],
  followerBand: null,
  unavailable: null,
});
const explain = (match: Parameters<typeof explainMatch>[0], person = {}, context = {}) =>
  explainMatch(match, { ...profile, ...person }, { market: "Germany", product: mascara, ...context });

test("match commentary speaks about content, product and audience instead of scores", () => {
  const content = captions({ makeuptutorial: 5, mascara: 3, beautyhacks: 2, berlin: 4, travel: 1 });
  const reason = explain(scored, {}, { targets, content })!;
  expect(reason.headline).toBe("Strong engagement and a close fit with the brief");
  expect(reason.commentary).toContain("This creator is a strong candidate for Lash Princess Mascara");
  // The product's own topic comes first; a single mention or an unknown tag is not a focus.
  expect(reason.commentary).toContain("mascara and lash looks, makeup tutorials and beauty tips and hacks");
  expect(reason.commentary).not.toMatch(/berlin|travel/i);
  expect(reason.commentary).toContain("97K followers and a 2.79% engagement rate");
  expect(reason.commentary).toContain("makes them a highly relevant candidate to consider.");
  expect(reason.commentary + reason.check).not.toMatch(/\/100|points|scored/);
  // An unknown location is not reported as a wrong one.
  expect(reason.check).toContain("does not state a location, so confirm the link to Germany before inviting.");
  expect(reason.checkTopics).toEqual(["audience size", "location"]);
  // Nothing changes between two visits.
  expect(explain(scored, {}, { targets, content })).toEqual(reason);

  const text = (person: object) => {
    const { commentary, check } = explain(scored, person, { targets })!;
    return commentary + " " + check;
  };
  expect(text({ city: "Berlin", country: "DE" })).toContain("based in Berlin, Germany, inside the target market.");
  expect(text({ city: "Berlin", country: "DE" })).not.toContain("confirm");
  expect(text({ city: "Paris", country: "France" })).toContain("lists Paris, France, while the campaign targets Germany.");
  expect(text({ bio: "Hallo 🇩🇪" })).toContain("a flag in the bio points to Germany, so confirm");
  expect(text({ followers: 12000 })).toContain("smaller than the campaign was looking for");
  expect(text({ followers: 900000 })).toContain("larger than the campaign was looking for");
});

test("a location the search already filtered by counts as a match, and only then", () => {
  const lift = (person = {}, search: MatchTargets = targets) => withSearchLocation<MatchDetails>(scored, { ...profile, ...person }, search);
  const lifted = lift();
  // 0.7 of the location's 14.3% is added; every other score and all weights stay.
  expect(lifted.fitScore).toBeCloseTo(0.744 + 0.7 * 0.143, 5);
  expect(lifted.scores).toEqual({ ...scored.scores, location: 1 });
  expect(lifted.weights).toEqual(scored.weights);
  expect(withSearchLocation(lifted, profile, targets)).toBe(lifted);
  expect(lift({ bio: "Beauty 🇩🇪" }).locationFromSearch).toBe(true);
  // A stated location, a flag from elsewhere or a search without the filter changes nothing.
  expect(lift({ country: "France" })).toBe(scored);
  expect(lift({ bio: "Beauty 🇧🇷" })).toBe(scored);
  expect(lift({}, { ...targets, countries: [] })).toBe(scored);
  expect(lift({}, { ...targets, countryNotFiltered: true })).toBe(scored);

  // The text names the source and never claims where the creator lives.
  const reason = explain(lifted, {}, { targets })!;
  expect(reason.check).not.toContain("location");
  expect(reason.commentary).toContain("They come from a search limited to creators in Germany.");
  expect(reason.commentary).not.toContain("based in");
  expect(reason.headline).not.toContain("location");
  expect(matchEvidence("location", profile, targets, "Germany", true)!.short).toBe("Matched by the search filter · Germany");

  // The order follows the new totals.
  const people = { a: { ...profile, country: "France" }, b: profile };
  const list = [{ ...scored, id: "a" as const, fitScore: 0.75, rank: 1 }, { ...scored, id: "b" as const, fitScore: 0.74, rank: 2 }];
  expect(rankWithSearchLocation(list, (item) => people[item.id], targets).map(({ id, rank }) => [id, rank])).toEqual([["b", 1], ["a", 2]]);

  const filtered = (locations: unknown[]) =>
    normalizeMatchingResult({
      ...raw,
      debug: { ...raw.debug, creatorlookup_search: { filters_used: locations.map((location) => ({ creator: { location } })) } },
    })!.search!.targets!;
  expect(filtered([{ id: "de" }]).countryNotFiltered).toBeUndefined();
  expect(filtered([{ id: "de" }, undefined]).countryNotFiltered).toBe(true);
});

test("match commentary says only what is known", () => {
  // Without recent captions the bio is the source, and it is named as such.
  expect(explain(scored)!.commentary).toContain("Their bio points to makeup and beauty");
  expect(explain(scored, { bio: "" })!.commentary).toContain("Their bio and recent captions say little about what they create");
  expect(explain(scored, { lookupEngagement: null })!.commentary).toContain("no engagement rate is available");
  expect(explain(scored, { bio: "" }, { content: captions({ workout: 6, gym: 4 }) })!.commentary).toContain("some distance from the product");
  expect(explain(scored, {}, { product: undefined })!.commentary).toContain("a strong candidate for this campaign");
  expect(explain({ fitScore: 0.9 })).toBeNull();
  expect(explain({ fitScore: 0.9, scores: { engagement: 1 } })).toBeNull();
  expect(explain({ fitScore: null, scores: { engagement: 1, location: NaN, followers: 2 }, weights: { engagement: 0, location: 0.5, followers: 0.5 } })).toBeNull();
  expect(explain({ fitScore: 0.9, scores: { unknown: 1, provider_quality: 1 }, weights: { unknown: 0.5, provider_quality: 0.5 } })).toBeNull();
});

test("match commentary does not praise weak matches", () => {
  const weak = explain({ fitScore: 0.2, scores: { engagement: 0.2, llm_relevance: 0.1 }, weights: { engagement: 0.5, llm_relevance: 0.5 } }, { lookupEngagement: 1 }, { targets })!;
  expect(weak.headline).toBe("Limited fit overall");
  expect(weak.commentary).toContain("This creator is a weaker match for Lash Princess Mascara.");
  expect(weak.commentary).toContain("a quieter audience than this campaign is looking for");
  // One strength alone also names its biggest trade-off.
  expect(explain({
    fitScore: 0.424,
    scores: { engagement: 0.245, followers: 0.68, location: 0.3, bio_relevance: 0.33, provider_quality: 0.65 },
    weights: { engagement: 0.375, followers: 0.3125, location: 0.1875, bio_relevance: 0.0625, provider_quality: 0.0625 },
  }, { followers: 173000, lookupEngagement: 1.1 })!.headline).toBe("A well-sized audience, but weaker engagement");
  expect(explain({ fitScore: 0.55, scores: { engagement: 0.55 }, weights: { engagement: 1 } })!.headline).toBe("A mixed fit with no clear standout");
});

test("match commentary never argues against the ranking", () => {
  const weights = { engagement: 0.286, followers: 0.238, llm_relevance: 0.238, location: 0.143, bio_relevance: 0.048, provider_quality: 0.048 };
  const total = (scores: Record<string, number>) =>
    Object.entries(weights).reduce((sum, [key, weight]) => sum + weight * scores[key], 0);
  const read = (scores: Record<string, number>, handle = "a", fitScore = total(scores)) =>
    explain({ fitScore, scores, weights }, { handle }, { targets })!;
  // The AI score alone changes neither the verdict nor the text.
  const base = { engagement: 1, followers: 1, location: 1, bio_relevance: 0.7, provider_quality: 1 };
  const texts = [0.1, 0.35, 0.65, 0.98].map((llm_relevance) => read({ ...base, llm_relevance }, "a", 0.8).commentary);
  expect(new Set(texts).size).toBe(1);

  const verdicts = ["a weaker match", "a possible candidate", "a promising candidate", "a strong candidate"];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const seen = Array.from({ length: 3000 }, (_, index) => {
    const scores = Object.fromEntries(Object.keys(weights).map((key) => [key, random()]));
    const { commentary, headline, checkTopics } = read(scores, `creator${index}`);
    expect(`${headline} ${checkTopics}`).not.toMatch(/relevan/);
    expect(commentary).not.toMatch(/AI review|first choice/);
    const level = verdicts.findIndex((verdict) => commentary.startsWith(`This creator is ${verdict} `));
    expect(level).toBeGreaterThan(-1);
    if (commentary.includes("candidate to consider.")) expect(level).toBeGreaterThan(1);
    return { total: total(scores), level };
  }).sort((a, b) => a.total - b.total);
  seen.reduce((previous, next) => {
    expect(next.level).toBeGreaterThanOrEqual(previous.level);
    return next;
  });
});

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
    targets: {
      followers: [30000, 400000],
      engagement: [null, null],
      countries: ["Germany"],
      keywords: ["beauty"],
    },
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
  const fee = page.getByRole("spinbutton", { name: "Suggested fee for First Matched Creator" });
  await expect(fee).not.toHaveValue("");
  await expect(page.locator(".shortlist-row .fee-field")).toContainText("10K typical views");
  await fee.fill("450");
  await page.getByRole("button", { name: "Refresh suggestions" }).click();
  await expect(
    page.getByRole("button", { name: "Refresh suggestions" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("spinbutton", {
      name: "Suggested fee for First Matched Creator",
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
      name: "Suggested fee for First Matched Creator",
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
  // The fee starts with a suggestion: a Reel at 10K views, plus two Stories.
  const fee = page.getByRole("spinbutton", { name: "Suggested fee for First Matched Creator" });
  const field = page.locator(".wizard-creator").first().locator(".fee-field");
  await expect(fee).toHaveValue("490");
  await expect(field).toContainText("€330–650 · 10K typical views");
  await expect(field.getByRole("button")).toHaveCount(0);
  // The brand's own figure stays, also when the field is cleared to type another one.
  await fee.fill("");
  await expect(field.getByRole("button", { name: "Use €490" })).toBeVisible();
  await page.waitForTimeout(300);
  await expect(fee).toHaveValue("");
  await page
    .getByRole("button", { name: "Approve shortlist", exact: true })
    .click();
  await expect(page.locator(".form-error[role=alert]")).toContainText(
    "Enter a suggested fee",
  );
  await field.getByRole("button", { name: "Use €490" }).click();
  await expect(fee).toHaveValue("490");
  await fee.fill("450");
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

test("the panel reads recent captions once and goes on without them", async ({ page }) => {
  let calls = 0;
  let release!: () => void;
  const waiting = new Promise<void>((done) => (release = done));
  await page.route("**/api/creator-lookup/**", (route) =>
    route.fulfill({ status: 503, json: { code: "unavailable", error: "Offline" } }),
  );
  await page.route("**/api/creator-lookup/analysis", async (route) => {
    calls++;
    if (route.request().postDataJSON().handle !== "matching.first")
      return route.fulfill({ status: 503, json: { error: "Offline" } });
    await waiting;
    return route.fulfill({ json: captions({ grwm: 4, skincare: 3 }) });
  });
  await page.route("**/api/creator-matching", (route) => route.fulfill({ json: result }));
  await goToCreators(page);
  await page.getByRole("button", { name: "Suggest creators", exact: true }).click();
  const open = () => page.getByRole("button", { name: "View First Matched Creator" }).click();
  await open();
  const text = page.getByRole("dialog").locator(".match-text");
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText("Reading their recent posts…");
  await expect(text).toHaveCount(0);
  release();
  await expect(text).toContainText("get-ready-with-me videos");
  await expect(text).toContainText("skincare routines");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await open();
  await expect(text).toContainText("skincare routines");
  expect(calls).toBe(1);

  // Added after reading: the text is kept with the campaign, also when the saved analysis is gone.
  const first = await text.innerText();
  await page.getByRole("dialog").getByRole("button", { name: "Add to shortlist" }).click();
  await expect(page.getByRole("dialog")).toContainText("Not invited yet");
  const forget = () =>
    page.evaluate(() => {
      localStorage.removeItem("dubme-creator-profiles-v1");
      localStorage.removeItem("dubme-matching-v1");
    });
  await forget();
  await page.reload();
  // The open panel is part of the address.
  await expect(text).toBeVisible();
  expect(await text.innerText()).toBe(first);
  expect(calls).toBe(1);
});

test("a creator added unopened is read once, and a failed read is tried again", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/creator-lookup/**", (route) =>
    route.fulfill({ status: 503, json: { code: "unavailable", error: "Offline" } }),
  );
  await page.route("**/api/creator-lookup/analysis", (route) => {
    calls++;
    return calls === 1
      ? route.fulfill({ status: 503, json: { error: "Offline" } })
      : route.fulfill({ json: captions(calls === 2 ? { grwm: 4 } : { travel: 9 }) });
  });
  await page.route("**/api/creator-matching", (route) => route.fulfill({ json: result }));
  await goToCreators(page);
  await page.getByRole("button", { name: "Suggest creators", exact: true }).click();
  await page.locator(".campaign-suggestion", { hasText: "First Matched Creator" }).getByRole("button", { name: "Add to shortlist" }).click();
  await page.locator(".shortlist-row").getByRole("button", { name: "View First Matched Creator" }).click();
  const text = page.getByRole("dialog").locator(".match-text");
  await expect(text).toContainText("Their bio points to beauty");
  await page.reload();
  await expect(text).toContainText("get-ready-with-me videos");
  const written = await text.innerText();
  for (let visit = 0; visit < 2; visit++) {
    await page.evaluate(() => localStorage.removeItem("dubme-creator-profiles-v1"));
    await page.reload();
    await expect(text).toBeVisible();
    expect(await text.innerText()).toBe(written);
  }
  expect(calls).toBe(2);
});

test("campaign creation opens creators in the side panel and keeps the reason for the match", async ({
  page,
}) => {
  await page.route("**/api/creator-lookup/**", (route) =>
    route.fulfill({ status: 503, json: { code: "unavailable", error: "Offline" } }),
  );
  await page.route("**/api/creator-matching", (route) =>
    route.fulfill({ json: result }),
  );
  await page.goto("/campaigns/new");
  await page.getByRole("textbox", { name: "Campaign name" }).fill("Panel test");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Generate brief", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Creative brief" })).toContainText("PRODUCT FACTS");
  await page.getByRole("button", { name: "Approve brief & continue" }).click();
  // Demo creators open too, without an invented score.
  await page.locator(".wizard-creator .creator-open").first().click();
  await expect(page.getByRole("dialog")).toContainText("Demo profile");
  await expect(page.getByRole("dialog").getByRole("region", { name: "Match score" })).toHaveCount(0);
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Find matches", exact: true }).click();

  const row = page.locator(".wizard-creator", { hasText: "First Matched Creator" });
  const checkbox = row.getByRole("checkbox");
  const panel = page.getByRole("dialog", { name: "First Matched Creator" });
  const score = panel.getByRole("region", { name: "Match score" });
  // Each row says why, and leaves the fee as the brand's suggestion.
  await expect(row).toContainText("Strong engagement and a close fit with the brief");
  await expect(row).toContainText("Their bio points to beauty.");
  await expect(row).toContainText("Suggested fee (EUR)");
  await expect(row).not.toContainText("Audience quality");
  // The row opens the profile; only the checkbox selects.
  await row.locator(".match-highlights").click({ force: true });
  await expect(score).toContainText("74/100");
  await expect(score).toContainText("Ranked 1 of 2");
  await expect(panel.getByRole("region", { name: "Search criteria" })).toBeVisible();
  await page.goBack();
  await expect(panel).toBeHidden();
  await expect(checkbox).not.toBeChecked();
  await checkbox.check();
  await expect(panel).toBeHidden();
  await row.getByRole("spinbutton").fill("450");
  await expect(panel).toBeHidden();

  // The full profile and back keeps the draft.
  await row.getByRole("button", { name: "View First Matched Creator" }).click();
  await expect(panel.getByRole("button", { name: "Selected", exact: true })).toBeVisible();
  await expect(panel).toContainText("€450");
  await panel.getByRole("button", { name: "View full profile" }).click();
  await expect(page).toHaveURL("/creators/" + encodeURIComponent("instagram:matching.first"));
  await page.goBack();
  await expect(checkbox).toBeChecked();
  await expect(row.getByRole("spinbutton")).toHaveValue("450");

  await page.getByRole("button", { name: "Approve shortlist", exact: true }).click();
  // A change outside the product and market keeps the score of a selected creator.
  const reviewed = page.locator(".review-creator", { hasText: "First Matched Creator" });
  await expect(reviewed).toContainText("Match score 74/100");
  await page.getByRole("button", { name: "Edit budget" }).click();
  await page.getByLabel("Total budget (EUR)").fill("50000");
  await page.getByRole("button", { name: /Ready to go/ }).click();
  await expect(reviewed).toContainText("Match score 74/100");
  await expect(reviewed).toContainText("Strong engagement and a close fit with the brief");
  // Another market is another search: its score must not be shown here.
  await page.getByRole("button", { name: "Edit campaign" }).click();
  const market = page.getByRole("combobox", { name: "Target market" });
  const home = (await market.getAttribute("data-value"))!;
  const briefFor = async (country: string) => {
    await selectOption(market, country);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Generate brief", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Creative brief" })).toContainText("PRODUCT FACTS");
    await page.getByRole("button", { name: "Approve brief & continue" }).click();
  };
  await briefFor("France");
  await expect(row).toBeVisible();
  await expect(row).not.toContainText("Match score");
  await page.getByRole("button", { name: /The essentials/ }).click();
  await briefFor(home);
  await expect(row).toContainText("Match score 74/100");
  await page.getByRole("button", { name: "Approve shortlist", exact: true }).click();
  await expect(reviewed).toContainText("Match score 74/100");
  await page.getByRole("checkbox", { name: /I approve this brief/ }).check();
  await page.getByRole("button", { name: "Create campaign", exact: true }).click();
  await expect(page).toHaveURL(/\/campaigns\/(?!new)[^/?]+$/);
  // The suggestions belong to the draft, so the reason must come from the campaign itself.
  await page.evaluate(() => localStorage.removeItem("dubme-matching-v1"));
  await page.goto(page.url() + "?tab=Creators");
  await page.getByRole("button", { name: "View First Matched Creator" }).click();
  await expect(score.locator(".match-text")).toContainText("Their bio points to beauty");
  await expect(panel.getByRole("region", { name: "Give feedback" })).toBeVisible();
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
  let matchingCalls = 0;
  await page.route("**/api/creator-lookup/**", (route) =>
    route.fulfill({ status: 503, json: { code: "unavailable", error: "Offline" } }),
  );
  await page.route("**/api/creator-matching", (route) => {
    matchingCalls++;
    return route.fulfill({ json: result });
  });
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
  // The reason comes first, in words, with the facts behind it.
  const reason = score.locator(".match-text");
  await expect(score.locator(".match-headline")).toHaveText("Strong engagement and a close fit with the brief");
  await expect(reason).toContainText("This creator is a strong candidate for");
  await expect(reason).toContainText("42K followers and a 3.7% engagement rate");
  await expect(reason).toContainText("Their bio points to beauty");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(reason).toBeVisible();
  expect(await score.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 1000 });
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
  // The search targets were kept too, so the explanation stays the same.
  await expect(reason).toContainText("Their bio points to beauty");
  expect(matchingCalls).toBe(1);
  await panel.getByRole("button", { name: "View full profile" }).click();
  await expect(page).toHaveURL("/creators/" + encodeURIComponent("instagram:matching.first"));
  await page.goBack();
  await expect(page).toHaveURL(/tab=Creators/);

  // Demo creators already on the campaign open too, without an invented score.
  await page.locator(".shortlist-row .creator-open").first().click();
  await expect(page.getByRole("dialog")).toContainText("Demo profile");
  await expect(page.getByRole("dialog").getByRole("region", { name: "Match score" })).toHaveCount(0);
});

test("suggestions stay until a demo reset, however old they are", async ({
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

  // A campaign prepared weeks ahead still shows the same suggestions.
  await other
    .getByRole("button", { name: "Suggest creators", exact: true })
    .click();
  await expect(other.locator(".campaign-suggestion")).toHaveCount(2);
  await other.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("dubme-matching-v1")!);
    for (const entry of Object.values<{ savedAt: number }>(saved))
      entry.savedAt -= 30 * 24 * 60 * 60 * 1000;
    localStorage.setItem("dubme-matching-v1", JSON.stringify(saved));
  });
  await other.reload();
  await expect(other.locator(".campaign-suggestion")).toHaveCount(2);
  expect(calls).toBe(2);
});

test("a demo reset clears every saved flow and keeps paid contact details", async ({ page }) => {
  const person = { id: "instagram:reset.one", name: "Reset One", handle: "reset.one", platform: "instagram", followers: 42000, engagement: 3.7, verified: true, bio: "Skincare", location: null, profileUrl: null, photoUrl: null };
  await page.route("**/api/creator-lookup/**", (route) =>
    route.fulfill({ status: 503, json: { code: "unavailable", error: "Offline" } }),
  );
  await page.route("**/api/creator-lookup/search", (route) =>
    route.fulfill({ json: { creators: [person], total: 1, nextOffset: null, usage: { freeCreatorsLeft: 60, creditsCharged: 0 } } }),
  );
  await page.route("**/api/creator-lookup/posts", (route) =>
    route.fulfill({ json: { metrics: null, posts: [], source: "db" } }),
  );
  await page.route("**/api/creator-lookup/analysis", (route) => route.fulfill({ json: captions({ grwm: 4 }) }));
  await page.route("**/api/creator-matching", (route) => route.fulfill({ json: result }));
  const stored = () =>
    page.evaluate(() => {
      const read = (key: string) => JSON.parse(localStorage.getItem(key) ?? "{}");
      const profiles = read("dubme-creator-profiles-v1");
      const size = (value?: object) => Object.keys(value ?? {}).length;
      return {
        searches: size(read("dubme-discovery-v1").snapshots),
        suggestions: size(read("dubme-matching-v1")),
        posts: size(profiles.posts),
        analyses: size(profiles.analyses),
        contacts: size(profiles.contacts),
        drafts: Object.keys(sessionStorage).filter((key) => key.startsWith("dubme-draft-v1:") && key.includes("last-search")).length,
      };
    });
  await page.goto("/creators");
  await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
  await page.getByRole("button", { name: "Search creators", exact: true }).click();
  await expect(page.locator(".creator-card", { hasText: "Reset One" })).toBeVisible();
  await page.goto("/creators/" + encodeURIComponent(person.id));
  await expect.poll(async () => (await stored()).analyses).toBe(1);
  await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem("dubme-creator-profiles-v1")!);
    store.contacts["instagram:reset.one"] = { fullName: "Reset One", email: "one@example.com", savedAt: Date.now() };
    localStorage.setItem("dubme-creator-profiles-v1", JSON.stringify(store));
  });
  await goToCreators(page);
  await page.getByRole("button", { name: "Suggest creators", exact: true }).click();
  await expect(page.locator(".campaign-suggestion")).toHaveCount(2);
  expect(await stored()).toEqual({ searches: 1, suggestions: 1, posts: 1, analyses: 1, contacts: 1, drafts: 1 });

  await page.getByRole("button", { name: "Presentation guide" }).click();
  await page.getByRole("button", { name: "Reset presentation data" }).click();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page).toHaveURL("/");
  expect(await stored()).toEqual({ searches: 0, suggestions: 0, posts: 0, analyses: 0, contacts: 1, drafts: 0 });
  await page.goto("/creators");
  await expect(page.locator(".creator-card").first()).toBeVisible();
  await expect(page.locator(".creator-card", { hasText: "Reset One" })).toHaveCount(0);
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
