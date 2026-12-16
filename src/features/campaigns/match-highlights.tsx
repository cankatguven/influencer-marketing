import type { Creator, MatchDetails, MatchTargets, Product } from "@/domain/types";
import { matchHighlights } from "./match-summary";

/** Why this creator, in two short lines for a list row. The side panel has the full reason. */
export function MatchHighlights({
  match,
  creator,
  market,
  targets,
  product,
}: {
  match?: MatchDetails;
  creator: Creator;
  market: string;
  targets?: MatchTargets;
  product?: Product;
}) {
  const { headline, text } = matchHighlights(match, creator, { market, targets, product });
  return (
    <small className="match-highlights">
      {headline && <b>{headline}</b>}
      {text && <span>{text}</span>}
    </small>
  );
}
