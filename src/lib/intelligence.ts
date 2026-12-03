import { creators,type Opportunity,type Product,type Tenant } from "./model";

// Editorial demo scenarios selected from product attributes, never live research.
function creativeAngle(product: Product) {
  const attributes =
    `${product.name} ${product.category} ${product.description}`.toLowerCase();
  if (/lip|gloss/.test(attributes))
    return {
      title: "A shade for your everyday.",
      direction:
        "Film an unfiltered shade swatch, a texture close-up and one everyday look. Keep lighting consistent so viewers can judge the colour and finish.",
      need: "Help viewers judge shade and finish before choosing a lip product.",
    };
  if (/technology|headphone|earbud|keyboard|speaker|smartwatch/.test(attributes))
    return {
      title: "A setup that works in real life.",
      direction:
        "Show the device in a real desk, commute or listening setup. Demonstrate its visible design and everyday use; only mention technical performance you can verify.",
      need: "Help viewers see how the device fits into a practical daily setup.",
    };
  if (/linen|clothing|style|fashion/.test(attributes))
    return {
      title: "One piece. Three real days.",
      direction:
        "Style one piece for three everyday occasions. Show fabric movement, fit and a close-up of the material; describe personal comfort without unsupported sustainability claims.",
      need: "Help viewers understand fit and versatility before choosing an everyday wardrobe piece.",
    };
  if (/cleanser|cleansing/.test(attributes))
    return {
      title: "The first step, made simple.",
      direction:
        "Show a short evening cleansing routine: application, rinsing and a personal description of how skin feels. Avoid treatment claims or dramatic before-and-after edits.",
      need: "Make the first step of a skincare routine easy to understand and repeat.",
    };
  if (/moisturiz|cream/.test(attributes))
    return {
      title: "Comfort you can show.",
      direction:
        "Show the amount used, how the moisturizer spreads and its finish in natural light. Build the story around a daily comfort ritual and the creator's own experience.",
      need: "Help viewers assess texture and finish when choosing a daily moisturizer.",
    };
  if (/serum|skincare/.test(attributes))
    return {
      title: "A closer look at your daily glow.",
      direction:
        "Open with a texture close-up, then show where the product fits in a morning routine. Describe the visible finish and personal experience without promising treatment results.",
      need: "Help viewers see how this product fits into an existing routine.",
    };
  return {
    title: "See it in everyday use.",
    direction: `Demonstrate ${product.name} in one relevant everyday situation. Explain one verified attribute from the product description and invite practical questions.`,
    need: "Help viewers understand a practical use case before deciding whether the product fits their needs.",
  };
}

export function matchingSampleCreators(product: Product, market: string) {
  const category = product.category.toLowerCase();
  const categories = /beauty|skincare/.test(category)
    ? ["beauty", "skincare"]
    : /style|fashion/.test(category)
      ? ["style", "lifestyle"]
      : [category];
  return creators
    .filter(
      (creator) =>
        creator.country === market &&
        categories.includes(creator.category.toLowerCase()),
    )
    .sort((a, b) => b.engagement - a.engagement);
}

export function catalogueComparison(tenant: Tenant, product: Product) {
  const observed = tenant.products.filter(
    (p) => Number.isFinite(p.trend) && p.trend !== 0,
  );
  if (!observed.length || !product.trend)
    return "No sample interest observation is available for this product; zero is treated as unmeasured in this demo catalogue.";
  if (observed.length === 1)
    return "Only one product has a sample interest observation; a comparative ranking is not available.";
  const rank = 1 + observed.filter((p) => p.trend > product.trend).length;
  const tied = observed.filter((p) => p.trend === product.trend).length > 1;
  return `${tied ? "Joint rank" : "Rank"} ${rank} of ${observed.length} measured products by sample interest change. This compares interest only, not sales or overall campaign potential.`;
}

export function analyzeOpportunity(
  tenant: Tenant,
  product: Product,
  market: string,
): Omit<Opportunity, "id" | "createdAt"> {
  const angle = creativeAngle(product);
  const pool = matchingSampleCreators(product, market);
  const measured = Number.isFinite(product.trend) && product.trend !== 0;
  const signal = measured
    ? `${product.trend > 0 ? "+" : ""}${product.trend}%`
    : "Not measured";
  const local = pool.length
    ? `${pool.length} ${product.category.toLowerCase()} or adjacent-category creator${pool.length === 1 ? "" : "s"} in the ${market} sample: ${pool.map((p) => p.name).join(", ")}.`
    : `No relevant creators are present in the ${market} sample. Validate local creator availability before committing a budget.`;
  const recommendation =
    product.trend < 0
      ? `Keep ${product.name} in validation for ${market}: sample interest is declining. Test the creative concept with a small audience before commissioning a wider campaign.`
      : measured && pool.length
        ? `Start a small ${tenant.types.includes("Fixed") ? "fixed-fee creator" : "UGC"} test in ${market}. Use ${pool[0].name} as a shortlist starting point; review audience location and fees, then compare saves and meaningful engagement before expanding.`
        : `Validate ${product.name} in ${market} before scaling. ${!measured ? "Collect an interest baseline first. " : ""}${!pool.length ? "Find relevant local creators first. " : ""}Use a small creative test to learn, without assuming sales impact.`;
  return {
    tenantId: tenant.id,
    productId: product.id,
    productName: product.name,
    market,
    title: angle.title,
    direction: angle.direction,
    rationale: `${angle.need} ${measured ? `The catalogue's ${signal} sample interest change ${product.trend > 0 ? "makes this a timely concept to test" : "calls for validation before a broader investment"}.` : "An interest baseline is still needed to judge timing."}`,
    recommendation,
    signal,
    comparison: catalogueComparison(tenant, product),
    creatorIds: pool.map((p) => p.id),
    coverage:
      measured && pool.length && product.description.trim()
        ? "Directional"
        : "Limited evidence",
    evidence: [
      {
        label: "Interest & timing",
        source:
          "Demo catalogue · illustrative 30-day change · not market-specific",
        finding: `${signal}. ${catalogueComparison(tenant, product)}`,
      },
      {
        label: "Product & brand fit",
        source: `${tenant.name} · saved product facts & brand knowledge`,
        finding: `${product.description || "No product description supplied; confirm product attributes before drafting claims."} Brand direction: ${tenant.knowledge}`,
      },
      {
        label: "Local creator coverage",
        source: `Demo creator directory · ${market} · country and category filter`,
        finding: `${local} Creator location is not proof of audience location.`,
      },
    ],
    limitation:
      "Creative directions are editorial demo hypotheses, not observed consumer research. Interest is a catalogue sample, not local demand or a sales forecast. Check audience fit and substantiate product claims before launch.",
  };
}

export function opportunityBrief(opportunity: Opportunity) {
  return `OPPORTUNITY CONTEXT\n${opportunity.productName} · ${opportunity.market}\n\nWHY THIS PRODUCT, WHY NOW\n${opportunity.rationale}\n\nCREATIVE DIRECTION\n${opportunity.title}\n${opportunity.direction}\n\nRECOMMENDED TEST\n${opportunity.recommendation}\n\nEVIDENCE & LIMITS\n${opportunity.evidence.map((item) => `${item.label} (${item.source}): ${item.finding}`).join("\n")}\n${opportunity.limitation}`;
}
