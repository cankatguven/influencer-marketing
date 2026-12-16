import type { Creator, MatchDetails, MatchTargets } from "@/domain/types";
import { countryName, creatorLocation } from "@/features/creators/creator-location";
import { compact } from "@/lib/model";

/**
 * Explains a match in plain words from what is already on file: the service's scores
 * and weights, the creator's public profile and what the search looked for. Nothing is
 * re-ranked, fetched or generated. A value that is missing is called missing, because
 * the service also gives a low score when it simply does not know.
 */
export type MatchExplanation = {
  headline: string;
  /** What speaks for this creator. */
  reasons: string[];
  /** What scored low or is not known. */
  checks: string[];
  /** The topics behind `checks`, for one-line summaries. */
  checkTopics: string[];
};

type Subject = Pick<
  Creator,
  | "followers"
  | "engagement"
  | "lookupEngagement"
  | "lookupVerified"
  | "source"
  | "platform"
  | "city"
  | "country"
  | "bio"
>;
/** `fits` compares the profile with the target; undefined when that cannot be told. */
type Evidence = { sentence: string; short: string; fits?: boolean };
type Part = { key: string; score: number; weight: number };

// Wording thresholds only. They never change a score or the order of creators.
const STRONG = 0.6;
const WEAK = 0.5;
const MATERIAL_WEIGHT = 0.1;
const LIMITED = 0.4;

const strengths: Record<string, (score: number) => string> = {
  engagement: () => "strong engagement",
  llm_relevance: (score) => (score >= 0.8 ? "a close fit with the brief" : "a good fit with the brief"),
  followers: () => "a well-sized audience",
  location: () => "the right location",
  bio_relevance: () => "matching bio keywords",
};
/** Completes a headline that has only one strength; the numbers follow in the text. */
const tradeoffs: Record<string, string> = {
  engagement: "but weaker engagement",
  llm_relevance: "but less relevant to the brief",
  followers: "but a lower score for audience size",
  location: "with the location to confirm",
  bio_relevance: "but few matching bio keywords",
};
const topics: Record<string, string> = {
  engagement: "engagement",
  llm_relevance: "relevance",
  followers: "audience size",
  location: "location",
  bio_relevance: "bio keywords",
};

const fraction = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
const capital = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());
const list = (items: string[], word = "and") =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${word} ${items.at(-1)}`;
const outOf100 = (score: number) => `${Math.round(score * 100)}/100`;
export const matchPoints = (value: number) => Math.round(value * 1000) / 10;

function compare(value: number, [from, to]: [number | null, number | null], show: (n: number) => string) {
  const range =
    from !== null && to !== null
      ? `${show(from)}–${show(to)}`
      : from !== null
        ? `${show(from)}+`
        : to !== null
          ? `up to ${show(to)}`
          : "";
  if (!range) return null;
  const place = from !== null && value < from ? "below" : to !== null && value > to ? "above" : "within";
  return { range, place, fits: place === "within" };
}

/** Search words that appear as whole words in the bio. */
function bioWords(bio: string, keywords: string[] = []) {
  return [...new Set(keywords.map((word) => word.trim().toLowerCase()).filter(Boolean))]
    .filter((word) =>
      new RegExp(
        `(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`,
        "iu",
      ).test(bio),
    )
    .slice(0, 3);
}

/** The facts behind one criterion, or null when only its score is known. */
export function matchEvidence(
  key: string,
  creator: Subject,
  targets: MatchTargets | undefined,
  market: string,
): Evidence | null {
  if (key === "engagement") {
    const rate = creator.source === "lookup" ? creator.lookupEngagement : creator.engagement;
    if (rate == null) return null;
    const target = targets?.engagement && compare(rate, targets.engagement, (n) => `${n}%`);
    return target
      ? {
          sentence: `The engagement rate of ${rate}% is ${target.place} the ${target.range.replace("–", " to ")} target`,
          short: `${rate}% · target ${target.range}`,
          // More engagement than asked for is not a drawback.
          fits: target.place !== "below",
        }
      : { sentence: `The engagement rate is ${rate}%`, short: `${rate}%` };
  }
  if (key === "followers") {
    if (!creator.followers) return null;
    const size = compact(creator.followers);
    const target = targets?.followers && compare(creator.followers, targets.followers, compact);
    return target
      ? {
          sentence: `The audience of ${size} followers is ${target.place} the ${target.range.replace("–", " to ")} target`,
          short: `${size} · target ${target.range}`,
          fits: target.fits,
        }
      : { sentence: `The audience counts ${size} followers`, short: `${size} followers` };
  }
  if (key === "location") {
    const places = targets?.countries?.length
      ? targets.countries
      : market && market !== "Global"
        ? [market]
        : [];
    const wanted = list(places, "or");
    const stated = creator.country
      ? [creator.city, countryName(creator.country)].filter(Boolean).join(", ")
      : "";
    if (stated) {
      if (!wanted) return { sentence: `The profile lists ${stated}`, short: stated };
      const fits = places.some((place) => place.toLowerCase() === countryName(creator.country).toLowerCase());
      return {
        sentence: fits
          ? `The profile lists ${stated}, in the target market`
          : `The profile lists ${stated} while the search targeted ${wanted}, so check the location before inviting`,
        short: `${stated} · target ${wanted}`,
        ...(fits && { fits }),
      };
    }
    const hint = creatorLocation(creator).replace(" (from bio)", "");
    return {
      sentence: hint
        ? `The profile states no location, though a flag in the bio points to ${hint}. Confirm it before inviting`
        : `The profile states no location, so confirm ${wanted ? `the link to ${wanted}` : "it"} before inviting`,
      short: `Not stated on the profile${wanted ? ` · target ${wanted}` : ""}`,
    };
  }
  if (key === "bio_relevance") {
    const words = bioWords(creator.bio ?? "", targets?.keywords).map((word) => `“${word}”`);
    return words.length
      ? { sentence: `The bio mentions ${list(words)} from the search keywords`, short: `Mentions ${list(words)}`, fits: true }
      : null;
  }
  return null;
}

/** Null when there are no weighted scores to explain. */
export function explainMatch(
  match: MatchDetails,
  creator: Subject,
  market: string,
  targets = match.targets,
): MatchExplanation | null {
  const parts: Part[] = Object.entries(match.scores ?? {}).flatMap(([key, score]) => {
    const weight = match.weights?.[key];
    return fraction(score) && fraction(weight) && weight > 0 ? [{ key, score, weight }] : [];
  });
  // Source quality describes the data, not the creator, so it stays in the breakdown.
  const known = parts.filter((part) => strengths[part.key]);
  if (!known.length) return null;

  const gained = (part: Part) => part.score * part.weight;
  const lost = (part: Part) => (1 - part.score) * part.weight;
  const strong = known
    .filter((part) => part.score >= STRONG)
    .sort((a, b) => gained(b) - gained(a) || a.key.localeCompare(b.key))
    .slice(0, 3);
  const weak = known
    .filter((part) => part.score < WEAK && part.weight >= MATERIAL_WEIGHT)
    .sort((a, b) => lost(b) - lost(a) || a.key.localeCompare(b.key))
    .slice(0, 3);

  const total = parts.reduce((sum, part) => sum + gained(part), 0);
  const largest = Math.max(...parts.map(gained));
  // Only when the parts really add up to the score shown next to it.
  const addsUp =
    parts.length > 1 && fraction(match.fitScore) && Math.abs(total - match.fitScore) < 0.01;
  const leads = (part: Part) =>
    addsUp && gained(part) === largest && fraction(match.fitScore)
      ? `, and that adds the most to the score: ${matchPoints(gained(part))} of ${Math.round(match.fitScore * 100)} points`
      : "";
  const evidence = (key: string) => matchEvidence(key, creator, targets, market);

  const reasons = strong.map((part) => {
    if (part.key === "llm_relevance")
      return `AI rated the profile ${outOf100(part.score)} for relevance to the brief${leads(part)}.`;
    const found = evidence(part.key);
    if (!found) return `${capital(topics[part.key])} scored ${outOf100(part.score)}${leads(part)}.`;
    // Facts and score can point in different directions; then both are said.
    if (found.fits === false)
      return `${found.sentence}, yet ${topics[part.key]} scored ${outOf100(part.score)}.`;
    // Without a target to compare with, the score says how the value was judged.
    const judged = found.fits === undefined ? `, which scored ${outOf100(part.score)}` : "";
    return `${found.sentence}${leads(part) || judged}.`;
  });
  const bio = evidence("bio_relevance");
  if (bio && match.scores?.bio_relevance !== 0 && !strong.some((part) => part.key === "bio_relevance"))
    reasons.push(`${bio.sentence}.`);
  if (creator.lookupVerified) reasons.push(`The account is verified on ${creator.platform}.`);

  const checks = weak.map((part, index) => {
    const found = evidence(part.key);
    const scored = `scored only ${outOf100(part.score)}`;
    const sentence =
      part.key === "llm_relevance"
        ? `AI rated the profile only ${outOf100(part.score)} for relevance to the brief`
        : !found
          ? `${capital(topics[part.key])} ${scored}`
          : found.fits
            ? `${found.sentence}, but ${topics[part.key]} ${scored}`
            : found.fits === undefined && part.key !== "location"
              ? `${found.sentence}, which ${scored}`
              : found.sentence;
    const gap =
      index === 0 && addsUp
        ? ` This is the largest gap in the score: ${matchPoints(gained(part))} of a possible ${matchPoints(part.weight)} points.`
        : "";
    return `${sentence}.${gap}`;
  });

  const names = list(strong.slice(0, 2).map((part) => strengths[part.key](part.score)));
  const headline =
    fraction(match.fitScore) && match.fitScore < LIMITED
      ? `Limited fit overall${names && `, despite ${names}`}`
      : names
        ? capital(names) + (strong.length === 1 && weak.length ? `, ${tradeoffs[weak[0].key]}` : "")
        : "A mixed fit with no clear standout";
  if (!reasons.length && !checks.length)
    reasons.push("Every weighted score sits in the middle, so no single reason carries this match.");
  return { headline, reasons, checks, checkTopics: weak.map((part) => topics[part.key]) };
}

/** The same explanation in two short lines for lists; without scores, the creator's own bio. */
export function matchHighlights(
  match: MatchDetails | undefined,
  creator: Subject,
  market: string,
  targets = match?.targets,
): { headline?: string; text: string } {
  const reason = match && explainMatch(match, creator, market, targets);
  if (!reason) return { text: creator.bio?.trim() || "Open the profile to see more about this creator." };
  const relevance = match.scores?.llm_relevance;
  const facts = [
    fraction(relevance) && `AI relevance ${outOf100(relevance)}`,
    match.scores?.bio_relevance !== 0 && matchEvidence("bio_relevance", creator, targets, market)?.short,
    reason.checkTopics.length > 0 && `Check ${list(reason.checkTopics)}`,
  ].filter(Boolean);
  return { headline: reason.headline, text: facts.join(" · ") };
}
