import { expect, test } from "@playwright/test";

// Runs while featureFlags.cosnovaPresentation is true (see playwright.config.ts).
const brands = [
  { id: "essence", option: "essence Make beauty fun", title: "Make beauty fun.", counts: { products: 6, campaigns: 7 } },
  { id: "catrice", option: "Catrice Own your magic", title: "Own your magic.", counts: { products: 5, campaigns: 6 } },
  { id: "inao", option: "INAO by essence", title: "Feel good first.", counts: { products: 4, campaigns: 5 } },
];

test.beforeEach(async ({ page }) => {
  await page.route("**/api/creator-lookup/**", (route) =>
    route.fulfill({
      status: 503,
      json: { code: "unavailable", error: "Offline" },
    }),
  );
});

test("each brand has its own hero, products and campaigns in one shared theme", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Cosnova home" })).toBeVisible();
  const menu = page.locator(".workspace-switch");
  for (const brand of brands) {
    await menu.click();
    const options = page.locator(".workspace-popover button");
    await expect(options).toHaveCount(3);
    await page
      .locator(".workspace-popover")
      .getByRole("button", { name: brand.option, exact: true })
      .click();
    await expect(page.locator(".app")).toHaveClass(/theme-ritual/);
    await expect(
      page.getByRole("heading", { name: brand.title }),
    ).toBeVisible();

    for (const [path, card] of [
      ["/", ".campaign-card"],
      ["/products", "main img"],
      ["/campaigns", "main img"],
      ["/intelligence", "main img"],
    ]) {
      await page.locator(`.sidebar a[href="${path}"]:not(.brand)`).click();
      // A finished navigation closes the brand menu, so wait for it before going on.
      await expect(page).toHaveURL(path);
      await expect(page.locator(card).first()).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect
        .poll(() =>
          page
            .locator("img")
            .evaluateAll((images) =>
              (images as HTMLImageElement[])
                .filter((img) => !img.complete || !img.naturalWidth)
                .map((img) => img.src),
            ),
        )
        .toEqual([]);
    }
    const counts = await page.evaluate((id) => {
      const state = JSON.parse(
        localStorage.getItem("dubme-workspace-cosnova-v4")!,
      );
      return {
        products: state.tenants.find((t: { id: string }) => t.id === id)
          .products.length,
        campaigns: state.campaigns.filter(
          (c: { tenantId: string }) => c.tenantId === id,
        ).length,
      };
    }, brand.id);
    expect(counts).toEqual(brand.counts);
  }
});

test("a personality change applies to every brand and the original workspace data stays untouched", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("dubme-workspace-v3", "original"),
  );
  await page.goto("/settings?tab=appearance");
  await page.getByRole("button", { name: /^Atelier/ }).click();
  await expect(page.locator(".app")).toHaveClass(/theme-atelier/);
  await page.locator(".workspace-switch").click();
  await page.locator(".workspace-popover button").nth(1).click();
  await expect(
    page.getByRole("heading", { name: "Own your magic." }),
  ).toBeVisible();
  await expect(page.locator(".app")).toHaveClass(/theme-atelier/);
  expect(
    await page.evaluate(() => localStorage.getItem("dubme-workspace-v3")),
  ).toBe("original");
});

test("every page stays within the viewport on desktop and mobile", async ({
  page,
}) => {
  for (const width of [1440, 1100, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/",
      "/campaigns",
      "/campaigns/essence-juicy-season",
      "/campaigns/essence-jelly-bouncy",
      "/products",
      "/content",
      "/payments",
      "/creator",
    ]) {
      await page.goto(path);
      await expect(page.locator(".app:not(.app-skeleton)")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
        `${path} at ${width}px`,
      ).toBeLessThanOrEqual(0);
    }
  }
});

test("found creators are labelled as real without naming the data source or the cache", async ({ page }) => {
  await page.route("**/api/creator-lookup/search", (route) =>
    route.fulfill({
      json: {
        creators: [
          {
            id: "instagram:sample.one",
            name: "Sample One",
            handle: "sample.one",
            platform: "instagram",
            followers: 42000,
            engagement: 3.7,
            verified: true,
            bio: "Skincare in everyday life",
            location: "Berlin, Germany",
            profileUrl: null,
            photoUrl: "/images/creator-maya.jpg",
          },
        ],
        total: 1,
        nextOffset: null,
        usage: { freeCreatorsLeft: 60, creditsCharged: 0 },
      },
    }),
  );
  const main = page.locator("main");
  const clean = async () => {
    await expect(page.locator("body")).not.toContainText(/creator\s*lookup/i);
    await expect(main).not.toContainText(/saved in this browser|saved discovery|live discovery/i);
  };
  await page.goto("/creators");
  await expect(main.getByText("Demo profile").first()).toBeVisible();
  await clean();
  // Twice: the second search comes from the browser cache and must look the same.
  for (const visit of [1, 2]) {
    await page.goto("/creators");
    await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
    await page.getByRole("button", { name: "Search creators", exact: true }).click();
    await expect(page.locator(".creator-source-lookup"), `visit ${visit}`).toHaveText("Real creator");
    await clean();
  }
  await page.screenshot({ path: "/private/tmp/dubme-creators-real.png" });
  await page.getByRole("button", { name: "View Sample One" }).click();
  await expect(page.getByRole("dialog").getByText("Real creator")).toBeVisible();
  await clean();
  await page.goto("/creators/" + encodeURIComponent("instagram:sample.one"));
  await expect(main.getByText("Real creator", { exact: true })).toBeVisible();
  await clean();
});

test("a public campaign shows its sources and never an invented budget or workflow", async ({
  page,
}) => {
  await page.goto("/campaigns");
  await page.getByRole("combobox", { name: "Campaign type" }).click();
  await page.getByRole("option", { name: "Public" }).click();
  const cards = page.locator(".campaign-card");
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) await expect(card).not.toContainText("€0");
  await cards.filter({ hasText: "JELLY vs. BOUNCY" }).click();
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("JELLY vs. BOUNCY");
  await expect(main.getByText("Not disclosed")).toBeVisible();
  await expect(main).not.toContainText("€0");
  await expect(main.getByRole("link", { name: "cosnova annual results 2025" })).toHaveAttribute(
    "href",
    "https://www.cosnova.com/en/news/annual-results-2025",
  );
  await expect(main.getByRole("button", { name: "Outreach" })).toHaveCount(0);
  await page.goto("/campaigns/essence-milky-reactions");
  await expect(main.getByText("not from cosnova")).toBeVisible();
});

test("the brand menu closes with Escape and with a click outside", async ({
  page,
}) => {
  await page.goto("/");
  const brandSwitch = page.locator(".workspace-switch");
  const menu = page.locator(".workspace-popover");
  await brandSwitch.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(brandSwitch).toBeFocused();
  await brandSwitch.click();
  await expect(menu).toBeVisible();
  await page.locator(".topbar").click({ position: { x: 300, y: 5 } });
  await expect(menu).toHaveCount(0);
});
