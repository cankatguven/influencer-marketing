import { expect, test } from "@playwright/test";
import {
  historyRow,
  listRow,
  profileDetails,
  unlockedFromHistory,
} from "../src/infrastructure/creator-lookup-details";

// Shapes follow the provider's documented examples for an unlocked creator.
const history = [
  {
    rank: 1,
    name: "Example Skin Studio",
    handle: "example.skinstudio",
    platform: "instagram",
    follower_count: 48210,
    email: "hello@example.com",
    country: "United States",
    state: "California",
    city: "Los Angeles",
    primary_niche: "Beauty",
    profile_url: "https://www.instagram.com/example.skinstudio",
    all_emails: ["hello@example.com", "Collabs@Example.com", "not-an-email"],
    raw_metadata: {
      all_usernames: { instagram: "example.skinstudio", tiktok: "@exampleskin", youtube: "bad handle!" },
      links: ["https://example.com/shop", "https://cdn.example.com/avatar.jpg", "javascript:alert(1)"],
      stats: { tiktok: { followers: 12000, avgViews: 3400 } },
      bio_link: "https://linktr.ee/exampleskin",
    },
  },
];
const list = [
  { id: "other", full_name: "Someone Else", metadata: { all_usernames: { instagram: "someone" } } },
  {
    id: "9b2f",
    full_name: "Example Skin Studio LLC",
    primary_email: "hello@example.com",
    phone: "+1 310 555 0100",
    gender: "FEMALE",
    country: "United States",
    state: "California",
    city: "Los Angeles",
    language: "en",
    total_audience: 60210,
    total_reach: 52000,
    platforms: ["instagram", "tiktok"],
    metadata: { all_usernames: { instagram: "Example.SkinStudio" } },
  },
];

test("history and list records merge into one rich profile", () => {
  const ref = { platform: "instagram", handle: "example.skinstudio" };
  const row = historyRow(history, ref);
  const entry = listRow(list, "instagram", "example.skinstudio");
  expect(entry?.id).toBe("9b2f");
  const details = profileDetails(row, entry);
  expect(details).toMatchObject({
    status: "complete",
    fullName: "Example Skin Studio LLC",
    emails: ["hello@example.com", "collabs@example.com"],
    phone: "+1 310 555 0100",
    gender: "FEMALE",
    language: "en",
    city: "Los Angeles",
    state: "California",
    country: "United States",
    niche: "Beauty",
    totalAudience: 60210,
    totalReach: 52000,
  });
  expect(details.accounts).toEqual([
    { platform: "instagram", handle: "example.skinstudio", url: "https://www.instagram.com/example.skinstudio" },
    { platform: "tiktok", handle: "exampleskin", url: "https://www.tiktok.com/@exampleskin" },
    { platform: "youtube", handle: "bad handle!", url: null },
  ]);
  // Only web links, no CDN media, and no duplicates of the account links.
  expect(details.links).toEqual(["https://example.com/shop", "https://linktr.ee/exampleskin"]);
  expect(details.fields).toContainEqual({ label: "Stats · Tiktok · Avg Views", value: "3400" });
  expect(details.fields).toContainEqual({
    label: "All usernames · Tiktok",
    value: "@exampleskin",
  });
});

test("missing or partial records degrade to empty values", () => {
  expect(historyRow([], { platform: "tiktok", handle: "x" })).toBeNull();
  expect(historyRow("nope", { platform: "tiktok", handle: "x" })).toBeNull();
  expect(listRow([{ metadata: null }], "tiktok", "x")).toBeNull();
  expect(profileDetails(null, null)).toEqual({
    status: "complete",
    fullName: null,
    emails: [],
    phone: null,
    gender: null,
    language: null,
    city: null,
    state: null,
    country: null,
    niche: null,
    totalAudience: null,
    totalReach: null,
    accounts: [],
    links: [],
    fields: [],
  });
});

test("links without a scheme are kept once, and account pages are not repeated", () => {
  const details = profileDetails(
    {
      profile_url: "facebook.com/example",
      raw_metadata: {
        all_usernames: { youtube: "example" },
        all_profile_links: [
          "facebook.com/example",
          "https://youtube.com/@example?si=abc",
          "twitter.com/example",
          "example.handle",
        ],
      },
    },
    null,
  );
  expect(details.links).toEqual(["https://facebook.com/example", "https://twitter.com/example"]);
});

test("a creator's own site without https is kept", () => {
  const site = "http://studio.example/impressum";
  const details = profileDetails({ profile_url: site, raw_metadata: { all_profile_links: [site, "ftp://studio.example/x"] } }, null);
  expect(details.links).toEqual([site]);
});

test("account history yields the unlocked creators", () => {
  const item = (id: string, name: string, created_at: string, more = {}) => ({
    id: `0f1e2d3c-4b5a-4978-8a9b-0c1d2e3f4a${id}`,
    kind: "lookup", filters_summary: "tiktok", total: 1, status: "SUCCESS", created_at, name, ...more,
  });
  const creators = unlockedFromHistory([
    item("01", "@Sample.One lookup", "2026-12-15T16:46:30.170172"),
    item("02", "@sample.one lookup", "2026-12-14T10:00:00"),
    item("03", "@sample.one lookup", "2026-12-13T10:00:00", { filters_summary: "instagram" }),
    item("04", "@failed lookup", "2026-12-13T10:00:00", { status: "FAILED" }),
    item("05", "Beauty creators", "2026-12-13T10:00:00", { kind: "export" }),
    item("06", "@other lookup", "2026-12-13T10:00:00", { filters_summary: "linkedin" }),
    null,
  ]);
  expect(creators).toEqual({
    // The newest record, with the date of the first unlock.
    "tiktok:sample.one": {
      historyId: "0f1e2d3c-4b5a-4978-8a9b-0c1d2e3f4a01",
      unlockedAt: Date.UTC(2026, 11, 14, 10),
    },
    "instagram:sample.one": {
      historyId: "0f1e2d3c-4b5a-4978-8a9b-0c1d2e3f4a03",
      unlockedAt: Date.UTC(2026, 11, 13, 10),
    },
  });
  expect(unlockedFromHistory(undefined)).toEqual({});
});
