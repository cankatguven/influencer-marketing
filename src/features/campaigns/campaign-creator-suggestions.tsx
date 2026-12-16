"use client";

import { creatorLocation } from "@/features/creators/creator-location";
import type { Campaign, Creator, Product } from "@/domain/types";
import { AIButton, Avatar, Badge, Button } from "@/components/ui";
import { compact } from "@/lib/model";
import { useStore } from "@/lib/store";
import { creatorDirectory } from "@/features/creators/creator-directory";
import { useAddToShortlist } from "./campaign-creator-drawer";
import { matchingRequest } from "./creator-matching";
import { MatchHighlights } from "./match-highlights";
import { MatchingProgress } from "./matching-progress";
import { useCreatorMatching } from "./use-creator-matching";

export function CampaignCreatorSuggestions({
  campaign,
  product,
  onOpen,
}: {
  campaign: Campaign;
  product?: Product;
  onOpen: (creatorId: string) => void;
}) {
  const { tenant, has } = useStore();
  const add = useAddToShortlist(campaign);
  const matching = useCreatorMatching(
    `campaign:${campaign.id}`,
    product ? matchingRequest(campaign, tenant, product) : null,
  );
  const directory = creatorDirectory(tenant);
  const suggestions = matching.result?.creators
    .map((profile) => directory.find((creator) => creator.id === profile.id))
    .filter((creator): creator is Creator =>
      Boolean(creator && !campaign.selected.includes(creator.id)),
    );

  return (
    <section className="campaign-suggestions" aria-label="Suggested creators">
      <div className="campaign-suggestions-heading">
        <div>
          <span className="eyebrow">CAMPAIGN MATCHING ASSISTANT</span>
          <h3>More voices for this campaign</h3>
          <p>
            Find creators for {product?.name ?? campaign.product},{" "}
            {campaign.market}, and your campaign brief.
          </p>
        </div>
        {!matching.busy && (
          <AIButton
            busy={false}
            disabled={matching.disabled}
            onClick={matching.findMatches}
          >
            {matching.result === null
              ? "Suggest creators"
              : "Refresh suggestions"}
          </AIButton>
        )}
      </div>
      {matching.busy && (
        <MatchingProgress product={product} market={campaign.market} />
      )}
      {matching.error && (
        <p className="form-error" role="alert">
          {matching.error}
        </p>
      )}
      {!product && (
        <p className="muted">Select a campaign product to find creators.</p>
      )}
      {suggestions &&
        !matching.busy &&
        (suggestions.length ? (
          <div className="campaign-suggestions-list">
            {suggestions.map((creator) => (
              <div className="campaign-suggestion" key={creator.id}>
                <Avatar
                  name={creator.name}
                  photo={creator.photoUrl ?? undefined}
                  size={44}
                />
                <div>
                  <strong>
                    <button
                      type="button"
                      className="creator-open"
                      aria-label={`View ${creator.name}`}
                      onClick={() => onOpen(creator.id)}
                    >
                      {creator.name}
                    </button>
                  </strong>
                  {matching.result?.creators.find(
                    (profile) => profile.id === creator.id,
                  )?.fitScore != null && (
                    <Badge tone="purple">
                      Match score{" "}
                      {Math.round(
                        matching.result.creators.find(
                          (profile) => profile.id === creator.id,
                        )!.fitScore! * 100,
                      )}
                      /100
                    </Badge>
                  )}
                  <p>
                    {creator.platform} ·{" "}
                    {creatorLocation(creator) && `${creatorLocation(creator)} · `}
                    {compact(creator.followers)} followers ·{" "}
                    {creator.lookupEngagement == null
                      ? "Engagement unavailable"
                      : `${creator.lookupEngagement}% engagement`}
                  </p>
                  <MatchHighlights
                    match={matching.result?.creators.find((profile) => profile.id === creator.id)}
                    creator={creator}
                    market={campaign.market}
                    product={product}
                    targets={matching.result?.search?.targets}
                  />
                  <small>
                    @{creator.handle}
                    {creator.profileUrl && (
                      <>
                        {" "}
                        ·{" "}
                        <a
                          href={creator.profileUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View profile
                        </a>
                      </>
                    )}
                  </small>
                </div>
                <Button
                  variant="secondary"
                  disabled={!has("campaigns")}
                  onClick={() =>
                    add(
                      creator,
                      matching.result?.creators.find(
                        (profile) => profile.id === creator.id,
                      ),
                      matching.result?.search?.targets,
                    )
                  }
                >
                  Add to shortlist
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="campaign-suggestions-empty">
            No new creators were returned for this brief, or all suggestions are
            already shortlisted. Adjust the brief or explore creators manually.
          </p>
        ))}
      {matching.result !== null && !matching.busy && (
        <p className="campaign-suggestions-note">
          Suggestions are ranked by the matching service. Review each profile
          and its suggested fee before inviting anyone.
        </p>
      )}
    </section>
  );
}
