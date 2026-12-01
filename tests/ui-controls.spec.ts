import { test, expect } from "@playwright/test";
import { selectOption } from "./select-helper";

test("themed dropdown supports pointer, keyboard, dismissal and mobile positioning", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/campaigns");
  const control = page.getByRole("combobox", { name: "Campaign type" });
  await control.click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("option", { name: "UGC", exact: true }).click();
  await expect(control).toHaveText("UGC");
  await expect(control).toBeFocused();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await control.press("ArrowDown");
  await control.press("Home");
  await control.press("ArrowDown");
  await control.press("Enter");
  await expect(control).toHaveText("Fixed");
  await control.click();
  await control.press("Escape");
  await expect(control).toBeFocused();
  await control.click();
  await page
    .getByRole("heading", { name: "Every campaign has a story." })
    .click();
  await expect(control).toHaveAttribute("aria-expanded", "false");
  const inset = await control.evaluate((element) => {
    const arrow = element
      .querySelector(".select-chevron")!
      .getBoundingClientRect();
    return element.getBoundingClientRect().right - arrow.right;
  });
  expect(inset).toBeGreaterThanOrEqual(12);
  await page.setViewportSize({ width: 390, height: 844 });
  await control.click();
  const bounds = await page.getByRole("listbox").boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(844);
  await control.press("Escape");
  expect(errors).toEqual([]);
});

test("agent switches keep the entire grid stationary; market checkboxes fit their labels", async ({
  page,
}) => {
  await page.goto("/agents");
  const cards = page.locator(".agent-card");
  await expect(cards.first()).toBeVisible();
  const positions = () =>
    cards.evaluateAll((items) =>
      items.map((item) => {
        const rect = item.getBoundingClientRect();
        return {
          top: Math.round((rect.top - items[0].getBoundingClientRect().top) * 100) / 100,
          height: Math.round(rect.height * 100) / 100,
        };
      }),
    );
  const before = await positions();
  const toggle = page.getByRole("switch", { name: "Content analysis enabled" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  expect(await positions()).toEqual(before);
  await toggle.click();
  expect(await positions()).toEqual(before);
  await page.goto("/settings");
  await expect(
    page.getByRole("combobox", { name: "Industry", exact: true }),
  ).toBeVisible();
  const france = page.getByRole("checkbox", { name: "France", exact: true });
  await france.check();
  const markets = page.locator(".market-checkboxes");
  const measurements = await markets.locator("label").evaluateAll((labels) =>
    labels.map((label) => {
      const input = label.querySelector("input")!.getBoundingClientRect();
      const box = label.getBoundingClientRect();
      return {
        width: input.width,
        height: input.height,
        fits: input.left >= box.left && input.right < box.right,
      };
    }),
  );
  for (const result of measurements) {
    expect(result.width).toBe(16);
    expect(result.height).toBe(16);
    expect(result.fits).toBe(true);
  }
  await page.screenshot({
    path: "/private/tmp/dubme-controls-settings.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await expect(france).toBeChecked();
  await page.reload();
  await expect(france).toBeChecked();
});

test("custom options work inside a dialog without dismissing the dialog", async ({
  page,
}) => {
  await page.goto("/settings?tab=team");
  await page
    .getByRole("button", { name: "Team & access", exact: true })
    .click();
  await page.getByRole("button", { name: /Add team member/ }).click();
  const control = page.getByRole("combobox", { name: "Role preset" });
  await selectOption(control, "Reviewer");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(control).toHaveText("Reviewer");
  await control.click();
  await control.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(control).toBeFocused();
});

test("team table keeps its columns when a member is deactivated from the edit dialog", async ({
  page,
}) => {
  await page.goto("/settings?tab=team");
  const widths = () =>
    page
      .locator("thead th")
      .evaluateAll((cells) =>
        cells.map((c) => Math.round(c.getBoundingClientRect().width)),
      );
  await expect(page.getByRole("button", { name: "Edit Ella Thompson" })).toBeVisible();
  const before = await widths();
  await page.getByRole("button", { name: "Edit Ella Thompson" }).click();
  await page.getByRole("checkbox", { name: "Approve creator payments" }).check();
  await page.getByRole("switch", { name: "Member active" }).click();
  await page.getByRole("button", { name: "Save team member" }).click();
  await expect(page.getByText("Deactivated", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("switch", { name: "Ella Thompson active" }),
  ).toHaveAttribute("aria-checked", "false");
  expect(await widths()).toEqual(before);
});
