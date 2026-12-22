import { fullProfile } from "@/infrastructure/creator-enrichment";
import { creatorRef, errorResponse, json } from "@/infrastructure/creator-lookup-provider";

/**
 * A creator's full profile: contact, audience, growth and brand work. 1 credit the first
 * time; free when this server already holds it.
 */
export async function POST(request: Request) {
  const ref = await creatorRef(request);
  if (!ref) return json({ error: "Invalid creator." }, 400);
  const outcome = await fullProfile(ref.platform, ref.handle);
  return outcome.ok ? json(outcome.result) : errorResponse(outcome.error);
}
