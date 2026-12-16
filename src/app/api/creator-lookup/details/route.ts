import {
  historyRow,
  listRow,
  profileDetails,
} from "@/infrastructure/creator-lookup-details";
import {
  callProvider,
  errorResponse,
  json,
  parseCreatorRef,
  record,
  text,
  uuid,
} from "@/infrastructure/creator-lookup-provider";

/** Unlocked creators are also collected in this Creator Lookup list. */
const LIST_NAME = "dubme unlocked creators";
const LIST_PAGES = 5;
const LIST_WAIT = 3000;
/** The list could not be read, which is not the same as having nothing on this creator. */
const FAILED = "failed" as const;

/** Finds this creator in the dubme list, which carries phone, gender and language. */
async function listEntry(historyId: string, platform: string, handle: string) {
  const added = await callProvider("add_to_list", { list: LIST_NAME, history_id: historyId });
  if (!added.ok) return FAILED;
  const listId = text(record(added.data.list)?.id) ?? LIST_NAME;
  for (let page = 0; page < LIST_PAGES; page++) {
    const result = await callProvider("get_list_creators", {
      list: listId,
      limit: 100,
      offset: page * 100,
    });
    if (!result.ok) return FAILED;
    const rows = Array.isArray(result.data.creators) ? result.data.creators : [];
    const match = listRow(rows, platform, handle);
    if (match) return match;
    if (rows.length < 100) return null;
  }
  return null;
}

/**
 * Everything known about an unlocked creator: every email, location, niche, the stored
 * cross-platform profile, and the list record with phone, gender and language. Free,
 * because the creator was already unlocked with `lookup_creator`.
 */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const ref = parseCreatorRef(body);
  const historyId = uuid(record(body)?.historyId);
  if (!ref || !historyId) return json({ error: "Invalid creator." }, 400);

  // Both reads start together. The list is an extra; a slow or failing one must not hold
  // back the details.
  const listed = Promise.race([
    listEntry(historyId, ref.platform, ref.handle).catch(() => FAILED),
    new Promise<typeof FAILED>((resolve) => setTimeout(() => resolve(FAILED), LIST_WAIT)),
  ]);
  const history = await callProvider("get_history_data", {
    history_id: historyId,
    detail: "full",
    limit: 25,
  });
  if (!history.ok) return errorResponse(history.error);
  if (history.data.status === "processing")
    return json({ status: "processing" });

  const row = historyRow(history.data.creators, ref);
  const entry = await listed;
  return json(
    entry === FAILED
      ? { ...profileDetails(row, null), partial: true }
      : { ...profileDetails(row, entry), partial: false },
  );
}
