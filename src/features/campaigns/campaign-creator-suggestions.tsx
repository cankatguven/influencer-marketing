"use client";

import { useSessionState } from "@/hooks/use-session-state";
import { creators as demoCreators } from "@/data/creators";
import type { Campaign, Creator, Product } from "@/domain/types";
import { AIButton, Avatar, Badge, Button, Icon } from "@/components/ui";
import { compact } from "@/lib/model";
import { useStore } from "@/lib/store";

function relevantCategories(category: string) {
  const value = category.toLowerCase();
  if (/beauty|skincare/.test(value)) return ["beauty", "skincare"];
  if (/technology|tech/.test(value)) return ["technology", "gaming"];
  if (/style|fashion/.test(value)) return ["style", "lifestyle"];
  if (/wellness|fitness|sport/.test(value)) return ["wellness", "lifestyle"];
  return [value];
}

function recommend(campaign: Campaign, product?: Product) {
  const categories = relevantCategories(product?.category ?? "");
  const contextTerms =
    `${product?.name ?? campaign.product} ${campaign.title} ${campaign.brief}`
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter(
        (word) =>
          word.length > 4 &&
          ![
            "their",
            "through",
            "include",
            "product",
            "natural",
            "everyday",
          ].includes(word),
      );
  return demoCreators
    .filter(
      (creator) =>
        !campaign.selected.includes(creator.id) &&
        categories.includes(creator.category.toLowerCase()),
    )
    .sort((a, b) => {
      const score = (creator: Creator) =>
        Number(creator.country === campaign.market) * 100 +
        Number(
          creator.category.toLowerCase() === product?.category.toLowerCase(),
        ) *
          20 +
        Number(
          campaign.deliverable
            .toLowerCase()
            .includes(creator.platform.toLowerCase()),
        ) *
          12 +
        contextTerms.filter((term) => creator.bio.toLowerCase().includes(term))
          .length *
          6 +
        creator.engagement +
        creator.quality / 20;
      return score(b) - score(a);
    })
    .slice(0, 4);
}

export function CampaignCreatorSuggestions({
  campaign,
  product,
}: {
  campaign: Campaign;
  product?: Product;
}) {
  const { has, runAI, busy, updateCampaign, log, toast } = useStore();
  const [suggestedIds, setSuggestedIds] = useSessionState<string[] | null>(
    `campaign:${campaign.tenantId}:${campaign.id}:suggested-creators`,
    null,
  );
  const suggestions = suggestedIds
    ?.map((id) => demoCreators.find((creator) => creator.id === id))
    .filter((creator): creator is Creator =>
      Boolean(creator && !campaign.selected.includes(creator.id)),
    );

  return (
    <section
      className="campaign-suggestions"
      aria-label="Suggested demo creators"
    >
      <div className="campaign-suggestions-heading">
        <div>
          <span className="eyebrow">DEMO MATCHING ASSISTANT</span>
          <h3>More voices for this campaign</h3>
          <p>
            Explore sample creators by {product?.name ?? campaign.product},{" "}
            {campaign.market}, and content niche.
          </p>
        </div>
        <AIButton
          busy={busy === "matching"}
          disabled={!has("campaigns")}
          onClick={() =>
            runAI("matching", () => {
              const matches = recommend(campaign, product);
              setSuggestedIds(matches.map((creator) => creator.id));
              log(
                "Matching & lead generation",
                "Demo creators suggested",
                `${matches.length} candidates for ${campaign.title}`,
                campaign.id,
              );
            })
          }
        >
          {suggestedIds === null ? "Suggest creators" : "Refresh suggestions"}
        </AIButton>
      </div>
      {busy === "matching" && (
        <div className="campaign-suggestions-loading" role="status">
          <Icon name="Sparkles" size={16} />
          Reviewing product, market and sample creator profiles…
        </div>
      )}
      {suggestions &&
        !busy &&
        (suggestions.length ? (
          <div className="campaign-suggestions-list">
            {suggestions.map((creator) => (
              <div className="campaign-suggestion" key={creator.id}>
                <Avatar id={creator.id} name={creator.name} size={44} />
                <div>
                  <strong>{creator.name}</strong>
                  <p>
                    {creator.category} · {creator.country} ·{" "}
                    {compact(creator.followers)} followers ·{" "}
                    {creator.engagement}% engagement
                  </p>
                  <small>
                    {creator.country === campaign.market
                      ? "Matches the campaign market"
                      : "Outside the campaign market"}
                    {" · "}
                    {creator.category} content for{" "}
                    {product?.name ?? campaign.product}
                  </small>
                </div>
                <Button
                  variant="secondary"
                  disabled={!has("campaigns")}
                  onClick={() => {
                    updateCampaign(campaign.id, {
                      selected: [
                        ...new Set([...campaign.selected, creator.id]),
                      ],
                      shortlistApproved: false,
                    });
                    toast(`${creator.name} added to the campaign shortlist.`);
                  }}
                >
                  Add to shortlist
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="campaign-suggestions-empty">
            No new sample profiles match this product category. Explore more
            creators to add someone manually.
          </p>
        ))}
      {suggestedIds !== null && !busy && (
        <p className="campaign-suggestions-note">
          <Badge tone="neutral">Illustrative</Badge> Suggestions use sample
          profiles and simple market and category rules. Review each person
          before inviting them.
        </p>
      )}
    </section>
  );
}
