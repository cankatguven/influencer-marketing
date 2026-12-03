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
        minFollowers: 10000,
        maxFollowers: 500000,
      },
      result: { ...result(0, 1, 922), nextOffset: null },
      savedAt: Date.now() - 24 * 60 * 60 * 1000,
    },
  );
}

test("saved live profiles survive migration, reload and presentation reset; shortlist and campaign still work", async ({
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
  await selectOption(page.getByLabel("Market filter"), "United Kingdom");
  await page
    .getByRole("button", { name: "Search creators", exact: true })
    .click();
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
  await page.getByLabel("Agreed fee for Sample Creator").fill("1500");
  await page.getByRole("button", { name: "Approve shortlist" }).click();
  await expect(page.locator(".recipient-list")).toContainText("Sample Creator");
  await page.getByRole("button", { name: "Presentation guide" }).click();
  await page.getByRole("button", { name: "Reset presentation data" }).click();
  await page.getByRole("button", { name: "Reset demo", exact: true }).click();
  await page.goto("/creators");
  await expect(card).toHaveCount(0);
  await input.fill("skincare");
  await selectOption(page.getByLabel("Market filter"), "United Kingdom");
  await page
    .getByRole("button", { name: "Search creators", exact: true })
    .click();
  await expect(card).toBeVisible();
  expect(requests).toBe(0);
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
  expect(requests).toBe(0);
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
    "Live discovery is paused",
  );
  await expect(cards).toHaveCount(56);
  await expect(page.locator(".creators-grid")).toHaveCount(1);
  await expect(page.locator(".creator-source-lookup")).toHaveCount(40);
  await expect(page.locator(".creator-source-demo")).toHaveCount(16);
  expect(
    await page
      .locator(".discovery-notice")
      .evaluate((el) => el.previousElementSibling?.className),
  ).toBe("creators-grid");
  expect(requests.map((r) => r.offset)).toEqual([0, 10, 20, 30, 40]);
  await page.getByRole("button", { name: "Try live again" }).click();
  await expect(cards).toHaveCount(56);
  expect(requests).toHaveLength(5);
  await page.goto("/creators");
  await expect(cards).toHaveCount(12);
  expect(requests).toHaveLength(5);
  await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
  await page
    .getByRole("button", { name: "Search creators", exact: true })
    .click();
  await expect(page.locator(".creator-source-lookup")).toHaveCount(12);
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
    "Live discovery is paused",
  );
  await page.getByRole("button", { name: "Try live again" }).click();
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
