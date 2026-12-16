import { bigLashBrief } from "@/data/cosnova";
import { creatorBriefs } from "@/data/creator-briefs";
import type { CreatorBriefContent } from "@/domain/creator-brief";
import type { Campaign, Participation } from "@/domain/types";
import { summarizeBrief } from "@/features/campaigns/brief-summary";
import { commissionOf } from "@/features/campaigns/campaign-formats";
import { money } from "@/lib/format";

export const briefDay = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** The terms shown with the invitation and again in the agreement. */
export const collaborationTerms = (c: Campaign, p: Participation): [string, string][] => [
  [commissionOf(c) ? "Base fee" : "Creator fee", money(p.fee, c.currency)],
  ...(commissionOf(c)
    ? ([["Commission", `${commissionOf(c)}% of confirmed sales you bring, paid separately`]] as [string, string][])
    : []),
  ["Delivery date", briefDay(c.end)],
  ["Usage rights", "30 days · Brand organic channels"],
  ["Revisions", "1 consolidated revision round"],
  ["Payment", "After approved delivery and invoice"],
  ["Disclosure", "Clear paid-partnership label required"],
];

const stepsFor = (c: Campaign) => [
  { title: "Agree", text: "Accept the invitation and confirm a simple agreement." },
  { title: "Script", text: "Share your script and get feedback from the brand." },
  { title: "Create", text: "Film your content and send the draft for approval." },
  c.type === "UGC"
    ? { title: "Deliver", text: "Hand over the approved files to the brand." }
    : { title: "Publish", text: "Post the approved content with a paid-partnership label." },
  { title: "Get paid", text: "Send your payment details once everything is delivered." },
];

/** Written for the brand, not for creators. */
const internalNote = /budget|brand context|evidence|opportunity|why this product|recommended test|internal|kpi|target/i;

/** Sorts the brand's own text into the parts a creator needs; budgets and targets stay out. */
function fromText(text: string): CreatorBriefContent | null {
  const { sections, details } = summarizeBrief(text);
  // Without clear headings the text is shown as it was written.
  if (sections.length < 2) return null;
  const section = (key: string) => sections.find((item) => item.key === key)?.lines;
  const group = (title: string) => details.find((item) => item.title === title)?.sections ?? [];
  const detail = (title: string, label: string) => group(title).find((item) => item.label === label)?.lines.join(" ");
  return {
    goal: section("goal")?.join(" "),
    message: section("message")?.join(" "),
    product: [detail("Product", "Promise"), detail("Product", "About the product")].filter(Boolean).join(" ") || undefined,
    audience: section("audience")?.join(" · "),
    tone: detail("Audience and tone", "Tone of voice"),
    ideas: group("Creative ideas").map((idea) => ({ title: idea.label, text: idea.lines.join(" ") })),
    musts: section("musts") ?? [],
    avoid: section("avoid") ?? [],
    notes: [
      ...group("Approvals and rights").filter((item) => item.label !== "Timing"),
      ...group("Other notes").filter((item) => !internalNote.test(item.label)),
    ].map((item) => ({ title: item.label, text: item.lines.join(" ") })),
  };
}

/** The creator's view of a campaign brief, and the brand's text where that says more. */
export function creatorBriefFor(c: Campaign) {
  const sample = Object.hasOwn(creatorBriefs, c.id) ? creatorBriefs[c.id] : undefined;
  // The long sample text says the same as its designed brief, until the brand edits it.
  const edited = c.id === "essence-big-lash-energy" && c.brief !== bigLashBrief;
  const written = !sample || edited ? fromText(c.brief) : null;
  const content: CreatorBriefContent = written
    ? { ...written, pdfPages: sample?.pdfPages }
    : (sample ?? { ideas: [], musts: [], avoid: [] });
  return {
    ...content,
    deliverables: content.deliverables ?? ([["Content", c.deliverable]] as [string, string][]),
    steps: content.steps ?? stepsFor(c),
    text: written || (c.brief === bigLashBrief && sample) ? undefined : c.brief,
  };
}
