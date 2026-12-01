import { agents,permissions } from "@/domain/config";
import type { AppState,Tenant,Theme } from "@/domain/types";
import { blankParticipation,sampleScript } from "@/domain/workflow";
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
  const aurelia = makeTenant("aurelia", "Aurelia", "essential");
  const north = makeTenant(
    "north",
    "North Studio",
    "circuit",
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
  const cosnova = makeTenant("cosnova", "Cosnova", "ritual");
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
  const linenScript =
    "#ad · Paid partnership with North Studio\n\n[0–3s · Hook] One shirt, three versions of my day.\n\n[3–15s · Product close-up] This is the Everyday Linen Collection. Watch how the fabric moves on the commute, softens by the afternoon and still looks calm at dinner.\n\n[15–25s · My routine] I wear it untucked at home, layered for the city and rolled at the sleeves on the weekend. No styling tricks, just good fabric.\n\n[25–30s · Call to action] Discover the Everyday Linen Collection at North Studio. Link in bio. #ad";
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
        objective: "Awareness",
        deliverable: "1 Instagram Reel + 2 Stories",
        brief:
          "Show the Everyday Linen Collection in real daily outfits: a morning commute, a slow weekend, a work-from-home day. Let the fabric and fit speak for themselves. Include #ad at the beginning. No unsupported sustainability claims.",
        selected: ["leo", "lena", "sofia", "emma"],
        participants: [
          {
            ...blankParticipation("leo", 1600),
            stage: "script_review",
            script: linenScript,
            signedName: "Leo Martins",
            messages: [
              {
                id: "nm1",
                sender: "brand",
                text: "Hi Leo! Your quiet, considered style is just what Everyday, considered is about. Brief and fee are in your invitation.",
                channel: "Email",
                time: "2026-11-24T11:00:00Z",
              },
              {
                id: "nm2",
                sender: "creator",
                text: "Love the fabric! I have sent a script built around three outfits in one day. Let me know what you would change.",
                channel: "Email",
                time: "2026-11-25T08:10:00Z",
              },
            ],
          },
          {
            ...blankParticipation("lena", 1350),
            stage: "content_review",
            script: linenScript,
            fileName: "linen-weekend-look.jpg",
            signedName: "Lena Fischer",
          },
          {
            ...blankParticipation("sofia", 1900),
            stage: "script_review",
            script: linenScript,
            signedName: "Sofia Laurent",
          },
          {
            ...blankParticipation("emma", 1200),
            stage: "published",
            script: linenScript,
            publishedUrl: "https://www.instagram.com/p/demo-everyday-linen/",
            signedName: "Emma Wilson",
            paymentDetails: "Emma Wilson · Demo account •••• 2048",
            invoice: "INV-2026-047",
          },
        ],
        reach: 112400,
        engagement: 5.1,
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
        objective: "Awareness",
        deliverable: "1 Instagram Reel + 2 Stories",
        selected: ["sofia", "hana", "amira", "james", "emma"],
        participants: [
          { ...blankParticipation("sofia", 2200), stage: "invited" },
          {
            ...blankParticipation("hana", 1400),
            stage: "script_review",
            script: sampleScript("Juicy Lip Oil", "Cosnova"),
            signedName: "Hana Park",
            messages: [
              {
                id: "cm1",
                sender: "brand",
                text: "Hi Hana! Your shade-swatch videos are exactly the tone we want for Juicy Lip Oil. The brief and fee are in your invitation.",
                channel: "Email",
                time: "2026-11-24T10:15:00Z",
              },
              {
                id: "cm2",
                sender: "creator",
                text: "Love the product! I have sent a script that shows the sheer colour in daylight. Happy to adjust the opening line.",
                channel: "Email",
                time: "2026-11-25T09:20:00Z",
              },
            ],
          },
          {
            ...blankParticipation("amira", 950),
            stage: "content_review",
            script: sampleScript("Juicy Lip Oil", "Cosnova"),
            fileName: "lip-oil-shade-swatch.jpg",
            signedName: "Amira Hassan",
          },
          {
            ...blankParticipation("james", 1100),
            stage: "script_review",
            script: sampleScript("Juicy Lip Oil", "Cosnova"),
            signedName: "James Oliver",
          },
          {
            ...blankParticipation("emma", 1200),
            stage: "published",
            script: sampleScript("Juicy Lip Oil", "Cosnova"),
            publishedUrl: "https://www.instagram.com/p/demo-lip-oil-gloss/",
            signedName: "Emma Wilson",
            paymentDetails: "Emma Wilson · Demo account •••• 2048",
            invoice: "INV-2026-052",
          },
        ],
        reach: 86400,
        engagement: 6.2,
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
