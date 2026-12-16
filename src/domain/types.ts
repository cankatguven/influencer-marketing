import type { ColorScheme, Theme } from "@/design-system/themes";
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
export type { ColorScheme, Theme } from "@/design-system/themes";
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
  /** Size and range in one line, e.g. "30 ml · 9 shades". */
  details?: string;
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
  plan: string;
  credits: number;
  types: CampaignType[];
  /** Set once Performance has been offered, so a brand that turns it off keeps it off. */
  formatsRevision?: number;
  members: Member[];
  products: Product[];
  demoCatalogueRevision?: number;
  demoCampaignRevision?: number;
  knowledge: string;
  markets: string[];
  shortlist: string[];
  /** Creator Lookup profiles explicitly selected for this local demo. */
  lookupCreators?: Creator[];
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
  source?: "lookup";
  photoUrl?: string | null;
  profileUrl?: string | null;
  lookupEngagement?: number | null;
  lookupVerified?: boolean | null;
  /** True while `fee` is our suggestion, false once the brand has entered its own. */
  feeSuggested?: boolean;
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
export type CampaignType = "Fixed" | "Performance" | "UGC";
export type Campaign = {
  id: string;
  tenantId: string;
  title: string;
  type: CampaignType;
  /** Performance campaigns: the creator's share of sales, in percent. */
  commission?: number;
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
  /** Set on campaigns the brand has already run in public; they are shown as a read-only reference. */
  publicInfo?: PublicInfo;
  /** A brief PDF uploaded by the brand; the file itself stays in this browser. */
  briefFile?: { name: string; fileId: string };
  /** Matching scores of shortlisted creators, as they were when each one was added. */
  matches?: Record<string, MatchDetails>;
  /** The team's notes on single creators for this campaign, by creator id. */
  creatorFeedback?: Record<string, CreatorFeedback>;
};
export type CreatorFeedback = {
  note: string;
  fit?: "good" | "poor";
  savedAt: string;
};
/** How the matching service scored a creator. All scores and weights run from 0 to 1. */
export type MatchDetails = {
  fitScore: number | null;
  /** The profile names no location; its score comes from the country filter of the search. */
  locationFromSearch?: boolean;
  rank?: number | null;
  scores?: Record<string, number>;
  weights?: Record<string, number>;
  /** What the search looked for, kept with a shortlisted creator to explain the score. */
  targets?: MatchTargets;
  /** Written once from the posts known at the time, then kept with the campaign as it is. */
  explanation?: { headline: string; commentary: string; check: string };
};
/** Ranges are [from, to]; null leaves that side open. */
export type MatchTargets = {
  followers?: [number | null, number | null];
  engagement?: [number | null, number | null];
  countries?: string[];
  /** At least one search ran without the country filter, so a result may come from elsewhere. */
  countryNotFiltered?: boolean;
  keywords?: string[];
};
/** What is publicly known about a campaign. Anything that was never published stays out. */
export type PublicInfo = {
  /** Shown instead of exact start and end dates. */
  period: string;
  partners: string;
  channels: string;
  highlights: { title: string; text: string }[];
  sources: { name: string; url: string }[];
  /** Says so when the details do not come from the brand or its agencies. */
  note?: string;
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
  /** The newest change to the sample collaborations that this saved workspace has received. */
  sampleRevision?: number;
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
  /** Personal preference, shared by every workspace in this browser. */
  scheme?: ColorScheme;
};
