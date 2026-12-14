import { expect, test } from "@playwright/test";
import { providerFilters } from "../src/infrastructure/creator-lookup-filters";

const now = Date.UTC(2026, 11, 14);
const base = { platform: "instagram", market: "", keyword: "", offset: 0 };

test("every app filter maps to the provider's search_creators schema", () => {
  expect(
    providerFilters(
      {
        ...base,
        market: "Germany",
        marketId: "loc-de",
        keyword: "morning routine, skincare",
        keywordScope: "captions",
        bioAll: "vegan, recipes",
        bioNone: "giveaway",
        minFollowers: 10000,
        maxFollowers: 50000,
        minViews: 10000,
        minLikes: 1000,
        language: "de",
        gender: "FEMALE",
        minAge: 25,
        maxAge: 34,
        accountType: "CREATOR",
        interests: ["Beauty & Cosmetics"],
        similarTo: "@sample.0",
        verifiedOnly: true,
        audienceLocation: "Germany",
        audienceLocationId: "loc-de",
        audienceLocationPct: 50,
        audienceGender: "FEMALE",
        audienceMinAge: 18,
        audienceMaxAge: 24,
        audienceLanguage: "de",
        minCredibility: 0.75,
        audienceLike: "someone",
        hashtags: "skincare, cleanbeauty",
        topics: [{ value: "skin-care", label: "Skin care" }],
        postedWithinDays: 90,
        minPosts: 50,
        minEngagement: 3,
        maxEngagement: 20,
        growthMonths: 3,
        minGrowth: 10,
        sortBy: "ENGAGEMENT_RATE",
        contacts: ["EMAIL", "WHATSAPP"],
        excludeOwned: true,
        individualsOnly: true,
      },
      now,
    ),
  ).toEqual({
    basic: {
      platform: "instagram",
      contactDetails: ["EMAIL", "WHATSAPP"],
      sortBy: "ENGAGEMENT_RATE",
    },
    creator: {
      location: { id: "loc-de", display_name: "Germany" },
      audienceRange: { minValue: 10000, maxValue: 50000 },
      language: { code: "de" },
      gender: { code: "FEMALE" },
      age: { minValue: 25, maxValue: 34 },
      verified: { value: true },
      accountType: { types: ["CREATOR"] },
      interests: { values: ["Beauty & Cosmetics"] },
      lookalikeCreators: "sample.0",
    },
    audience: {
      location: { id: "loc-de", percentage: 50 },
      gender: { code: "FEMALE", percentage: 50 },
      age: { minValue: 18, maxValue: 24, percentage: 30 },
      language: { code: "de", percentage: 30 },
      audienceCredibilityScore: 0.75,
      audienceLookalike: "someone",
    },
    content: {
      bioKeywords: { all: ["vegan", "recipes"], none: ["giveaway"] },
      captionKeywords: { keywords: ["morning routine", "skincare"] },
      hashtags: ["skincare", "cleanbeauty"],
      topics: ["skin-care"],
      mostRecentPosts: "2026-09-15",
      minPostCount: 50,
    },
    performance: {
      averageViews: { minValue: 10000 },
      averageLikes: { minValue: 1000 },
      engagementRate: { minValue: 3, maxValue: 20 },
      audienceGrowth: { interval: 3, percentage: 10 },
    },
    exclude_organizations: true,
    exclude_owned: true,
    offset: 0,
  });
});

test("platform-only filters are dropped elsewhere; names work without ids; bad input is rejected", () => {
  const youtube = providerFilters({
    ...base,
    platform: "youtube",
    market: "Istanbul",
    accountType: "CREATOR",
    interests: ["Beauty"],
    hashtags: "skincare",
    minCredibility: 0.8,
    contentType: "SHORTS",
    emailRequired: true,
  });
  expect(youtube).toEqual({
    basic: { platform: "youtube", contactDetails: ["EMAIL"] },
    creator: { location: { name: "Istanbul" } },
    performance: { contentType: "SHORTS" },
    offset: 0,
  });
  for (const bad of [
    { minFollowers: 50000, maxFollowers: 10000 },
    { gender: "OTHER" },
    { contacts: ["FAX"] },
    { language: "german" },
    { similarTo: "bad handle!" },
    { minGrowth: 10 },
    { hashtags: "has space" },
    { offset: 5 },
  ])
    expect(providerFilters({ ...base, ...bad })).toBeNull();
});
