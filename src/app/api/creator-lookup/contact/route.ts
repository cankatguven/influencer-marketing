import type { LookupContactResult } from "@/features/creators/creator-lookup-types";
import {
  callProvider,
  creatorRef,
  errorResponse,
  json,
  number,
  text,
  uuid,
} from "@/infrastructure/creator-lookup-provider";

/** Unlocks contact details: 1 provider credit unless the creator is already owned. */
export async function POST(request: Request) {
  const ref = await creatorRef(request);
  if (!ref) return json({ error: "Invalid creator." }, 400);
  const result = await callProvider("lookup_creator", ref, {
    409: "No email is known for this creator. No credit was used.",
    422: "This profile could not be found, or it is private.",
    503: "Contact details are temporarily unavailable. No credit was used; please try again shortly.",
  });
  if (!result.ok) return errorResponse(result.error);
  const creator =
    result.data.creator && typeof result.data.creator === "object"
      ? (result.data.creator as Record<string, unknown>)
      : {};
  const output: LookupContactResult = {
    fullName: text(creator.full_name),
    email: text(creator.primary_email),
    totalAudience: number(creator.total_audience),
    country: text(creator.country),
    charged: result.data.charged === true,
    alreadyOwned: result.data.already_owned === true,
    historyId: uuid(result.data.history_id),
    enrichmentRunning: result.data.enrichment_running === true,
  };
  return json(output);
}
