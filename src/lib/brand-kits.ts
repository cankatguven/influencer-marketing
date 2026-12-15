import { featureFlags } from "@/config/feature-flags";

/** Artwork and copy that give each Cosnova brand its own voice inside the shared theme. */
export type BrandKit = {
  /** Single-colour artwork used as a mask, so it follows the text colour in light and dark. */
  wordmark: { src: string; width: number; height: number };
  /** Short name and line for the sidebar; both must fit its narrowest width. */
  label: { name: string; line: string };
  /** Country label in the top bar, chosen for the presentation. */
  country: { name: string; flag: string };
  hero: {
    alt: string;
    title: [string, string];
    text: string;
    /** Renders the hero in the dark scheme, even in light mode. */
    dark?: boolean;
  };
  trend: string;
  ideaTitle: [string, string];
  ideaText: string;
  ideaTag: string;
  ideaAlt: string;
};

const germany = { name: "Germany", flag: "/brand/flags/de.svg" };
const usa = { name: "USA", flag: "/brand/flags/us.svg" };

const kits: Record<string, BrandKit> = {
  essence: {
    wordmark: { src: "/brand/cosnova/essence.svg", width: 103, height: 19 },
    label: { name: "essence", line: "Make beauty fun" },
    country: germany,
    hero: {
      alt: "Two friends blowing kisses in front of a pink wall",
      title: ["Make beauty fun.", "Make it together."],
      text: "Bright ideas, real laughter and creators who never take makeup too seriously. Find the next one to play with.",
    },
    trend: "Juicy, glossy lips",
    ideaTitle: ["Big smiles.", "Bold colour."],
    ideaText:
      "Creators who play with colour, and laugh at the smudges, are starting conversations in",
    ideaTag: "Made for fun.",
    ideaAlt: "Two friends laughing and making peace signs",
  },
  catrice: {
    wordmark: { src: "/brand/cosnova/catrice.png", width: 104, height: 16 },
    label: { name: "Catrice", line: "Own your magic" },
    country: usa,
    hero: {
      alt: "Three models with statement makeup against a stone wall",
      title: ["Own your magic.", "Every facet of it."],
      text: "Premium looks, within everyone’s reach. Meet the creators who turn a finish, a shade or a single lip into a statement.",
      dark: true,
    },
    trend: "Soft glam, real skin",
    ideaTitle: ["No filter.", "All glow."],
    ideaText:
      "Creators who show finish and texture up close are setting the tone in",
    ideaTag: "Own your magic.",
    ideaAlt: "Smiling creator applying a luminous fluid to her cheek",
  },
  inao: {
    wordmark: { src: "/brand/cosnova/inao.png", width: 52, height: 29 },
    label: { name: "INAO", line: "by essence" },
    country: germany,
    hero: {
      alt: "Colourful INAO serums and a cream on lilac steps",
      title: ["Feel good first.", "Glow from within."],
      text: "Skincare that lifts the mood as well as the routine. Find caring voices who make every ingredient easy to understand.",
    },
    trend: "Mood-lifting skincare",
    ideaTitle: ["Good mood.", "Good skin days."],
    ideaText:
      "Creators who share small, honest self-care moments are building trust in",
    ideaTag: "Inner & outer beauty.",
    ideaAlt: "INAO skincare in bright gradient bottles and refill pouches",
  },
};

/** The brand's kit, or undefined for workspaces outside the Cosnova presentation. */
export const brandKit = (tenantId: string): BrandKit | undefined =>
  featureFlags.cosnovaPresentation ? kits[tenantId] : undefined;

export const brandImage = (tenantId: string, file: string) =>
  `/images/cosnova/${tenantId}/${file}.jpg`;

/** Seeded products are named "<brand>-<file>"; returns their photo, or their campaign cover. */
export function brandProductImage(
  productId: string,
  kind: "photo" | "cover" = "photo",
) {
  const [tenantId, ...rest] = productId.split("-");
  const known =
    seededProducts.has(productId) ||
    (kind === "cover" && rangeCovers.has(productId));
  if (!brandKit(tenantId) || !known) return undefined;
  const file = rest.join("-");
  return brandImage(tenantId, kind === "cover" ? `cover-${file}` : file);
}

const seededProducts = new Set([
  "essence-juicy-bomb",
  "essence-lash-princess",
  "essence-glossy-glaze",
  "essence-gel-nail",
  "essence-barrier-hydra",
  "essence-milky-glazed",
  "catrice-soft-glam-fluid",
  "catrice-endless-matte",
  "catrice-baked-blush",
  "catrice-hyper-lash",
  "catrice-shine-bomb",
  "inao-bright-sense",
  "inao-dewy-drop",
  "inao-barrier-bae",
  "inao-pimple-buddy",
]);

/** Covers for campaigns about a whole range, which have no single product. */
const rangeCovers = new Set([
  "essence-jelly-bouncy",
  "catrice-own-your-magic",
  "inao-daily-happiness",
]);
