import { publicProfile } from "@/infrastructure/creator-club";
import { creatorRef, errorResponse, json } from "@/infrastructure/creator-lookup-provider";

/** A creator's public profile from influencers.club (0.03 credits; kept 72 hours). */
export async function POST(request: Request) {
  const ref = await creatorRef(request);
  if (!ref) return json({ error: "Invalid creator." }, 400);
  const outcome = await publicProfile(ref.platform, ref.handle);
  return outcome.ok ? json(outcome.result) : errorResponse(outcome.error);
}
