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
 * shortened from the same pages; INAO's are translated from German. Campaigns with
 * `publicInfo` really ran and only hold published facts; a trend of 0 means that
 * interest was not measured. All other trends, campaigns, brand knowledge and
 * results are illustrative demo values.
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
    {
      id: "essence-barrier-hydra",
      name: "Xskincare Barrier Hydra Fix+ Prime & Set Spray",
      category: "Beauty",
      price: 4.79,
      trend: 0,
      details: "100 ml · Limited Trend Edition",
      description:
        "A lightweight, non-sticky spray that primes, refreshes and sets make-up. With betaine and peptides. Part of the Trend Edition with creator Leon xskincare.",
    },
    {
      id: "essence-milky-glazed",
      name: "Milky Glazed Glass Skin Spray",
      category: "Beauty",
      price: 3.49,
      trend: 0,
      details: "50 ml",
      description:
        "A lightweight, milky, ultra-fine mist for a natural, dewy finish without stickiness. With rice extract and glycerin. Use it before make-up or through the day.",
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
    {
      id: "catrice-shine-bomb",
      name: "Shine Bomb Lip Lacquer",
      category: "Beauty",
      price: 4.49,
      trend: 0,
      details: "3 ml · 8 shades",
      description:
        "A creamy-soft liquid lipstick with shiny, long-lasting colour for up to 8 hours. It feels light on the lips and does not stick.",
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
  lashRoutine: script(
    "essence",
    "Get ready with me. I have ten minutes and one mascara.",
    "This is Lash Princess False Lash Effect Mascara. I show you the pack and the conical fibre brush, then apply it in one take, with no filter and no false lashes.",
    "It is the last step of my routine, and the one I notice most. I like that the full look stays this affordable.",
    "Discover Lash Princess False Lash Effect Mascara at essence. Save this for your next ten-minute morning.",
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

export const bigLashBrief = `BIG LASH ENERGY
Small price. Big lashes. Main character energy.

THE IDEA
Make Lash Princess a mascara our community wants to discover, try, recreate and share. We are looking for real, creator-led transformations rather than polished advertising.

THE CONSUMER TRUTH
"I want high-impact makeup without spending a fortune. Show me real results from people I trust."

WHO IT IS FOR
Gen Z aged 18–27 first, then millennials aged 28–35. Germany, on TikTok, Instagram and YouTube. German-first content, with English beauty language where it feels natural.

THE PRODUCT
Lash Princess False Lash Effect Mascara, with a conical fibre brush. Dramatic lashes without a dramatic price tag: visible volume and length, affordable everyday beauty.

PICK YOUR ROUTE
1. The Lash Challenge: one eye with mascara, one without.
2. GRWM: real routines, real personality.
3. Beauty hacks: application tips and affordable impact.

HOW WE SPEAK
Playful, confident, inclusive, authentic and accessible.

MUST-HAVES
Visible packaging, real application and clear results. Tag the brand, include #ad at the beginning and close with a relevant call to action.

PLEASE AVOID
Misleading filters, hidden false lashes and unapproved claims. Product claims, packaging and vegan messaging are checked against approved brand assets before release.

BEFORE WE SIGN
We agree approval steps, usage period, territories, paid media rights and exclusivity with you first.`;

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
    product:
      Object.values(products)
        .flat()
        .find((p) => p.id === plan.productId)?.name ?? "",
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

/**
 * A campaign the brand has already run. Its facts come from the listed sources only.
 * The budget and creator fees were not published, so the interface says so instead of
 * showing zero, and shows `period` instead of the approximate start and end dates.
 */
function publicCampaign(
  plan: Omit<Plan, "budget"> & Required<Pick<Campaign, "publicInfo">>,
) {
  return campaign({ budget: 0, status: "Completed", ...plan });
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
      creator("lena", 1100, "invited"),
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
  // Filled in from the agency brief "Big Lash Energy" (essence_agency_brief.pdf, an
  // illustrative sample). Creators read the brief, so the budget split, creator mix and
  // targets are kept in the brand's decision log below. Dates and participants are ours.
  campaign({
    id: "essence-big-lash-energy",
    tenantId: "essence",
    title: "Big Lash Energy",
    productId: "essence-lash-princess",
    budget: 50000,
    start: "2026-11-09",
    end: "2026-12-20",
    deliverable: "1 TikTok video or Instagram Reel + Stories",
    brief: bigLashBrief,
    participants: [
      creator("lena", 1100, "script", {
        messages: chat(
          "essence-lena",
          "Hi Lena! Your everyday looks are just right for Big Lash Energy. Pick the route that feels most like you. The brief and fee are in your invitation.",
          "The Lash Challenge, no question. One eye with, one eye without. I’m starting on my script!",
        ),
      }),
      creator("nora", 1400, "content", { script: scripts.lashRoutine }),
      creator("sofia", 2200, "invited"),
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
        "emma",
        1200,
        "paid",
        shortScripts.gelNail,
        "nail-palette-everyday",
        "INV-2026-039",
      ),
    ],
    reach: 121800,
    engagement: 8.0,
  }),
  publicCampaign({
    id: "essence-leon-xskincare",
    tenantId: "essence",
    title: "essence x Leon xskincare",
    status: "Active",
    productId: "essence-barrier-hydra",
    market: "DACH",
    start: "2026-10-19",
    end: "2026-12-31",
    objective: "Product launch",
    deliverable: "Limited Trend Edition with five products",
    brief:
      "A Trend Edition made together with skincare creator Leon xskincare. Five products bring make-up and skincare together for a limited time, at retailers in Germany, Austria and Switzerland.\n\nThe formulas use ingredients known from skincare: ceramides, peptides, hyaluronic acid, betaine, shea butter and vitamin E. The make-up puffs feature Leon's cats, Lelo and Lolo.",
    publicInfo: {
      period: "From October 2026",
      partners: "Leon xskincare",
      channels: "Retail in Germany, Austria and Switzerland",
      highlights: [
        {
          title: "The creator is part of the product",
          text: "The edition carries the xskincare name, and Leon's cats Lelo and Lolo appear on the puffs.",
        },
        {
          title: "Make-up meets skincare",
          text: "Five products with ceramides, peptides, hyaluronic acid, betaine, shea butter and vitamin E.",
        },
      ],
      sources: [
        {
          name: "cosnova, 19 October 2026",
          url: "https://www.cosnova.com/en/news/essence-x-leon-xskincare-makeup-collaboration",
        },
      ],
    },
  }),
  publicCampaign({
    id: "essence-milky-reactions",
    tenantId: "essence",
    title: "Milky Glazed TikTok reactions",
    status: "Active",
    productId: "essence-milky-glazed",
    start: "2026-11-25",
    end: "2026-12-31",
    deliverable: "1 TikTok reaction video",
    brief:
      "React to Chiara Calisto's campaign video for the milky GLAZED range on TikTok, as picture-in-picture, with a greenscreen or with edited footage.\n\nProducts: glass skin spray, liquid primer and hydro gel eye patches.\n\nMust-haves: a strong hook, Chiara's video or the products within the first five seconds, essence and the products named out loud, close-ups, and a before and after.\n\nPlease avoid: competitor products, filters that change colour, and chipped nail polish.",
    publicInfo: {
      period: "November 2026",
      partners: "Chiara Calisto",
      channels: "TikTok",
      highlights: [
        {
          title: "Creator fee",
          text: "€216 as standard, up to €579.74 with ad rights, excluding VAT. Creators buy the products themselves; the fee covers the cost.",
        },
        {
          title: "Minimum performance",
          text: "At least 3,000 views within five days.",
        },
      ],
      sources: [
        {
          name: "Content Creation Girl on Substack, 25 November 2026",
          url: "https://contentcreationgirl.substack.com/p/paid-creator-opportunity-work-with",
        },
      ],
      note: "These details come from a creator newsletter, not from cosnova.",
    },
  }),
  publicCampaign({
    id: "essence-jelly-bouncy",
    tenantId: "essence",
    title: "JELLY vs. BOUNCY",
    productId: "",
    product: "Jelly and Bouncy launches",
    cover: "essence-jelly-bouncy",
    start: "2025-10-01",
    end: "2025-10-31",
    objective: "Product launch",
    deliverable: "Creator event with TikTok content",
    brief:
      "A creator showdown at Europa-Park in the Halloween season. Team Jelly meets Team Bouncy in challenges across the park, with a traitor hidden among them as a surprise.\n\nThe event was built around the launch of the Jelly and Bouncy products.",
    publicInfo: {
      period: "Autumn 2025",
      partners: "Team Jelly and Team Bouncy",
      channels: "TikTok and a live event at Europa-Park",
      highlights: [
        {
          title: "No. 1 make-up brand on TikTok",
          text: "cosnova says the campaign broke social media records and took essence to the top spot.",
        },
        {
          title: "Millions of TikTok views",
          text: "Reported by the agency Glutamat, without an exact figure.",
        },
      ],
      sources: [
        {
          name: "cosnova annual results 2025",
          url: "https://www.cosnova.com/en/news/annual-results-2025",
        },
        {
          name: "Glutamat case study",
          url: "https://www.glutamat.co/project/bouncy-vs-jelly",
        },
      ],
    },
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
      creator("lena", 1100, "content", { script: scripts.softGlam }),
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
  publicCampaign({
    id: "catrice-magic-studio",
    tenantId: "catrice",
    title: "Own your Magic Studio",
    productId: "catrice-shine-bomb",
    start: "2024-01-17",
    end: "2024-02-29",
    deliverable: "Reality series with 8 episodes + pop-up store",
    brief:
      "The first Catrice reality series. Creator Karo Kauer and streamer HoneyPuu plan, build and open their own pop-up concept store on Ehrenstraße in Cologne, with a make-up station, a nail art area and a coffee bar.\n\nEight episodes of up to 30 minutes follow them from the first idea to opening day on 15 February 2024. Shine Bomb Lip Lacquers were given away in the store.",
    publicInfo: {
      period: "January – February 2024",
      partners: "Karo Kauer and HoneyPuu",
      channels: "YouTube, MTV and a pop-up store in Cologne",
      highlights: [
        {
          title: "70 million impressions",
          text: "Reported in August 2024, after the campaign had ended.",
        },
        {
          title: "Nearly 700,000 views",
          text: "For the first three episodes, as of 2 February 2024.",
        },
        {
          title: "Made with",
          text: "PIA Media for media, Glutamat for production and talent.",
        },
      ],
      sources: [
        {
          name: "HORIZONT, 2 February 2024",
          url: "https://www.horizont.net/marketing/nachrichten/reality-serie-catrice-bringt-branded-entertainment-mit-top-creators-in-die-koelner-city-217629",
        },
        {
          name: "Freunde der Künste, 7 August 2024",
          url: "https://www.freundederkuenste.de/aktuelles/marketing-news/honeypuu-und-karo-kauer-waren-die-gesichter-der-catrice-kampagne-own-your-magic-studio/",
        },
        {
          name: "popupstores.de",
          url: "https://www.popupstores.de/news/creatorinnen-karo-kauer-honeypuu-planen-pop-up-store.html",
        },
      ],
    },
  }),
  publicCampaign({
    id: "catrice-own-your-magic",
    tenantId: "catrice",
    title: "Own Your Magic",
    productId: "",
    product: "Catrice brand",
    cover: "catrice-own-your-magic",
    market: "Global",
    start: "2023-08-02",
    end: "2023-12-31",
    deliverable: "Brand film for digital and social channels",
    brief:
      "\"It's not magic. It's makeup.\" A global brand campaign that encourages millennials aged 27 to 41 to be confident in who they are.\n\nIt was shot on 16mm film and made to strengthen the image of Catrice and loyalty to the brand.",
    publicInfo: {
      period: "From August 2023",
      partners: "Jung von Matt",
      channels: "Digital out-of-home, Instagram, TikTok, YouTube and Pinterest",
      highlights: [
        {
          title: "Made with",
          text: "Jung von Matt Neckar and JvM Beauty Collective, BWGT BLD for production, directed by Paul Hermann.",
        },
      ],
      sources: [
        {
          name: "MEEDIA, 2 August 2023",
          url: "https://www.meedia.de/marken/kampagne-catrice-ermutigt-millennials-dazu-selbstbewusst-zu-sein-e000b429bf74872738e55c932d96635f",
        },
      ],
    },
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
  publicCampaign({
    id: "inao-daily-happiness",
    tenantId: "inao",
    title: "Your Daily Dose of Happiness",
    productId: "",
    product: "INAO skincare range",
    cover: "inao-daily-happiness",
    start: "2024-10-01",
    end: "2024-10-31",
    objective: "Product launch",
    deliverable: "3 fake out-of-home animations + 6 video spots",
    brief:
      "\"Your Daily Dose of Happiness – Now in your drugstore.\" The first creative campaign for INAO announced the move from online only to the shelves of Müller, dm, Rossmann and Budni across Germany.\n\nThree fake out-of-home animations show smiley Happy Balloons flying the range to the shelves. Six more spots swipe the products from the smartphone straight into the drugstore. The audience is Gen Z.",
    publicInfo: {
      period: "October 2024",
      partners: "PIA Media and WE ARE THE GRAM",
      channels: "Meta, TikTok and YouTube",
      highlights: [
        {
          title: "From online to the drugstore",
          text: "INAO launched online in September 2023. This campaign supported its arrival in four drugstore chains.",
        },
        {
          title: "Made with",
          text: "PIA Media for the creative idea, WE ARE THE GRAM for production.",
        },
      ],
      sources: [
        {
          name: "PIA Media, 23 October 2024",
          url: "https://piamedia.com/en/news/first-creative-campaign-for-cosnova-brand-inao-by-essence/",
        },
      ],
    },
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
    sampleRevision: 1,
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
        id: "essence-bl5",
        tenantId: "essence",
        campaignId: "essence-big-lash-energy",
        agent: "Brief generation",
        action: "Planning targets set",
        reason:
          "5M+ impressions, 2M+ unique reach, 4%+ engagement, EUR 10 blended CPM, 25K+ link clicks and 85%+ positive sentiment.",
        time: "2026-11-10T15:00:00Z",
      },
      {
        id: "essence-bl4",
        tenantId: "essence",
        campaignId: "essence-big-lash-energy",
        agent: "Matching & lead generation",
        action: "Creator mix and guardrails set",
        reason:
          "42 creators: 20 nano, 15 micro, 5 mid-tier and 2 macro. Target 60% German audience and engagement above 3%.",
        time: "2026-11-10T11:00:00Z",
      },
      {
        id: "essence-bl3",
        tenantId: "essence",
        campaignId: "essence-big-lash-energy",
        agent: "Brief generation",
        action: "Content plan set",
        reason:
          "30 TikTok videos, 25 Reels, 60 Stories, 5 YouTube Shorts, 15 reusable UGC assets and 10 paid amplification assets.",
        time: "2026-11-09T15:00:00Z",
      },
      {
        id: "essence-bl2",
        tenantId: "essence",
        campaignId: "essence-big-lash-energy",
        agent: "Brief generation",
        action: "Budget split set",
        reason:
          "EUR 50,000: creator fees 25,000, paid amplification 12,500, production 5,000, management 3,000, seeding 2,500, contingency 2,000.",
        time: "2026-11-09T11:00:00Z",
      },
      {
        id: "essence-bl1",
        tenantId: "essence",
        campaignId: "essence-big-lash-energy",
        agent: "Brief generation",
        action: "Six-week timeline set",
        reason:
          "Weeks 1–2 selection and seeding, 2–3 production and approvals, 3–5 creator activation, 4–6 paid amplification and reporting.",
        time: "2026-11-09T09:00:00Z",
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
