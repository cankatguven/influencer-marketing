import type { Creator, MatchDetails, MatchTargets, Product } from "@/domain/types";
import { countryName, creatorLocation } from "@/features/creators/creator-location";
import type { LookupContentAnalysis } from "@/features/creators/creator-lookup-types";
import { compact } from "@/lib/model";
import { contentTopics, topicLabels, topicsIn } from "./content-topics";

/**
 * Writes a short commentary on a match from what is already on file: the service's
 * scores and weights, the public profile, recent captions, the product and what the
 * search looked for. No model is called and nothing is re-ranked. The numbers live in
 * the score breakdown, so the text speaks about content, audience and what to confirm.
 * A value that is missing is called missing, because the service also gives a low
 * score when it simply does not know.
 */
export type MatchExplanation = {
  headline: string;
  commentary: string;
  /** What to confirm before inviting; empty when nothing stands out. */
  check: string;
  /** The weak topics, for one-line summaries. */
  checkTopics: string[];
};

type Subject = Pick<
  Creator,
  | "handle"
  | "followers"
  | "engagement"
  | "lookupEngagement"
  | "source"
  | "platform"
  | "city"
  | "country"
  | "bio"
>;
export type MatchContext = {
  market: string;
  targets?: MatchTargets;
  product?: Pick<Product, "name" | "category">;
  /** Hashtags and terms from recent captions, when they are known. */
  content?: LookupContentAnalysis | null;
};
type Evidence = { short: string };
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
  return { range, place };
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

const engagementOf = (creator: Subject) =>
  creator.source === "lookup" ? creator.lookupEngagement : creator.engagement;

function locationOf(creator: Subject, targets: MatchTargets | undefined, market: string) {
  const places = targets?.countries?.length
    ? targets.countries
    : market && market !== "Global"
      ? [market]
      : [];
  const country = creator.country && countryName(creator.country);
  return {
    wanted: list(places, "or"),
    stated: country ? [creator.city, country].filter(Boolean).join(", ") : "",
    fits: !!country && places.some((place) => place.toLowerCase() === country.toLowerCase()),
    /** A flag in the bio is a hint, not a stated location. */
    hint: country ? "" : creatorLocation(creator).replace(" (from bio)", ""),
  };
}

/** The fact behind one line of the score breakdown, or null when only its score is known. */
export function matchEvidence(
  key: string,
  creator: Subject,
  targets: MatchTargets | undefined,
  market: string,
): Evidence | null {
  if (key === "engagement") {
    const rate = engagementOf(creator);
    if (rate == null) return null;
    const target = targets?.engagement && compare(rate, targets.engagement, (n) => `${n}%`);
    return { short: target ? `${rate}% · target ${target.range}` : `${rate}%` };
  }
  if (key === "followers") {
    if (!creator.followers) return null;
    const size = compact(creator.followers);
    const target = targets?.followers && compare(creator.followers, targets.followers, compact);
    return { short: target ? `${size} · target ${target.range}` : `${size} followers` };
  }
  if (key === "location") {
    const { stated, wanted } = locationOf(creator, targets, market);
    return { short: `${stated || "Not stated on the profile"}${wanted ? ` · target ${wanted}` : ""}` };
  }
  if (key === "bio_relevance") {
    const words = bioWords(creator.bio ?? "", targets?.keywords).map((word) => `“${word}”`);
    return words.length ? { short: `Mentions ${list(words)}` } : null;
  }
  return null;
}

/** The same creator always gets the same wording, while neighbours in a list vary. */
function phrasing(handle: string) {
  const seed = [...handle].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  return (...options: string[]) => options[seed % options.length];
}

/** Null when there are no weighted scores to explain. */
export function explainMatch(
  match: MatchDetails,
  creator: Subject,
  { market, targets = match.targets, product, content }: MatchContext,
): MatchExplanation | null {
  const known: Part[] = Object.entries(match.scores ?? {}).flatMap(([key, score]) => {
    const weight = match.weights?.[key];
    // Source quality describes the data, not the creator, so it stays in the breakdown.
    return strengths[key] && fraction(score) && fraction(weight) && weight > 0
      ? [{ key, score, weight }]
      : [];
  });
  if (!known.length) return null;

  const gained = (part: Part) => part.score * part.weight;
  const lost = (part: Part) => (1 - part.score) * part.weight;
  const strong = known
    .filter((part) => part.score >= STRONG)
    .sort((a, b) => gained(b) - gained(a) || a.key.localeCompare(b.key));
  const weak = known
    .filter((part) => part.score < WEAK && part.weight >= MATERIAL_WEIGHT)
    .sort((a, b) => lost(b) - lost(a) || a.key.localeCompare(b.key))
    .slice(0, 3);
  const isStrong = (key: string) => strong.some((part) => part.key === key);
  const isWeak = (key: string) => weak.some((part) => part.key === key);
  const say = phrasing(creator.handle);
  const fit = fraction(match.fitScore) ? match.fitScore : null;

  // What they make, and how close that is to the product.
  const productTopics = topicsIn(product && `${product.name} ${product.category}`);
  const specific = productTopics.filter((topic) => !topic.broad);
  const posts = contentTopics(content);
  const inBio = topicsIn(creator.bio);
  const focus = [...new Set([...posts, ...inBio])];
  const relevance = known.find((part) => part.key === "llm_relevance")?.score ?? 0;
  const direct = focus.some((topic) => specific.some((item) => item.id === topic.id));
  const related = focus.some((topic) => productTopics.some((item) => item.field === topic.field));
  const distant = focus.length > 0 && productTopics.length > 0 && !related;

  const role =
    fit === null
      ? "a candidate to consider"
      : fit >= 0.7
        ? "a strong candidate"
        : fit >= 0.55
          ? "a promising candidate"
          : fit >= LIMITED
            ? "a possible candidate"
            : "a weaker match";
  const because = isWeak("llm_relevance")
    ? isStrong("engagement")
      ? ", mainly because of their active audience"
      : ""
    : direct
      ? say(
          " because what they already create is close to what the product is for",
          ", thanks to the close link between their content and the product",
        )
      : related
        ? say(
            " because their content sits in the same world as the product",
            ", as the product belongs to the topics they already cover",
          )
        : isStrong("llm_relevance")
          ? " because their profile suits the brief"
          : isStrong("engagement")
            ? ", mainly because of their active audience"
            : "";
  const sentences = [
    `This creator is ${role} for ${product?.name ?? "this campaign"}${fit !== null && fit < LIMITED ? "" : because}.`,
  ];

  if (focus.length) {
    const names = list(topicLabels(focus, productTopics));
    const source = !posts.length
      ? ""
      : inBio.some((topic) => !posts.includes(topic))
        ? "bio and recent posts"
        : "recent posts";
    const subject = source
      ? say(`Their ${source} focus on ${names}`, `In their ${source} they often turn to ${names}`)
      : `Their bio points to ${names}`;
    sentences.push(
      subject +
        (direct
          ? say(
              ", which gives natural opportunities to show the product in use.",
              ", so the product would have a natural place in content they already make.",
            )
          : related
            ? say(
                ", a setting where the product can appear without feeling out of place.",
                ", so their audience already expects this kind of product.",
              )
            : distant
              ? ", which is some distance from the product, so the brief would need a clear creative angle."
              : "."),
    );
  } else
    sentences.push(
      relevance >= STRONG
        ? "The AI review rated their profile as relevant to the brief, but their bio and recent captions say little about the topic, so look through their posts before you decide."
        : "Their bio and recent captions say little about what they create, so look through their posts before you decide.",
    );

  const rate = engagementOf(creator);
  const size = creator.followers ? `${compact(creator.followers)} followers` : "";
  const belowTarget =
    rate != null && targets?.engagement && compare(rate, targets.engagement, String)?.place === "below";
  if (rate == null)
    sentences.push(
      `${size ? `They reach ${size}, but no` : "No"} engagement rate is available, so ask for recent results before you settle on a fee.`,
    );
  else if (belowTarget || isWeak("engagement"))
    sentences.push(
      `${size ? `They reach ${size}, but a` : "A"} ${rate}% engagement rate points to a quieter audience than this campaign is looking for.`,
    );
  else if (isStrong("engagement"))
    sentences.push(
      `With ${size && `${size} and `}a ${rate}% engagement rate, ` +
        say(
          "they bring an engaged audience that could support meaningful interaction with the campaign.",
          "they speak to people who respond, which helps a campaign start real conversations.",
        ),
    );
  else sentences.push(`${size ? `They reach ${size} with a` : "They have a"} ${rate}% engagement rate, a steady base for the campaign.`);

  const place = locationOf(creator, targets, market);
  if (place.fits) sentences.push(`They are based in ${place.stated}, inside the target market.`);

  if (isWeak("llm_relevance"))
    sentences.push("The AI review found only a loose link between their profile and the brief, so treat this as an option rather than a first choice.");
  else if (relevance >= STRONG && focus.length && !distant)
    sentences.push(
      `The AI review also found their profile ${relevance >= 0.8 ? "highly relevant" : "relevant"} to the brief, ` +
        say(
          "which suggests the product can be integrated naturally into their existing style.",
          "a good sign that the collaboration would feel authentic to their audience.",
        ),
    );

  const checks = weak.flatMap(({ key }) => {
    if (key === "location") {
      if (place.fits) return [];
      if (place.stated)
        return place.wanted
          ? [`Their profile lists ${place.stated}, while the campaign targets ${place.wanted}. Ask where their audience is based before inviting.`]
          : [];
      return [
        `Their profile does not state a location${place.hint ? `, though a flag in the bio points to ${place.hint}` : ""}, so confirm ${place.wanted ? `the link to ${place.wanted}` : "it"} before inviting.`,
      ];
    }
    if (key === "followers") {
      const where =
        targets?.followers && creator.followers
          ? compare(creator.followers, targets.followers, compact)?.place
          : undefined;
      return [
        where === "above"
          ? "Their audience is larger than the campaign was looking for, which can also mean a higher fee."
          : where === "below"
            ? "Their audience is smaller than the campaign was looking for."
            : "Their audience size is not the closest fit for this search, so weigh it against the fee.",
      ];
    }
    if (key === "bio_relevance") return ["Few of the search keywords appear in their bio."];
    // Engagement and relevance are already part of the commentary.
    return [];
  });

  const names = list(strong.slice(0, 2).map((part) => strengths[part.key](part.score)));
  const headline =
    fit !== null && fit < LIMITED
      ? `Limited fit overall${names && `, despite ${names}`}`
      : names
        ? capital(names) + (strong.length === 1 && weak.length ? `, ${tradeoffs[weak[0].key]}` : "")
        : "A mixed fit with no clear standout";
  return {
    headline,
    commentary: sentences.join(" "),
    check: checks.join(" "),
    checkTopics: weak.map((part) => topics[part.key]),
  };
}

/** The same explanation in two short lines for lists; without scores, the creator's own bio. */
export function matchHighlights(
  match: MatchDetails | undefined,
  creator: Subject,
  context: MatchContext,
): { headline?: string; text: string } {
  const bio = creator.bio?.trim();
  const reason = match && explainMatch(match, creator, context);
  if (!reason) return { text: bio || "Open the profile to see more about this creator." };
  const productTopics = topicsIn(context.product && `${context.product.name} ${context.product.category}`);
  const focus = topicLabels(topicsIn(creator.bio), productTopics);
  const text = [
    focus.length > 0 && `Their bio points to ${list(focus)}.`,
    reason.checkTopics.length > 0 && `Worth checking: ${list(reason.checkTopics)}.`,
  ];
  return { headline: reason.headline, text: text.filter(Boolean).join(" ") };
}
