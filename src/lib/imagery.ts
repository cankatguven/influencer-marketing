"use client";
import type { Theme } from "@/design-system/themes";
import type { Product } from "@/domain/types";
import { brandImage, brandKit, brandProductImage, type BrandKit } from "@/lib/brand-kits";
import { useStore } from "@/lib/store";

type Story = {
  /** Full-bleed or shaped hero photography. Personalities without one keep pure geometry. */
  hero?: { alt: string };
  /** Renders the dashboard hero in the dark scheme, even in light mode. */
  heroDark?: boolean;
  trend: string;
  ideaTitle: [string, string];
  ideaText: string;
  ideaTag: string;
  ideaAlt: string;
};

/** Illustrative demo photography per personality. Sources: public/images/sources.json. */
const stories: Record<Theme, Story> = {
  essential: {
    trend: "Considered essentials",
    ideaTitle: ["Real people.", "Real reach."],
    ideaText: "Creators with genuine, everyday voices are driving deeper conversations in",
    ideaTag: "Made for real life.",
    ideaAlt: "A calm workspace with a laptop by the window",
  },
  ritual: {
    hero: { alt: "Rose-gold beauty tools on a soft linen surface" },
    trend: "Skin-first beauty",
    ideaTitle: ["Small routines.", "Real influence."],
    ideaText: "Creators with everyday rituals are driving deeper conversations in",
    ideaTag: "Made for real life.",
    ideaAlt: "Creator enjoying a quiet moment outdoors",
  },
  atelier: {
    hero: { alt: "Model in a tailored coat on a city street" },
    trend: "Quiet luxury edits",
    ideaTitle: ["Style,", "not trends."],
    ideaText: "Creators with a strong personal edit are shaping how people shop",
    ideaTag: "Worn, not styled.",
    ideaAlt: "Creator carrying shopping bags in the city",
  },
  circuit: {
    hero: { alt: "Close-up of a circuit board" },
    heroDark: true,
    trend: "Desk setup tours",
    ideaTitle: ["Real setups.", "Honest reviews."],
    ideaText: "Creators who test, compare and unbox are the most trusted voices in",
    ideaTag: "Tested for real.",
    ideaAlt: "Creator streaming from a gaming setup",
  },
  kinetic: {
    hero: { alt: "Sprinter in the starting blocks on a track" },
    trend: "Run club culture",
    ideaTitle: ["Train hard.", "Post real."],
    ideaText: "Creators who share real training, not highlight reels, are moving communities in",
    ideaTag: "Earned, not posed.",
    ideaAlt: "Athlete tying his running shoes in the city",
  },
  harvest: {
    hero: { alt: "A colourful bowl of fresh vegetables" },
    trend: "Weeknight recipes",
    ideaTitle: ["Good food.", "Shared tables."],
    ideaText: "Creators who cook, taste and share honestly are feeding conversations in",
    ideaTag: "Made to share.",
    ideaAlt: "Two creators cooking together at home",
  },
};

const coverSlots: Record<string, number> = {
  "campaign-serum": 1,
  "campaign-ritual": 2,
  "campaign-summer": 3,
};

const root = (theme: Theme) => `/images/personas/${theme}`;

export function coverImage(theme: Theme, cover: string) {
  // Cosnova presentation campaigns use their product id as the cover.
  const brandCover = brandProductImage(cover, "cover");
  if (brandCover) return brandCover;
  if (cover === "campaign-cosnova-blush") return "/images/products/cosnova-blush.jpg";
  return `${root(theme)}/cover-${coverSlots[cover] ?? 1}.jpg`;
}

/** Categories a brand can pick for a product; each maps to a photo pool. */
export const productCategories = [
  "Skincare",
  "Beauty",
  "Style",
  "Technology",
  "Sports & fitness",
  "Food & drink",
  "Home & living",
  "Other",
] as const;

const productPools: Record<string, string[]> = {
  skincare: ["skincare-1", "skincare-2", "skincare-3"],
  beauty: ["beauty-1", "skincare-1", "skincare-2"],
  style: ["style-1", "style-2", "style-3"],
  fashion: ["style-1", "style-2", "style-3"],
  technology: ["tech-1", "tech-2", "tech-3"],
  tech: ["tech-1", "tech-2", "tech-3"],
  sports: ["sports-1", "sports-2", "sports-3"],
  food: ["food-1", "food-2", "food-3"],
  home: ["home-1"],
  other: ["home-1"],
};

/** Hand-picked photos for the demo catalogue so every product matches its name. */
const productPhotos: Record<string, string> = {
  serum: "skincare-1",
  cream: "skincare-2",
  cleanser: "skincare-3",
  lip: "cosnova-lip",
  blush: "cosnova-blush",
  mascara: "cosnova-mascara",
  palette: "cosnova-palette",
  nail: "cosnova-nail",
  "north-headphones": "tech-1",
  "north-watch": "tech-2",
  "north-earbuds": "tech-3",
  "north-keyboard": "north-keyboard",
  "north-speaker": "north-speaker",
};

function poolFor(category: string) {
  const key = category.trim().toLowerCase();
  const match = Object.keys(productPools).find((k) => key.startsWith(k));
  return productPools[match ?? "other"];
}

/** Product photos follow the product itself, not the brand theme. */
export function productImage(product: Pick<Product, "id" | "category">) {
  const brandPhoto = brandProductImage(product.id);
  if (brandPhoto) return brandPhoto;
  const pool = poolFor(product.category);
  const hash = [...product.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  return `/images/products/${productPhotos[product.id] ?? pool[hash % pool.length]}.jpg`;
}

const ideaFrom = ({ trend, ideaTitle, ideaText, ideaTag, ideaAlt }: BrandKit) => ({
  trend,
  ideaTitle,
  ideaText,
  ideaTag,
  ideaAlt,
});

export function useImagery() {
  const { tenant } = useStore();
  const theme = tenant.theme;
  const kit = brandKit(tenant.id);
  const story = stories[theme];
  return {
    kit,
    story: { ...story, ...(kit && ideaFrom(kit)) },
    heroImage: kit
      ? brandImage(tenant.id, "hero")
      : story.hero
        ? `${root(theme)}/hero.jpg`
        : undefined,
    ideaImage: kit ? brandImage(tenant.id, "idea") : `${root(theme)}/idea.jpg`,
    cover: (cover: string) => coverImage(theme, cover),
    product: (id: string) => {
      const p = tenant.products.find((item) => item.id === id);
      return productImage(p ?? { id, category: "Other" });
    },
  };
}
