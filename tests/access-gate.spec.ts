import { expect, test } from "@playwright/test";

// These checks start signed out.
test.use({ storageState: { cookies: [], origins: [] } });

test("pages and APIs require the demo sign-in; wrong credentials are rejected", async ({
  page,
  request,
}) => {
  const api = await request.post("/api/creator-lookup/search", {
    data: { platform: "instagram", market: "", keyword: "", offset: 0 },
  });
  expect(api.status()).toBe(401);

  await page.goto("/creators?tab=Discover");
  await expect(page).toHaveURL(/\/access\?from=%2Fcreators/);
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
  await expect(page.locator(".sidebar")).toHaveCount(0);

  await page.getByLabel("Username").fill("agency");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toContainText("incorrect");

  await page.getByLabel("Username").fill("agency");
  await page.getByLabel("Password").fill("adminDemo*$");
  await page.screenshot({ path: "/private/tmp/dubme-access.png" });
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/creators\?tab=Discover$/);
  await expect(page.getByRole("button", { name: /Discover creators/ })).toBeVisible();

  // An external "from" can never be used as a redirect target.
  await page.context().clearCookies();
  await page.goto("/access?from=https%3A%2F%2Fexample.com");
  await page.getByLabel("Username").fill("agency");
  await page.getByLabel("Password").fill("adminDemo*$");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");
});
