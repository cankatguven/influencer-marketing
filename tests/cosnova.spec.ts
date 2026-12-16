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
      "/campaigns/essence-juicy-season?tab=Brief",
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

test("only demo creators carry a label, and the data source and cache are never named", async ({ page }) => {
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
    await expect(page.locator("body")).not.toContainText(/real creator/i);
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
    const card = page.locator(".creator-card").filter({ hasText: "Sample One" });
    await expect(card, `visit ${visit}`).toBeVisible();
    await expect(card).not.toContainText("Demo profile");
    await clean();
  }
  await page.screenshot({ path: "/private/tmp/dubme-creators-real.png" });
  await page.getByRole("button", { name: "View Sample One" }).click();
  await expect(page.getByRole("dialog").getByText("@sample.one")).toBeVisible();
  await expect(page.getByRole("dialog")).not.toContainText("Demo profile");
  await clean();
  await page.goto("/creators/" + encodeURIComponent("instagram:sample.one"));
  await expect(main.getByRole("heading", { name: "Sample One" })).toBeVisible();
  await expect(main).not.toContainText("Demo profile");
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

test("every own campaign shows its brief PDF, a brand can replace it, and creators never see it", async ({
  page,
}) => {
  await page.goto("/campaigns");
  await expect(page.locator(".campaign-card").first()).toBeVisible();
  const ids: string[] = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("dubme-workspace-cosnova-v4")!)
      .campaigns.filter((c: { publicInfo?: unknown }) => !c.publicInfo)
      .map((c: { id: string }) => c.id),
  );
  expect(ids).toHaveLength(12);
  for (const id of ids) {
    const pdf = await page.request.get(`/api/briefs/${id}/pdf`);
    expect(pdf.headers()["content-type"], id).toBe("application/pdf");
    expect((await pdf.body()).subarray(0, 5).toString(), id).toBe("%PDF-");
  }
  for (const path of ["essence-jelly-bouncy/pdf", "essence-juicy-season/7", "essence-juicy-season/..%2F..%2F..%2Fpackage.json"])
    expect((await page.request.get(`/api/briefs/${path}`)).status(), path).toBe(404);

  await page.goto("/campaigns/essence-big-lash-energy?tab=Brief");
  const brief = page.getByRole("region", { name: "Brief document" });
  await expect(brief.locator("img")).toHaveCount(9);
  await expect
    .poll(() => brief.locator("img").first().evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await brief.getByRole("button", { name: "Next page" }).click();
  await expect(brief.getByRole("button", { name: "Previous page" })).toBeVisible();

  const input = brief.locator('input[type="file"]');
  await input.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("no") });
  await expect(brief.getByRole("alert")).toHaveText("Choose a PDF file.");
  await input.setInputFiles({ name: "our-brief.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await expect(brief.locator("iframe")).toHaveAttribute("title", "our-brief.pdf");
  await page.reload();
  await expect(brief.locator("iframe")).toHaveAttribute("src", /^blob:/);
  await brief.getByRole("button", { name: "Remove" }).click();
  await expect(brief.locator("img")).toHaveCount(9);

  await page.goto("/creator");
  await expect(page.locator(".app:not(.app-skeleton)")).toBeVisible();
  await expect(page.locator('[src*="/api/briefs/"], [href*="/api/briefs/"]')).toHaveCount(0);
});

test("brief PDFs need the demo login", async ({ browser }) => {
  const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  for (const file of ["pdf", "1"])
    expect((await visitor.request.get(`/api/briefs/essence-big-lash-energy/${file}`)).status()).toBe(401);
  await visitor.close();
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

const blankPdf = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
);

test("a brief PDF uploaded while creating a campaign fills the text and stays attached", async ({ page }) => {
  await page.goto("/campaigns/new");
  await page.getByRole("textbox", { name: "Campaign name" }).fill("Uploaded brief");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Creative brief" });
  const upload = page.getByRole("region", { name: "Upload brief" });
  const input = upload.locator("input[type=file]");
  await editor.fill("My own first notes.");

  await input.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("no") });
  await expect(upload.getByRole("alert")).toContainText("Choose a PDF file.");
  await input.setInputFiles({ name: "broken.pdf", mimeType: "application/pdf", buffer: Buffer.from("no") });
  await expect(upload.getByRole("alert")).toContainText("could not be read");
  await expect(editor).toHaveValue("My own first notes.");

  await input.setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: blankPdf });
  await expect(upload).toContainText("no readable text");
  await expect(editor).toHaveValue("My own first notes.");

  await input.setInputFiles("content/briefs/essence-big-lash-energy/brief.pdf");
  await expect(upload).toContainText("9 pages");
  await expect(upload).toContainText("Creators will see the text below");
  await expect(editor).toHaveValue(/What success looks like\nGrow awareness, consideration and trial/);
  await expect(editor).toHaveValue(/Nano 20\nMicro 15/);
  // The footer on every page is left out.
  await expect(editor).not.toHaveValue(/ILLUSTRATIVE SAMPLE/);

  await upload.getByRole("button", { name: "Restore my previous text" }).click();
  await expect(editor).toHaveValue("My own first notes.");
  await input.setInputFiles("content/briefs/essence-big-lash-energy/brief.pdf");
  await expect(editor).toHaveValue(/Nano 20/);

  // A reload keeps the draft, and a saved campaign shows the PDF on its Brief tab.
  await page.reload();
  await expect(upload).toContainText("brief.pdf");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: "Uploaded brief" })).toBeVisible();
  await page.goto(`${new URL(page.url()).pathname}?tab=Brief`);
  await expect(page.getByRole("region", { name: "Brief document" }).locator("iframe")).toHaveAttribute("title", "brief.pdf");
});

test("content review links to the campaign", async ({ page }) => {
  await page.goto("/content?tab=Needs+review");
  await expect(page.getByRole("link", { name: "View campaign" })).toHaveCount(0);
  await page.getByRole("link", { name: "Open campaign Juicy all day" }).click();
  await expect(page).toHaveURL(/\/campaigns\/essence-juicy-season/);
  await page.goto("/content?tab=Needs+review&campaignFilter=essence-big-lash-energy");
  await page.getByRole("link", { name: "View campaign" }).click();
  await expect(page).toHaveURL(/\/campaigns\/essence-big-lash-energy/);
});
