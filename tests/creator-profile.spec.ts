import { expect, test } from "@playwright/test";

const creator = {
  id: "instagram:sample.0",
  name: "Sample Creator",
  handle: "sample.0",
  platform: "instagram",
  followers: 42000,
  engagement: 3.7,
  verified: true,
  bio: "Skincare in everyday life",
  location: "London, United Kingdom",
  profileUrl: "https://www.instagram.com/sample.0",
  photoUrl: "/images/creator-maya.jpg",
};
const posts = {
  metrics: { avgLikes: 1800, avgViews: 24000, avgComments: 64, medianLikes: 1500, medianViews: 21000, sampled: 6 },
  source: "db",
  posts: Array.from({ length: 6 }, (_, i) => ({
    url: "https://www.instagram.com/p/" + i,
    caption: "Morning routine, part " + (i + 1),
    postedAt: "2026-12-0" + (i + 1) + "T09:00:00Z",
    likes: 1500 + i * 100,
    views: 20000 + i * 1000,
    comments: 60 + i,
    type: "reel",
    thumbnail: null,
  })),
};

test("full profile shows posts and averages; contact unlock asks first and stays saved", async ({
  page,
}) => {
  const calls = { posts: 0, contact: 0 };
  await page.route("**/api/creator-lookup/search", (route) =>
    route.fulfill({
      json: { creators: [creator], total: 1, nextOffset: null, usage: { freeCreatorsLeft: 70, creditsCharged: 0 } },
    }),
  );
  await page.route("**/api/creator-lookup/posts", (route) => {
    calls.posts++;
    return route.fulfill({ json: posts });
  });
  await page.route("**/api/creator-lookup/contact", (route) => {
    calls.contact++;
    return route.fulfill({
      json: { fullName: "Sam Creator", email: "sam@example.com", totalAudience: 51000, country: "United Kingdom", charged: true, alreadyOwned: false },
    });
  });

  await page.goto("/creators");
  await page.getByRole("textbox", { name: "Search creators" }).fill("skincare");
  await page.getByRole("button", { name: "Search creators", exact: true }).click();
  const card = page.locator(".creator-card").filter({ hasText: "Sample Creator" });
  await card.getByRole("button", { name: "View profile", exact: true }).click();
  await page.getByRole("button", { name: "View full profile" }).click();

  await expect(page).toHaveURL(/\/creators\/instagram%3Asample\.0$/);
  await expect(page.getByRole("heading", { name: "Sample Creator", level: 1 })).toBeVisible();
  await expect(page.locator(".profile-stat-row")).toContainText("24K");
  await expect(page.locator(".profile-stat-row")).toContainText("1.8K");
  await expect(page.locator("a.profile-post")).toHaveCount(6);
  await expect(page.locator(".profile-post").first()).toContainText("Morning routine, part 1");

  await page.getByRole("button", { name: "Unlock contact details" }).click();
  expect(calls.contact).toBe(0);
  await expect(page.getByText("Use 1 credit?")).toBeVisible();
  await page.screenshot({ path: "/private/tmp/dubme-profile-full.png", fullPage: true });
  await page.getByRole("button", { name: "Unlock", exact: true }).click();
  await expect(page.getByRole("link", { name: "sam@example.com" })).toBeVisible();
  expect(calls.contact).toBe(1);

  // Reload: posts come from the 72h cache and the paid contact stays unlocked.
  await page.reload();
  await expect(page.getByRole("link", { name: "sam@example.com" })).toBeVisible();
  await expect(page.locator("a.profile-post")).toHaveCount(6);
  expect(calls).toEqual({ posts: 1, contact: 1 });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/private/tmp/dubme-profile-mobile.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("demo creators open a full profile without provider calls", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/creator-lookup/**", (route) => {
    calls++;
    return route.abort();
  });
  await page.goto("/creators/maya");
  await expect(page.getByRole("heading", { name: "Maya Chen", level: 1 })).toBeVisible();
  await expect(page.getByText("Post insights are available for live Creator Lookup profiles.")).toBeVisible();
  await expect(page.getByText("Demo creators are contacted through campaign invitations.")).toBeVisible();
  expect(calls).toBe(0);
});
