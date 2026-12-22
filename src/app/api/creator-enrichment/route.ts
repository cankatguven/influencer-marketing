import type { EnrichmentMode } from "@/features/creators/creator-enrichment-types";
import { fullProfile } from "@/infrastructure/creator-enrichment";
import { creatorRef, errorResponse, json } from "@/infrastructure/creator-lookup-provider";

/**
 * A creator's full profile: contact, audience, growth and brand work. 1 credit the first
 * time; free when this server already holds it. `mode` is "unlock" (default), "cached" or
 * "refresh"; see `EnrichmentMode`.
 */
const modes: EnrichmentMode[] = ["unlock", "cached", "refresh"];

export async function POST(request: Request) {
  const body = (await request
    .clone()
    .json()
    .catch(() => null)) as { mode?: unknown } | null;
  const ref = await creatorRef(request);
  if (!ref) return json({ error: "Invalid creator." }, 400);
  const mode = modes.includes(body?.mode as EnrichmentMode) ? (body!.mode as EnrichmentMode) : "unlock";
  const outcome = await fullProfile(ref.platform, ref.handle, mode);
  return outcome.ok ? json(outcome.result) : errorResponse(outcome.error);
}
