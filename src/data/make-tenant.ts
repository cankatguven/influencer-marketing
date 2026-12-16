import { agents, permissions } from "@/domain/config";
import type { Tenant, Theme } from "@/domain/types";

/** A demo workspace with the shared team, plan and assistants. */
export function makeTenant(
  id: string,
  name: string,
  theme: Theme,
  industry = "Beauty & wellness",
): Tenant {
  return {
    id,
    name,
    initials: name.slice(0, 1),
    industry,
    theme,
    plan: "Growth",
    credits: 1240,
    types: ["Fixed", "Performance", "UGC"],
    formatsRevision: 1,
    members: [
      {
        id: "owner",
        name: "Alex Morgan",
        email: "alex@example.com",
        role: "Owner",
        permissions,
        active: true,
      },
      {
        id: "ella",
        name: "Ella Thompson",
        email: "ella@example.com",
        role: "Campaign manager",
        permissions: ["campaigns", "reviews", "outreach"],
        active: true,
      },
      {
        id: "marc",
        name: "Marc Weber",
        email: "marc@example.com",
        role: "Finance",
        permissions: ["finance"],
        active: true,
      },
      {
        id: "julia",
        name: "Julia Kim",
        email: "julia@example.com",
        role: "Viewer",
        permissions: [],
        active: true,
      },
    ],
    products: [
      {
        id: "serum",
        name: "Daily Glow Serum",
        category: "Skincare",
        price: 38,
        trend: 34,
        description:
          "A lightweight daily serum. Hydrates and leaves skin feeling soft. No clinical or treatment claims.",
      },
      {
        id: "cream",
        name: "Cloud Soft Moisturizer",
        category: "Skincare",
        price: 32,
        trend: 22,
        description: "A comforting daily moisturizer with a soft, dewy finish.",
      },
      {
        id: "cleanser",
        name: "The Gentle Cleanser",
        category: "Skincare",
        price: 24,
        trend: 15,
        description: "A gentle first step in a simple daily routine.",
      },
    ],
    knowledge: `${name} believes in thoughtful everyday rituals. Tone: warm, honest, optimistic. Show real texture in natural light. Avoid airbrushing and unsubstantiated medical claims. Always disclose paid partnerships with #ad.`,
    markets: ["United Kingdom", "Germany"],
    shortlist: ["maya", "sofia", "emma"],
    agents: Object.fromEntries(agents.map((a) => [a.id, true])),
    ruleVersion: 1,
    ruleDismissed: false,
  };
}
