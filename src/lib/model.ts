export type Permission =
  "campaigns" | "reviews" | "outreach" | "finance" | "team" | "settings";
export type Stage =
  | "invited"
  | "declined"
  | "contract"
  | "script"
  | "script_review"
  | "script_revision"
  | "content"
  | "content_review"
  | "content_revision"
  | "publish"
  | "published"
  | "paid";
export type Theme = "forest" | "cobalt" | "iris" | "rose" | "graphite";
export type Member = {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: Permission[];
  active: boolean;
};
export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  trend: number;
  description: string;
};
export type Opportunity = {
  id: string;
  tenantId: string;
  productId: string;
  productName: string;
  market: string;
  createdAt: string;
  title: string;
  direction: string;
  rationale: string;
  recommendation: string;
  signal: string;
  comparison: string;
  creatorIds: string[];
  coverage: "Directional" | "Limited evidence";
  evidence: { label: string; source: string; finding: string }[];
  limitation: string;
};
export type Tenant = {
  id: string;
  name: string;
  initials: string;
  industry: string;
  theme: Theme;
  font: string;
  plan: string;
  credits: number;
  types: ("Fixed" | "UGC")[];
  members: Member[];
  products: Product[];
  knowledge: string;
  markets: string[];
  shortlist: string[];
  agents: Record<string, boolean>;
  ruleVersion: number;
  ruleDismissed: boolean;
};
export type Creator = {
  id: string;
  name: string;
  handle: string;
  image: string;
  country: string;
  city: string;
  category: string;
  platform: string;
  followers: number;
  engagement: number;
  quality: number;
  match: number;
  fee: number;
  bio: string;
  audience: number;
  language: string;
};
export type Message = {
  id: string;
  sender: "brand" | "creator";
  text: string;
  channel: string;
  time: string;
};
export type Participation = {
  creatorId: string;
  stage: Stage;
  fee: number;
  script: string;
  feedback: string;
  version: number;
  messages: Message[];
  signedName?: string;
  fileName?: string;
  fileId?: string;
  publishedUrl?: string;
  paymentDetails?: string;
  invoice?: string;
  paymentDate?: string;
};
export type Campaign = {
  id: string;
  tenantId: string;
  title: string;
  type: "Fixed" | "UGC";
  status: "Draft" | "Active" | "Paused" | "Completed" | "Archived";
  productId: string;
  product: string;
  market: string;
  currency: string;
  budget: number;
  start: string;
  end: string;
  brief: string;
  objective: string;
  deliverable: string;
  selected: string[];
  participants: Participation[];
  cover: string;
  reach: number;
  engagement: number;
  briefApproved: boolean;
  shortlistApproved: boolean;
  opportunity?: Opportunity;
};
export type Decision = {
  id: string;
  tenantId: string;
  campaignId?: string;
  agent: string;
  action: string;
  reason: string;
  time: string;
};
export type AppState = {
  version: 3;
  activeTenant: string;
  activeCreator: string;
  memberId: string;
  mode: "brand" | "creator";
  tenants: Tenant[];
  campaigns: Campaign[];
  decisions: Decision[];
  opportunities?: Opportunity[];
  creatorProfile: { name: string; email: string; registered: boolean };
};
export const permissions: Permission[] = [
  "campaigns",
  "reviews",
  "outreach",
  "finance",
  "team",
  "settings",
];
export const agents = [
  {
    id: "insights",
    name: "Market intelligence",
    description: "Finds product trends and your next campaign opportunity.",
    icon: "ChartNoAxesCombined",
    stage: "Discover",
  },
  {
    id: "brief",
    name: "Brief generation",
    description:
      "Turns your objective and brand knowledge into a creative brief.",
    icon: "FileText",
    stage: "Brief",
  },
  {
    id: "matching",
    name: "Matching & lead generation",
    description:
      "Connects audience quality, relevance and creator performance.",
    icon: "UsersRound",
    stage: "Recruit",
  },
  {
    id: "outreach",
    name: "Outreach messaging",
    description: "Personalizes invitations, follow-ups and campaign answers.",
    icon: "Send",
    stage: "Recruit",
  },
  {
    id: "optimization",
    name: "Budget optimization",
    description: "Recommends creator allocation based on expected outcomes.",
    icon: "TrendingUp",
    stage: "Recruit",
  },
  {
    id: "contracts",
    name: "Contracts & rights",
    description: "Prepares deliverables, fees and usage rights for agreement.",
    icon: "FileCheck2",
    stage: "Agree",
  },
  {
    id: "script",
    name: "Script vs. brief",
    description:
      "Checks key messages, product facts and the creative direction.",
    icon: "ScanText",
    stage: "Produce",
  },
  {
    id: "content",
    name: "Content analysis",
    description: "Reviews content against your brief and brand guidelines.",
    icon: "Clapperboard",
    stage: "Produce",
  },
  {
    id: "disclosure",
    name: "Disclosure check",
    description: "Flags missing advertising labels before publication.",
    icon: "ShieldCheck",
    stage: "Produce",
  },
  {
    id: "reporting",
    name: "Reporting & insights",
    description: "Explains what worked, for which product and why.",
    icon: "ChartColumn",
    stage: "Report",
  },
  {
    id: "finance",
    name: "Finance & payout",
    description: "Tracks committed spend and prepares payments for approval.",
    icon: "Wallet",
    stage: "Pay",
  },
  {
    id: "assistant",
    name: "Creator assistant",
    description: "Gives creators practical guidance from concept to delivery.",
    icon: "Sparkles",
    stage: "Produce",
  },
];
export const creators: Creator[] = [
  {
    id: "maya",
    name: "Maya Chen",
    handle: "mayas.mornings",
    image: "creator-maya",
    country: "United Kingdom",
    city: "London",
    category: "Skincare",
    platform: "Instagram",
    followers: 186000,
    engagement: 5.8,
    quality: 96,
    match: 98,
    fee: 1800,
    bio: "Slow mornings, thoughtful skincare, and finding a little beauty in the everyday.",
    audience: 78,
    language: "English",
  },
  {
    id: "sofia",
    name: "Sofia Laurent",
    handle: "sofia.skin",
    image: "creator-sofia",
    country: "Germany",
    city: "Berlin",
    category: "Beauty",
    platform: "TikTok",
    followers: 248000,
    engagement: 6.4,
    quality: 94,
    match: 96,
    fee: 2200,
    bio: "Making skincare feel simple. Honest reviews, real routines, and a very full bathroom shelf.",
    audience: 82,
    language: "German",
  },
  {
    id: "emma",
    name: "Emma Wilson",
    handle: "the.emma.edit",
    image: "creator-emma",
    country: "United Kingdom",
    city: "Manchester",
    category: "Lifestyle",
    platform: "Instagram",
    followers: 92400,
    engagement: 7.2,
    quality: 98,
    match: 95,
    fee: 1200,
    bio: "A considered edit of everyday living, style and little rituals.",
    audience: 86,
    language: "English",
  },
  {
    id: "james",
    name: "James Oliver",
    handle: "jameswell",
    image: "creator-james",
    country: "United Kingdom",
    city: "Bristol",
    category: "Wellness",
    platform: "YouTube",
    followers: 312000,
    engagement: 4.6,
    quality: 93,
    match: 92,
    fee: 2800,
    bio: "Exploring the routines that help us feel a little better, every day.",
    audience: 73,
    language: "English",
  },
  {
    id: "amira",
    name: "Amira Hassan",
    handle: "amira.glows",
    image: "creator-amira",
    country: "Germany",
    city: "Hamburg",
    category: "Skincare",
    platform: "Instagram",
    followers: 64500,
    engagement: 8.1,
    quality: 97,
    match: 94,
    fee: 950,
    bio: "Skin positivity, ingredient stories and uncomplicated beauty.",
    audience: 89,
    language: "German",
  },
  {
    id: "leo",
    name: "Leo Martins",
    handle: "leomartins",
    image: "creator-leo",
    country: "France",
    city: "Paris",
    category: "Style",
    platform: "TikTok",
    followers: 172000,
    engagement: 5.1,
    quality: 91,
    match: 89,
    fee: 1600,
    bio: "Personal style, city adventures, and a more intentional wardrobe.",
    audience: 71,
    language: "French",
  },
  {
    id: "hana",
    name: "Hana Park",
    handle: "hanasjournal",
    image: "creator-hana",
    country: "United Kingdom",
    city: "London",
    category: "Beauty",
    platform: "TikTok",
    followers: 135000,
    engagement: 6.9,
    quality: 96,
    match: 93,
    fee: 1450,
    bio: "Beauty notes from my daily life. Testing the things worth talking about.",
    audience: 81,
    language: "English",
  },
  {
    id: "lena",
    name: "Lena Fischer",
    handle: "by.lenaf",
    image: "creator-lena",
    country: "Germany",
    city: "Munich",
    category: "Lifestyle",
    platform: "Instagram",
    followers: 88000,
    engagement: 7.6,
    quality: 95,
    match: 91,
    fee: 1100,
    bio: "A slower approach to style, self-care, and everything in between.",
    audience: 84,
    language: "German",
  },
];
export const stageLabel: Record<Stage, string> = {
  invited: "Invitation sent",
  declined: "Declined",
  contract: "Agreement",
  script: "Script needed",
  script_review: "Script in review",
  script_revision: "Script changes",
  content: "Content needed",
  content_review: "Content in review",
  content_revision: "Content changes",
  publish: "Ready to publish",
  published: "Published",
  paid: "Paid",
};
export function money(n: number, currency = "EUR") {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(n);
}
export function compact(n: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}
export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
export function now() {
  return new Date().toISOString();
}
export function sampleScript(product: string, brand: string) {
  return `#ad · Paid partnership with ${brand}\n\n[0–3s · Hook] A little pause before the day begins. Here is the one step I always make time for.\n\n[3–15s · Product close-up] This is ${product}. I warm a few drops between my hands, then gently press it into my skin. I love how light it feels.\n\n[15–25s · My routine] Simple, thoughtful, and easy to make part of my morning. Here is the texture in natural daylight — no filters.\n\n[25–30s · Call to action] Explore ${product} at ${brand}. Save this for your next slow morning. #ad`;
}
export function blankParticipation(id: string, fee: number): Participation {
  return {
    creatorId: id,
    fee,
    stage: "invited",
    script: "",
    feedback: "",
    version: 1,
    messages: [],
  };
}
function makeTenant(
  id: string,
  name: string,
  theme: Theme,
  industry = "Beauty & wellness",
): Tenant {
  return {
    id,
    name,
    initials: name.slice(0, 1),
    industry,
    theme,
    font: "inter",
    plan: "Growth",
    credits: 1240,
    types: ["Fixed", "UGC"],
    members: [
      {
        id: "owner",
        name: "Alex Morgan",
        email: "alex@example.com",
        role: "Owner",
        permissions,
        active: true,
      },
      {
        id: "ella",
        name: "Ella Thompson",
        email: "ella@example.com",
        role: "Campaign manager",
        permissions: ["campaigns", "reviews", "outreach"],
        active: true,
      },
      {
        id: "marc",
        name: "Marc Weber",
        email: "marc@example.com",
        role: "Finance",
        permissions: ["finance"],
        active: true,
      },
      {
        id: "julia",
        name: "Julia Kim",
        email: "julia@example.com",
        role: "Viewer",
        permissions: [],
        active: true,
      },
    ],
    products: [
      {
        id: "serum",
        name: "Daily Glow Serum",
        category: "Skincare",
        price: 38,
        trend: 34,
        description:
          "A lightweight daily serum. Hydrates and leaves skin feeling soft. No clinical or treatment claims.",
      },
      {
        id: "cream",
        name: "Cloud Soft Moisturizer",
        category: "Skincare",
        price: 32,
        trend: 22,
        description: "A comforting daily moisturizer with a soft, dewy finish.",
      },
      {
        id: "cleanser",
        name: "The Gentle Cleanser",
        category: "Skincare",
        price: 24,
        trend: 15,
        description: "A gentle first step in a simple daily routine.",
      },
    ],
    knowledge: `${name} believes in thoughtful everyday rituals. Tone: warm, honest, optimistic. Show real texture in natural light. Avoid airbrushing and unsubstantiated medical claims. Always disclose paid partnerships with #ad.`,
    markets: ["United Kingdom", "Germany"],
    shortlist: ["maya", "sofia", "emma"],
    agents: Object.fromEntries(agents.map((a) => [a.id, true])),
    ruleVersion: 1,
    ruleDismissed: false,
  };
}
export function initialState(): AppState {
  const aurelia = makeTenant("aurelia", "Aurelia", "forest");
  const north = makeTenant(
    "north",
    "North Studio",
    "cobalt",
    "Fashion & lifestyle",
  );
  north.products = [
    {
      id: "linen",
      name: "Everyday Linen Collection",
      category: "Style",
      price: 89,
      trend: 29,
      description:
        "Considered essentials in breathable linen. Designed for everyday wear.",
    },
  ];
  north.knowledge =
    "North Studio makes understated, considered clothing. Tone: confident, minimal, inclusive. No unsupported sustainability claims. Paid posts must include #ad.";
  north.types = ["Fixed"];
  north.shortlist = ["leo", "lena"];
  const cosnova = makeTenant("cosnova", "Cosnova", "rose");
  cosnova.products = [
    {
      id: "lip",
      name: "Juicy Lip Oil",
      category: "Beauty",
      price: 9,
      trend: 41,
      description:
        "A glossy lip oil with a sheer wash of colour. Show shade and texture without clinical claims.",
    },
  ];
  const base = {
    tenantId: "aurelia",
    type: "Fixed" as const,
    status: "Active" as const,
    productId: "serum",
    product: "Daily Glow Serum",
    market: "United Kingdom",
    currency: "EUR",
    budget: 18000,
    start: "2026-11-18",
    end: "2026-12-15",
    brief:
      "Introduce Daily Glow Serum through an authentic 30-second morning routine. Show the texture in natural light, share your personal experience, and invite your audience to discover Aurelia. Include #ad at the beginning. No medical claims.",
    objective: "Awareness",
    deliverable: "1 Instagram Reel + 2 Stories",
    selected: ["maya", "sofia", "emma"],
    cover: "campaign-serum",
    reach: 248600,
    engagement: 5.8,
    briefApproved: true,
    shortlistApproved: true,
  };
  const maya = {
    ...blankParticipation("maya", 1800),
    stage: "script_review" as const,
    script: sampleScript("Daily Glow Serum", "Aurelia"),
    messages: [
      {
        id: "m1",
        sender: "brand" as const,
        text: "Hi Maya! We love your thoughtful approach to skincare. We would love to partner with you on our Daily Rituals campaign. You will find the brief and fee in your invitation.",
        channel: "Email",
        time: "2026-11-24T09:30:00Z",
      },
      {
        id: "m2",
        sender: "creator" as const,
        text: "This feels so aligned with my mornings! I have sent my script for your review. Looking forward to creating this together.",
        channel: "Email",
        time: "2026-11-25T08:45:00Z",
      },
    ],
    signedName: "Maya Chen",
  };
  const sofia = {
    ...blankParticipation("sofia", 2200),
    stage: "content_review" as const,
    script: sampleScript("Daily Glow Serum", "Aurelia"),
    fileName: "morning-ritual-v1.jpg",
    signedName: "Sofia Laurent",
  };
  const emma = {
    ...blankParticipation("emma", 1200),
    stage: "published" as const,
    script: sampleScript("Daily Glow Serum", "Aurelia"),
    publishedUrl: "https://www.instagram.com/p/demo-daily-ritual/",
    signedName: "Emma Wilson",
    paymentDetails: "Emma Wilson · Demo account •••• 2048",
    invoice: "INV-2026-041",
  };
  return {
    version: 3,
    activeTenant: "aurelia",
    activeCreator: "maya",
    memberId: "owner",
    mode: "brand",
    tenants: [aurelia, north, cosnova],
    campaigns: [
      {
        ...base,
        id: "daily-rituals",
        title: "The daily rituals edit",
        participants: [maya, sofia, emma],
      },
      {
        ...base,
        id: "winter-glow",
        title: "A softer kind of winter",
        productId: "cream",
        product: "Cloud Soft Moisturizer",
        type: "UGC",
        budget: 9600,
        cover: "campaign-ritual",
        start: "2026-11-22",
        end: "2026-12-20",
        reach: 0,
        engagement: 0,
        selected: ["maya", "amira", "hana"],
        deliverable: "2 UGC videos · 30 seconds each",
        participants: [
          { ...blankParticipation("maya", 1500) },
          {
            ...blankParticipation("amira", 950),
            stage: "content",
            signedName: "Amira Hassan",
            script: sampleScript("Cloud Soft Moisturizer", "Aurelia"),
          },
        ],
      },
      {
        ...base,
        id: "small-moments",
        title: "Made for small moments",
        status: "Draft",
        productId: "cleanser",
        product: "The Gentle Cleanser",
        budget: 12000,
        cover: "campaign-summer",
        participants: [],
        selected: [],
        briefApproved: false,
        shortlistApproved: false,
        reach: 0,
        engagement: 0,
      },
      {
        ...base,
        id: "north-everyday",
        tenantId: "north",
        title: "Everyday, considered",
        productId: "linen",
        product: "Everyday Linen Collection",
        cover: "campaign-summer",
        budget: 22000,
        selected: ["leo", "lena"],
        participants: [
          { ...blankParticipation("leo", 1600), stage: "invited" },
        ],
        reach: 0,
        engagement: 0,
      },
      {
        ...base,
        id: "cosnova-lip",
        tenantId: "cosnova",
        title: "A little more gloss",
        productId: "lip",
        product: "Juicy Lip Oil",
        market: "Germany",
        cover: "campaign-ritual",
        selected: ["sofia"],
        participants: [
          { ...blankParticipation("sofia", 2200), stage: "invited" },
        ],
        reach: 0,
        engagement: 0,
      },
    ],
    decisions: [
      {
        id: "d1",
        tenantId: "aurelia",
        campaignId: "daily-rituals",
        agent: "Matching & lead generation",
        action: "Shortlist approved",
        reason:
          "Strong audience quality and a natural fit with everyday skincare.",
        time: "2026-11-24T14:00:00Z",
      },
      {
        id: "d2",
        tenantId: "aurelia",
        campaignId: "daily-rituals",
        agent: "Brief generation",
        action: "Brief approved",
        reason: "Product-led storytelling with a personal morning routine.",
        time: "2026-11-23T10:00:00Z",
      },
    ],
    creatorProfile: {
      name: "Maya Chen",
      email: "maya@example.com",
      registered: true,
    },
  };
}
export const transitions: Partial<Record<Stage, Stage[]>> = {
  invited: ["contract", "declined"],
  contract: ["script"],
  script: ["script_review"],
  script_review: ["content", "script_revision"],
  script_revision: ["script_review"],
  content: ["content_review"],
  content_review: ["publish", "published", "content_revision"],
  content_revision: ["content_review"],
  publish: ["published"],
  published: ["paid"],
};
export function canTransition(from: Stage, to: Stage) {
  return transitions[from]?.includes(to) ?? false;
}
export function reviewScript(
  script: string,
  campaign: Campaign,
  strictClaims = false,
) {
  const checks = [
    {
      label: "Product name included",
      pass: script.toLowerCase().includes(campaign.product.toLowerCase()),
      detail: `Mention ${campaign.product} by name.`,
    },
    {
      label: "Paid partnership disclosed",
      pass: /#ad\b|paid partnership|anzeige|werbung/i.test(script),
      detail: "Add #ad or a clear paid partnership label.",
    },
    {
      label: "Clear call to action",
      pass: /discover|explore|shop|save|visit|try|link/i.test(script),
      detail: "Give the audience a clear next step.",
    },
    {
      label: "Product claims checked",
      pass: !/cures?|guaranteed|clinically proven|heals|miracle|100%/i.test(
        script,
      ),
      detail: "Replace unsupported claims with your personal experience.",
    },
    {
      label: "Enough detail for production",
      pass: script.trim().length >= 150,
      detail: "Add the hook, product demonstration and closing scene.",
    },
  ];
  if (strictClaims)
    checks.push({
      label: "Personal-experience wording · rule v1.2",
      pass:
        /\b(I|my|me)\b/i.test(script) &&
        !/\b(weightless|flawless|perfect skin)\b/i.test(script),
      detail:
        "Use a personal observation such as ‘feels light on my skin’ instead of an absolute claim.",
    });
  return checks;
}
