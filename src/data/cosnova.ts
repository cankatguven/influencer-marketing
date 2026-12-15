import type {
  AppState,
  Campaign,
  Message,
  Participation,
  Product,
  Stage,
} from "@/domain/types";
import { blankParticipation } from "@/domain/workflow";
import { makeTenant } from "./make-tenant";

/**
 * Seed data for the Cosnova presentation (see src/config/feature-flags.ts).
 * Product names, prices (Germany), sizes and shade counts come from the product
 * pages on essence.eu, catrice.eu and inao.eu (December 2026). Descriptions are
 * shortened from the same pages; INAO's are translated from German. Interest
 * trends, campaigns, brand knowledge and results are illustrative demo values.
 */
const products: Record<"essence" | "catrice" | "inao", Product[]> = {
  essence: [
    {
      id: "essence-juicy-bomb",
      name: "Juicy Bomb Shiny Lipgloss",
      category: "Beauty",
      price: 1.29,
      trend: 43,
      details: "10 ml · 8 shades",
      description:
        "An ultra-shiny gloss with a sheer coverage that fits all skin tones. The non-sticky texture glides on smoothly and leaves lips soft and juicy, with a fruity scent. The slanted tip makes it easy to apply.",
    },
    {
      id: "essence-lash-princess",
      name: "Lash Princess False Lash Effect Mascara",
      category: "Beauty",
      price: 3.99,
      trend: 36,
      details: "12 ml · Black",
      description:
        "A volumising black mascara that combines volume and length for a bold false-lash effect. The conical fibre brush catches even the shortest lashes and fans them out precisely.",
    },
    {
      id: "essence-glossy-glaze",
      name: "Glossy Glaze High Shine Lipstick",
      category: "Beauty",
      price: 2.99,
      trend: 28,
      details: "1.9 g · 5 shades",
      description:
        "A glossy lipstick with a high colour pay-off and a high-shine, glazed finish. Its buttery-soft texture melts onto the lips and feels comfortable to wear without drying them out.",
    },
    {
      id: "essence-gel-nail",
      name: "Gel Nail Colour",
      category: "Beauty",
      price: 1.79,
      trend: 21,
      details: "8 ml · 64 shades",
      description:
        "A vegan nail polish with a short list of ingredients, free of microplastic particles. It is easy to apply thanks to its broad double-touch brush, and the first coat is ready to shine in 40 seconds.",
    },
  ],
  catrice: [
    {
      id: "catrice-soft-glam-fluid",
      name: "Soft Glam Filter Fluid",
      category: "Beauty",
      price: 7.99,
      trend: 39,
      details: "30 ml · 9 shades",
      description:
        "A softly tinted, illuminating fluid for a soft-focus, radiant complexion. Wear it on its own, under or over make-up, or as a targeted highlight. With vitamin E and squalane.",
    },
    {
      id: "catrice-endless-matte",
      name: "Endless Matte Liquid Lipstick",
      category: "Beauty",
      price: 4.99,
      trend: 31,
      details: "4.5 ml · 14 shades",
      description:
        "A liquid lipstick with a comfortable, matte texture and a high colour payoff. Long-lasting and non-transfer, without making lips feel dry or sticky.",
    },
    {
      id: "catrice-baked-blush",
      name: "Soft Glam Baked Blush",
      category: "Beauty",
      price: 4.49,
      trend: 26,
      details: "5.6 g · 6 shades",
      description:
        "Blush and highlighter in one, with a soft, luminous finish. The velvety-smooth, feather-light texture blends effortlessly, and fine luminous pearls add a buildable glow.",
    },
    {
      id: "catrice-hyper-lash",
      name: "Hyper Lash Mascara",
      category: "Beauty",
      price: 5.99,
      trend: 18,
      details: "11 ml · 3 shades",
      description:
        "A lengthening and volumising mascara for defined, eye-catching lashes. The fibre brush coats each lash from root to tip for a buildable effect, natural or dramatic, without clumping.",
    },
  ],
  inao: [
    {
      id: "inao-bright-sense",
      name: "Bright Sense Hydra Plump & Glow Serum",
      category: "Skincare",
      price: 11.99,
      trend: 47,
      details: "30 ml · 2% vitamin C",
      description:
        "A face serum for dry, dull or uneven skin that combines hyaluronic acid with AHA and vitamin C. The fast-absorbing formula is made for layering and leaves the complexion glowing.",
    },
    {
      id: "inao-dewy-drop",
      name: "Dewy Drop Deep Hydration Serum",
      category: "Skincare",
      price: 9.99,
      trend: 34,
      details: "30 ml · 2% hyaluron",
      description:
        "An intensely hydrating serum with hyaluronic acid, magnesium and sodium PCA. It replenishes the skin's moisture drop by drop for a smoother, healthy look, and combines with any product.",
    },
    {
      id: "inao-barrier-bae",
      name: "Barrier Bae Protection Rich Cream",
      category: "Skincare",
      price: 9.99,
      trend: 25,
      details: "50 ml · 0.35% ceramide",
      description:
        "A rich, buttery face cream for normal to dry skin. Ceramides, bakuchiol and shea butter help to protect and maintain the skin barrier, so skin feels supple and even.",
    },
    {
      id: "inao-pimple-buddy",
      name: "Pimple Buddy Hydrocolloid Patches",
      category: "Skincare",
      price: 5.99,
      trend: 52,
      details: "60 patches · Smiley Edition",
      description:
        "Hydrocolloid patches with 2% salicylic acid and Centella Asiatica that sit over a blemish like a protective film. Light and barely noticeable, for day or night, and part of your look.",
    },
  ],
};

const knowledge = {
  essence:
    "essence makes beauty fun: playful, colourful and affordable for everyone. Tone: cheeky, warm and inclusive. Show real skin, real shades and real laughter. Avoid unsubstantiated performance claims. Paid posts must include #ad.",
  catrice:
    "Catrice brings premium beauty within everyone's reach. Own your magic: confident, trend-led and diverse. Tone: polished, expressive and never exclusive. Show finish and texture up close, without filters. Paid posts must include #ad.",
  inao: "INAO by essence connects wellbeing and performance: skincare that lifts your mood as well as your routine. Tone: joyful, caring and down to earth. Explain ingredients simply and mention refills where available. Avoid medical or treatment claims. Paid posts must include #ad.",
};

function script(
  brand: string,
  hook: string,
  demo: string,
  routine: string,
  cta: string,
) {
  return `#ad · Paid partnership with ${brand}\n\n[0–3s · Hook] ${hook}\n\n[3–15s · Product close-up] ${demo}\n\n[15–25s · My routine] ${routine}\n\n[25–30s · Call to action] ${cta} #ad`;
}

const scripts = {
  juicyBomb: script(
    "essence",
    "Three shades, one pocket, zero serious faces.",
    "This is Juicy Bomb Shiny Lipgloss. I swatch all three on my arm first, then wear my favourite, so you can see the real colour and shine in daylight.",
    "I keep one in my bag and top it up between coffee and the train. It is the quickest way I know to feel a little more put together.",
    "Discover your Juicy Bomb Shiny Lipgloss shade at essence. Link in bio.",
  ),
  lashPrincess: script(
    "essence",
    "One eye with, one eye without. Let's see.",
    "This is Lash Princess False Lash Effect Mascara. I wiggle the brush from root to tip, two coats, no lash inserts and no filter.",
    "I wear it on days when mascara is the only thing I have time for. You can see my own lashes next to it, so judge for yourself.",
    "Try Lash Princess False Lash Effect Mascara at essence and show me your look.",
  ),
  softGlam: script(
    "Catrice",
    "My skin, my light, no filter. Only the one in the bottle.",
    "This is Soft Glam Filter Fluid. I blend one pump over bare skin and turn towards the window so you can see the finish.",
    "Some days I wear it alone, some days under my foundation. I like that my freckles still show through.",
    "Discover Soft Glam Filter Fluid at Catrice. Save this for your next evening out.",
  ),
  endlessMatte: script(
    "Catrice",
    "One red lip. Three completely different evenings.",
    "This is Endless Matte Liquid Lipstick. I outline first, fill in, and let it set while I choose my earrings.",
    "I wear it with a blazer, with denim and with nothing else on my face. My own take: the colour does all the talking.",
    "Explore the shades of Endless Matte Liquid Lipstick at Catrice. Link in bio.",
  ),
  brightSense: script(
    "INAO by essence",
    "The first five minutes of my day belong to me.",
    "This is Bright Sense Hydra Plump & Glow Serum, with 2% vitamin C. I press two pumps into my skin and show you the texture up close in morning light.",
    "Serum, cream, sunscreen, music on. It is a small routine, and my favourite part is how fresh it feels.",
    "Discover Bright Sense Hydra Plump & Glow Serum and its refill at INAO by essence.",
  ),
  dewyDrop: script(
    "INAO by essence",
    "Desk day, dry air, one little blue bottle.",
    "This is Dewy Drop Deep Hydration Serum. I use the dropper, then tap it in, so you can see how the texture settles in daylight.",
    "I use it before my cream in the evening. My skin feels comfortable and I get two quiet minutes for myself.",
    "Explore Dewy Drop Deep Hydration Serum at INAO by essence. Save this for your next reset.",
  ),
};

const shortScripts = {
  gelNail: script(
    "essence",
    "Ten fingers. I refuse to pick one colour.",
    "This is Gel Nail Colour in four shades. Two real coats each, so you can see exactly how they turn out.",
    "I do this on Sunday evenings with a series on. A little messy, very relaxing.",
    "Explore the Gel Nail Colour shades at essence.",
  ),
  hyperLash: script(
    "Catrice",
    "Left eye black, right eye burgundy. Stay with me.",
    "This is Hyper Lash Mascara in two shades. One coat, then a second, and a close-up of both.",
    "Black for work, burgundy for dinner. That is my personal rule now.",
    "Discover Hyper Lash Mascara at Catrice and tell me your side.",
  ),
  pimpleBuddy: script(
    "INAO by essence",
    "Yes, there is a smiley on my face. On purpose.",
    "These are Pimple Buddy Hydrocolloid Patches. The case clips onto my bag and I pick a patch to match my mood.",
    "I wear one at my desk and honestly forget about it. It stops me from touching my face.",
    "Explore Pimple Buddy Hydrocolloid Patches at INAO by essence. Save this for a bad skin day.",
  ),
};

const names: Record<string, string> = {
  maya: "Maya Chen",
  sofia: "Sofia Laurent",
  emma: "Emma Wilson",
  james: "James Oliver",
  amira: "Amira Hassan",
  hana: "Hana Park",
  lena: "Lena Fischer",
  nora: "Nora Weiss",
  olivia: "Olivia Reed",
  noa: "Noa Keller",
  ines: "Ines Moreau",
};

function creator(
  id: string,
  fee: number,
  stage: Stage,
  patch: Partial<Participation> = {},
): Participation {
  return {
    ...blankParticipation(id, fee),
    stage,
    ...(stage === "invited" ? {} : { signedName: names[id] }),
    ...patch,
  };
}

/** Published or paid work, with the invoice the payments page expects. */
function delivered(
  id: string,
  fee: number,
  stage: "published" | "paid",
  text: string,
  post: string,
  invoice: string,
) {
  return creator(id, fee, stage, {
    script: text,
    publishedUrl: `https://www.instagram.com/p/demo-${post}/`,
    paymentDetails: `${names[id]} · Demo account •••• 2048`,
    invoice,
    ...(stage === "paid" ? { paymentDate: "2026-11-20T10:00:00Z" } : {}),
  });
}

function chat(id: string, brand: string, reply: string): Message[] {
  return [
    {
      id: `${id}-1`,
      sender: "brand",
      text: brand,
      channel: "Email",
      time: "2026-11-24T10:15:00Z",
    },
    {
      id: `${id}-2`,
      sender: "creator",
      text: reply,
      channel: "Email",
      time: "2026-11-25T09:20:00Z",
    },
  ];
}

type Plan = Pick<
  Campaign,
  "id" | "tenantId" | "title" | "productId" | "budget" | "deliverable" | "brief"
> &
  Partial<Campaign>;

function campaign(plan: Plan): Campaign {
  const participants = plan.participants ?? [];
  const approved = plan.status !== "Draft";
  return {
    type: "Fixed",
    status: "Active",
    product: Object.values(products)
      .flat()
      .find((p) => p.id === plan.productId)!.name,
    market: "Germany",
    currency: "EUR",
    start: "2026-11-18",
    end: "2026-12-18",
    objective: "Awareness",
    selected: participants.map((p) => p.creatorId),
    cover: plan.productId,
    reach: 0,
    engagement: 0,
    briefApproved: approved,
    shortlistApproved: approved,
    ...plan,
    participants,
  };
}

const reelAndStories = "1 Instagram Reel + 2 Stories";
const tiktokAndStories = "1 TikTok video + 2 Instagram Stories";

const campaigns = (): Campaign[] => [
  // essence
  campaign({
    id: "essence-juicy-season",
    tenantId: "essence",
    title: "Juicy all day",
    productId: "essence-juicy-bomb",
    budget: 16000,
    deliverable: tiktokAndStories,
    brief:
      "Pick your three favourite Juicy Bomb Shiny Lipgloss shades and swatch them in daylight. Keep it quick, colourful and a little silly. Share your personal favourite and invite your audience to pick theirs. Include #ad at the beginning. No plumping claims.",
    participants: [
      creator("hana", 1450, "script_review", {
        script: scripts.juicyBomb,
        messages: chat(
          "essence-hana",
          "Hi Hana! Your shade-swatch videos are exactly the kind of fun we love. The Juicy Bomb brief and fee are in your invitation.",
          "Yes to all of it! My script is in. I went with three shades and one very unserious hook.",
        ),
      }),
      creator("nora", 1400, "content_review", {
        script: scripts.juicyBomb,
        fileName: "juicy-bomb-swatches.jpg",
      }),
      creator("sofia", 2200, "invited"),
      delivered(
        "emma",
        1200,
        "published",
        scripts.juicyBomb,
        "juicy-bomb",
        "INV-2026-061",
      ),
    ],
    reach: 196400,
    engagement: 7.1,
  }),
  campaign({
    id: "essence-lash-princess",
    tenantId: "essence",
    title: "Crown your lashes",
    type: "UGC",
    productId: "essence-lash-princess",
    market: "United Kingdom",
    budget: 9000,
    deliverable: "2 UGC videos · 20 seconds each",
    brief:
      "Show Lash Princess False Lash Effect Mascara on one eye first, then on both. Keep the camera close, use natural light and no lash inserts. Share what you honestly think. Include #ad at the beginning.",
    participants: [
      creator("olivia", 1100, "script_review", {
        script: scripts.lashPrincess,
      }),
      creator("maya", 1600, "content", { script: scripts.lashPrincess }),
    ],
  }),
  campaign({
    id: "essence-glossy-glaze",
    tenantId: "essence",
    title: "Best friends share lipstick",
    status: "Draft",
    productId: "essence-glossy-glaze",
    budget: 12000,
    start: "2026-12-08",
    end: "2027-01-08",
    deliverable: reelAndStories,
    brief:
      "Invite a friend, pick a Glossy Glaze High Shine Lipstick for each other and reveal the look. Show every shade on both of you in the same light. Include #ad at the beginning.",
  }),
  campaign({
    id: "essence-nail-palette",
    tenantId: "essence",
    title: "Ten fingers, ten colours",
    status: "Completed",
    productId: "essence-gel-nail",
    budget: 7000,
    start: "2026-10-05",
    end: "2026-11-08",
    deliverable: tiktokAndStories,
    brief:
      "Create one playful manicure with at least four Gel Nail Colour shades. Show two real coats and the finished look in daylight. Include #ad at the beginning.",
    participants: [
      delivered(
        "noa",
        1250,
        "paid",
        shortScripts.gelNail,
        "nail-palette",
        "INV-2026-038",
      ),
      delivered(
        "lena",
        1100,
        "paid",
        shortScripts.gelNail,
        "nail-palette-everyday",
        "INV-2026-039",
      ),
    ],
    reach: 121800,
    engagement: 8.0,
  }),

  // Catrice
  campaign({
    id: "catrice-soft-glam",
    tenantId: "catrice",
    title: "The only filter you need",
    productId: "catrice-soft-glam-fluid",
    budget: 24000,
    deliverable: reelAndStories,
    brief:
      "Show Soft Glam Filter Fluid on bare skin, by a window, without any camera filter. Turn towards the light so the finish is visible and tell us how you like to wear it. Include #ad at the beginning. No skincare or coverage claims.",
    participants: [
      creator("ines", 1550, "content_review", {
        script: scripts.softGlam,
        fileName: "soft-glam-window-light.jpg",
        messages: chat(
          "catrice-ines",
          "Hi Ines! Your natural-light looks are a lovely match for Soft Glam Filter Fluid. The brief and fee are in your invitation.",
          "Thank you! The first cut is uploaded: one take, window light, no filter at all.",
        ),
      }),
      creator("sofia", 2200, "script_review", { script: scripts.softGlam }),
      creator("amira", 950, "contract", { signedName: undefined }),
      delivered(
        "nora",
        1400,
        "published",
        scripts.softGlam,
        "soft-glam",
        "INV-2026-064",
      ),
    ],
    reach: 231500,
    engagement: 6.3,
  }),
  campaign({
    id: "catrice-endless-matte",
    tenantId: "catrice",
    title: "One red. Every version of you.",
    productId: "catrice-endless-matte",
    budget: 18000,
    market: "United Kingdom",
    deliverable: reelAndStories,
    brief:
      "Wear one shade of Endless Matte Liquid Lipstick in three different looks. Keep the transitions simple and let the colour lead. Describe comfort as your own experience. Include #ad at the beginning.",
    participants: [
      creator("maya", 1800, "script_review", { script: scripts.endlessMatte }),
      creator("hana", 1450, "content", { script: scripts.endlessMatte }),
      creator("olivia", 1100, "invited"),
    ],
  }),
  campaign({
    id: "catrice-baked-blush",
    tenantId: "catrice",
    title: "A softer kind of glam",
    status: "Draft",
    type: "UGC",
    productId: "catrice-baked-blush",
    budget: 11000,
    start: "2026-12-10",
    end: "2027-01-15",
    deliverable: "2 UGC videos · 30 seconds each",
    brief:
      "Build Soft Glam Baked Blush layer by layer and pause after each one. Show where you place it and why. Include #ad at the beginning.",
  }),
  campaign({
    id: "catrice-hyper-lash",
    tenantId: "catrice",
    title: "Three shades of bold",
    status: "Completed",
    productId: "catrice-hyper-lash",
    budget: 10000,
    start: "2026-09-28",
    end: "2026-11-02",
    deliverable: tiktokAndStories,
    brief:
      "Compare two shades of Hyper Lash Mascara, one on each eye, and tell us which one feels like you. Include #ad at the beginning.",
    participants: [
      delivered(
        "james",
        2800,
        "paid",
        shortScripts.hyperLash,
        "hyper-lash",
        "INV-2026-033",
      ),
      delivered(
        "lena",
        1100,
        "paid",
        shortScripts.hyperLash,
        "hyper-lash-everyday",
        "INV-2026-034",
      ),
    ],
    reach: 143200,
    engagement: 5.7,
  }),

  // INAO by essence
  campaign({
    id: "inao-bright-mornings",
    tenantId: "inao",
    title: "Bright little mornings",
    productId: "inao-bright-sense",
    budget: 15000,
    deliverable: reelAndStories,
    brief:
      "Take us through the first five minutes of your morning with Bright Sense Hydra Plump & Glow Serum. Show the texture up close, name the 2% vitamin C and mention the refill. Share how it feels, not what it treats. Include #ad at the beginning.",
    participants: [
      creator("amira", 950, "script_review", {
        script: scripts.brightSense,
        messages: chat(
          "inao-amira",
          "Hi Amira! You explain ingredients in such a calm, simple way. We would love to see Bright Sense in your morning. The brief and fee are in your invitation.",
          "This fits my mornings perfectly. The script is ready for you, refill included!",
        ),
      }),
      creator("olivia", 1100, "content_review", {
        script: scripts.brightSense,
        fileName: "bright-sense-morning.jpg",
      }),
      delivered(
        "maya",
        1800,
        "published",
        scripts.brightSense,
        "bright-sense",
        "INV-2026-067",
      ),
    ],
    reach: 158700,
    engagement: 6.8,
  }),
  campaign({
    id: "inao-dewy-drop",
    tenantId: "inao",
    title: "Pack your calm",
    type: "UGC",
    productId: "inao-dewy-drop",
    market: "United Kingdom",
    budget: 8000,
    deliverable: "2 UGC videos · 30 seconds each",
    brief:
      "Pack a small self-care pouch around Dewy Drop Deep Hydration Serum and show the moment you use it. Keep it cosy and real. Include #ad at the beginning. No treatment claims.",
    participants: [
      creator("maya", 1500, "invited"),
      creator("ines", 1550, "script_review", { script: scripts.dewyDrop }),
    ],
  }),
  campaign({
    id: "inao-barrier-bae",
    tenantId: "inao",
    title: "Soft evenings in",
    status: "Draft",
    productId: "inao-barrier-bae",
    budget: 10000,
    start: "2026-12-12",
    end: "2027-01-18",
    deliverable: reelAndStories,
    brief:
      "Make Barrier Bae Protection Rich Cream the last step of a slow evening. Show the amount you use and the texture on your skin. Include #ad at the beginning.",
  }),
  campaign({
    id: "inao-pimple-buddy",
    tenantId: "inao",
    title: "Spot on, smile on",
    status: "Completed",
    productId: "inao-pimple-buddy",
    budget: 6500,
    start: "2026-10-01",
    end: "2026-11-05",
    deliverable: tiktokAndStories,
    brief:
      "Wear Pimple Buddy Hydrocolloid Patches like an accessory and keep the mood light. No before-and-after and no healing claims. Include #ad at the beginning.",
    participants: [
      delivered(
        "noa",
        1250,
        "paid",
        shortScripts.pimpleBuddy,
        "pimple-buddy",
        "INV-2026-036",
      ),
      delivered(
        "hana",
        1450,
        "paid",
        shortScripts.pimpleBuddy,
        "pimple-buddy-desk",
        "INV-2026-037",
      ),
    ],
    reach: 174300,
    engagement: 8.4,
  }),
];

/** Every brand shares the same theme, so switching brands never changes the look. */
function brand(id: keyof typeof products, name: string, shortlist: string[]) {
  return {
    ...makeTenant(id, name, "ritual"),
    products: products[id],
    knowledge: knowledge[id],
    markets: ["Germany", "United Kingdom"],
    shortlist,
  };
}

export function cosnovaState(): AppState {
  return structuredClone<AppState>({
    version: 3,
    activeTenant: "essence",
    activeCreator: "maya",
    memberId: "owner",
    mode: "brand",
    tenants: [
      brand("essence", "essence", ["hana", "nora", "noa"]),
      brand("catrice", "Catrice", ["ines", "sofia", "maya"]),
      brand("inao", "INAO by essence", ["amira", "olivia", "maya"]),
    ],
    campaigns: campaigns(),
    decisions: [
      {
        id: "essence-d1",
        tenantId: "essence",
        campaignId: "essence-juicy-season",
        agent: "Matching & lead generation",
        action: "Shortlist approved",
        reason:
          "High engagement on colour content and a natural sense of humour.",
        time: "2026-11-24T14:00:00Z",
      },
      {
        id: "catrice-d1",
        tenantId: "catrice",
        campaignId: "catrice-soft-glam",
        agent: "Brief generation",
        action: "Brief approved",
        reason: "Unfiltered natural light supports the product story.",
        time: "2026-11-23T10:00:00Z",
      },
      {
        id: "inao-d1",
        tenantId: "inao",
        campaignId: "inao-bright-mornings",
        agent: "Matching & lead generation",
        action: "Shortlist approved",
        reason: "Trusted skincare voices who explain ingredients simply.",
        time: "2026-11-22T09:30:00Z",
      },
    ],
    creatorProfile: {
      name: "Maya Chen",
      email: "maya@example.com",
      registered: true,
    },
  });
}
