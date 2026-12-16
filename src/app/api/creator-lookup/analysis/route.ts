import type { LookupContentAnalysis } from "@/features/creators/creator-lookup-types";
import {
  callProvider,
  creatorRef,
  errorResponse,
  json,
  number,
  record,
  text,
} from "@/infrastructure/creator-lookup-provider";

/** Common function words in the creators' main languages; terms made only of them say nothing. */
const stopwords = new Set(
  `a an and are as at be but by for from has have how i if in is it its me my not of on or our so
  that the their them they this to was we what when with you your all just like more out up about
  der die das und ist ihr ich du er sie es wir ein eine einen dem den des mit auf für von zu im in
  nicht auch wenn doch mal noch nur aber oder so wie was wer hier da dann schon sehr mein dein euch
  war waren sind bin bist hat habe haben wird ganz ganze ganzen einfach meine meinen deine impressum
  el la los las y de que en un una por para con es lo se del al como más pero su sus mi tu
  le les et des du une est pour pas sur au avec ce qui ne vous nous je il elle son sa ses
  il lo gli di che per non con una sono ma come
  ve bir bu da de ile için çok ama gibi daha en ne mi var yok ben sen o
  o os as um uma que não com por mais para é
  het een en van ik je dat de te op met voor niet zijn`.split(/\s+/),
);

function meaningful(term: string) {
  const words = term.toLowerCase().split(/\s+/);
  return term.length >= 3 && words.some((word) => word.length >= 3 && !stopwords.has(word));
}

function counts<K extends string>(value: unknown, key: K) {
  return (Array.isArray(value) ? value : [])
    .map((item) => {
      const row = record(item);
      const label = text(row?.[key])?.trim().replace(/^#/, "");
      const count = number(row?.count);
      return label && count != null ? { label, count } : null;
    })
    .filter((item): item is { label: string; count: number } => item !== null);
}

/**
 * Hashtags and terms a creator uses most, from their bio and recent captions. Free;
 * an untracked creator is fetched live, which counts toward the live-refresh limit.
 */
export async function POST(request: Request) {
  const ref = await creatorRef(request);
  if (!ref) return json({ error: "Invalid creator." }, 400);
  const result = await callProvider("analyze_creator_content", ref, {
    422: "Content insights are not available for this profile.",
    429: "Content insights are busy right now. Please try again later.",
  });
  if (!result.ok) return errorResponse(result.error);
  const data = result.data;
  const profile = record(data.profile);
  const band = record(data.follower_band);
  const min = number(band?.minValue);
  const max = number(band?.maxValue);
  const output: LookupContentAnalysis = {
    profile: profile
      ? {
          fullName: text(profile.full_name),
          bio: text(profile.bio),
          followers: number(profile.followers),
          location: text(profile.location),
        }
      : null,
    hashtags: counts(data.hashtags, "tag")
      .slice(0, 16)
      .map(({ label, count }) => ({ tag: label, count })),
    terms: counts(data.terms, "term")
      .filter(({ label }) => meaningful(label) && label.toLowerCase() !== ref.handle.toLowerCase())
      .slice(0, 12)
      .map(({ label, count }) => ({ term: label, count })),
    followerBand: min != null && max != null ? { min, max } : null,
    unavailable:
      data.status === "unavailable"
        ? text(data.reason) ?? "No posts or bio could be found for this creator."
        : null,
  };
  return json(output);
}
