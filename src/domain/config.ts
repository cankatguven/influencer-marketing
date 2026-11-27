import type { Permission,Stage } from "./types";
export const permissions: Permission[] = [
  "campaigns",
  "reviews",
  "outreach",
  "finance",
  "team",
  "settings",
];
export const agents = [
  {
    id: "insights",
    name: "Market intelligence",
    description: "Finds product trends and your next campaign opportunity.",
    icon: "ChartNoAxesCombined",
    stage: "Discover",
  },
  {
    id: "brief",
    name: "Brief generation",
    description:
      "Turns your objective and brand knowledge into a creative brief.",
    icon: "FileText",
    stage: "Brief",
  },
  {
    id: "matching",
    name: "Matching & lead generation",
    description:
      "Connects audience quality, relevance and creator performance.",
    icon: "UsersRound",
    stage: "Recruit",
  },
  {
    id: "outreach",
    name: "Outreach messaging",
    description: "Personalizes invitations, follow-ups and campaign answers.",
    icon: "Send",
    stage: "Recruit",
  },
  {
    id: "optimization",
    name: "Budget optimization",
    description: "Recommends creator allocation based on expected outcomes.",
    icon: "TrendingUp",
    stage: "Recruit",
  },
  {
    id: "contracts",
    name: "Contracts & rights",
    description: "Prepares deliverables, fees and usage rights for agreement.",
    icon: "FileCheck2",
    stage: "Agree",
  },
  {
    id: "script",
    name: "Script vs. brief",
    description:
      "Checks key messages, product facts and the creative direction.",
    icon: "ScanText",
    stage: "Produce",
  },
  {
    id: "content",
    name: "Content analysis",
    description: "Reviews content against your brief and brand guidelines.",
    icon: "Clapperboard",
    stage: "Produce",
  },
  {
    id: "disclosure",
    name: "Disclosure check",
    description: "Flags missing advertising labels before publication.",
    icon: "ShieldCheck",
    stage: "Produce",
  },
  {
    id: "reporting",
    name: "Reporting & insights",
    description: "Explains what worked, for which product and why.",
    icon: "ChartColumn",
    stage: "Report",
  },
  {
    id: "finance",
    name: "Finance & payout",
    description: "Tracks committed spend and prepares payments for approval.",
    icon: "Wallet",
    stage: "Pay",
  },
  {
    id: "assistant",
    name: "Creator assistant",
    description: "Gives creators practical guidance from concept to delivery.",
    icon: "Sparkles",
    stage: "Produce",
  },
];
export const stageLabel: Record<Stage, string> = {
  invited: "Invitation sent",
  declined: "Declined",
  contract: "Agreement",
  script: "Script needed",
  script_review: "Script in review",
  script_revision: "Script changes",
  content: "Content needed",
  content_review: "Content in review",
  content_revision: "Content changes",
  publish: "Ready to publish",
  published: "Published",
  paid: "Paid",
};
