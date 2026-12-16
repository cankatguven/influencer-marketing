import type { Campaign, MatchDetails, MatchTargets, Product, Tenant } from "@/domain/types";
import type { LookupCreator } from "@/features/creators/creator-lookup-types";

export type MatchingCampaign = Pick<
  Campaign,
  | "title"
  | "type"
  | "market"
  | "currency"
  | "budget"
  | "start"
  | "end"
  | "brief"
  | "objective"
  | "deliverable"
>;

export type MatchingRequest = {
  campaign: {
    campaign_name: string;
    campaign_type: string;
    country: string;
    campaign_duration: string;
    campaign_budget: string;
    campaign_brief: string;
  };
  brand: {
    brand_name: string;
    industry: string;
    brand_knowledge: string;
    brand_operating_markets: string;
    product_name: string;
    product_category: string;
    product_facts_approved_claims: string;
  };
  top_n: number;
};

export type MatchingResult = {
  creators: (LookupCreator & MatchDetails)[];
  /** What the service searched for, in words a brand can read. */
  search?: {
    notes: string | null;
    criteria: { label: string; value: string }[];
    /** The same settings as values, to compare with a creator. */
    targets?: MatchTargets;
  };
};

/** Only campaign/brand context crosses the server boundary, never workspace members or unrelated records. */
export function matchingRequest(
  campaign: MatchingCampaign,
  tenant: Tenant,
  product: Product,
): MatchingRequest {
  return {
    campaign: {
      campaign_name: campaign.title,
      campaign_type:
        // The service knows two kinds; a performance campaign is published like a fixed one.
        campaign.type === "UGC" ? "UGC campaign" : "Fixed campaign",
      country: campaign.market,
      campaign_duration: `${campaign.start} – ${campaign.end}`,
      campaign_budget: `${campaign.currency} ${campaign.budget}`,
      campaign_brief: [
        campaign.brief,
        `OBJECTIVE: ${campaign.objective}`,
        `DELIVERABLES: ${campaign.deliverable}`,
      ].join("\n\n"),
    },
    brand: {
      brand_name: tenant.name,
      industry: tenant.industry,
      brand_knowledge: tenant.knowledge,
      brand_operating_markets: tenant.markets.join(", "),
      product_name: product.name,
      product_category: product.category,
      product_facts_approved_claims: [product.description, product.details]
        .filter(Boolean)
        .join("\n"),
    },
    top_n: 10,
  };
}
