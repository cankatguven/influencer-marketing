import type { CreatorEnrichment } from "./creator-enrichment-types";

/**
 * The shape of a saved full profile. Raise it whenever `CreatorEnrichment` gains fields, so
 * profiles saved before can be recognised and refreshed instead of read as complete.
 */
export const ENRICHMENT_SHAPE = 2;

/**
 * A full profile saved by an earlier version, with the fields it predates left empty, so
 * the page can always show it. Nothing is guessed: what was not saved stays missing.
 */
export function upgradeEnrichment(value: unknown): CreatorEnrichment | null {
  if (!value || typeof value !== "object") return null;
  // An old copy may lack any field, nested ones included.
  type Audience = NonNullable<CreatorEnrichment["audience"]>;
  const saved = value as Partial<Omit<CreatorEnrichment, "audience" | "flags" | "partnerships">> & {
    audience?: Partial<Audience> | null;
    flags?: Partial<CreatorEnrichment["flags"]>;
    partnerships?: Partial<CreatorEnrichment["partnerships"]>;
  };
  if (!saved.platform || !saved.handle) return null;
  return {
    ...saved,
    flags: { private: null, business: null, videoCreator: null, streamer: null, ...saved.flags },
    following: saved.following ?? null,
    lastReel: saved.lastReel ?? null,
    links: saved.links ?? [],
    accounts: saved.accounts ?? [],
    growth: saved.growth ?? [],
    niches: saved.niches ?? [],
    brands: saved.brands ?? [],
    tagged: saved.tagged ?? [],
    hashtags: saved.hashtags ?? [],
    partnerships: {
      brandDeals: null,
      paidPartnership: null,
      affiliateLinks: null,
      merch: null,
      ...saved.partnerships,
    },
    audience: saved.audience
      ? {
          countries: [],
          cities: [],
          languages: [],
          ages: [],
          genders: [],
          ageGender: [],
          reachability: [],
          interests: [],
          credibility: null,
          ...saved.audience,
        }
      : null,
  } as CreatorEnrichment;
}
