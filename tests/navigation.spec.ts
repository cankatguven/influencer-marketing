import { expect, test } from "@playwright/test";
import { selectOption } from "./select-helper";

const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on("pageerror", (error) => errors.push(error.message));
});
test.afterEach(() => expect(errors).toEqual([]));

test("wizard restores steps, edits, selections and reloads without duplicate submission", async ({
  page,
}) => {
  await page.goto("/campaigns");
  await page
    .getByRole("link", { name: "Create campaign", exact: true })
    .click();
  await expect(page).toHaveURL(/flow=/);
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("Navigation demo");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const brief =
    "An authentic morning routine featuring Daily Glow Serum with a product close-up, clear #ad disclosure and a call to discover Aurelia.";
  await page.getByLabel("Creative brief", { exact: true }).fill(brief);
  await page.getByRole("button", { name: "Approve brief & continue" }).click();
  await page
    .locator(".wizard-creator")
    .filter({ hasText: "Maya Chen" })
    .getByRole("checkbox")
    .check();
  await page.goBack();
  await expect(page.getByLabel("Creative brief", { exact: true })).toHaveValue(
    brief,
  );
  await page.goBack();
  await expect(page.getByLabel("Campaign name", { exact: true })).toHaveValue(
    "Navigation demo",
  );
  await page.goForward();
  await page.goForward();
  await expect(page.locator(".wizard-creator input:checked")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".wizard-creator input:checked")).toHaveCount(1);
  await page
    .locator(".sidebar")
    .getByRole("link", { name: "Overview", exact: true })
    .click();
  await expect(page).toHaveURL("/");
  await page.goBack();
  await expect(page.locator(".wizard-creator input:checked")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Approve shortlist", exact: true })
    .click();
  await expect(page.locator(".wizard-creator")).toHaveCount(0);
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Create campaign", exact: true })
    .click();
  await expect(page).toHaveURL(/\/campaigns\/(?!new)[^/?]+$/);
  const destination = page.url();
  await page.goBack();
  await expect(page).toHaveURL(destination);
  const count = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("dubme-workspace-v3")!).campaigns.filter(
        (c: { title: string }) => c.title === "Navigation demo",
      ).length,
  );
  expect(count).toBe(1);
});

test("campaign and settings tabs follow Back/Forward and survive reload", async ({
  page,
}) => {
  await page.goto("/campaigns/daily-rituals");
  await page.getByRole("button", { name: "Brief", exact: true }).click();
  const briefURL = page.url();
  await page.getByRole("button", { name: "Outreach", exact: true }).click();
  await page.goBack();
  await expect(page).toHaveURL(briefURL);
  await expect(
    page.getByRole("button", { name: "Brief", exact: true }),
  ).toHaveClass("active");
  await page.goForward();
  await expect(
    page.getByRole("button", { name: "Outreach", exact: true }),
  ).toHaveClass("active");
  await page.goto("/settings?tab=team");
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page.goBack();
  await expect(
    page.getByRole("button", { name: "Add team member" }),
  ).toBeVisible();
  await page.goForward();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Appearance", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("message drafts stay with their conversation and review deep links follow history", async ({
  page,
}) => {
  await page.goto("/inbox?campaign=daily-rituals&creator=maya");
  const composer = page.getByPlaceholder(
    "A little clarity, a quick check-in, a thoughtful reply…",
  );
  await composer.fill("Maya, here is my unfinished message.");
  await page
    .locator(".conversation-item")
    .filter({ hasText: "Sofia" })
    .first()
    .click();
  await expect(composer).toHaveValue("");
  await composer.fill("A separate draft for Sofia.");
  await page.goBack();
  await expect(composer).toHaveValue("Maya, here is my unfinished message.");
  await page.goForward();
  await expect(composer).toHaveValue("A separate draft for Sofia.");
  await page.reload();
  await expect(composer).toHaveValue("A separate draft for Sofia.");
  await page.goto("/content?campaign=daily-rituals&creator=emma");
  await expect(page.locator(".tab-buttons button.active")).toHaveText(
    "Approved",
  );
  await page.getByRole("button", { name: "Needs review", exact: true }).click();
  await page.goBack();
  await expect(page.locator(".tab-buttons button.active")).toHaveText(
    "Approved",
  );
});

test("creator collaboration, unsent message and onboarding fields survive navigation", async ({
  page,
}) => {
  await page.goto("/creator");
  await expect(page).toHaveURL(/as=maya/);
  await selectOption(page.getByLabel("Preview as creator"), "sofia");
  await expect(page.getByRole("combobox", { name: "Preview as creator" })).toHaveAttribute("data-value", "sofia");
  await page.goBack();
  await expect(page.getByRole("combobox", { name: "Preview as creator" })).toHaveAttribute("data-value", "maya");
  await page
    .getByRole("button")
    .filter({
      has: page.getByRole("heading", {
        name: "The daily rituals edit",
        exact: true,
      }),
    })
    .click();
  await expect(page).toHaveURL(/campaign=daily-rituals/);
  const message = page.getByPlaceholder(
    "Ask about the brief, timing or next steps…",
  );
  await message.fill("Can I film this outdoors?");
  await page.goBack();
  await expect(
    page
      .getByRole("button")
      .filter({
        has: page.getByRole("heading", {
          name: "The daily rituals edit",
          exact: true,
        }),
      }),
  ).toBeVisible();
  await page.goForward();
  await expect(message).toHaveValue("Can I film this outdoors?");
  await page.reload();
  await expect(message).toHaveValue("Can I film this outdoors?");
  await page.goto("/onboarding");
  await page.getByLabel("Your full name").fill("Demo Owner");
  await page.getByLabel("Work email").fill("owner@example.com");
  await page.getByLabel("Brand name", { exact: true }).fill("Back and forth");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.goBack();
  await expect(page.getByLabel("Brand name", { exact: true })).toHaveValue(
    "Back and forth",
  );
  await page.goForward();
  await page.reload();
  await expect(page).toHaveURL(/step=workspace/);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("Work email")).toHaveValue("owner@example.com");
});

test("returning from an opportunity handoff restores the analysis without rerunning AI", async ({
  page,
}) => {
  await page.goto("/intelligence");
  await page.getByRole("button", { name: /Cloud Soft Moisturizer/ }).click();
  await page.getByRole("button", { name: "Analyze opportunity" }).click();
  const result = page.locator(".intelligence-main > .ai-result");
  await expect(result).toContainText("Comfort you can show.");
  const credits = () =>
    page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("dubme-workspace-v3")!).tenants[0]
          .credits,
    );
  const remaining = await credits();
  await page.getByRole("button", { name: "Turn this into a campaign" }).click();
  await expect(page).toHaveURL(/\/campaigns\/new/);
  await page.goBack();
  await expect(result).toContainText("Comfort you can show.");
  await page.reload();
  await expect(result).toContainText("Comfort you can show.");
  expect(await credits()).toBe(remaining);
});

test("fresh campaigns get separate drafts and an empty deep link cannot skip required steps", async ({
  page,
}) => {
  await page.goto("/campaigns/new");
  await expect(page).toHaveURL(/flow=/);
  const first = page.url();
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("Original draft");
  await page.goto("/campaigns/new?step=review");
  await expect(page).toHaveURL(/step=essentials/);
  await expect(page.getByLabel("Campaign name", { exact: true })).toHaveValue(
    "",
  );
  await page
    .getByLabel("Campaign name", { exact: true })
    .fill("Separate draft");
  await page.goto(first);
  await expect(page.getByLabel("Campaign name", { exact: true })).toHaveValue(
    "Original draft",
  );
});
