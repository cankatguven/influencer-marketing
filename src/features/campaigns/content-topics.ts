import type { LookupContentAnalysis } from "@/features/creators/creator-lookup-types";

/**
 * Turns hashtags, caption terms and bios into topics a brand would use. Only topics on
 * this list are named, so a stray hashtag never ends up in a sentence.
 */
type Field = "beauty" | "fashion" | "home" | "sport" | "food" | "tech" | "life";
export type Topic = { id: string; label: string; field: Field; broad?: boolean };

const topics: (Topic & { match: RegExp })[] = [
  { id: "lashes", field: "beauty", label: "mascara and lash looks", match: /mascara|lash(es)?\b|(eye|fake|false)lash|wimper|pestañ|kirpik/ },
  { id: "lips", field: "beauty", label: "lip looks", match: /\blip|lip(stick|gloss|liner|combo|care|oil|tint)|gloss\b|lippen(stift|pflege)/ },
  { id: "nails", field: "beauty", label: "nail looks", match: /\bnails?(\b|art|polish|design|inspo)|(gel|press.?on|spring|summer|winter)nails|manicure|nagel(lack|design)|nägel/ },
  { id: "eyes", field: "beauty", label: "eye makeup", match: /eye.?(shadow|liner|makeup|look)|lidschatten/ },
  { id: "complexion", field: "beauty", label: "complexion and blush looks", match: /\bblush|foundation|concealer|contour|bronzer|highlighter|\bteint/ },
  { id: "skincare", field: "beauty", label: "skincare routines", match: /skin.?care|hautpflege|\bserum|glass.?skin|glow.?skin|clear.?skin|hydration|moisturi[sz]er|sunscreen|cilt.?bak/ },
  { id: "hair", field: "beauty", label: "hair styling", match: /\bhair|hair(style|care|cut|color|tutorial)|frisur|haar(e|pflege)/ },
  { id: "fragrance", field: "beauty", label: "fragrance", match: /perfume|parfum|fragrance/ },
  { id: "looks", field: "beauty", label: "makeup transformations", match: /transformation|before.?and.?after|glow.?up/ },
  { id: "tutorials", field: "beauty", label: "makeup tutorials", match: /(makeup|make.?up|beauty|schmink).?tutorial|tutorial.?(makeup|maquillaje)/ },
  { id: "hacks", field: "beauty", label: "beauty tips and hacks", match: /(beauty|makeup|make.?up).?(hack|tip|tipp|trick)/ },
  { id: "grwm", field: "beauty", label: "get-ready-with-me videos", match: /grwm|get.?ready.?with.?me/ },
  { id: "makeup", field: "beauty", label: "makeup", broad: true, match: /make.?up|maquilla|makyaj|schminke|\bmua\b/ },
  { id: "beauty", field: "beauty", label: "beauty", broad: true, match: /beauty|kosmetik|cosmetic|güzellik|belleza|beauté/ },
  { id: "reviews", field: "life", label: "product reviews and hauls", match: /review|unboxing|\bhaul|\bdupe/ },
  { id: "fashion", field: "fashion", label: "fashion and outfits", match: /fashion|\bootd\b|outfit|streetwear|\bmode\b|\bmoda\b/ },
  { id: "home", field: "home", label: "home and interiors", match: /interior|home.?(decor|office|inspo)|wohnen|einrichtung/ },
  { id: "fitness", field: "sport", label: "fitness and training", match: /fitness|workout|\bgym\b|training|running|yoga|pilates/ },
  { id: "food", field: "food", label: "food and recipes", match: /recipe|rezept|\bfood|foodie|cooking|kochen|baking|coffee/ },
  { id: "tech", field: "tech", label: "tech and gadgets", match: /\btech\b|gadget|headphone|speaker|keyboard|gaming|desk.?setup|electronics/ },
  { id: "travel", field: "life", label: "travel", match: /travel|reisen|wanderlust/ },
  { id: "family", field: "life", label: "family life", match: /\bmom\b|\bmum\b|momlife|mama|family|familie|parenting/ },
  { id: "wellness", field: "life", label: "wellness and self-care", match: /wellness|self.?care|mindful/ },
  { id: "lifestyle", field: "life", label: "everyday lifestyle", broad: true, match: /lifestyle|daily.?life|everyday|\bvlog/ },
  { id: "comedy", field: "life", label: "comedy", match: /comedy|humou?r|\bfunny|sketch/ },
];

const find = (value: string) => topics.filter((topic) => topic.match.test(value.toLowerCase()));

export const topicsIn = (value: string | null | undefined): Topic[] => (value ? find(value) : []);

/** What recent captions and hashtags are about, most used first. One mention is not a focus. */
export function contentTopics(content: LookupContentAnalysis | null | undefined): Topic[] {
  const counts = new Map<Topic, number>();
  for (const { text, count } of [
    ...(content?.hashtags ?? []).map(({ tag, count }) => ({ text: tag, count })),
    ...(content?.terms ?? []).map(({ term, count }) => ({ text: term, count })),
  ])
    for (const topic of find(text)) counts.set(topic, (counts.get(topic) ?? 0) + count);
  return [...counts]
    .filter(([, count]) => count > 1)
    .sort(([, a], [, b]) => b - a)
    .map(([topic]) => topic);
}

/** Up to four labels: the product's own topics first, broad words only when little else is known. */
export function topicLabels(found: Topic[], wanted: Topic[] = []) {
  const ids = new Set(wanted.filter((topic) => !topic.broad).map((topic) => topic.id));
  const specific = found.filter((topic) => !topic.broad);
  const named = specific.length > 1 ? specific : [...specific, ...found.filter((topic) => topic.broad)];
  return [...named]
    .sort((a, b) => Number(ids.has(b.id)) - Number(ids.has(a.id)))
    .slice(0, 4)
    .map((topic) => topic.label);
}
