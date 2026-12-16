import type { Creator, Tenant } from "@/domain/types";
import type { LookupCreator } from "./creator-lookup-types";
import { creators as demoCreators } from "@/lib/model";

/** Only the demo cast is labelled in the UI; real people carry no label. Never name the data source. */
export const isDemoCreator = (creator: Pick<Creator, "source">) =>
  creator.source !== "lookup";

export function creatorDirectory(tenant: Tenant): Creator[] {
  return [
    ...new Map(
      [...demoCreators, ...(tenant.lookupCreators ?? [])].map((creator) => [
        creator.id,
        creator,
      ]),
    ).values(),
  ];
}

export function fromLookup(value: LookupCreator): Creator {
  const location =
    value.location
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean) ?? [];
  return {
    id: value.id,
    name: value.name,
    handle: value.handle,
    image: "",
    country: location.at(-1) ?? "",
    city: location.slice(0, -1).join(", "),
    category: "Creator",
    platform:
      value.platform === "youtube"
        ? "YouTube"
        : value.platform === "tiktok"
          ? "TikTok"
          : "Instagram",
    followers: value.followers,
    engagement: value.engagement ?? 0,
    quality: 0,
    match: 0,
    fee: 0,
    bio: value.bio ?? "",
    audience: 0,
    language: "",
    source: "lookup",
    photoUrl: value.photoUrl,
    profileUrl: value.profileUrl,
    lookupEngagement: value.engagement,
    lookupVerified: value.verified,
  };
}
