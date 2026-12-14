import type {
  LookupOption,
  LookupOptionKind,
} from "@/features/creators/creator-lookup-types";
import {
  callProvider,
  errorResponse,
  json,
  lookupPlatforms,
  text,
} from "@/infrastructure/creator-lookup-provider";

/** Filter values (locations, languages, interests, topics). Free on the provider; cached here for a day. */
const endpoints: Record<LookupOptionKind, string> = {
  locations: "search_locations",
  languages: "search_languages",
  interests: "search_interests",
  topics: "search_topics",
};
const cache = new Map<string, { at: number; items: LookupOption[] }>();
const DAY = 24 * 60 * 60 * 1000;

function toOption(kind: LookupOptionKind, value: unknown): LookupOption | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (kind === "locations") {
    const id = text(row.id);
    const label = text(row.display_name);
    if (!id || !label) return null;
    const type = text(row.type);
    return {
      value: id,
      label,
      detail: type ? type.charAt(0) + type.slice(1).toLowerCase() : undefined,
    };
  }
  if (kind === "languages") {
    const code = text(row.code);
    const name = text(row.name);
    return code && name ? { value: code, label: name } : null;
  }
  if (kind === "topics") {
    const value = text(row.value);
    const name = text(row.name);
    return value && name ? { value, label: name } : null;
  }
  const name = text(row.name);
  return name ? { value: name, label: name } : null;
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object")
    return json({ error: "Invalid request." }, 400);
  const { kind, query, platform } = body as Record<string, unknown>;
  if (
    !(typeof kind === "string" && kind in endpoints) ||
    typeof query !== "string" ||
    query.length > 80 ||
    (platform !== undefined &&
      !lookupPlatforms.includes(platform as (typeof lookupPlatforms)[number]))
  )
    return json({ error: "Invalid request." }, 400);
  const optionKind = kind as LookupOptionKind;
  const q = query.trim();
  if (optionKind === "locations" && !q) return json({ items: [] });
  const key = [optionKind, q.toLowerCase(), platform ?? ""].join("|");
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < DAY) return json({ items: cached.items });

  const result = await callProvider(endpoints[optionKind], {
    query: q,
    limit: 30,
    ...(optionKind === "topics" && platform ? { platform } : {}),
  });
  if (!result.ok) return errorResponse(result.error);
  const items = (Array.isArray(result.data.items) ? result.data.items : [])
    .map((item) => toOption(optionKind, item))
    .filter((item): item is LookupOption => item !== null);
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), items });
  return json({ items });
}
