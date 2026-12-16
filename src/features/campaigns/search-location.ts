import type { Creator, MatchDetails, MatchTargets } from "@/domain/types";
import { countryName, creatorLocation } from "@/features/creators/creator-location";

/**
 * The service searches with a country filter, but its results rarely repeat the country,
 * and it then scores the location as unknown. The filter has already answered that
 * question, so the location counts as a match and the total is added up again with the
 * service's own weights. Nothing else changes, and the country is never shown as the
 * creator's stated location.
 *
 * The score stays as it was when the profile names a location, when a flag in the bio
 * points elsewhere, or when the search did not filter by country.
 */
export function withSearchLocation<T extends MatchDetails>(
  match: T,
  creator: Pick<Creator, "city" | "country" | "bio">,
  targets: MatchTargets | undefined = match.targets,
): T {
  const score = match.scores?.location;
  const weight = match.weights?.location;
  if (
    match.locationFromSearch ||
    match.fitScore == null ||
    score == null ||
    !weight ||
    score >= 1 ||
    !targets?.countries?.length ||
    targets.countryNotFiltered ||
    creator.city ||
    creator.country
  )
    return match;
  const flag = creatorLocation(creator).replace(" (from bio)", "").toLowerCase();
  if (flag && !targets.countries.some((country) => countryName(country).toLowerCase() === flag)) return match;
  return {
    ...match,
    fitScore: Math.min(1, match.fitScore + (1 - score) * weight),
    scores: { ...match.scores, location: 1 },
    locationFromSearch: true,
    // Written for the earlier score; it is put into words again.
    explanation: undefined,
  };
}

/** The same for a whole result. Creators keep the order of their total score. */
export function rankWithSearchLocation<T extends MatchDetails>(
  matches: T[],
  creatorOf: (match: T) => Pick<Creator, "city" | "country" | "bio">,
  targets?: MatchTargets,
): T[] {
  const next = matches.map((match) => withSearchLocation(match, creatorOf(match), targets));
  const ordered = matches.every(
    (match, index) => !index || (matches[index - 1].fitScore ?? 0) >= (match.fitScore ?? 0),
  );
  if (!ordered || next.every((match, index) => match === matches[index])) return next;
  return [...next]
    .sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0))
    .map((match, index) => ({ ...match, rank: matches[index].rank }));
}
