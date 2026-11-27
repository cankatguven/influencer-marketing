import type { Campaign,Participation,Stage } from "./types";
export function sampleScript(product: string, brand: string) {
  return `#ad · Paid partnership with ${brand}\n\n[0–3s · Hook] A little pause before the day begins. Here is the one step I always make time for.\n\n[3–15s · Product close-up] This is ${product}. I warm a few drops between my hands, then gently press it into my skin. I love how light it feels.\n\n[15–25s · My routine] Simple, thoughtful, and easy to make part of my morning. Here is the texture in natural daylight — no filters.\n\n[25–30s · Call to action] Explore ${product} at ${brand}. Save this for your next slow morning. #ad`;
}
export function blankParticipation(id: string, fee: number): Participation {
  return {
    creatorId: id,
    fee,
    stage: "invited",
    script: "",
    feedback: "",
    version: 1,
    messages: [],
  };
}
export const transitions: Partial<Record<Stage, Stage[]>> = {
  invited: ["contract", "declined"],
  contract: ["script"],
  script: ["script_review"],
  script_review: ["content", "script_revision"],
  script_revision: ["script_review"],
  content: ["content_review"],
  content_review: ["publish", "published", "content_revision"],
  content_revision: ["content_review"],
  publish: ["published"],
  published: ["paid"],
};
export function canTransition(from: Stage, to: Stage) {
  return transitions[from]?.includes(to) ?? false;
}
export function reviewScript(
  script: string,
  campaign: Campaign,
  strictClaims = false,
) {
  const checks = [
    {
      label: "Product name included",
      pass: script.toLowerCase().includes(campaign.product.toLowerCase()),
      detail: `Mention ${campaign.product} by name.`,
    },
    {
      label: "Paid partnership disclosed",
      pass: /#ad\b|paid partnership|anzeige|werbung/i.test(script),
      detail: "Add #ad or a clear paid partnership label.",
    },
    {
      label: "Clear call to action",
      pass: /discover|explore|shop|save|visit|try|link/i.test(script),
      detail: "Give the audience a clear next step.",
    },
    {
      label: "Product claims checked",
      pass: !/cures?|guaranteed|clinically proven|heals|miracle|100%/i.test(
        script,
      ),
      detail: "Replace unsupported claims with your personal experience.",
    },
    {
      label: "Enough detail for production",
      pass: script.trim().length >= 150,
      detail: "Add the hook, product demonstration and closing scene.",
    },
  ];
  if (strictClaims)
    checks.push({
      label: "Personal-experience wording · rule v1.2",
      pass:
        /\b(I|my|me)\b/i.test(script) &&
        !/\b(weightless|flawless|perfect skin)\b/i.test(script),
      detail:
        "Use a personal observation such as ‘feels light on my skin’ instead of an absolute claim.",
    });
  return checks;
}
