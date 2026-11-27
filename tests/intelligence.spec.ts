import { selectOption } from "./select-helper";
import { test, expect } from "@playwright/test";
import {
  analyzeOpportunity,
  catalogueComparison,
} from "../src/lib/intelligence";
import { initialState } from "../src/lib/model";

test("opportunities use product attributes, actual rankings and market coverage", () => {
  const tenant = initialState().tenants[0];
  const [serum, cream, cleanser] = tenant.products;
  const first = analyzeOpportunity(tenant, serum, "United Kingdom");
  const second = analyzeOpportunity(tenant, cream, "Germany");
  const third = analyzeOpportunity(tenant, cleanser, "Germany");
  expect(first.title).not.toBe(second.title);
  expect(second.title).not.toBe(third.title);
  expect(first.creatorIds).toEqual(["hana", "maya"]);
  expect(second.creatorIds).toEqual(["amira", "sofia"]);
  expect(second.signal).toBe("+22%");
  expect(second.comparison).toContain("Rank 2 of 3");
  expect(analyzeOpportunity(tenant, cream, "United Kingdom").signal).toBe(
    second.signal,
  );
  const missing = analyzeOpportunity(tenant, { ...cream, trend: 0 }, "Türkiye");
  expect(missing.coverage).toBe("Limited evidence");
  expect(missing.signal).toBe("Not measured");
  expect(missing.creatorIds).toEqual([]);
  expect(missing.recommendation).toContain("Collect an interest baseline");
  expect(
    analyzeOpportunity(tenant, { ...cream, trend: -12 }, "Germany")
      .recommendation,
  ).toContain("declining");
  expect(
    catalogueComparison({ ...tenant, products: [cream] }, cream),
  ).toContain("ranking is not available");
  const tied = { ...cream, trend: serum.trend };
  expect(
    catalogueComparison({ ...tenant, products: [serum, tied] }, tied),
  ).toContain("Joint rank 1");
  for (const brand of initialState().tenants.slice(1)) {
    const result = analyzeOpportunity(
      brand,
      brand.products[0],
      brand.markets[0],
    );
    expect(result.title).not.toBe(first.title);
    expect(result.evidence[1].finding).toContain(brand.knowledge);
  }
});

test("analyzed opportunity reaches an editable, persisted campaign brief", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/intelligence");
  await page.getByRole("button", { name: /Cloud Soft Moisturizer/ }).click();
  await selectOption(page.getByLabel("Plan for a market"), "Germany");
  await page.getByRole("button", { name: "Analyze opportunity" }).click();
  const result = page.locator(".intelligence-main > .ai-result");
  await expect(result).toContainText("Comfort you can show.");
  await expect(result).toContainText("Rank 2 of 3");
  await expect(result).toContainText("Amira Hassan");
  await expect(result).not.toContainText("Maya Chen");
  await page.screenshot({
    path: "/private/tmp/forma-intelligence-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await expect
    .poll(() =>
      page
        .locator(".sidebar")
        .evaluate((el) => el.getBoundingClientRect().right),
    )
    .toBeLessThanOrEqual(0);
  await page.screenshot({
    path: "/private/tmp/forma-intelligence-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Turn this into a campaign" }).click();
  await expect(
    page.getByRole("combobox", { name: "Featured product", exact: true }),
  ).toHaveAttribute("data-value", "cream");
  await expect(
    page.getByRole("combobox", { name: "Target market", exact: true }),
  ).toHaveAttribute("data-value", "Germany");
  // The handoff survives a reload before the campaign is created.
  await page.reload();
  await expect(page.locator(".opportunity-handoff")).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const editor = page.getByLabel("Creative brief", { exact: true });
  await expect(editor).toContainText("WHY THIS PRODUCT, WHY NOW");
  await expect(editor).toContainText("Comfort you can show.");
  await expect(editor).toContainText("Germany");
  await expect(editor).toContainText("Rank 2 of 3");
  await page
    .getByRole("button", { name: "Generate brief", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Generate brief", exact: true }),
  ).toBeEnabled();
  await expect(editor).toContainText("Comfort you can show.");
  await editor.fill(
    (await editor.inputValue()) + "\nBRAND EDIT: Film the evening routine.",
  );
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page).toHaveURL(/\/campaigns\/(?!new).+/);
  const campaignId = page.url().split("/").at(-1);
  await page.reload();
  await page.getByRole("button", { name: "Brief", exact: true }).click();
  await expect(
    page.getByLabel("Campaign brief", { exact: true }),
  ).toContainText("BRAND EDIT");
  await page
    .getByText("The opportunity behind this brief", { exact: true })
    .click();
  await expect(page.locator(".opportunity-evidence")).toContainText(
    "Rank 2 of 3",
  );
  const saved = await page.evaluate((id) => {
    const state = JSON.parse(localStorage.getItem("forma-workspace-v3")!);
    return state.campaigns.find(
      (campaign: { id: string }) => campaign.id === id,
    );
  }, campaignId);
  expect(saved.opportunity.productId).toBe("cream");
  expect(saved.opportunity.market).toBe("Germany");
  expect(saved.briefApproved).toBe(false);
  expect(errors).toEqual([]);
});

test("changing context removes stale reasoning and another tenant cannot use a handoff", async ({
  page,
}) => {
  await page.goto("/intelligence");
  await page.getByRole("button", { name: "Analyze opportunity" }).click();
  await page.getByRole("button", { name: "Turn this into a campaign" }).click();
  await expect(page).toHaveURL(/\/campaigns\/new\?opportunity=/);
  const handoffUrl = page.url();
  await selectOption(
    page.getByRole("combobox", { name: "Featured product", exact: true }),
    "cleanser",
  );
  await expect(page.locator(".opportunity-handoff")).toHaveCount(0);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByLabel("Creative brief", { exact: true })).toHaveValue(
    "",
  );
  await page
    .getByRole("button", { name: "Generate brief", exact: true })
    .click();
  await expect(
    page.getByLabel("Creative brief", { exact: true }),
  ).toContainText("The Gentle Cleanser");
  await expect(
    page.getByLabel("Creative brief", { exact: true }),
  ).not.toContainText("WHY THIS PRODUCT, WHY NOW");
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("forma-workspace-v3")!);
    state.activeTenant = "north";
    localStorage.setItem("forma-workspace-v3", JSON.stringify(state));
  });
  await page.goto(handoffUrl);
  await expect(
    page.getByText(
      "This opportunity is no longer available in this workspace.",
      { exact: false },
    ),
  ).toBeVisible();
  await expect(page.locator(".opportunity-handoff")).toHaveCount(0);
  await expect(page.getByLabel("Campaign name", { exact: true })).toHaveValue(
    "",
  );
});
