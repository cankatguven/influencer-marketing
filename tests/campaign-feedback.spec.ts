import { expect, test } from "@playwright/test";
import { creators } from "../src/data/creators";
import { initialState } from "../src/data/seed";
import type { Campaign } from "../src/domain/types";
import { answerCampaign, campaignQuestions } from "../src/features/campaigns/campaign-insights";

const seed = initialState();
const tenant = seed.tenants.find((item) => item.id === seed.activeTenant)!;
const own = seed.campaigns.filter((item) => item.tenantId === tenant.id && !item.publicInfo);
const finished = own.find((item) => item.reach > 0)!;
const base: Campaign = {
  ...finished,
  market: "Germany",
  currency: "EUR",
  budget: 7000,
  reach: 100000,
  engagement: 9,
  brief: "GOAL\n\nCreate one playful manicure with four shades. Show it in daylight.",
};
const part = (creatorId: string, stage: Campaign["participants"][number]["stage"], fee: number) => ({
  ...finished.participants[0], creatorId, stage, fee,
});
const ask = (question: string, patch: Partial<Campaign> = {}, others: Campaign[] = []) =>
  answerCampaign(question, {
    campaign: { ...base, participants: [part("noa", "paid", 1250), part("lena", "paid", 1100)], ...patch },
    creators,
    product: { id: "p", name: "Gel Nail Colour", category: "Beauty", price: 2, trend: 0, details: "", description: "" },
    others,
  });
const all = (answer: ReturnType<typeof ask>) =>
  [answer.lead, ...answer.points.map((point) => `${point.title}: ${point.text}`), answer.note].join("\n");

test("campaign answers come from the campaign's own data and say what is not known", () => {
  const why = ask("Why did this campaign perform this way?");
  // Noa (96K at 8.2%) and Lena (88K at 7.6%) usually see 7.9% together.
  expect(why.lead).toBe("Engagement of 9% is above what these creators usually see (7.9%).");
  expect(all(why)).toContain("“Create one playful manicure with four shades.”");
  expect(all(why)).toContain("Noa Keller is based elsewhere (Switzerland)");
  expect(all(why)).not.toContain("Product interest");
  expect(why.note).toContain("not proof");

  const peer = { ...base, id: "peer", title: "Peer", engagement: 5, reach: 200000, participants: [part("emma", "paid", 1000)] };
  expect(ask("Why?", {}, [peer]).lead).toContain("above your other campaign with results, Peer (5%)");

  const who = ask("Which creator contributed most?");
  expect(who.lead).toContain("Noa Keller most likely contributed the most");
  expect(who.note).toContain("estimate");
  expect(ask("How did Lena do?").lead).toBe(who.lead);

  const budget = ask("Was the budget well spent?", {}, [peer]);
  expect(budget.lead).toBe("Published work cost €2,350 in creator fees, or €23.50 per 1,000 people reached.");
  expect(all(budget)).toContain("Peer cost €5 per 1,000 people reached, so this one was less efficient");
  expect(all(budget)).toContain("€4,650 (66%) of the €7,000 budget");

  expect(all(ask("What should we change next time?"))).toContain("about 3 more collaborations");
  expect(ask("Did sales go up?").lead).toContain("Sales are not measured");
  expect(ask("Tell me a joke").lead).toContain("does not answer that directly");
});

test("campaigns without results are called too early, never a success", () => {
  const open = { reach: 0, engagement: 0, participants: [part("lena", "script_review", 1100), part("sofia", "declined", 2200)] };
  const why = ask("Why did it work?", open);
  expect(why.lead).toContain("too early");
  expect(all(why)).toContain("Lena Fischer: Script in review.");
  expect(all(why)).not.toContain("Sofia");
  expect(ask("Which creator looks most promising?", open).note).toContain("not a result");
  expect(ask("Was the budget well spent?", open).lead).toContain("There is no reach to set against it yet");
  expect(ask("Why?", { ...open, participants: [] }).lead).toContain("no creators are on board yet");
  expect(campaignQuestions({ ...base, ...open })[0]).toBe("What is still missing for results?");
  // One of two live: an early read, and no winner among one.
  const early = { participants: [part("noa", "published", 1250), part("lena", "content", 1100)] };
  expect(ask("Why?", early).lead).toContain("An early read, with 1 of 2 collaborations live. Engagement of 9% is above what Noa Keller usually sees");
  expect(ask("Which creator contributed most?", early).lead).toContain("only creator with published work");
});

test("the results tab answers questions and keeps the conversation", async ({ page }) => {
  await page.goto(`/campaigns/${finished.id}?tab=Results`);
  const panel = page.getByRole("region", { name: "Why it worked" });
  await panel.getByRole("button", { name: "Why did this campaign perform this way?" }).click();
  const log = panel.getByRole("log");
  await expect(log).toContainText(`Engagement of ${finished.engagement}%`);
  await expect(log).toContainText("not proof");
  await panel.getByRole("textbox", { name: "Ask about this campaign" }).fill("How was the budget?");
  await panel.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(log.locator("article")).toHaveCount(2);
  await expect(log).toContainText("per 1,000 people reached");
  await page.reload();
  await expect(log.locator("article")).toHaveCount(2);
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await panel.getByRole("button", { name: "Clear" }).click();
  await expect(log).toHaveCount(0);
});

test("feedback on a creator is kept with the campaign", async ({ page }) => {
  const id = finished.participants[0].creatorId;
  await page.goto(`/campaigns/${finished.id}?tab=Creators&profile=${id}`);
  const form = page.getByRole("region", { name: "Give feedback" });
  const save = form.getByRole("button", { name: "Save feedback" });
  await expect(save).toBeDisabled();
  await form.getByRole("button", { name: "Good fit" }).click();
  await form.getByRole("textbox", { name: "Your feedback" }).fill("Lovely daylight shots.");

  // Closing the panel does not lose an unfinished note.
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.goto(`/campaigns/${finished.id}?tab=Creators&profile=${id}`);
  await expect(form.getByRole("textbox")).toHaveValue("Lovely daylight shots.");
  await save.click();
  await expect(page.getByText("Feedback saved with this campaign.")).toBeVisible();

  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(form.getByRole("textbox")).toHaveValue("Lovely daylight shots.");
  await expect(form.getByRole("button", { name: "Good fit" })).toHaveAttribute("aria-pressed", "true");
  await expect(form).toContainText("Saved ");

  // Clearing the note and the choice removes the feedback.
  await form.getByRole("button", { name: "Good fit" }).click();
  await form.getByRole("textbox").fill("");
  await form.getByRole("button", { name: "Update feedback" }).click();
  await expect(save).toBeDisabled();
});
