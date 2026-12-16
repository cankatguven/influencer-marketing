"use client";
import { useEffect } from "react";
import { Badge, Button } from "@/components/ui";
import type { Campaign, Creator, MatchDetails, MatchTargets, Product, Stage } from "@/domain/types";
import { creatorDirectory } from "@/features/creators/creator-directory";
import { CreatorDrawer } from "@/features/creators/creator-drawer";
import { useCreatorContent } from "@/features/creators/use-creator-content";
import { savedAnalysis } from "@/infrastructure/creator-profile-cache";
import { money, stageLabel } from "@/lib/model";
import { useStore } from "@/lib/store";
import { matchingRequest, type MatchingResult } from "./creator-matching";
import { withSearchLocation } from "./search-location";
import { useCreatorMatching } from "./use-creator-matching";
import { CreatorFeedback } from "./creator-feedback";
import { MatchCommentary, MatchReading } from "./match-commentary";
import { explainMatch, matchEvidence, matchPoints, type MatchContext } from "./match-summary";

/** The brand's fee is a suggestion until the creator has signed. */
export const feeLabel = (stage?: Stage) =>
  !stage || ["invited", "declined", "contract"].includes(stage) ? "Suggested fee" : "Agreed fee";

/** The explanation to keep with a campaign, once the creator's recent posts have been read. */
function writtenExplanation(match: MatchDetails, creator: Creator, context: MatchContext) {
  const reason = context.content && explainMatch(match, creator, context);
  return reason
    ? { headline: reason.headline, commentary: reason.commentary, check: reason.check }
    : undefined;
}

/** The part of a suggestion that is kept with the campaign, with its text if it was opened before. */
export function matchRecord(
  match: MatchDetails,
  creator: Creator,
  { market, product, targets }: MatchContext,
): MatchDetails {
  const content = savedAnalysis(creator.id)?.data;
  const explanation = writtenExplanation(match, creator, { market, product, targets, content });
  return {
    fitScore: match.fitScore,
    rank: match.rank,
    scores: match.scores,
    weights: match.weights,
    ...(match.locationFromSearch && { locationFromSearch: true }),
    ...(targets && { targets }),
    ...(explanation && { explanation }),
  };
}

/** Adds a suggestion and keeps its score with the campaign, so the reason stays visible later. */
export function useAddToShortlist(campaign: Campaign) {
  const { tenant, updateCampaign, toast } = useStore();
  const product = tenant.products.find((item) => item.id === campaign.productId);
  return (creator: Creator, match?: MatchDetails, targets?: MatchTargets) => {
    updateCampaign(campaign.id, {
      selected: [...new Set([...campaign.selected, creator.id])],
      shortlistApproved: false,
      ...(match && {
        matches: {
          ...campaign.matches,
          [creator.id]: matchRecord(match, creator, { market: campaign.market, product, targets }),
        },
      }),
    });
    toast(`${creator.name} added to the campaign shortlist.`);
  };
}

/** Side panel for anyone on a campaign: suggestions, the shortlist and participants. */
export function CampaignCreatorDrawer({
  campaign,
  product,
  creatorId,
  onClose,
}: {
  campaign: Campaign;
  product?: Product;
  creatorId: string;
  onClose: () => void;
}) {
  const { tenant, has, updateCampaign } = useStore();
  const add = useAddToShortlist(campaign);
  const { result } = useCreatorMatching(
    `campaign:${campaign.id}`,
    product ? matchingRequest(campaign, tenant, product) : null,
  );
  const creator =
    creatorDirectory(tenant).find((item) => item.id === creatorId) ?? null;
  const suggested = result?.creators.find((item) => item.id === creatorId);
  const shortlisted = campaign.selected.includes(creatorId);
  const kept = shortlisted ? campaign.matches?.[creatorId] : undefined;
  const saved = kept && creator ? withSearchLocation(kept, creator) : kept;
  const match = saved ?? suggested;
  const participation = campaign.participants.find(
    (item) => item.creatorId === creatorId,
  );
  const fee = participation?.fee ?? creator?.fee;

  return (
    <CreatorDrawer
      creator={creator}
      onClose={onClose}
      headerAction={
        shortlisted ? (
          <Badge tone="green">On this shortlist</Badge>
        ) : (
          creator && (
            <Button
              variant="secondary"
              icon="Plus"
              disabled={!has("campaigns")}
              onClick={() => add(creator, suggested, result?.search?.targets)}
            >
              Add to shortlist
            </Button>
          )
        )
      }
      footer={creator && <CreatorFeedback key={creator.id} campaign={campaign} creator={creator} />}
    >
      {shortlisted && (
        <dl className="match-facts">
          <div>
            <dt>Campaign stage</dt>
            <dd>{participation ? stageLabel[participation.stage] : "Not invited yet"}</dd>
          </div>
          <div>
            <dt>{feeLabel(participation?.stage)}</dt>
            <dd>{fee ? money(fee, campaign.currency) : "Not set yet"}</dd>
          </div>
        </dl>
      )}
      {match && creator && (
        <MatchReason
          match={match}
          creator={creator}
          market={campaign.market}
          product={product}
          targets={match.targets ?? (suggested && result?.search?.targets)}
          total={suggested && !saved ? result?.creators.length : undefined}
          onWritten={
            saved && has("campaigns")
              ? (explanation) =>
                  updateCampaign(campaign.id, {
                    matches: { ...campaign.matches, [creator.id]: { ...saved, explanation } },
                  })
              : undefined
          }
        />
      )}
      {suggested && result?.search && <MatchSearch search={result.search} />}
    </CreatorDrawer>
  );
}

/** The same panel while a campaign is being created: choosing here ticks the row's checkbox. */
export function WizardCreatorDrawer({
  creator,
  market,
  product,
  currency,
  result,
  match,
  selected,
  onSelect,
  onClose,
}: {
  creator: Creator | null;
  market: string;
  product?: Product;
  currency: string;
  result: MatchingResult | null;
  /** From the current suggestions, or kept from when the creator was selected. */
  match?: MatchDetails;
  selected: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  return (
    <CreatorDrawer
      creator={creator}
      onClose={onClose}
      headerAction={
        <Button
          variant="secondary"
          icon={selected ? "Check" : "Plus"}
          aria-pressed={selected}
          onClick={onSelect}
        >
          {selected ? "Selected" : "Select creator"}
        </Button>
      }
    >
      <dl className="match-facts">
        <div>
          <dt>{feeLabel()}</dt>
          <dd>{creator?.fee ? money(creator.fee, currency) : "Not set yet"}</dd>
        </div>
      </dl>
      {match && creator && (
        <MatchReason
          match={match}
          creator={creator}
          market={market}
          product={product}
          targets={result?.search?.targets ?? match.targets}
          total={result?.creators.length}
        />
      )}
      {match && result?.search && <MatchSearch search={result.search} />}
    </CreatorDrawer>
  );
}

const scoreLabels: Record<string, string> = {
  llm_relevance: "AI relevance to the brief",
  engagement: "Engagement",
  followers: "Audience size",
  location: "Location",
  bio_relevance: "Bio keywords",
  provider_quality: "Source quality",
};
const label = (key: string) =>
  scoreLabels[key] ??
  key.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

/** Why this creator: the reason in words first, then the scores it comes from. */
function MatchReason({
  match,
  creator,
  market,
  product,
  targets,
  total,
  onWritten,
}: {
  match: MatchDetails;
  creator: Creator;
  market: string;
  product?: Product;
  targets?: MatchTargets;
  total?: number;
  /** Receives a new text once, to keep it with the campaign. */
  onWritten?: (explanation: NonNullable<MatchDetails["explanation"]>) => void;
}) {
  // A kept text stays as it was written; the posts are not read again.
  const content = useCreatorContent(match.explanation ? null : creator.id);
  const context = { market, targets, product, content };
  const reason = match.explanation ?? explainMatch(match, creator, context);
  const written = match.explanation ? undefined : writtenExplanation(match, creator, context);
  useEffect(() => {
    if (written) onWritten?.(written);
    // Once per finished text; afterwards it comes back as match.explanation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [written?.commentary, !onWritten]);
  const parts = Object.entries(match.scores ?? {})
    .map(([key, score]) => ({ key, score, weight: match.weights?.[key] ?? 0 }))
    .sort((a, b) => b.weight - a.weight || b.score - a.score);
  return (
    <section className="match-details match-reason" aria-label="Match score">
      <header>
        <div>
          <h3>Why this match</h3>
          {reason && <strong className="match-headline">{reason.headline}</strong>}
        </div>
        <div className="match-total">
          <strong>
            {match.fitScore == null ? "–" : Math.round(match.fitScore * 100)}
            <small>/100</small>
          </strong>
          {match.rank != null && (
            <span>
              Ranked {match.rank}
              {total && total >= match.rank ? ` of ${total}` : ""}
            </span>
          )}
        </div>
      </header>
      {reason &&
        (!match.explanation && content === undefined ? (
          <MatchReading product={product?.name} />
        ) : (
          <MatchCommentary key={creator.id} reason={reason} />
        ))}
      {parts.length ? (
        <>
          <h4>How the score adds up</h4>
          <ul>
            {parts.map(({ key, score, weight }) => {
              const evidence = matchEvidence(key, creator, targets, market, match.locationFromSearch);
              return (
                <li key={key}>
                  <span>{label(key)}</span>
                  <b>{Math.round(score * 100)}/100</b>
                  <i aria-hidden="true">
                    <i style={{ width: `${Math.min(100, Math.max(0, score * 100))}%` }} />
                  </i>
                  <small>
                    {evidence && <span>{evidence.short}</span>}
                    <span>
                      {weight
                        ? `Counts for ${matchPoints(weight)}% · adds ${matchPoints(score * weight)} points`
                        : "Shown for information, not part of the total"}
                    </span>
                  </small>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="match-empty">
          The detailed scores were not saved with this result. Refresh the
          suggestions to see them.
        </p>
      )}
      <p className="match-note">
        Based on the match scores, the public profile and recent captions. It does not predict results.
      </p>
    </section>
  );
}

function MatchSearch({ search }: { search: NonNullable<MatchingResult["search"]> }) {
  return (
    <section className="match-details" aria-label="Search criteria">
      <h3>What the service looked for</h3>
      {search.notes && <p>{search.notes}</p>}
      <dl className="match-facts">
        {search.criteria.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
