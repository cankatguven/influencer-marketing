import { stageLabel } from "../src/domain/config";
import type { Stage } from "../src/domain/types";
import { reviewScript } from "../src/domain/workflow";
import { assistantFor, draftScript } from "../src/features/creator/assistant-answers";
import type { ContentFile } from "../src/features/creator/creator-feedback";
import { creatorBriefFor } from "../src/features/creator/creator-brief";
import { initialState } from "../src/data/seed";
import { summarizeBrief } from "../src/features/campaigns/brief-summary";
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
  await expect(page.getByRole("option")).toHaveText(["All types", "Fixed", "Performance", "UGC"]);
  const cards = page.locator(".campaign-card");
  await page.getByRole("option", { name: "Performance" }).click();
  await expect(cards).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "No performance campaigns yet." })).toBeVisible();
  await page.getByRole("button", { name: "Show all types" }).click();
  await page.getByRole("combobox", { name: "Campaign type" }).click();
  await page.getByRole("option", { name: "Fixed" }).click();
  // Campaigns the brand ran itself count as fixed; "public" is not a campaign type.
  await expect(cards.filter({ hasText: /With / })).toHaveCount(3);
  await expect(page.locator("main")).not.toContainText(/public campaign/i);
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

test("a performance campaign runs from its creation to the creator's agreement", async ({ page }) => {
  // A workspace saved before Performance existed is offered it as well.
  await page.goto("/campaigns");
  await expect(page.locator(".campaign-card").first()).toBeVisible();
  await page.evaluate(() => {
    const key = "dubme-workspace-cosnova-v4";
    const state = JSON.parse(localStorage.getItem(key)!);
    for (const tenant of state.tenants) {
      tenant.types = ["Fixed", "UGC"];
      delete tenant.formatsRevision;
    }
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.goto("/campaigns/new");
  await page.getByLabel("Campaign name").fill("Lash sale");
  await expect(page.getByLabel("Commission on sales (%)")).toHaveCount(0);
  await page.getByRole("button", { name: /Performance partnership/ }).click();
  const commission = page.getByLabel("Commission on sales (%)");
  await commission.fill("80");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "between 1% and 50%" })).toBeVisible();
  await commission.fill("12");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Generate brief" }).click();
  await expect(page.getByLabel("Creative brief")).toHaveValue(/objective is sales/);
  await page.getByRole("button", { name: /Approve brief/ }).click();
  await page.getByRole("checkbox", { name: "Select Sofia Laurent" }).check();
  await page.getByRole("button", { name: "Approve shortlist" }).click();
  await expect(page.getByRole("region", { name: "Campaign", exact: true })).toContainText("12% of confirmed sales");
  await page.getByRole("checkbox", { name: /I approve this brief/ }).check();
  await page.getByRole("button", { name: "Create campaign" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lash sale" })).toBeVisible();
  await expect(page.locator(".detail-meta")).toContainText("Performance campaign · 12% commission");

  await page.getByRole("button", { name: "Outreach", exact: true }).click();
  await page.getByRole("button", { name: /Write with AI|Personalize|Draft|Generate/ }).first().click();
  await expect(page.locator(".outreach-layout textarea")).toHaveValue(/plus 12% commission/);
  await page.getByRole("button", { name: /Preview|Review/ }).click();
  await page.getByRole("button", { name: /Approve terms & send/ }).click();
  const id = new URL(page.url()).pathname.split("/").pop();
  await page.goto(`/creator?as=sofia&campaign=${id}`);
  await expect(page.locator(".invitation-terms")).toContainText("+ 12% commission");
  await page.getByRole("checkbox", { name: /read the full brief/ }).check();
  await page.getByRole("button", { name: "Accept invitation" }).click();
  await expect(page.locator(".agreement-document")).toContainText("12% of confirmed sales you bring");
  await page.goto("/campaigns?type=Performance");
  await expect(page.locator(".campaign-card")).toHaveCount(1);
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

test("a creator reads the whole brief before accepting an invitation", async ({ page }) => {
  await page.goto("/creator?as=sofia&campaign=essence-big-lash-energy");
  const accept = page.getByRole("button", { name: "Accept invitation" });
  await expect(accept).toBeDisabled();
  const main = page.locator(".creator-task");
  await expect(main.getByRole("list", { name: "Creative ideas" }).getByRole("listitem")).toHaveCount(4);
  await expect(main.getByRole("list", { name: "Must-haves" }).getByRole("listitem")).toHaveCount(6);
  await expect(main.getByRole("list", { name: "Please avoid" }).getByRole("listitem")).toHaveCount(6);
  await expect(main.getByRole("region", { name: "What you’ll create" })).toContainText("15–45 seconds");
  await expect(main.getByRole("region", { name: "How it works" })).toContainText("Send drafts at least 5 working days before publication.");
  await expect(main.getByRole("region", { name: "Your terms" })).toContainText("30 days · Brand organic channels");
  for (const image of await main.locator(".creator-brief-ideas img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await main.getByRole("button", { name: "View pages" }).click();
  await expect(page.getByRole("dialog", { name: "Your creator brief" }).locator("img")).toHaveCount(4);
  await page.getByRole("button", { name: "Close dialog" }).click();
  const pdf = await page.request.get((await main.getByRole("link", { name: "Open PDF" }).getAttribute("href"))!);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  for (const path of ["essence-big-lash-energy/5", "essence-juicy-season/pdf", "essence-big-lash-energy/..%2Fbrief"])
    expect((await page.request.get(`/api/creator-briefs/${path}`)).status(), path).toBe(404);

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("checkbox", { name: /read the full brief/ }).check();
  await accept.click();
  // The brief stays within reach after accepting.
  await page.getByRole("button", { name: "Read the campaign brief" }).click();
  await expect(page.getByRole("dialog", { name: "The campaign brief" })).toContainText("Hey, beauty bestie!");
});

test("the assistant helps a creator at every step, and the sent script stays readable", async ({ page }) => {
  const assistant = page.getByRole("region", { name: "AI assistant" });
  const ask = (question: string) => assistant.getByRole("button", { name: question, exact: true }).click();
  await page.goto("/creator?as=sofia&campaign=essence-big-lash-energy");
  // From the invitation on, and in view without scrolling past the long brief.
  await expect(assistant).toBeInViewport({ ratio: 1 });
  await ask("Sum up the brief");
  await expect(assistant).toContainText("Show your community how Lash PRINCESS completes your look.");
  await expect(assistant).toContainText("€2,200");
  await ask("What should I avoid?");
  await expect(assistant).toContainText("False lashes or lash extensions");
  await expect(assistant).not.toContainText("€2,200");
  await ask("What should I avoid?");
  await expect(assistant).not.toContainText("False lashes");

  await page.getByRole("checkbox", { name: /read the full brief/ }).check();
  await page.getByRole("button", { name: "Accept invitation" }).click();
  await ask("Explain the agreement");
  await expect(assistant).toContainText("One round of changes is included.");
  await page.getByLabel("Your full name", { exact: true }).fill("Sofia Rossi");
  await page.locator(".creator-task").getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirm agreement & continue" }).click();

  // The first draft follows this product's brief, and an opening line replaces its hook.
  const editor = page.getByLabel("Your campaign script");
  await page.getByRole("button", { name: "Help me get started", exact: true }).click();
  await expect(editor).toHaveValue(/Lash Princess/);
  await expect(editor).toHaveValue(/The Lash Challenge/);
  await ask("Give me an opening line");
  await assistant.getByRole("button", { name: "Use this" }).nth(1).click();
  await expect(editor).toHaveValue(/\[0–3s · Hook\] You asked what I’m using right now/);
  expect((await editor.inputValue()).match(/Hook/g)).toHaveLength(1);
  await page.getByRole("button", { name: "Check my script", exact: true }).click();
  await expect(page.getByText("Looking good. Your story is aligned.")).toBeVisible();
  await page.getByRole("button", { name: "Send for brand review" }).click();

  // While the brand reads it, the creator sees exactly what was sent.
  await expect(page.getByRole("region", { name: "The script you sent" })).toContainText("You asked what I’m using right now");
  await ask("What happens next?");
  await expect(assistant).toContainText("Once it’s approved, you film and upload your content.");
  await assistant.getByRole("button", { name: "Ask essence something else" }).click();
  await expect(page.getByLabel("Message to brand")).toBeFocused();

  // On a phone the whole answer is brought into view.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => scrollTo(0, 0));
  await ask("What can I prepare?");
  await expect(assistant).toContainText("wait for the approval");
  await expect(assistant).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("the assistant gives feedback on a script and on content, and answers typed questions", async ({ page }) => {
  const assistant = page.getByRole("region", { name: "AI assistant" });
  const suggested = (question: string) => assistant.getByRole("button", { name: question, exact: true }).click();
  const type = async (question: string) => {
    await assistant.getByLabel("Ask the assistant").fill(question);
    await assistant.getByRole("button", { name: "Ask", exact: true }).click();
  };
  // A script that is with the brand can still be discussed.
  await page.goto("/creator?as=sofia&campaign=catrice-soft-glam");
  await suggested("Give me feedback on my script");
  await expect(assistant).toContainText("Opening");
  await expect(assistant).toContainText("Catrice has this version now.");
  await type("Can they use it in paid ads?");
  await expect(assistant).toContainText("30 days on its own organic channels");
  await type("What colour should I wear?");
  await expect(assistant).toContainText("I’d rather not guess");

  // Feedback on content starts with what the file itself shows.
  await page.goto("/creator?as=nora&campaign=essence-big-lash-energy");
  await type("Is my video ready?");
  await expect(assistant).toContainText("Attach your video or photo");
  await page.locator(".upload-zone input[type=file]").setInputFiles("public/images/creator-sofia.jpg");
  await suggested("Give me feedback on my content");
  await expect(assistant).toContainText(/\(\d+ × \d+\)/);
  await expect(assistant).toContainText("Show the product and packaging clearly.");
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("script and content feedback name what to improve", () => {
  const campaign = initialState().campaigns.find((item) => item.id === "essence-big-lash-energy")!;
  const person = campaign.participants[0];
  const feedback = (stage: Stage, script: string, file: ContentFile | null = null) => {
    const found = assistantFor({ c: campaign, p: { ...person, stage, fileName: "look.mp4" }, brand: "essence", script, strict: true, file })!;
    const points = found.answer(stage === "script" ? "Is my script good?" : "Is my video good?").points ?? [];
    return points.filter((point) => point.tone === "fix").map((point) => point.title);
  };
  expect(feedback("script", draftScript(campaign, "essence"))).toEqual([]);
  expect(
    feedback("script", "Hey everyone, today I am going to show you a mascara that I have been using for many weeks now. Guaranteed flawless lashes."),
  ).toEqual(["Opening", "Ad label", "Product", "Your voice", "Ending"]);
  expect(feedback("script", `${draftScript(campaign, "essence")} ${"one more word ".repeat(60)}`)).toEqual(["Length"]);
  expect(feedback("content", "", { kind: "video", width: 1080, height: 1920, seconds: 30 })).toEqual([]);
  expect(feedback("content", "", { kind: "video", width: 640, height: 360, seconds: 70 })).toEqual(["Format", "Sharpness", "Length"]);
});

test("the assistant has an answer for every step of every sample campaign", () => {
  const stages = Object.keys(stageLabel).filter((stage) => stage !== "declined") as Stage[];
  const samples = initialState().campaigns.filter((item) => !item.publicInfo && item.participants.length);
  for (const campaign of samples)
    for (const stage of stages) {
      const person = { ...campaign.participants[0], stage, feedback: "Please show the pack." };
      const found = assistantFor({ c: campaign, p: person, brand: "essence", script: person.script })!;
      expect(found.questions.length, stage).toBeGreaterThan(1);
      for (const { id, answer } of found.questions) {
        expect(Object.values(answer).some(Boolean), `${campaign.id} ${stage} ${id}`).toBe(true);
        expect(JSON.stringify(answer)).not.toMatch(/undefined|NaN|Invalid/);
      }
      const draft = draftScript(campaign, "essence");
      expect(reviewScript(draft, campaign, true).filter((check) => !check.pass), campaign.id).toEqual([]);
    }
  expect(assistantFor({ c: samples[0], p: { ...samples[0].participants[0], stage: "declined" }, brand: "essence", script: "" })).toBeNull();
});

test("creators see the brand's brief in parts, without its budget or targets", () => {
  const campaign = {
    ...initialState().campaigns.find((item) => item.id === "essence-juicy-season")!,
    id: "new-campaign",
    brief:
      "OUR AMBITION\nMake gloss fun.\n\nMUST-HAVES\n- Show the pack\n- Use #ad\n\nPLEASE AVOID\n- Filters\n\nLEGAL NOTE\nMusic has to be cleared for every market before publishing.\n\nTARGETS\n5M+ impressions\n\nEUR 50,000 TOTAL BUDGET\nInfluencer fees 25,000\nPaid media 25,000\n\nAGENCY RESPONSIBILITIES\nRecommend creators and manage contracting.",
  };
  const brief = creatorBriefFor(campaign);
  expect(brief.musts).toEqual(["Show the pack", "Use #ad"]);
  expect(brief.avoid).toEqual(["Filters"]);
  expect(brief.notes).toEqual([{ title: "Legal note", text: "Music has to be cleared for every market before publishing." }]);
  expect(brief.text).toBeUndefined();
  expect(JSON.stringify(brief)).not.toMatch(/50,000|25,000|impressions|contracting/);
  // A brief without headings is shown as it was written.
  expect(creatorBriefFor({ ...campaign, brief: "A warm film at home." }).text).toBe("A warm film at home.");
  // The sample campaigns have a brief for every creator too.
  for (const item of initialState().campaigns.filter((item) => !item.publicInfo))
    expect(creatorBriefFor(item).musts.length, item.id).toBeGreaterThan(2);
});

test("brief PDFs need the demo login", async ({ browser }) => {
  const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  for (const file of ["pdf", "1"])
    for (const folder of ["briefs", "creator-briefs"])
      expect((await visitor.request.get(`/api/${folder}/essence-big-lash-energy/${file}`)).status()).toBe(401);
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

test("the brief summary only shows targets and sections the brief names", () => {
  const brief = summarizeBrief(
    "Goal: Launch the balm\nTarget audience: Women 18-30\nKPIs: 5,000,000 impressions, 2M reach and 4.5% engagement rate\nMust-haves:\n- Show the pack\n\n- Use #ad\nDon'ts:\n- Filters",
  );
  expect(brief.targets).toEqual([
    { value: "5,000,000", label: "Impressions" },
    { value: "2M", label: "Reach" },
    { value: "4.5%", label: "Engagement rate" },
  ]);
  expect(brief.sections.map((section) => [section.key, section.lines])).toEqual([
    ["goal", ["Launch the balm"]],
    ["audience", ["Women 18-30"]],
    ["musts", ["Show the pack", "Use #ad"]],
    ["avoid", ["Filters"]],
  ]);
  expect(brief.missing).toEqual(["a key message"]);
  // Creator criteria and past results are not campaign targets.
  expect(
    summarizeBrief(
      "SELECTION GUARDRAILS\nEngagement rate: 3%\nReach: 50K\n\nEVIDENCE & LIMITS\nLast year the product had 70 million impressions on TikTok.",
    ).targets,
  ).toEqual([]);
  const plain = summarizeBrief("A warm film for our new balm, shot at home with friends.");
  expect(plain.sections).toEqual([]);
  expect(plain.excerpt).toContain("A warm film");
});

test("the brief summary reads deliverables, budget split, timeline and other sections", () => {
  const brief = summarizeBrief(
    "EACH CREATOR DELIVERS\n\n1 TikTok video + 2 Instagram Stories\n\n05 / TIMING AND BUDGET\n\nSelection and seeding\n\n18 Nov – 27 Nov\n\nScripts and approvals\n\n24 Nov – 4 Dec\n\n€16,000 TOTAL INDICATIVE BUDGET\nCreator fees 60% €9,600\nPaid amplification 40% €6,400\n\nHow we speak\nQuick and colourful.\n\nLEGAL NOTE\nMusic has to be cleared for every market before publishing.",
  );
  expect(brief.deliverables).toEqual({
    each: true,
    items: [{ value: "1", label: "TikTok video" }, { value: "2", label: "Instagram Stories" }],
  });
  expect(brief.timeline).toEqual([
    { when: "18 Nov – 27 Nov", what: "Selection and seeding" },
    { when: "24 Nov – 4 Dec", what: "Scripts and approvals" },
  ]);
  expect(brief.budget).toBe(16000);
  expect(brief.budgetLines).toEqual([
    { label: "Creator fees", share: "60%", amount: 9600 },
    { label: "Paid amplification", share: "40%", amount: 6400 },
  ]);
  // A heading we do not know by name is still shown.
  expect(brief.details.map((group) => [group.title, group.sections.map((section) => section.label)])).toEqual([
    ["Audience and tone", ["Tone of voice"]],
    ["Other notes", ["Legal note"]],
  ]);
  const plain = summarizeBrief("We start in week 2 with 3 friends and a small budget of love. 20 people will watch 5 videos.");
  expect([plain.deliverables.items, plain.budgetLines, plain.timeline, plain.details]).toEqual([[], [], [], []]);
});

test("the approval step shows targets, must-haves, creators and budget, and asks again after a change", async ({ page }) => {
  await page.goto("/campaigns/new");
  await page.getByRole("textbox", { name: "Campaign name" }).fill("Approval check");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("region", { name: "Upload brief" }).locator("input[type=file]").setInputFiles("content/briefs/essence-big-lash-energy/brief.pdf");
  const editor = page.getByRole("textbox", { name: "Creative brief" });
  await expect(editor).toHaveValue(/Proposed planning targets/);
  await page.getByRole("button", { name: "Approve brief & continue" }).click();
  const rows = page.locator(".wizard-creator");
  await rows.nth(0).getByRole("checkbox").check();
  await rows.nth(1).getByRole("checkbox").check();
  await page.getByRole("button", { name: "Approve shortlist" }).click();

  const brief = page.getByRole("region", { name: "Creative brief" });
  await expect(brief.getByRole("list", { name: "Campaign targets" }).getByRole("listitem")).toHaveText([
    "5M+Impressions", "2M+Unique reach", "4%+Engagement rate", "EUR 10Blended CPM", "25K+Link clicks", "85%+Positive sentiment",
  ]);
  await expect(brief).toContainText("Visible packaging, real application, clear results");
  await expect(brief).toContainText("Secondary: millennials aged 28-35.");
  await expect(page.getByRole("region", { name: "Budget" })).toContainText("The brief mentions a budget of €50,000, but this campaign is set to €12,000.");
  await expect(brief.getByRole("list", { name: "Deliverables" }).getByRole("listitem")).toHaveText([
    "30TikTok videos", "25Instagram Reels", "60Instagram Stories", "15Reusable UGC assets", "10Paid amplification assets", "5YouTube Shorts",
  ]);
  await expect(brief.getByRole("list", { name: "Timeline" }).getByRole("listitem")).toHaveText([
    "W1-2Discovery, selection, contracting and seeding", "W2-3Production and approvals", "W3-5Creator activation", "W4-6Paid amplification and reporting",
  ]);
  const budget = page.getByRole("region", { name: "Budget" });
  for (const line of ["Influencer fees€25,000", "Paid amplification€12,500", "Contingency€2,000", "Total€50,000"])
    await expect(budget).toContainText(line);
  await expect(budget).toContainText("The brief plans €25,000 for creators.");
  const scope = brief.getByText("Develop creative routes, recommend creators");
  await expect(scope).toBeHidden();
  await brief.getByText("Agency scope", { exact: true }).click();
  await expect(scope).toBeVisible();
  await brief.getByText("Creator criteria", { exact: true }).click();
  await expect(brief.getByText("Nano 20")).toBeVisible();
  await brief.getByRole("button", { name: "View full brief" }).click();
  const full = page.getByRole("dialog", { name: "The full brief" });
  await expect(full).toContainText("Agency response: creative approach");
  await expect(full.getByRole("link", { name: "Open PDF" })).toHaveAttribute("href", /^blob:/);
  await full.getByRole("button", { name: "Close dialog" }).click();

  const people = page.getByRole("region", { name: "Creators (2)" });
  await expect(people.getByRole("listitem")).toHaveCount(2);
  await expect(people).toContainText("Suggested fee");
  await people.getByRole("button", { name: /^View / }).first().click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Selected", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();

  const approve = page.getByRole("checkbox", { name: /I approve this brief/ });
  const create = page.getByRole("button", { name: "Create campaign", exact: true });
  await approve.check();
  await expect(create).toBeEnabled();
  // Looking at a step and coming back keeps the approval; changing the brief does not.
  await page.getByRole("button", { name: "Edit creative brief" }).click();
  await page.getByRole("button", { name: /Ready to go/ }).click();
  await expect(approve).toBeChecked();
  await page.getByRole("button", { name: "Edit creative brief" }).click();
  await editor.fill("Our new brief has no figures at all, only a warm story about friends who get ready together at home.");
  await page.getByRole("button", { name: /Ready to go/ }).click();
  await expect(approve).not.toBeChecked();
  await expect(create).toBeDisabled();
  await expect(brief).toContainText("We found no target figures in this brief");
  await expect(brief).toContainText("only a warm story about friends");

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await approve.check();
  await create.click();
  await expect(page).toHaveURL(/\/campaigns\/(?!new)[^/?]+$/);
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
