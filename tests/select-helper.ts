import type { Locator } from "@playwright/test";
export async function selectOption(control: Locator, value: string) {
  await control.and(control.page().getByRole("combobox")).click();
  await control
    .page()
    .locator(`[role="option"][data-value=${JSON.stringify(value)}]:visible`)
    .click();
}
