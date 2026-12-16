import type { Campaign, CampaignType, Participation } from "@/domain/types";
import { money } from "@/lib/format";

/** The ways to work with creators, in the order they are offered. */
export const campaignFormats: {
  type: CampaignType;
  icon: "Megaphone" | "TrendingUp" | "Clapperboard";
  title: string;
  text: string;
  setting: { title: string; text: string };
}[] = [
  {
    type: "Fixed",
    icon: "Megaphone",
    title: "Fixed-fee collaboration",
    text: "A clear fee. Creator-published content.",
    setting: {
      title: "Fixed-fee campaigns",
      text: "Creators publish to their own channels. Clear fees and deliverables agreed up front.",
    },
  },
  {
    type: "Performance",
    icon: "TrendingUp",
    title: "Performance partnership",
    text: "A base fee, plus commission on sales.",
    setting: {
      title: "Performance campaigns",
      text: "Creators publish to their own channels. They earn a base fee and a share of the sales they bring.",
    },
  },
  {
    type: "UGC",
    icon: "Clapperboard",
    title: "UGC content creation",
    text: "Authentic assets for your own channels.",
    setting: {
      title: "UGC campaigns",
      text: "Creators deliver approved assets for your brand. A public post is not required.",
    },
  },
];
export const formatOf = (type: CampaignType) => campaignFormats.find((item) => item.type === type)!;

export const DEFAULT_COMMISSION = 10;
export const validCommission = (value: number) => Number.isFinite(value) && value > 0 && value <= 50;

/** The share of sales a creator earns; none outside performance campaigns. */
export const commissionOf = (c: Pick<Campaign, "type" | "commission">) =>
  c.type === "Performance" ? (c.commission ?? DEFAULT_COMMISSION) : null;

/** "€1,200 + 10% commission", or only the fee. */
export function earnings(c: Campaign, p: Pick<Participation, "fee">) {
  const commission = commissionOf(c);
  return `${money(p.fee, c.currency)}${commission ? ` + ${commission}% commission` : ""}`;
}
