import { selectOption } from "./select-helper";
import { test, expect, type Page } from "@playwright/test";
const errors: string[] = [];
async function ready(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator(".app-skeleton")).toHaveCount(0);
}
async function snapshot(page: Page) {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem("dubme-workspace-v3") || "{}"),
  );
}
async function creatorCampaign(page: Page, title: string) {
  await ready(page, "/creator");
  await page
    .getByRole("button")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) })
    .click();
}
async function stage(page: Page, id: string, creator = "maya") {
  return (await snapshot(page)).campaigns
    .find((c: { id: string }) => c.id === id)
    .participants.find((p: { creatorId: string }) => p.creatorId === creator)
    .stage;
}
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

test("all pages render, all images load, responsive layouts remain within the viewport", async ({
  page,
}) => {
  await page.route("**/api/creator-lookup/search", async (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ creators: [], total: 0, nextOffset: null, usage: { freeCreatorsLeft: 75, creditsCharged: 0 } }),
    }),
  );
  for (const path of [
    "/",
    "/intelligence",
    "/products",
    "/creators",
    "/campaigns",
    "/campaigns/daily-rituals",
    "/campaigns/new",
    "/inbox",
    "/content",
    "/payments",
    "/agents",
    "/settings",
    "/creator",
    "/creator/join",
    "/onboarding",
  ]) {
    await ready(page, path);
    await expect(page.locator("h1,h2").first()).toBeVisible();
    if (path === "/creators")
      await expect(
        page.getByRole("heading", { name: "Find your kind of people." }),
      ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            [...document.images].filter(
              (i) => i.offsetParent !== null && !i.complete,
            ).length,
        ),
      )
      .toBe(0);
    expect(
      await page.evaluate(() =>
        [...document.images]
          .filter((i) => i.offsetParent !== null && i.naturalWidth === 0)
          .map((i) => i.src),
      ),
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      path,
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/",
    "/products",
    "/creators",
    "/campaigns/new",
    "/campaigns/daily-rituals",
    "/inbox",
    "/content",
    "/payments",
    "/settings",
    "/creator",
    "/onboarding",
  ]) {
    await ready(page, path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      `mobile ${path}`,
    ).toBe(true);
  }
  await page.screenshot({
    path: "/private/tmp/dubme-onboarding-mobile.png",
    fullPage: true,
  });
  await ready(page, "/creators");
  await expect
    .poll(() =>
      page
        .locator(".sidebar")
        .evaluate((el) => el.getBoundingClientRect().right),
    )
    .toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.locator(".sidebar")).toHaveClass(/mobile-open/);
  await page
    .locator(".sidebar")
    .getByRole("link", { name: "Campaigns", exact: true })
    .click();
  await expect(page).toHaveURL(/\/campaigns$/);
  await expect(page.locator(".sidebar")).not.toHaveClass(/mobile-open/);
});

test("fixed campaign progresses from AI brief to outreach, contract, revision, real upload, publication and payment", async ({
  page,
}) => {
  await ready(page, "/campaigns/new");
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("The presentation edit");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Generate brief", exact: true })
    .click();
  await expect(
    page.getByLabel("Creative brief", { exact: true }),
  ).toContainText("Daily Glow Serum");
  await page.getByRole("button", { name: "Approve brief & continue" }).click();
  await page.getByRole("button", { name: "Find matches", exact: true }).click();
  await expect(page.locator(".wizard-creator input:checked")).toHaveCount(3);
  // Keep Maya as the one collaborator so the entire campaign can finish in this test.
  const inputs = page.locator(".wizard-creator");
  for (let i = 0; i < (await inputs.count()); i++) {
    const row = inputs.nth(i);
    if (!(await row.innerText()).includes("Maya Chen"))
      await row.locator("input").uncheck();
  }
  await page
    .getByRole("button", { name: "Approve shortlist", exact: true })
    .click();
  await page.getByRole("checkbox", { name: /I approve this brief/ }).check();
  await page
    .getByRole("button", { name: "Create campaign", exact: true })
    .click();
  await expect(page).toHaveURL(/\/campaigns\/(?!new).+/);
  const id = page.url().split("/").at(-1)!;
  await page.getByRole("button", { name: "Outreach", exact: true }).click();
  await page
    .getByRole("button", { name: "Draft a personal invitation" })
    .click();
  await expect(page.locator("#outreach-draft")).toHaveValue(
    /Hi \{\{first_name\}\}/,
  );
  await page.getByRole("button", { name: "Review invitations" }).click();
  await expect(
    page.getByRole("dialog").getByText("Hi Maya,", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Approve terms & send 1 invitations" })
    .click();
  await expect.poll(() => stage(page, id)).toBe("invited");
  await creatorCampaign(page, "The presentation edit");
  await page.getByRole("button", { name: "Accept invitation" }).click();
  await page.getByLabel("Your full name", { exact: true }).fill("Maya Chen");
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Confirm agreement & continue" })
    .click();
  await page
    .getByRole("button", { name: "Help me get started", exact: true })
    .click();
  await expect(page.getByLabel("Your campaign script")).toHaveValue(
    /Daily Glow Serum/,
  );
  await page
    .getByRole("button", { name: "Check my script", exact: true })
    .click();
  await expect(
    page.getByText("Looking good. Your story is aligned."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Send for brand review" }).click();
  await expect.poll(() => stage(page, id)).toBe("script_review");
  await page.getByRole("button", { name: "Open brand review" }).click();
  await page
    .getByLabel("A note for your creator")
    .fill(
      "Please make the opening more personal and show the texture in natural light.",
    );
  await page
    .getByRole("button", { name: "Request changes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Send feedback", exact: true })
    .click();
  await expect.poll(() => stage(page, id)).toBe("script_revision");
  await creatorCampaign(page, "The presentation edit");
  await expect(
    page
      .getByText("Please make the opening more personal", { exact: false })
      .first(),
  ).toBeVisible();
  const script = page.getByLabel("Your campaign script");
  await script.fill(
    (await script.inputValue()) +
      "\nMy personal morning starts with this quiet moment in natural light.",
  );
  await page
    .getByRole("button", { name: "Resubmit script", exact: true })
    .click();
  await page.getByRole("button", { name: "Open brand review" }).click();
  await page
    .getByRole("button", { name: "Run script check", exact: true })
    .click();
  await expect(page.getByText("5/5")).toBeVisible();
  await page
    .getByRole("button", { name: "Approve script", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm approval", exact: true })
    .click();
  await expect.poll(() => stage(page, id)).toBe("content");
  await creatorCampaign(page, "The presentation edit");
  await page
    .locator("input[type=file]")
    .setInputFiles("public/images/campaign-serum.jpg");
  await expect(
    page.getByRole("heading", { name: "campaign-serum.jpg" }),
  ).toBeVisible();
  await page.reload();
  // Reload retains the open collaboration instead of returning to the list.
  await expect(page).toHaveURL(new RegExp(`campaign=${id}`));
  await expect(page.locator(".uploaded-content img")).toHaveAttribute(
    "src",
    /^blob:/,
  );
  await page
    .getByRole("button", { name: "Send content for review", exact: true })
    .click();
  await page.getByRole("button", { name: "Open brand review" }).click();
  await page
    .getByRole("button", { name: "Run content check", exact: true })
    .click();
  await expect(page.getByText("5/5")).toBeVisible();
  await page
    .getByRole("button", { name: "Approve content", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm approval", exact: true })
    .click();
  await expect.poll(() => stage(page, id)).toBe("publish");
  await creatorCampaign(page, "The presentation edit");
  await page
    .getByLabel("Published content link", { exact: true })
    .fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Share published link" }).click();
  await expect(
    page.getByText("Add a valid HTTPS post link", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Use a sample post link" }).click();
  await page.getByRole("button", { name: "Share published link" }).click();
  await page.getByRole("button", { name: "Fill with sample details" }).click();
  await page.getByRole("button", { name: "Submit payment details" }).click();
  await page.getByRole("link", { name: "Open brand payments" }).click();
  const row = page
    .getByRole("row")
    .filter({ hasText: "The presentation edit" });
  await row.getByRole("button", { name: "Review & pay" }).click();
  await page
    .getByRole("button", { name: "Approve demo payment", exact: true })
    .click();
  await expect.poll(() => stage(page, id)).toBe("paid");
  await creatorCampaign(page, "The presentation edit");
  await expect(
    page.getByRole("heading", { name: "Good work. A clear finish." }),
  ).toBeVisible();
  await ready(page, "/campaigns/" + id);
  await selectOption(page.getByLabel("Campaign actions"), "Completed");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await page.reload();
  await expect(
    page
      .locator(".campaign-detail-head")
      .getByText("Completed", { exact: true }),
  ).toBeVisible();
  expect(
    (await snapshot(page)).campaigns.find((c: { id: string }) => c.id === id)
      .reach,
  ).toBeGreaterThan(0);
});

test("UGC delivery skips public publication and is reflected in the creator wallet", async ({
  page,
}) => {
  await ready(page, "/creator");
  await selectOption(page.getByLabel("Preview as creator"), "amira");
  await page
    .getByRole("button")
    .filter({
      has: page.getByRole("heading", { name: "A softer kind of winter" }),
    })
    .click();
  await page.getByRole("button", { name: "Or use demo content" }).click();
  await page.getByRole("button", { name: "Send content for review" }).click();
  await page.getByRole("button", { name: "Open brand review" }).click();
  await page.getByRole("button", { name: "Run content check" }).click();
  await expect(page.getByText("5/5")).toBeVisible();
  await page
    .getByRole("button", { name: "Approve content", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirm approval" }).click();
  await expect
    .poll(() => stage(page, "winter-glow", "amira"))
    .toBe("published");
  await creatorCampaign(page, "A softer kind of winter");
  await expect(
    page.getByRole("heading", { name: "You made something good." }),
  ).toBeVisible();
  await expect(page.getByLabel("Published content link")).toHaveCount(0);
  await page.getByRole("button", { name: "Fill with sample details" }).click();
  await page.getByRole("button", { name: "Submit payment details" }).click();
  await page
    .getByRole("button", { name: "All collaborations", exact: true })
    .click();
  await page.getByRole("button", { name: "My payments", exact: true }).click();
  await expect(
    page
      .locator(".creator-payment-row")
      .getByText("Awaiting brand payment", { exact: true }),
  ).toBeVisible();
});

test("tenant isolation, theme persistence, employee permissions and agent pause", async ({
  page,
}) => {
  await ready(page, "/settings?tab=appearance");
  await expect(page.locator(".app")).toHaveClass(/theme-essential/);
  await page.getByRole("button", { name: /^Kinetic/ }).click();
  await expect(page.locator(".app")).toHaveClass(/theme-kinetic/);
  await page.reload();
  await expect(page.locator(".app")).toHaveClass(/theme-kinetic/);
  await page.locator(".workspace-switch").click();
  await page
    .locator(".workspace-popover")
    .getByRole("button", { name: /North Studio/ })
    .click();
  await expect(page.locator(".app")).toHaveClass(/theme-circuit/);
  await expect(
    page.getByRole("heading", { name: "Everyday sound, considered" }),
  ).toBeVisible();
  await expect(
    page.getByText("The daily rituals edit", { exact: true }),
  ).toHaveCount(0);
  await ready(page, "/campaigns/daily-rituals");
  await expect(
    page.getByRole("heading", {
      name: "This campaign isn’t in your workspace.",
    }),
  ).toBeVisible();
  await page.locator(".workspace-switch").click();
  await page
    .locator(".workspace-popover")
    .getByRole("button", { name: /Aurelia/ })
    .click();
  await page.getByRole("button", { name: "Switch demo role" }).click();
  await page.getByRole("button", { name: "Julia Kim Viewer" }).click();
  await expect(page.locator(".readonly-banner")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Create campaign", exact: true }),
  ).toHaveCount(0);
  await ready(page, "/campaigns/new");
  await expect(
    page.getByRole("heading", { name: "A little help from your team." }),
  ).toBeVisible();
  await ready(page, "/payments");
  await expect(
    page.getByRole("button", { name: "Review & pay" }).first(),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Switch demo role" }).click();
  await page.getByRole("button", { name: "Marc Weber Finance" }).click();
  await ready(page, "/payments");
  await expect(
    page.getByRole("button", { name: "Review & pay" }).first(),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Switch demo role" }).click();
  await page.getByRole("button", { name: "Alex Morgan Owner" }).click();
  await ready(page, "/agents");
  await page
    .getByRole("switch", { name: "Market intelligence enabled" })
    .click();
  await ready(page, "/intelligence");
  const before = (await snapshot(page)).tenants[0].credits;
  await page.getByRole("button", { name: "Analyze opportunity" }).click();
  await expect(
    page
      .getByRole("status")
      .getByText("This agent is paused.", { exact: false }),
  ).toBeVisible();
  expect((await snapshot(page)).tenants[0].credits).toBe(before);
  // Opening a collaboration from the wallet must use that brand's AI context.
  await page.locator(".workspace-switch").click();
  await page
    .locator(".workspace-popover")
    .getByRole("button", { name: /North Studio/ })
    .click();
  await ready(page, "/creator");
  await selectOption(page.getByLabel("Preview as creator"), "sofia");
  await page.getByRole("button", { name: "My payments", exact: true }).click();
  await page
    .locator(".creator-payment-row")
    .filter({ hasText: "The daily rituals edit" })
    .getByRole("button", { name: "View", exact: true })
    .click();
  expect((await snapshot(page)).activeTenant).toBe("aurelia");
});

test("creator filters and search, team custom permissions, new tenant subscription and empty state", async ({
  page,
}) => {
  await page.route("**/api/creator-lookup/search", async (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ creators: [{ id: "instagram:maya", name: "Maya Chen", handle: "maya", platform: "instagram", followers: 186000, engagement: 5.8, bio: "Skincare", location: "London, United Kingdom", profileUrl: null, photoUrl: null }], total: 1, nextOffset: null, usage: { freeCreatorsLeft: 65, creditsCharged: 0 } }) }));
  await ready(page, "/creators");
  await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
  await page.getByRole("button", { name: "Search creators", exact: true }).click();
  await expect(page.locator(".creator-card")).toHaveCount(1);
  await expect(page.locator(".creator-name")).toHaveText("Maya Chen");
  await ready(page, "/settings?tab=team");
  await page.getByRole("button", { name: "Add team member" }).click();
  await page
    .getByLabel("Full name", { exact: true })
    .fill("Presentation Reviewer");
  await page
    .getByLabel("Work email", { exact: true })
    .fill("reviewer@example.com");
  await selectOption(page.getByLabel("Role preset"), "Reviewer");
  await page.getByRole("button", { name: "Save team member" }).click();
  await expect(
    page.getByRole("row").filter({ hasText: "Presentation Reviewer" }),
  ).toContainText("reviews");
  await ready(page, "/onboarding");
  await page.getByLabel("Your full name").fill("Demo Owner");
  await page.getByLabel("Work email").fill("owner@example.com");
  await page.getByLabel("Brand name", { exact: true }).fill("Lumen Test");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: /^Kinetic/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: /Scale 30 seats/ }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create my workspace" }).click();
  await expect(page).toHaveURL(/\/products/);
  const state = await snapshot(page);
  const t = state.tenants.find(
    (t: { id: string }) => t.id === state.activeTenant,
  );
  expect(t.name).toBe("Lumen Test");
  expect(t.plan).toBe("Scale");
  expect(t.theme).toBe("kinetic");
  expect(
    state.campaigns.filter((c: { tenantId: string }) => c.tenantId === t.id),
  ).toHaveLength(0);
  await ready(page, "/campaigns/new");
  await expect(
    page.getByRole("heading", {
      name: "Every campaign starts with a product.",
    }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Add your first product" }).click();
  await page.getByRole("button", { name: "Add product" }).click();
  await page.getByLabel("Product name", { exact: true }).fill("First Product");
  await page.getByLabel("Retail price (EUR)").fill("25");
  await page
    .getByLabel("Product facts & approved claims")
    .fill("An everyday essential with a lightweight feel.");
  await page.getByRole("button", { name: "Save product" }).click();
  await expect(page.getByText("First Product", { exact: true })).toBeVisible();
  await ready(page, "/campaigns/new");
  await expect(page.getByRole("combobox", { name: "Featured product", exact: true })).toHaveText("First Product");
});

test("approved rules change script checks; paused invitations, declines and presentation reset stay consistent", async ({
  page,
}) => {
  await ready(page, "/agents");
  await page.getByRole("button", { name: "Learning & rules" }).click();
  await page
    .getByLabel("Decision reason")
    .fill("Keep product claims grounded in personal experience.");
  await page.getByRole("button", { name: "Approve rule", exact: true }).click();
  await expect(page.getByText("Version 1.2 · Aurelia")).toBeVisible();
  await ready(page, "/content?campaign=daily-rituals&creator=maya");
  await page.getByRole("button", { name: "Run script check" }).click();
  await expect(
    page.getByText("Personal-experience wording · rule v1.2"),
  ).toBeVisible();
  await expect(page.locator(".review-checks > div")).toHaveCount(6);

  await ready(page, "/campaigns/winter-glow");
  await selectOption(page.getByLabel("Campaign actions"), "Paused");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await creatorCampaign(page, "A softer kind of winter");
  await expect(
    page.getByRole("button", { name: "Accept invitation" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Not this time" }),
  ).toBeDisabled();
  expect(await stage(page, "winter-glow")).toBe("invited");
  await ready(page, "/campaigns/winter-glow");
  await selectOption(page.getByLabel("Campaign actions"), "Active");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await creatorCampaign(page, "A softer kind of winter");
  await page.getByRole("button", { name: "Not this time" }).click();
  await page
    .getByLabel("A note for the brand (optional)")
    .fill("The timing does not work for me this month.");
  await page.getByRole("button", { name: "Decline invitation" }).click();
  expect(await stage(page, "winter-glow")).toBe("declined");
  await ready(page, "/inbox");
  await expect(
    page
      .getByText("The timing does not work for me this month.", { exact: true })
      .first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Presentation guide" }).click();
  await page.getByRole("button", { name: "Reset presentation data" }).click();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  const clean = await snapshot(page);
  expect(clean.tenants[0].ruleVersion).toBe(1);
  expect(clean.tenants[0].credits).toBe(1240);
  expect(await stage(page, "winter-glow")).toBe("invited");
});
