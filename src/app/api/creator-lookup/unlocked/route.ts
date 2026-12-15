import type { LookupUnlocked } from "@/features/creators/creator-lookup-types";
import { unlockedFromHistory } from "@/infrastructure/creator-lookup-details";
import { callProvider, errorResponse, json } from "@/infrastructure/creator-lookup-provider";

const PAGE_SIZE = 50;
const MAX_PAGES = 5;

/**
 * Creators this account has already unlocked, on any device. Free: it only reads the
 * account's history. Search results do not say whether a creator is unlocked.
 */
export async function GET() {
  const items: unknown[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await callProvider("list_search_history", {
      kind: "exports",
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    });
    if (!result.ok) {
      // Later pages only add older unlocks, so what was read so far is still useful.
      if (page === 0) return errorResponse(result.error);
      break;
    }
    const rows = Array.isArray(result.data.items) ? result.data.items : [];
    items.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  const output: LookupUnlocked = { creators: unlockedFromHistory(items) };
  return json(output);
}
