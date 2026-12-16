"use client";
import { useState, type ReactNode } from "react";
import { Avatar, Badge, Button, Icon, Modal } from "@/components/ui";
import type { Creator, MatchDetails, MatchTargets, Product } from "@/domain/types";
import { useMediaPreview } from "@/hooks/use-media-preview";
import { compact, money } from "@/lib/format";
import { summarizeBrief, visibleLines } from "./brief-summary";
import type { UploadedBrief } from "./brief-upload";
import { MatchHighlights } from "./match-highlights";

const day = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const either = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} or ${items.at(-1)}` : items[0];

/** The last step before a campaign is created: everything the approval below it covers. */
export function CampaignReview({
  facts,
  start,
  end,
  brief,
  briefFile,
  budget,
  fees,
  creators,
  matchOf,
  market,
  product,
  targets,
  onEdit,
  onOpenCreator,
}: {
  facts: [label: string, value: string][];
  start: string;
  end: string;
  brief: string;
  briefFile: UploadedBrief | null;
  budget: number;
  fees: number;
  creators: Creator[];
  matchOf: (id: string) => MatchDetails | undefined;
  market: string;
  product: Product;
  targets?: MatchTargets;
  onEdit: (step: number) => void;
  onOpenCreator: (id: string) => void;
}) {
  const [reading, setReading] = useState(false);
  const media = useMediaPreview(briefFile?.fileId);
  const summary = summarizeBrief(brief);
  const followers = creators.reduce((sum, creator) => sum + creator.followers, 0);

  return (
    <div className="campaign-review">
      <Section title="Campaign" onEdit={() => onEdit(0)}>
        <dl className="review-facts">
          {[...facts, ["Timeline", `${day(start)} – ${day(end)}`]].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        title="Creative brief"
        onEdit={() => onEdit(1)}
        actions={
          <Button variant="ghost" size="sm" icon="FileText" onClick={() => setReading(true)}>
            View full brief
          </Button>
        }
      >
        <h4>Campaign targets</h4>
        {summary.targets.length ? (
          <ul className="review-targets" aria-label="Campaign targets">
            {summary.targets.map((target) => (
              <li key={target.label}>
                <strong>{target.value}</strong>
                <span>{target.label}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="review-note">
            <Icon name="AlertCircle" size={14} />
            <span>We found no target figures in this brief. You can add them to the brief before you approve.</span>
          </p>
        )}
        {summary.excerpt && <p className="review-excerpt">{summary.excerpt}</p>}
        {summary.sections.length > 0 && (
          <dl className="review-brief">
            {summary.sections.map(({ key, label, lines }) => {
              const { shown, more } = visibleLines(lines);
              return (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>
                    {shown.length > 1 ? (
                      <ul>
                        {shown.map((line, index) => (
                          <li key={index}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      shown[0]
                    )}
                    {more > 0 && <small>{more} more in the full brief</small>}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
        {summary.sections.length > 0 && summary.missing.length > 0 && (
          <p className="review-missing">
            This brief has no separate heading for {either(summary.missing)}. Check the full brief before you approve.
          </p>
        )}
      </Section>

      <Section title={`Creators (${creators.length})`} onEdit={() => onEdit(2)}>
        <ul className="review-creators">
          {creators.map((creator) => {
            const match = matchOf(creator.id);
            const lookup = creator.source === "lookup";
            const engagement = lookup ? creator.lookupEngagement : creator.engagement;
            return (
              <li className="review-creator" key={creator.id}>
                <Avatar id={lookup ? undefined : creator.id} name={creator.name} photo={creator.photoUrl ?? undefined} size={42} />
                <div>
                  <strong>
                    <button type="button" className="creator-open" aria-label={`View ${creator.name}`} onClick={() => onOpenCreator(creator.id)}>
                      {creator.name}
                    </button>
                    {!lookup && <Badge tone="green">{creator.match}% fit</Badge>}
                    {match?.fitScore != null && <Badge tone="purple">Match score {Math.round(match.fitScore * 100)}/100</Badge>}
                  </strong>
                  <span>
                    {compact(creator.followers)} followers · {engagement == null ? "Engagement unavailable" : `${engagement}% engagement`}
                  </span>
                  {lookup ? (
                    <MatchHighlights match={match} creator={creator} market={market} product={product} targets={targets} />
                  ) : (
                    <small>{`${creator.quality}% real audience. ${creator.category} storytelling with a personal point of view.`}</small>
                  )}
                </div>
                <div className="review-fee">
                  <b>{money(creator.fee)}</b>
                  <small>Suggested fee</small>
                </div>
              </li>
            );
          })}
        </ul>
        {creators.length > 1 && (
          <p className="review-total">
            {compact(followers)} followers combined. Audiences can overlap, so this is not expected reach.
          </p>
        )}
      </Section>

      <Section title="Budget" onEdit={() => onEdit(0)}>
        <dl className="review-budget">
          <div>
            <dt>Campaign budget</dt>
            <dd>{money(budget)}</dd>
          </div>
          <div>
            <dt>Suggested creator fees</dt>
            <dd>{money(fees)}</dd>
          </div>
          <div>
            <dt>Left to spend</dt>
            <dd>{money(budget - fees)}</dd>
          </div>
        </dl>
        {summary.budget !== undefined && summary.budget !== budget && (
          <p className="review-note">
            <Icon name="AlertCircle" size={14} />
            <span>
              The brief mentions a budget of {money(summary.budget)}, but this campaign is set to {money(budget)}.
            </span>
          </p>
        )}
      </Section>

      <Modal open={reading} onClose={() => setReading(false)} title="The full brief" description={briefFile?.name} wide>
        {media && (
          <a className="btn btn-secondary review-pdf" href={media.url} target="_blank" rel="noreferrer">
            <Icon name="ExternalLink" size={15} />
            Open PDF
          </a>
        )}
        <div className="review-full-brief">{brief}</div>
      </Modal>
    </div>
  );
}

function Section({
  title,
  onEdit,
  actions,
  children,
}: {
  title: string;
  onEdit: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="review-section" aria-label={title}>
      <header>
        <h3>{title}</h3>
        <div>
          {actions}
          <Button variant="ghost" size="sm" aria-label={`Edit ${title.replace(/ \(.*/, "").toLowerCase()}`} onClick={onEdit}>
            Edit
          </Button>
        </div>
      </header>
      {children}
    </section>
  );
}
