import { permissions,type Permission } from "@/lib/model";
export const planList = [
  {
    name: "Starter",
    price: 149,
    seats: 3,
    credits: 500,
    description: "A thoughtful first step.",
    features: [
      "3 team members",
      "500 monthly AI credits",
      "Fixed-fee campaigns",
      "Creator portal & approvals",
    ],
  },
  {
    name: "Growth",
    price: 399,
    seats: 10,
    credits: 2000,
    description: "More room for good things.",
    features: [
      "10 team members",
      "2,000 monthly AI credits",
      "Fixed & UGC campaigns",
      "All AI assistants & reporting",
    ],
  },
  {
    name: "Scale",
    price: 899,
    seats: 30,
    credits: 6000,
    description: "Big ambition. Shared clarity.",
    features: [
      "30 team members",
      "6,000 monthly AI credits",
      "Custom permissions & themes",
      "Advanced brand workspaces",
    ],
  },
];
export const permissionNames: Record<Permission, string> = {
  campaigns: "Create & manage campaigns",
  reviews: "Approve scripts & content",
  outreach: "Send invitations & messages",
  finance: "Approve creator payments",
  team: "Manage team & permissions",
  settings: "Edit brand, billing & AI settings",
};
export const preset: Record<string, Permission[]> = {
  Admin: [...permissions],
  "Campaign manager": ["campaigns", "reviews", "outreach"],
  Reviewer: ["reviews"],
  Finance: ["finance"],
  Viewer: [],
  Custom: [],
};
export { themes } from "@/design-system/themes";
